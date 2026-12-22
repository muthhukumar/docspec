import type { BoundingBox, ProcessingOptions, ProcessResult } from '../types/spec';

/**
 * Load an image File or Blob into an HTMLImageElement.
 */
export function loadImage(fileOrBlob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fileOrBlob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image file. Please try a JPG, PNG, or WebP image.'));
    };
    img.src = url;
  });
}

/**
 * Find the bounding box of ink/foreground pixels while ignoring thin outer border artifacts
 * (such as 1px dark scan lines along edges).
 */
function findInkBounds(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  threshold: number,
  edgeIgnorePct: number
): BoundingBox {
  const marginX = Math.min(Math.floor(width * (edgeIgnorePct / 100)), Math.floor(width * 0.1));
  const marginY = Math.min(Math.floor(height * (edgeIgnorePct / 100)), Math.floor(height * 0.1));

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = marginY; y < height - marginY; y++) {
    const rowOffset = y * width * 4;
    for (let x = marginX; x < width - marginX; x++) {
      const idx = rowOffset + x * 4;
      if (data[idx + 3] < 32) continue;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum < threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return { x: 0, y: 0, w: width, h: height, detected: false };
  }

  const inkW = maxX - minX + 1;
  const inkH = maxY - minY + 1;
  const padX = Math.max(4, Math.round(inkW * 0.015));
  const padY = Math.max(4, Math.round(inkH * 0.08));

  const cx = Math.max(marginX, minX - padX);
  const cy = Math.max(marginY, minY - padY);
  const cx2 = Math.min(width - marginX, maxX + 1 + padX);
  const cy2 = Math.min(height - marginY, maxY + 1 + padY);

  return {
    x: cx,
    y: cy,
    w: Math.max(1, cx2 - cx),
    h: Math.max(1, cy2 - cy),
    detected: true,
  };
}

interface LevelParams {
  cleanBg: boolean;
  preserveColor: boolean;
  gamma: number;
  low?: number;
  high?: number;
}

function applyLevelsAndGamma(
  imageData: ImageData,
  { cleanBg, preserveColor, gamma, low = 55, high = 215 }: LevelParams
): void {
  const d = imageData.data;
  const range = Math.max(1, high - low);
  const lut = new Uint8ClampedArray(256);

  for (let i = 0; i < 256; i++) {
    let t = (i - low) / range;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    t = Math.pow(t, gamma);
    lut[i] = Math.round(t * 255);
  }

  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] / 255;
    const r = d[i] * a + 255 * (1 - a);
    const g = d[i + 1] * a + 255 * (1 - a);
    const b = d[i + 2] * a + 255 * (1 - a);

    if (preserveColor) {
      if (cleanBg) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum >= high) {
          d[i] = 255;
          d[i + 1] = 255;
          d[i + 2] = 255;
        } else {
          const targetLum = lut[Math.min(255, Math.max(0, Math.round(lum)))];
          const factor = lum > 0.5 ? targetLum / lum : 0;
          d[i] = Math.min(255, Math.round(r * factor));
          d[i + 1] = Math.min(255, Math.round(g * factor));
          d[i + 2] = Math.min(255, Math.round(b * factor));
        }
      } else {
        d[i] = r;
        d[i + 1] = g;
        d[i + 2] = b;
      }
    } else {
      const lum = Math.min(255, Math.max(0, Math.round(0.299 * r + 0.587 * g + 0.114 * b)));
      const v = cleanBg ? lut[lum] : Math.round(Math.pow(lum / 255, gamma) * 255);
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
    }
    d[i + 3] = 255;
  }
}

/**
 * Multi-step downsampling preserves thin ink strokes better than single-pass scaling.
 */
function stepResize(sourceCanvas: HTMLCanvasElement, targetW: number, targetH: number): HTMLCanvasElement {
  let curCanvas = sourceCanvas;
  let curW = sourceCanvas.width;
  let curH = sourceCanvas.height;

  while (curW * 0.5 > targetW && curH * 0.5 > targetH) {
    const nextW = Math.max(targetW, Math.round(curW * 0.5));
    const nextH = Math.max(targetH, Math.round(curH * 0.5));
    const tmp = document.createElement('canvas');
    tmp.width = nextW;
    tmp.height = nextH;
    const tctx = tmp.getContext('2d');
    if (tctx) {
      tctx.fillStyle = '#ffffff';
      tctx.fillRect(0, 0, nextW, nextH);
      tctx.imageSmoothingEnabled = true;
      tctx.imageSmoothingQuality = 'high';
      tctx.drawImage(curCanvas, 0, 0, curW, curH, 0, 0, nextW, nextH);
    }
    curCanvas = tmp;
    curW = nextW;
    curH = nextH;
  }

  const out = document.createElement('canvas');
  out.width = targetW;
  out.height = targetH;
  const octx = out.getContext('2d');
  if (octx) {
    octx.fillStyle = '#ffffff';
    octx.fillRect(0, 0, targetW, targetH);
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(curCanvas, 0, 0, curW, curH, 0, 0, targetW, targetH);
  }
  return out;
}

