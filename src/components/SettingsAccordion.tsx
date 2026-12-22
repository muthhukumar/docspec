import { ChevronDown, RotateCcw } from 'lucide-react';
import type { ProcessingOptions } from '../types/spec';

interface SettingsAccordionProps {
  options: ProcessingOptions;
  defaultOpen?: boolean;
  onChange: <K extends keyof ProcessingOptions>(key: K, value: ProcessingOptions[K]) => void;
  onReset: () => void;
}

export function SettingsAccordion({
  options,
  defaultOpen = false,
  onChange,
  onReset,
}: SettingsAccordionProps) {
  const num = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    return Number.isFinite(val) ? val : 0;
  };

  return (
    <details className="panel controls-panel" open={defaultOpen}>
      <summary>
        <span>Adjust specification &amp; cleanup</span>
        <ChevronDown className="chevron" size={16} strokeWidth={2} aria-hidden="true" />
      </summary>

      <div className="controls-body">
        <div className="field-grid">
          <div className="field">
            <label htmlFor="opt-width">Width (px)</label>
            <input
              type="number"
              id="opt-width"
              min={16}
              max={4000}
              step={1}
              value={options.width}
              onChange={(e) => onChange('width', num(e))}
            />
          </div>
          <div className="field">
            <label htmlFor="opt-height">Height (px)</label>
            <input
              type="number"
              id="opt-height"
              min={16}
              max={4000}
              step={1}
              value={options.height}
              onChange={(e) => onChange('height', num(e))}
            />
          </div>
          <div className="field">
            <label htmlFor="opt-min-kb">Min size (KB)</label>
            <input
              type="number"
              id="opt-min-kb"
              min={0}
              max={5000}
              step={1}
              value={options.minKB}
              onChange={(e) => onChange('minKB', num(e))}
            />
          </div>
          <div className="field">
            <label htmlFor="opt-max-kb">Max size (KB)</label>
            <input
              type="number"
              id="opt-max-kb"
              min={1}
              max={5000}
              step={1}
              value={options.maxKB}
              onChange={(e) => onChange('maxKB', num(e))}
            />
          </div>
          <div className="field">
            <label htmlFor="opt-dpi">DPI</label>
            <input
              type="number"
              id="opt-dpi"
              min={72}
              max={1200}
              step={1}
              value={options.dpi}
              onChange={(e) => onChange('dpi', num(e))}
            />
          </div>
          <div className="field">
            <label htmlFor="opt-filename">Filename</label>
            <input
              type="text"
              id="opt-filename"
              value={options.filename}
              onChange={(e) => onChange('filename', e.target.value)}
            />
          </div>
          <div className="field full">
            <label htmlFor="opt-padding">
              Padding <span>{options.paddingPct}%</span>
            </label>
            <input
              type="range"
              id="opt-padding"
              min={0}
              max={20}
              step={1}
              value={options.paddingPct}
              onChange={(e) => onChange('paddingPct', num(e))}
            />
          </div>
          <div className="field full">
            <label htmlFor="opt-gamma">
              Ink darkness <span>{options.gamma.toFixed(2)}</span>
            </label>
            <input
              type="range"
              id="opt-gamma"
              min={0.8}
              max={2.4}
              step={0.05}
              value={options.gamma}
              onChange={(e) => onChange('gamma', num(e))}
            />
          </div>
          <div className="field full">
            <label htmlFor="opt-threshold">
              Crop sensitivity <span>{options.inkThreshold}</span>
            </label>
            <input
              type="range"
              id="opt-threshold"
              min={100}
              max={235}
              step={5}
              value={options.inkThreshold}
              onChange={(e) => onChange('inkThreshold', num(e))}
            />
          </div>
        </div>

        <div className="toggle-list">
          <label className="toggle-row">
            <span>Auto-crop around ink</span>
            <input
              type="checkbox"
              id="opt-autocrop"
              checked={options.autoCrop}
              onChange={(e) => onChange('autoCrop', e.target.checked)}
            />
          </label>
          <label className="toggle-row">
            <span>Clean background to pure white</span>
            <input
              type="checkbox"
              id="opt-cleanbg"
              checked={options.cleanBg}
              onChange={(e) => onChange('cleanBg', e.target.checked)}
            />
          </label>
          <label className="toggle-row">
            <span>Preserve original ink color</span>
            <input
              type="checkbox"
              id="opt-color"
              checked={options.preserveColor}
              onChange={(e) => onChange('preserveColor', e.target.checked)}
            />
          </label>
        </div>

        <button type="button" className="btn btn-secondary reset-btn" onClick={onReset}>
          <RotateCcw size={13} strokeWidth={2} aria-hidden="true" />
          Reset to preset defaults
        </button>
      </div>
    </details>
  );
}
