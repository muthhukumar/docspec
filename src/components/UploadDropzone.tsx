import { Upload } from 'lucide-react';
import { useRef, useState } from 'react';

interface UploadDropzoneProps {
  compact?: boolean;
  fileName?: string;
  onFile: (file: File) => void;
}

export function UploadDropzone({ compact = false, fileName, onFile }: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const openPicker = () => inputRef.current?.click();

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFile(file);
    e.target.value = '';
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        id={compact ? 'replace-file-input' : 'file-input'}
        className="sr-only"
        accept="image/jpeg,image/png,image/webp,image/bmp,image/gif"
        onChange={handleChange}
      />

      <div
        id={compact ? 'replace-zone' : 'dropzone'}
        className={`dropzone${compact ? ' compact' : ''}${isDragging ? ' dragover' : ''}`}
        role="button"
        tabIndex={0}
        aria-label={compact ? 'Replace uploaded image' : 'Upload an image'}
        onClick={openPicker}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openPicker();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        {compact ? (
          <>
            <div className="dropzone-sub truncate">{fileName || 'Replace image'}</div>
            <span className="btn btn-secondary btn-xs">Choose another</span>
          </>
        ) : (
          <>
            <div className="dropzone-icon" aria-hidden="true">
              <Upload size={20} strokeWidth={1.8} />
            </div>
            <div>
              <div className="dropzone-title">Drop your signature or image here</div>
              <div className="dropzone-sub">or click to browse files · paste with Ctrl+V</div>
            </div>
            <div className="dropzone-hint">
              Supports JPG, PNG, WebP · Auto-crops paper &amp; removes scan edges
            </div>
          </>
        )}
      </div>
    </>
  );
}
