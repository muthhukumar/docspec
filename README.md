# DocSpec

A fast, privacy-first web tool that formats signatures and exam documents to exact government and banking portal specifications — **100% client-side** in your browser with zero uploads and zero build step.

## Built-in Presets

| Preset | Dimensions | File Size | DPI | Output Filename |
| :--- | :--- | :--- | :--- | :--- |
| **IBPS / Banking Signature** | `140 × 60 px` | `10 – 20 KB` | `200 DPI` | `signature_140x60.jpg` |
| **TNPSC / State Govt Signature** | `400 × 200 px` (width 300–450) | `10 – 20 KB` | `200 DPI` | `Signature.jpg` |
| **Custom Specification** | Any | Any | Any | Custom |

## Features

- **Edge-safe auto-crop** — detects ink bounds while ignoring thin border scan lines.
- **Paper cleanup & crisp ink** — normalizes paper background to pure `#FFFFFF` with smooth anti-aliased strokes (or preserves original blue/black ink color).
- **Exact DPI metadata** — patches the JPEG JFIF `APP0` header binary directly (e.g., `200 DPI`).
- **Smart KB targeting** — picks the highest JPEG quality within `[minKB, maxKB]`, and cleanly inserts a standard ISO/IEC 10918-1 `COM` (`0xFFFE`) segment when tiny dimensions naturally compress below `minKB`.
- **One-click JPG & ZIP downloads** — includes a tiny zero-dependency pure-JS ZIP writer.
- **Clipboard paste & drag-and-drop** — paste screenshots directly with `Ctrl+V` / `Cmd+V`.

## Adding More Presets

All presets live in [`presets.js`](./presets.js). To add a new exam or document type (such as a Left Thumb Impression, Handwritten Declaration, or Passport Photo), append one object to `PRESETS`:

```js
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
  verified: false,
  notes: [
    'Dimensions: 240 × 240 pixels at 200 DPI.',
    'File size: 20 KB – 50 KB.'
  ]
}
```

The category tabs, preset cards, validation checklist, and default processing settings update automatically.

## Running Locally

Because ES modules are used, serve the folder with any static server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Hosting on GitHub Pages

1. Go to **Settings → Pages** in this repository.
2. Under **Build and deployment**, select **Deploy from a branch** → `main` → `/ (root)`.
3. Save — your site will be live in about a minute.
