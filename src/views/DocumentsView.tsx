import { useState } from 'react';
import { assess } from '../../shared/assessment';
import { SECTOR_LABELS } from '../../shared/factors';
import type { FacilityInput } from '../../shared/schemas';
import { downloadText } from '../download';
import { formatNumber } from '../format';
import { clearDocuments, deleteDocument, loadDocuments, type SavedDocument } from '../vault';

export function DocumentsView({ onOpen }: { onOpen: (input: FacilityInput) => void }) {
  const [documents, setDocuments] = useState<SavedDocument[]>(() => loadDocuments());

  return (
    <div className="stack">
      <header className="page-head">
        <h1>My documents</h1>
        <p>
          Saved passports live only in this browser. Nothing is uploaded or shared. Export a backup before clearing your
          browser data.
        </p>
      </header>
      <div className="actions">
        <button
          type="button"
          className="btn"
          disabled={documents.length === 0}
          onClick={() =>
            downloadText('carbonpassport-documents.json', JSON.stringify(documents, null, 2), 'application/json')
          }
        >
          Export all (JSON)
        </button>
        <button
          type="button"
          className="btn danger"
          disabled={documents.length === 0}
          onClick={() => {
            if (window.confirm('Delete all saved documents from this browser?')) {
              clearDocuments();
              setDocuments([]);
            }
          }}
        >
          Delete all
        </button>
      </div>
      {documents.length === 0 ? (
        <p className="muted">
          No saved passports yet. Build one on the Passport tab and choose “Save to My documents”.
        </p>
      ) : (
        <ul className="docs">
          {documents.map((doc) => {
            const { footprint } = assess(doc.input);
            return (
              <li key={doc.id} className="card doc">
                <div>
                  <h2>{doc.name}</h2>
                  <p className="muted">
                    {SECTOR_LABELS[doc.input.sector]} · {formatNumber(footprint.totalIntensity)} t CO2/t · saved{' '}
                    {new Date(doc.savedAt).toLocaleString('en-IN')}
                    {doc.brief ? ' · with AI brief' : ''}
                  </p>
                  {doc.brief && <p>{doc.brief.headline}</p>}
                </div>
                <div className="actions">
                  <button
                    type="button"
                    className="btn primary"
                    aria-label={`Open ${doc.name}`}
                    onClick={() => onOpen(doc.input)}
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    className="btn ghost"
                    aria-label={`Delete ${doc.name}`}
                    onClick={() => setDocuments(deleteDocument(doc.id))}
                  >
                    Delete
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
