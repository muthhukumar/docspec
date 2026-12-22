import type { DocumentPreset, PresetCategory } from '../types/spec';

/**
 * DocSpec Presets Registry
 * ------------------------
 * Add new document/exam presets by appending a typed DocumentPreset object below.
 * The UI automatically renders cards, category filters, validation checks,
 * and processing defaults from this single source of truth.
 */
export const PRESETS: DocumentPreset[] = [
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
    tags: ['ibps', 'sbi', 'banking', 'signature', '140x60'],
    notes: [
      'Sign on white paper with a black ink pen.',
      'Dimensions: 140 × 60 pixels (preferred).',
      'File size must be between 10 KB and 20 KB.',
      'Because 140 × 60 JPEG naturally compresses under 10 KB, standard JPEG comment metadata is added cleanly without degrading the image.',
    ],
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
    tags: ['tnpsc', 'state', 'government', 'signature', '400x200', '300-450'],
    notes: [
      'Portal requires signature width between 300–450 px (6 × 3 cm box).',
      'Scan at 200 DPI, 10 KB – 20 KB, saved exactly as “Signature.jpg”.',
      'Signatures with only initials or written in all capital letters are not accepted.',
      'Saves naturally at quality 100 inside 10–20 KB with zero metadata padding needed.',
    ],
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
    tags: ['custom', 'manual', 'resize'],
    notes: [
      'Adjust width, height, DPI, min/max KB, and output filename directly in the controls panel.',
      'Supports both pure black ink cleanup and preserving original ink color.',
    ],
  },
];

export function getPresetById(id: string): DocumentPreset {
  return PRESETS.find((p) => p.id === id) ?? PRESETS[0];
}

export function getCategories(): Array<'All' | PresetCategory> {
  const seen = new Set<PresetCategory>();
  for (const preset of PRESETS) {
    seen.add(preset.category);
  }
  return ['All', ...seen];
}

export function toProcessingOptions(preset: DocumentPreset) {
  return {
    width: preset.width,
    height: preset.height,
    dpi: preset.dpi,
    minKB: preset.minKB,
    maxKB: preset.maxKB,
    targetKB: preset.targetKB,
    filename: preset.filename,
    format: preset.format,
    preserveColor: preset.preserveColor,
    autoCrop: preset.autoCrop,
    cleanBg: preset.cleanBg,
    paddingPct: preset.paddingPct,
    inkThreshold: preset.inkThreshold,
    edgeIgnorePct: preset.edgeIgnorePct,
    gamma: preset.gamma,
  };
}
