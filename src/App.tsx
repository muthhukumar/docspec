import { CompliancePanel } from './components/CompliancePanel';
import { Header } from './components/Header';
import { PresetSelector } from './components/PresetSelector';
import { PreviewStage } from './components/PreviewStage';
import { SettingsAccordion } from './components/SettingsAccordion';
import { UploadDropzone } from './components/UploadDropzone';
import { useDocumentProcessor } from './hooks/useDocumentProcessor';

export default function App() {
  const {
    activePreset,
    activePresetId,
    options,
    sourceFile,
    sourceUrl,
    result,
    outputUrl,
    isProcessing,
    error,
    selectPreset,
    updateOption,
    resetToPreset,
    handleFile,
  } = useDocumentProcessor();

  const hasPreview = Boolean(sourceFile && sourceUrl && result && outputUrl);

  return (
    <>
      <Header />

      <main className="container">
        <section className="intro">
          <h1>Format signatures &amp; documents to exact portal specs</h1>
          <p>
            Pick a preset, drop your photo or scan, and download a clean JPEG or ZIP matching exact
            dimensions, DPI metadata, filename, and KB limits. Nothing is uploaded anywhere.
          </p>
        </section>

        <PresetSelector activePresetId={activePresetId} onSelect={selectPreset} />

        <section className="workspace" aria-label="Image formatter workspace">
          <div className="panel">
            {!hasPreview && <UploadDropzone onFile={handleFile} />}

            {error && (
              <div className="error-banner" role="alert">
                {error}
              </div>
            )}

            {hasPreview && sourceFile && sourceUrl && result && outputUrl && (
              <div className="preview-stack">
                <PreviewStage
                  sourceUrl={sourceUrl}
                  sourceFileSize={sourceFile.size}
                  outputUrl={outputUrl}
                  result={result}
                  autoCrop={options.autoCrop}
                  isProcessing={isProcessing}
                />
                <UploadDropzone compact fileName={sourceFile.name} onFile={handleFile} />
              </div>
            )}
          </div>

          <aside className="side-stack">
            <CompliancePanel preset={activePreset} options={options} result={result} />

            <SettingsAccordion
              key={activePresetId}
              options={options}
              defaultOpen={Boolean(activePreset.isCustom)}
              onChange={updateOption}
              onReset={resetToPreset}
            />

            {activePreset.notes && activePreset.notes.length > 0 && (
              <div className="panel">
                <h3 className="section-title notes-heading">Portal guidelines</h3>
                <ul className="notes-list">
                  {activePreset.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </section>
      </main>

      <footer className="site-footer">
        <span>
          Add new presets in <code>src/config/presets.ts</code>
        </span>
        <span>Built with React, TypeScript &amp; Vite · Zero server uploads</span>
      </footer>
    </>
  );
}
