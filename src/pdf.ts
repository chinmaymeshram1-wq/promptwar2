/**
 * Renders a ReportContent to PDF with jsPDF. The library is loaded on demand, so it never weighs
 * on the first page load.
 */
import type { jsPDF } from 'jspdf';
import type { ReportContent, ReportTable } from './report';

const PAGE = { width: 210, height: 297, margin: 16 } as const;
const BRAND: [number, number, number] = [15, 76, 92];
const LINE = 5.2;

type Doc = jsPDF;

class Writer {
  y = 0;
  constructor(private readonly doc: Doc) {}

  private ensure(height: number) {
    if (this.y + height > PAGE.height - PAGE.margin) {
      this.doc.addPage();
      this.y = PAGE.margin;
    }
  }

  header(content: ReportContent) {
    const { doc } = this;
    doc.setFillColor(...BRAND);
    doc.rect(0, 0, PAGE.width, 34, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold').setFontSize(18).text(`CarbonPassport · ${content.title}`, PAGE.margin, 15);
    doc.setFont('helvetica', 'normal').setFontSize(10).text(content.subtitle, PAGE.margin, 23);
    doc.text(`Reference ${content.reference}`, PAGE.margin, 29);
    doc.setTextColor(20, 30, 35);
    this.y = 44;
  }

  heading(text: string) {
    this.ensure(14);
    this.doc
      .setFont('helvetica', 'bold')
      .setFontSize(12)
      .setTextColor(...BRAND)
      .text(text, PAGE.margin, this.y);
    this.doc.setDrawColor(...BRAND).line(PAGE.margin, this.y + 1.5, PAGE.width - PAGE.margin, this.y + 1.5);
    this.doc.setTextColor(20, 30, 35);
    this.y += 8;
  }

  paragraph(text: string) {
    const lines = this.doc
      .setFont('helvetica', 'normal')
      .setFontSize(9.5)
      .splitTextToSize(text, PAGE.width - 2 * PAGE.margin) as string[];
    for (const line of lines) {
      this.ensure(LINE);
      this.doc.text(line, PAGE.margin, this.y);
      this.y += LINE;
    }
    this.y += 1.5;
  }

  table({ head, rows }: ReportTable) {
    const width = (PAGE.width - 2 * PAGE.margin) / head.length;
    const row = (cells: string[], bold: boolean) => {
      const wrapped = cells.map((c) => this.doc.splitTextToSize(c, width - 3) as string[]);
      const height = Math.max(...wrapped.map((w) => w.length)) * 4.4 + 2.5;
      this.ensure(height);
      if (bold)
        this.doc.setFillColor(230, 238, 240).rect(PAGE.margin, this.y - 4, PAGE.width - 2 * PAGE.margin, height, 'F');
      this.doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(8.8);
      wrapped.forEach((lines, i) => this.doc.text(lines, PAGE.margin + i * width + 1.5, this.y));
      this.doc
        .setDrawColor(210, 218, 222)
        .line(PAGE.margin, this.y - 4 + height, PAGE.width - PAGE.margin, this.y - 4 + height);
      this.y += height;
    };
    row(head, true);
    rows.forEach((cells) => {
      row(cells, false);
    });
    this.y += 3;
  }

  footer() {
    const pages = this.doc.getNumberOfPages();
    for (let page = 1; page <= pages; page++) {
      this.doc.setPage(page).setFont('helvetica', 'normal').setFontSize(8).setTextColor(110, 120, 125);
      this.doc.text(
        `CarbonPassport estimate · not a verified CBAM declaration · page ${page} of ${pages}`,
        PAGE.margin,
        PAGE.height - 8,
      );
    }
  }
}

export async function createReportPdf(content: ReportContent): Promise<Doc> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const writer = new Writer(doc);
  writer.header(content);
  for (const section of content.sections) {
    writer.heading(section.title);
    section.paragraphs.forEach((p) => {
      writer.paragraph(p);
    });
    if (section.table) writer.table(section.table);
  }
  writer.footer();
  return doc;
}

export async function downloadReportPdf(content: ReportContent, filename: string): Promise<void> {
  const doc = await createReportPdf(content);
  doc.save(filename);
}

/** File-system-safe name such as carbon-report-forged-steel-flanges.pdf */
export const pdfFilename = (productName: string): string =>
  `carbon-report-${
    productName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'product'
  }.pdf`;