function canvasToJpegBytes(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode JPEG image.'));
          return;
        }
        const buf = await blob.arrayBuffer();
        resolve(new Uint8Array(buf));
      },
      'image/jpeg',
      quality
    );
  });
}

/**
 * Patch or insert the JFIF APP0 density header to embed exact DPI metadata.
 */
function setJpegDpi(bytes: Uint8Array, dpi: number): Uint8Array {
  if (bytes.length < 20 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return bytes;
  }
  const d = Math.max(1, Math.min(65535, Math.round(dpi)));

  if (bytes[2] === 0xff && bytes[3] === 0xe0) {
    const isJfif =
      bytes[6] === 0x4a &&
      bytes[7] === 0x46 &&
      bytes[8] === 0x49 &&
      bytes[9] === 0x46 &&
      bytes[10] === 0x00;
    if (isJfif) {
      const copy = new Uint8Array(bytes);
      copy[13] = 1; // dots per inch
      copy[14] = (d >> 8) & 0xff;
      copy[15] = d & 0xff;
      copy[16] = (d >> 8) & 0xff;
      copy[17] = d & 0xff;
      return copy;
    }
  }

  const app0 = new Uint8Array([
    0xff, 0xe0, 0x00, 0x10,
    0x4a, 0x46, 0x49, 0x46, 0x00,
    0x01, 0x01, 0x01,
    (d >> 8) & 0xff, d & 0xff,
    (d >> 8) & 0xff, d & 0xff,
    0x00, 0x00,
  ]);
  const out = new Uint8Array(2 + app0.length + (bytes.length - 2));
  out.set(bytes.subarray(0, 2), 0);
  out.set(app0, 2);
  out.set(bytes.subarray(2), 2 + app0.length);
  return out;
}

/**
 * Pad JPEG with ISO/IEC 10918-1 COM (0xFFFE) comment segments to meet targetBytes
 * without altering any pixel data.
 */
function padJpegWithComment(bytes: Uint8Array, targetBytes: number): Uint8Array {
  const needed = targetBytes - bytes.length;
  if (needed <= 4) return bytes;

  let insertPos = 2;
  if (bytes[2] === 0xff && bytes[3] === 0xe0) {
    const segLen = (bytes[4] << 8) | bytes[5];
    insertPos = 4 + segLen;
  }

  const maxSegPayload = 65533;
  const segments: Uint8Array[] = [];
  let remaining = needed;

  while (remaining > 4) {
    const payloadLen = Math.min(remaining - 4, maxSegPayload);
    const totalLen = payloadLen + 2;
    const seg = new Uint8Array(payloadLen + 4);
    seg[0] = 0xff;
    seg[1] = 0xfe;
    seg[2] = (totalLen >> 8) & 0xff;
    seg[3] = totalLen & 0xff;
    seg.fill(0x20, 4);
    segments.push(seg);
    remaining -= seg.length;
  }

  const extraLen = segments.reduce((sum, s) => sum + s.length, 0);
  const out = new Uint8Array(bytes.length + extraLen);
  out.set(bytes.subarray(0, insertPos), 0);
  let cursor = insertPos;
  for (const seg of segments) {
    out.set(seg, cursor);
    cursor += seg.length;
  }
  out.set(bytes.subarray(insertPos), cursor);
  return out;
}

