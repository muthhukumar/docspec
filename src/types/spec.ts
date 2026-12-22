export type PresetCategory = 'Signature' | 'Photo' | 'Thumb Impression' | 'Declaration' | 'Custom';

export interface ProcessingOptions {
  width: number;
  height: number;
  dpi: number;
  minKB: number;
  maxKB: number;
  targetKB?: number;
  filename: string;
  format: 'image/jpeg';
  preserveColor: boolean;
  autoCrop: boolean;
  cleanBg: boolean;
  paddingPct: number;
  inkThreshold: number;
  edgeIgnorePct: number;
  gamma: number;
}

export interface DocumentPreset extends ProcessingOptions {
  id: string;
  name: string;
  category: PresetCategory;
  subtitle: string;
  description: string;
  verified?: boolean;
  isCustom?: boolean;
  notes?: string[];
  tags?: string[];
}

export interface BoundingBox {
  x: number;
  y: number;
  w: number;
  h: number;
  detected: boolean;
}

export interface ComplianceChecks {
  dimensions: boolean;
  fileSize: boolean;
  minOk: boolean;
  maxOk: boolean;
  format: boolean;
  dpi: boolean;
}

export interface ProcessResult {
  blob: Blob;
  bytes: Uint8Array;
  width: number;
  height: number;
  dpi: number;
  sizeBytes: number;
  sizeKB: number;
  sizeKBDecimal: number;
  naturalBytes: number;
  naturalKB: number;
  quality: number;
  usedPadding: boolean;
  cropBox: BoundingBox;
  sourceSize: { w: number; h: number };
  checks: ComplianceChecks;
}

export type ZoomLevel = '1' | '2' | 'fit';
