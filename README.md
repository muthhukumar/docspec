# DocSpec

A privacy-first **React + TypeScript + Vite** web application that formats signatures and exam documents to exact government and banking portal specifications — **100% client-side** in your browser with zero uploads.

## Built-in Presets

| Preset | Dimensions | File Size | DPI | Output Filename |
| :--- | :--- | :--- | :--- | :--- |
| **IBPS / Banking Signature** | `140 × 60 px` | `10 – 20 KB` | `200 DPI` | `signature_140x60.jpg` |
| **TNPSC / State Govt Signature** | `400 × 200 px` (width 300–450) | `10 – 20 KB` | `200 DPI` | `Signature.jpg` |
| **Custom Specification** | Any | Any | Any | Custom |

## Project Structure

```text
src/
├── types/spec.ts                  # Typed Preset, ProcessingOptions & ProcessResult contracts
├── config/presets.ts              # Single source of truth for adding new exam/doc presets
├── lib/
│   ├── imageProcessor.ts          # Auto-crop, cleanup, multi-step resize, JFIF DPI & COM padding
│   └── zip.ts                     # Pure-TS zero-dependency ZIP writer & download helpers
├── hooks/
│   └── useDocumentProcessor.ts    # File state, debounced processing, clipboard paste & URL cleanup
├── components/
│   ├── Header.tsx
│   ├── PresetSelector.tsx         # Category tabs + auto-enabled search for larger preset lists
│   ├── UploadDropzone.tsx
│   ├── PreviewStage.tsx           # 1:1 / 2× / Fit zoom + before/after strip
│   ├── CompliancePanel.tsx        # Live spec checklist + JPG/ZIP downloads
│   └── SettingsAccordion.tsx      # Override controls + reset to preset defaults
└── styles/index.css               # Design tokens & responsive light theme
```

## Adding More Presets

Append a typed `DocumentPreset` entry to [`src/config/presets.ts`](./src/config/presets.ts). Category filter tabs, cards, validation checks, and default controls update automatically (and preset search appears automatically once 6+ presets exist).

```ts
{
  id: 'ibps-thumb',
  name: 'IBPS Left Thumb Impression',
  category: 'Thumb Impression',
  subtitle: '240 × 240 px · 20–50 KB · 200 DPI',
  description: 'Left thumb impression on white paper in black or blue ink.',
  width: 240,
  height: 240,
  dpi: 200,
  minKB: 20,
  maxKB: 50,
  targetKB: 35,
  filename: 'thumb.jpg',
  format: 'image/jpeg',
  preserveColor: true,
  autoCrop: true,
  cleanBg: true,
  paddingPct: 5,
  inkThreshold: 190,
  edgeIgnorePct: 1.5,
  gamma: 1.2,
  tags: ['ibps', 'thumb', '240x240'],
  notes: ['Dimensions: 240 × 240 pixels at 200 DPI.', 'File size: 20 KB – 50 KB.'],
}
```

## Development

```bash
npm install
npm run dev      # local dev server with HMR
npm run build    # TypeScript check + production bundle in dist/
npm run lint     # run oxlint
```

## Deployment

A GitHub Actions workflow (`.github/workflows/deploy.yml`) is included to automatically build and deploy `dist/` to **GitHub Pages** on every push to `main`.
To enable it once: go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
