import { Lock, PenTool } from 'lucide-react';

export function Header() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="./">
          <span className="brand-mark" aria-hidden="true">
            <PenTool size={15} strokeWidth={2.2} />
          </span>
          <span>DocSpec</span>
        </a>
        <div className="header-meta">
          <div className="privacy-note" title="All image processing happens locally inside your browser">
            <Lock size={14} strokeWidth={2} aria-hidden="true" />
            <span>100% local in your browser</span>
          </div>
          <a
            href="https://github.com/muthhukumar/docspec"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </div>
      </div>
    </header>
  );
}
