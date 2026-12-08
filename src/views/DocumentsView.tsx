import { useMemo, useState } from 'react';
import { assess } from '../../shared/assessment';
import type { FacilityInput } from '../../shared/schemas';
import { downloadText } from '../download';
import { formatNumber } from '../format';
import { useI18n } from '../i18n';
import { sectorLabel } from '../labels';
import { downloadReportPdf, pdfFilename } from '../pdf';
import { buildReport } from '../report';
import { clearDocuments, deleteDocument, loadDocuments, type SavedDocument } from '../vault';

export function DocumentsView({ onOpen }: { onOpen: (input: FacilityInput) => void }) {
  const { t, language } = useI18n();
  const [documents, setDocuments] = useState<SavedDocument[]>(() => loadDocuments());
  // Recompute each document's intensity once per list change, not on every render.
  const intensities = useMemo(
    () => new Map(documents.map((doc) => [doc.id, assess(doc.input).footprint.totalIntensity])),
    [documents],
  );

  const pdf = (doc: SavedDocument) =>
    void downloadReportPdf(
      buildReport(doc.input, assess(doc.input), doc.brief, new Date(doc.savedAt)),
      pdfFilename(doc.name),
    );

  return (
    <div className="stack fade-in">
      <header className="page-head">
        <h1>{t('docsTitle')}</h1>
        <p>{t('docsIntro')}</p>
      </header>
      <div className="actions">
        <button
          type="button"
          className="btn"
          disabled={documents.length === 0}
          onClick={() => {
            downloadText('carbonpassport-documents.json', JSON.stringify(documents, null, 2));
          }}
        >
          {t('exportAll')}
        </button>
        <button
          type="button"
          className="btn danger"
          disabled={documents.length === 0}
          onClick={() => {
            if (window.confirm(t('confirmDelete'))) {
              clearDocuments();
              setDocuments([]);
            }
          }}
        >
          {t('deleteAll')}
        </button>
      </div>
      {documents.length === 0 ? (
        <p className="empty">{t('noDocs')}</p>
      ) : (
        <ul className="docs">
          {documents.map((doc) => {
            return (
              <li key={doc.id} className="card doc">
                <div className="doc-icon" aria-hidden="true">
                  PDF
                </div>
                <div className="doc-body">
                  <h2>{doc.name}</h2>
                  <p className="muted small">
                    {sectorLabel(doc.input.sector, language)} · {formatNumber(intensities.get(doc.id) ?? 0)} t CO2/t ·{' '}
                    {t('savedOn')} {new Date(doc.savedAt).toLocaleString('en-IN')}
                    {doc.brief ? ` · ${t('withBrief')}` : ''}
                  </p>
                </div>
                <div className="actions">
                  <button
                    type="button"
                    className="btn primary"
                    aria-label={t('pdfDoc', { name: doc.name })}
                    onClick={() => {
                      pdf(doc);
                    }}
                  >
                    {t('pdf')}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    aria-label={t('openDoc', { name: doc.name })}
                    onClick={() => {
                      onOpen(doc.input);
                    }}
                  >
                    {t('open')}
                  </button>
                  <button
                    type="button"
                    className="btn ghost"
                    aria-label={t('deleteDoc', { name: doc.name })}
                    onClick={() => {
                      setDocuments(deleteDocument(doc.id));
                    }}
                  >
                    {t('delete')}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