export async function processImage(
  img: HTMLImageElement,
  options: ProcessingOptions
): Promise<ProcessResult> {
  const targetW = Math.max(16, Math.round(options.width));
  const targetH = Math.max(16, Math.round(options.height));
  const minBytes = Math.round(options.minKB * 1024);
  const maxBytes = Math.round(options.maxKB * 1024);
  const desiredBytes = options.targetKB
    ? Math.round(Math.min(options.maxKB - 1, Math.max(options.minKB + 1, options.targetKB)) * 1024)
    : Math.round((minBytes + maxBytes) / 2);

  // 1. Render original onto white canvas
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = img.naturalWidth || img.width;
  srcCanvas.height = img.naturalHeight || img.height;
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!sctx) throw new Error('Canvas 2D context is unavailable in this browser.');
  sctx.fillStyle = '#ffffff';
  sctx.fillRect(0, 0, srcCanvas.width, srcCanvas.height);
  sctx.drawImage(img, 0, 0);

  // 2. Auto-crop ink bounds
  let cropBox: BoundingBox = {
    x: 0,
    y: 0,
    w: srcCanvas.width,
    h: srcCanvas.height,
    detected: false,
  };
  if (options.autoCrop) {
    const rawData = sctx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
    cropBox = findInkBounds(
      rawData.data,
      srcCanvas.width,
      srcCanvas.height,
      options.inkThreshold,
      options.edgeIgnorePct
    );
  }

  // 3. Crop + clean background + ink gamma
  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = cropBox.w;
  cropCanvas.height = cropBox.h;
  const cctx = cropCanvas.getContext('2d', { willReadFrequently: true });
  if (!cctx) throw new Error('Canvas 2D context is unavailable in this browser.');
  cctx.fillStyle = '#ffffff';
  cctx.fillRect(0, 0, cropBox.w, cropBox.h);
  cctx.drawImage(srcCanvas, cropBox.x, cropBox.y, cropBox.w, cropBox.h, 0, 0, cropBox.w, cropBox.h);

  if (options.cleanBg || !options.preserveColor || Math.abs(options.gamma - 1) > 0.01) {
    const cropImgData = cctx.getImageData(0, 0, cropBox.w, cropBox.h);
    applyLevelsAndGamma(cropImgData, {
      cleanBg: options.cleanBg,
      preserveColor: options.preserveColor,
      gamma: options.gamma,
      low: 55,
      high: 215,
    });
    cctx.putImageData(cropImgData, 0, 0);
  }

  // 4. Resize preserving aspect ratio inside padded target box
  const padX = Math.round(targetW * (options.paddingPct / 100));
  const padY = Math.round(targetH * (options.paddingPct / 100));
  const innerW = Math.max(8, targetW - padX * 2);
  const innerH = Math.max(8, targetH - padY * 2);

  const scale = Math.min(innerW / cropBox.w, innerH / cropBox.h);
  const drawW = Math.max(1, Math.round(cropBox.w * scale));
  const drawH = Math.max(1, Math.round(cropBox.h * scale));
  const resized = stepResize(cropCanvas, drawW, drawH);

  if (options.cleanBg) {
    const rctx = resized.getContext('2d', { willReadFrequently: true });
    if (rctx) {
      const rdata = rctx.getImageData(0, 0, drawW, drawH);
      applyLevelsAndGamma(rdata, {
        cleanBg: true,
        preserveColor: options.preserveColor,
        gamma: Math.max(1.0, Math.min(1.45, options.gamma * 0.88)),
        low: 10,
        high: 242,
      });
      rctx.putImageData(rdata, 0, 0);
    }
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetW;
  outCanvas.height = targetH;
  const octx = outCanvas.getContext('2d');
  if (!octx) throw new Error('Canvas 2D context is unavailable in this browser.');
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, targetW, targetH);
  const pasteX = Math.floor((targetW - drawW) / 2);
  const pasteY = Math.floor((targetH - drawH) / 2);
  octx.drawImage(resized, pasteX, pasteY);

  // 5. Encode JPEG, patch DPI header, fit inside [minKB, maxKB]
  let chosenQuality = 1.0;
  let jpegBytes = setJpegDpi(await canvasToJpegBytes(outCanvas, 1.0), options.dpi);
  const naturalBytes = jpegBytes.length;
  let usedPadding = false;

  if (maxBytes > 0 && jpegBytes.length > maxBytes) {
    let lo = 0.35;
    let hi = 0.99;
    let bestBytes = jpegBytes;
    let bestQ = 0.35;
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2;
      const attempt = setJpegDpi(await canvasToJpegBytes(outCanvas, mid), options.dpi);
      if (attempt.length <= maxBytes) {
        bestBytes = attempt;
        bestQ = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    jpegBytes = bestBytes;
    chosenQuality = bestQ;
  }

  if (minBytes > 0 && jpegBytes.length < minBytes) {
    const padTarget = Math.min(
      maxBytes > 0 ? maxBytes - 256 : desiredBytes,
      Math.max(minBytes + 512, desiredBytes)
    );
    jpegBytes = padJpegWithComment(jpegBytes, padTarget);
    usedPadding = true;
  }

  const blob = new Blob([new Uint8Array(jpegBytes)], { type: 'image/jpeg' });
  const sizeBytes = blob.size;

  return {
    blob,
    bytes: jpegBytes,
    width: targetW,
    height: targetH,
    dpi: options.dpi,
    sizeBytes,
    sizeKB: sizeBytes / 1024,
    sizeKBDecimal: sizeBytes / 1000,
    naturalBytes,
    naturalKB: naturalBytes / 1024,
    quality: Math.round(chosenQuality * 100),
    usedPadding,
    cropBox,
    sourceSize: { w: srcCanvas.width, h: srcCanvas.height },
    checks: {
      dimensions: true,
      fileSize:
        (minBytes === 0 || sizeBytes >= minBytes) && (maxBytes === 0 || sizeBytes <= maxBytes),
      minOk: minBytes === 0 || sizeBytes >= minBytes,
      maxOk: maxBytes === 0 || sizeBytes <= maxBytes,
      format: true,
      dpi: true,
    },
  };
}
