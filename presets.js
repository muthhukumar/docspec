/**
 * DocSpec Presets Registry
 * ------------------------
 * Add new document/exam presets by appending an object to PRESETS below.
 * The UI automatically renders cards, category filters, validation checks,
 * and processing defaults from this single source of truth.
 *
 * Fields:
 *  - id:            Unique slug (string)
 *  - name:          Display title (string)
 *  - category:      Group label for filtering (e.g. "Signature", "Photo", "Declaration")
 *  - subtitle:      Short summary under title
 *  - description:   Detailed requirement note shown in the spec panel
 *  - width:         Target width in pixels (number)
 *  - height:        Target height in pixels (number)
 *  - dpi:           Embedded JPEG DPI metadata (number)
 *  - minKB:         Minimum file size in KiB (1024 bytes) (number)
 *  - maxKB:         Maximum file size in KiB (1024 bytes) (number)
 *  - targetKB:      Preferred file size when padding/optimizing (number)
 *  - filename:      Default downloaded filename (string, exact case preserved)
 *  - format:        Output MIME type ("image/jpeg")
 *  - preserveColor: false = clean grayscale black ink; true = keep original ink color (e.g. blue pen)
 *  - autoCrop:      Auto-detect and crop around ink/content
 *  - cleanBg:       Push near-white paper background to pure #FFFFFF
 *  - paddingPct:    Inner margin percentage around cropped content (0–20)
 *  - inkThreshold:  Darkness threshold (0–255) for ink bounding-box detection
 *  - edgeIgnorePct: Percent of outer border to ignore when scanning for ink (avoids scan lines)
 *  - gamma:         Stroke darkening curve (>1 darkens ink, 1.0 = neutral)
 *  - notes:         Optional array of portal compliance reminders
 *  - verified:      Optional boolean badge ("Tested")
 */

export const PRESETS = [
  {
    id: 'ibps-signature',
    name: 'IBPS / Banking Signature',
    category: 'Signature',
    subtitle: '140 × 60 px · 10–20 KB · 200 DPI',
    description:
      'Black ink signature on plain white paper, cropped tightly and centered inside 140 × 60 pixels.',
    width: 140,
    height: 60,
    dpi: 200,
    minKB: 10,
    maxKB: 20,
    targetKB: 14,
    filename: 'signature_140x60.jpg',
    format: 'image/jpeg',
    preserveColor: false,
    autoCrop: true,
    cleanBg: true,
    paddingPct: 5,
    inkThreshold: 180,
    edgeIgnorePct: 1.5,
    gamma: 1.55,
    verified: true,
    notes: [
      'Sign on white paper with a black ink pen.',
      'Dimensions: 140 × 60 pixels (preferred).',
      'File size must be between 10 KB and 20 KB.',
      'Because 140 × 60 JPEG naturally compresses under 10 KB, standard JPEG comment metadata is added cleanly without degrading the image.'
    ]
  },
  {
    id: 'tnpsc-signature',
    name: 'TNPSC / State Govt Signature',
    category: 'Signature',
    subtitle: '400 × 200 px · 10–20 KB · 200 DPI',
    description:
      '6 × 3 cm (2:1) box signature formatted to 400 × 200 pixels — squarely inside the portal’s 300–450 px width requirement.',
    width: 400,
    height: 200,
    dpi: 200,
    minKB: 10,
    maxKB: 20,
    targetKB: 16,
    filename: 'Signature.jpg',
    format: 'image/jpeg',
    preserveColor: false,
    autoCrop: true,
    cleanBg: true,
    paddingPct: 6,
    inkThreshold: 180,
    edgeIgnorePct: 1.5,
    gamma: 1.35,
    verified: true,
    notes: [
      'Portal requires signature width between 300–450 px (6 × 3 cm box).',
      'Scan at 200 DPI, 10 KB – 20 KB, saved exactly as “Signature.jpg”.',
      'Signatures with only initials or written in all capital letters are not accepted.',
      'Saves naturally at quality 100 inside 10–20 KB with zero metadata padding needed.'
    ]
  },
  {
    id: 'custom',
    name: 'Custom Specification',
    category: 'Custom',
    subtitle: 'Set your own px, KB, DPI & filename',
    description:
      'Define any target dimensions, file-size window, DPI metadata, and download filename.',
    width: 300,
    height: 100,
    dpi: 200,
    minKB: 10,
    maxKB: 50,
    targetKB: 20,
    filename: 'document.jpg',
    format: 'image/jpeg',
    preserveColor: false,
    autoCrop: true,
    cleanBg: true,
    paddingPct: 6,
    inkThreshold: 180,
    edgeIgnorePct: 1.5,
    gamma: 1.35,
    verified: false,
    isCustom: true,
    notes: [
      'Adjust width, height, DPI, min/max KB, and output filename directly in the controls below.',
      'Supports both pure black ink cleanup and preserving original ink color.'
    ]
  }
];

export function getPresetById(id) {
  return PRESETS.find((p) => p.id === id) || PRESETS[0];
}

export function getCategories() {
  const seen = new Set();
  for (const preset of PRESETS) {
    if (preset.category) seen.add(preset.category);
  }
  return ['All', ...seen];
}
