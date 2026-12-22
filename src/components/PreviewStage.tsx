import { useState } from 'react';
import type { ProcessResult, ZoomLevel } from '../types/spec';

interface PreviewStageProps {
  sourceUrl: string;
  sourceFileSize: number;
  outputUrl: string;
  result: ProcessResult;
  autoCrop: boolean;
  isProcessing: boolean;
}

const ZOOM_OPTIONS: Array<{ value: ZoomLevel; label: string }> = [
  { value: '1', label: '1:1' },
  { value: '2', label: '2×' },
  { value: 'fit', label: 'Fit' },
];

export function PreviewStage({
  sourceUrl,
  sourceFileSize,
  outputUrl,
  result,
  autoCrop,
  isProcessing,
}: PreviewStageProps) {
  const [zoom, setZoom] = useState<ZoomLevel>('1');

  const imgStyle: React.CSSProperties =
    zoom === 'fit'
      ? { width: '100%', maxWidth: '560px', height: 'auto' }
      : { width: `${result.width * Number(zoom)}px`, maxWidth: '100%', height: 'auto' };

  const cropText = autoCrop
    ? result.cropBox.detected
      ? `Auto-cropped to ${result.cropBox.w} × ${result.cropBox.h} px`
      : 'Full frame used (no dark ink detected)'
    : 'Auto-crop off';

  return (
    <div className={`preview-area${isProcessing ? ' processing' : ''}`}>
      <div className="preview-stage">
        <div className="stage-header">
          <span className="stage-label">Output Preview</span>
          <span className="stage-meta">
            {result.width} × {result.height} px · {result.sizeKB.toFixed(2)} KB
          </span>
        </div>
        <div className="stage-canvas">
          <div className="output-frame">
            <img src={outputUrl} alt="Processed document output preview" style={imgStyle} />
          </div>
        </div>
        <div className="stage-footer">
          <span>{cropText}</span>
          <div className="zoom-toggle" role="group" aria-label="Preview zoom">
            {ZOOM_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`zoom-btn${zoom === opt.value ? ' active' : ''}`}
                onClick={() => setZoom(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="comparison-strip">
        <div className="mini-preview">
          <div className="mini-preview-head">
            <strong>Original</strong>
            <span>
              {result.sourceSize.w}×{result.sourceSize.h} · {(sourceFileSize / 1024).toFixed(1)} KB
            </span>
          </div>
          <div className="mini-preview-box">
            <img src={sourceUrl} alt="Original uploaded image preview" />
          </div>
        </div>
        <div className="mini-preview">
          <div className="mini-preview-head">
            <strong>Processed</strong>
            <span>
              {result.width}×{result.height} · {result.sizeKB.toFixed(1)} KB
            </span>
          </div>
          <div className="mini-preview-box">
            <img src={outputUrl} alt="Processed thumbnail preview" />
          </div>
        </div>
      </div>
    </div>
  );
}
