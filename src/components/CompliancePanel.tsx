import { Archive, Download } from 'lucide-react';
import { createZipBlob, getSafeFilename, getZipFilename, triggerDownload } from '../lib/zip';
import type { DocumentPreset, ProcessingOptions, ProcessResult } from '../types/spec';

interface CompliancePanelProps {
  preset: DocumentPreset;
  options: ProcessingOptions;
  result: ProcessResult | null;
}

export function CompliancePanel({ preset, options, result }: CompliancePanelProps) {
  const safeName = getSafeFilename(options.filename);

  const handleDownloadJpg = () => {
    if (!result) return;
    triggerDownload(result.blob, safeName);
  };

  const handleDownloadZip = () => {
    if (!result) return;
    const zipBlob = createZipBlob([{ name: safeName, bytes: result.bytes }]);
    triggerDownload(zipBlob, getZipFilename(safeName, options.width, options.height));
  };

  const buildTechNote = (res: ProcessResult) => {
    const parts = [`Encoded at JPEG quality ${res.quality}%.`];
    if (res.usedPadding) {
      parts.push(
        `Natural size was ${res.naturalKB.toFixed(1)} KB, so a standard JPEG comment metadata segment was added to reach ${res.sizeKB.toFixed(1)} KB with zero visual noise.`
      );
    } else if (res.naturalKB > options.maxKB) {
      parts.push(
        `Automatically tuned quality from 100% down to ${res.quality}% to stay under ${options.maxKB} KB.`
      );
    } else {
      parts.push('Saved naturally inside the target KB range with no metadata padding needed.');
    }
    return parts.join(' ');
  };

  return (
    <div className="panel spec-summary">
      <div className="spec-header">
        <h2>{preset.name}</h2>
        <p>{preset.description}</p>
      </div>

      <ul className="checklist" aria-label="Specification compliance checklist">
        <li>
          <span className="check-key">Dimensions</span>
          <span className="check-val">
            <span className={`status-dot${result ? ' ok' : ''}`} />
            <span>
              {result ? `${result.width} × ${result.height} px` : `${options.width} × ${options.height} px`}
            </span>
          </span>
        </li>
        <li>
          <span className="check-key">File size</span>
          <span className="check-val">
            <span
              className={`status-dot${result ? (result.checks.fileSize ? ' ok' : ' warn') : ''}`}
            />
            <span>
              {result
                ? `${result.sizeKB.toFixed(2)} KB (${result.sizeBytes.toLocaleString()} B)`
                : `${options.minKB}–${options.maxKB} KB target`}
            </span>
          </span>
        </li>
        <li>
          <span className="check-key">Resolution</span>
          <span className="check-val">
            <span className={`status-dot${result ? ' ok' : ''}`} />
            <span>{result ? `${result.dpi} DPI` : `${options.dpi} DPI`}</span>
          </span>
        </li>
        <li>
          <span className="check-key">Format</span>
          <span className="check-val">
            <span className={`status-dot${result ? ' ok' : ''}`} />
            <span>JPEG (.jpg)</span>
          </span>
        </li>
        <li>
          <span className="check-key">Filename</span>
          <span className="check-val">{safeName}</span>
        </li>
      </ul>

      <div className="actions">
        <button
          type="button"
          className="btn btn-primary"
          id="download-jpg"
          disabled={!result}
          onClick={handleDownloadJpg}
        >
          <Download size={15} strokeWidth={2} aria-hidden="true" />
          Download JPG
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          id="download-zip"
          disabled={!result}
          onClick={handleDownloadZip}
        >
          <Archive size={15} strokeWidth={2} aria-hidden="true" />
          Download ZIP
        </button>
      </div>

      {result && <div className="tech-note">{buildTechNote(result)}</div>}
    </div>
  );
}
