/**
 * DocSpec Client-Side Image Processing Engine
 * -------------------------------------------
 * Runs 100% locally in the browser. Zero uploads, zero external dependencies.
 *
 * Capabilities:
 *  - Edge-artifact-safe ink bounding box detection & auto-crop
 *  - Pure-white paper background cleanup with smooth anti-aliased strokes
 *  - High-quality multi-step Lanczos-like downsampling (canvas bilinear stepping)
 *  - Binary JPEG JFIF APP0 DPI metadata patching (e.g., 200 DPI)
 *  - Smart quality selection to stay inside [minKB, maxKB]
 *  - Clean ISO/IEC 10918-1 JPEG COM (0xFFFE) padding when max quality < minKB
 *  - Zero-dependency ZIP file creation (CRC32 + store)
 */

/**
 * Load an image File/Blob into an HTMLImageElement.
 */
export function loadImage(fileOrBlob) {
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
function findInkBounds(data, width, height, threshold, edgeIgnorePct) {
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
      const a = data[idx + 3];
      if (a < 32) continue; // transparent background
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum < threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // Fallback to full image if nothing crossed threshold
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
    detected: true
  };
}

/**
 * Apply background cleanup and ink darkening directly on ImageData.
 */
function applyLevelsAndGamma(imageData, { cleanBg, preserveColor, gamma, low = 55, high = 215 }) {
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
    // Flatten alpha onto pure white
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
 * High-quality multi-step resize to prevent aliasing when shrinking large photos
 * down to small signature boxes (like 140×60 or 400×200).
 */
function stepResize(sourceCanvas, targetW, targetH) {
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
    tctx.fillStyle = '#ffffff';
    tctx.fillRect(0, 0, nextW, nextH);
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = 'high';
    tctx.drawImage(curCanvas, 0, 0, curW, curH, 0, 0, nextW, nextH);
    curCanvas = tmp;
    curW = nextW;
    curH = nextH;
  }

  const out = document.createElement('canvas');
  out.width = targetW;
  out.height = targetH;
  const octx = out.getContext('2d');
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, targetW, targetH);
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(curCanvas, 0, 0, curW, curH, 0, 0, targetW, targetH);
  return out;
}

/**
 * Encode canvas to JPEG Uint8Array at a given quality (0..1).
 */
function canvasToJpegBytes(canvas, quality) {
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
 * Patch the JFIF APP0 density header in a JPEG binary to embed exact DPI metadata.
 */
function setJpegDpi(bytes, dpi) {
  if (bytes.length < 20 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return bytes;
  }
  const d = Math.max(1, Math.min(65535, Math.round(dpi)));
  // Check for existing JFIF APP0 marker
  if (bytes[2] === 0xff && bytes[3] === 0xe0) {
    const isJfif =
      bytes[6] === 0x4a && // 'J'
      bytes[7] === 0x46 && // 'F'
      bytes[8] === 0x49 && // 'I'
      bytes[9] === 0x46 && // 'F'
      bytes[10] === 0x00;
    if (isJfif) {
      const copy = new Uint8Array(bytes);
      copy[13] = 1; // units: dots per inch
      copy[14] = (d >> 8) & 0xff;
      copy[15] = d & 0xff;
      copy[16] = (d >> 8) & 0xff;
      copy[17] = d & 0xff;
      return copy;
    }
  }

  // Otherwise insert a minimal JFIF APP0 segment right after SOI
  const app0 = new Uint8Array([
    0xff, 0xe0, 0x00, 0x10,
    0x4a, 0x46, 0x49, 0x46, 0x00,
    0x01, 0x01, 0x01,
    (d >> 8) & 0xff, d & 0xff,
    (d >> 8) & 0xff, d & 0xff,
    0x00, 0x00
  ]);
  const out = new Uint8Array(2 + app0.length + (bytes.length - 2));
  out.set(bytes.subarray(0, 2), 0);
  out.set(app0, 2);
  out.set(bytes.subarray(2), 2 + app0.length);
  return out;
}

/**
 * Pad a JPEG with a standard ISO/IEC 10918-1 COM (0xFFFE) comment segment
 * so its file size meets `targetBytes` without altering any pixel data.
 */
function padJpegWithComment(bytes, targetBytes) {
  const needed = targetBytes - bytes.length;
  if (needed <= 4) return bytes;

  // Insert after SOI + APP0 (if present)
  let insertPos = 2;
  if (bytes[2] === 0xff && bytes[3] === 0xe0) {
    const segLen = (bytes[4] << 8) | bytes[5];
    insertPos = 4 + segLen;
  }

  const maxSegPayload = 65533;
  const segments = [];
  let remaining = needed;

  while (remaining > 4) {
    const payloadLen = Math.min(remaining - 4, maxSegPayload);
    const totalLen = payloadLen + 2; // includes the 2-byte length field
    const seg = new Uint8Array(payloadLen + 4);
    seg[0] = 0xff;
    seg[1] = 0xfe; // COM marker
    seg[2] = (totalLen >> 8) & 0xff;
    seg[3] = totalLen & 0xff;
    seg.fill(0x20, 4); // ASCII spaces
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

/**
 * Full pipeline: take loaded HTMLImageElement + options object -> processed Blob + metadata.
 */
export async function processImage(img, options) {
  const {
    width,
    height,
    dpi = 200,
    minKB = 10,
    maxKB = 20,
    targetKB,
    preserveColor = false,
    autoCrop = true,
    cleanBg = true,
    paddingPct = 5,
    inkThreshold = 180,
    edgeIgnorePct = 1.5,
    gamma = 1.4
  } = options;

  const targetW = Math.max(16, Math.round(width));
  const targetH = Math.max(16, Math.round(height));
  const minBytes = Math.round(minKB * 1024);
  const maxBytes = Math.round(maxKB * 1024);
  const desiredBytes = targetKB
    ? Math.round(Math.min(maxKB - 1, Math.max(minKB + 1, targetKB)) * 1024)
    : Math.round((minBytes + maxBytes) / 2);

  // Step 1: Draw original onto working canvas (white backdrop)
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = img.naturalWidth || img.width;
  srcCanvas.height = img.naturalHeight || img.height;
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  sctx.fillStyle = '#ffffff';
  sctx.fillRect(0, 0, srcCanvas.width, srcCanvas.height);
  sctx.drawImage(img, 0, 0);

  // Step 2: Detect ink bounding box if autoCrop is enabled
  let cropBox = { x: 0, y: 0, w: srcCanvas.width, h: srcCanvas.height, detected: false };
  if (autoCrop) {
    const rawData = sctx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
    cropBox = findInkBounds(rawData.data, srcCanvas.width, srcCanvas.height, inkThreshold, edgeIgnorePct);
  }

  // Step 3: Crop and clean background + darken ink
  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = cropBox.w;
  cropCanvas.height = cropBox.h;
  const cctx = cropCanvas.getContext('2d', { willReadFrequently: true });
  cctx.fillStyle = '#ffffff';
  cctx.fillRect(0, 0, cropBox.w, cropBox.h);
  cctx.drawImage(srcCanvas, cropBox.x, cropBox.y, cropBox.w, cropBox.h, 0, 0, cropBox.w, cropBox.h);

  if (cleanBg || !preserveColor || Math.abs(gamma - 1) > 0.01) {
    const cropImgData = cctx.getImageData(0, 0, cropBox.w, cropBox.h);
    applyLevelsAndGamma(cropImgData, { cleanBg, preserveColor, gamma, low: 55, high: 215 });
    cctx.putImageData(cropImgData, 0, 0);
  }

  // Step 4: Fit inside target canvas preserving aspect ratio with padding
  const padX = Math.round(targetW * (paddingPct / 100));
  const padY = Math.round(targetH * (paddingPct / 100));
  const innerW = Math.max(8, targetW - padX * 2);
  const innerH = Math.max(8, targetH - padY * 2);

  const scale = Math.min(innerW / cropBox.w, innerH / cropBox.h);
  const drawW = Math.max(1, Math.round(cropBox.w * scale));
  const drawH = Math.max(1, Math.round(cropBox.h * scale));
  const resized = stepResize(cropCanvas, drawW, drawH);

  // Subtle post-resize ink boost so tiny signatures stay dark and legible
  if (cleanBg) {
    const rctx = resized.getContext('2d', { willReadFrequently: true });
    const rdata = rctx.getImageData(0, 0, drawW, drawH);
    applyLevelsAndGamma(rdata, {
      cleanBg: true,
      preserveColor,
      gamma: Math.max(1.0, Math.min(1.45, gamma * 0.88)),
      low: 10,
      high: 242
    });
    rctx.putImageData(rdata, 0, 0);
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetW;
  outCanvas.height = targetH;
  const octx = outCanvas.getContext('2d');
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, targetW, targetH);
  const pasteX = Math.floor((targetW - drawW) / 2);
  const pasteY = Math.floor((targetH - drawH) / 2);
  octx.drawImage(resized, pasteX, pasteY);

  // Step 5: Encode JPEG with smart quality selection & DPI header
  let chosenQuality = 1.0;
  let jpegBytes = setJpegDpi(await canvasToJpegBytes(outCanvas, 1.0), dpi);
  const naturalBytes = jpegBytes.length;
  let usedPadding = false;

  if (jpegBytes.length > maxBytes) {
    // Binary search quality between 0.35 and 0.99 to find highest quality <= maxBytes
    let lo = 0.35;
    let hi = 0.99;
    let bestBytes = jpegBytes;
    let bestQ = 0.35;
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2;
      const attempt = setJpegDpi(await canvasToJpegBytes(outCanvas, mid), dpi);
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

  // Pad cleanly with COM marker if under minimum KB requirement
  if (minBytes > 0 && jpegBytes.length < minBytes) {
    const padTarget = Math.min(maxBytes - 256, Math.max(minBytes + 512, desiredBytes));
    jpegBytes = padJpegWithComment(jpegBytes, padTarget);
    usedPadding = true;
  }

  const blob = new Blob([jpegBytes], { type: 'image/jpeg' });
  const sizeBytes = blob.size;

  return {
    blob,
    bytes: jpegBytes,
    width: targetW,
    height: targetH,
    dpi,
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
      fileSize: (minBytes === 0 || sizeBytes >= minBytes) && (maxBytes === 0 || sizeBytes <= maxBytes),
      minOk: minBytes === 0 || sizeBytes >= minBytes,
      maxOk: maxBytes === 0 || sizeBytes <= maxBytes,
      format: true,
      dpi: true
    }
  };
}

/**
 * Minimal zero-dependency ZIP archive creator (single or multiple files, STORE method).
 */
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function createZipBlob(files) {
  // files: Array<{ name: string, bytes: Uint8Array }>
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const data = file.bytes;
    const crc = crc32(data);

    // Local file header (30 bytes + name)
    const lh = new Uint8Array(30 + nameBytes.length);
    const lhv = new DataView(lh.buffer);
    lhv.setUint32(0, 0x04034b50, true);
    lhv.setUint16(4, 20, true); // version needed
    lhv.setUint16(6, 0, true); // flags
    lhv.setUint16(8, 0, true); // compression: STORE
    lhv.setUint16(10, 0, true); // mod time
    lhv.setUint16(12, 0, true); // mod date
    lhv.setUint32(14, crc, true);
    lhv.setUint32(18, data.length, true);
    lhv.setUint32(22, data.length, true);
    lhv.setUint16(26, nameBytes.length, true);
    lhv.setUint16(28, 0, true); // extra length
    lh.set(nameBytes, 30);

    localParts.push(lh, data);

    // Central directory header (46 bytes + name)
    const cd = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(cd.buffer);
    cdv.setUint32(0, 0x02014b50, true);
    cdv.setUint16(4, 20, true);
    cdv.setUint16(6, 20, true);
    cdv.setUint16(8, 0, true);
    cdv.setUint16(10, 0, true);
    cdv.setUint16(12, 0, true);
    cdv.setUint16(14, 0, true);
    cdv.setUint32(16, crc, true);
    cdv.setUint32(20, data.length, true);
    cdv.setUint32(24, data.length, true);
    cdv.setUint16(28, nameBytes.length, true);
    cdv.setUint16(30, 0, true);
    cdv.setUint16(32, 0, true);
    cdv.setUint16(34, 0, true);
    cdv.setUint16(36, 0, true);
    cdv.setUint32(38, 0, true);
    cdv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);

    centralParts.push(cd);
    offset += lh.length + data.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const eocdv = new DataView(eocd.buffer);
  eocdv.setUint32(0, 0x06054b50, true);
  eocdv.setUint16(4, 0, true);
  eocdv.setUint16(6, 0, true);
  eocdv.setUint16(8, files.length, true);
  eocdv.setUint16(10, files.length, true);
  eocdv.setUint32(12, centralSize, true);
  eocdv.setUint32(16, offset, true);
  eocdv.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, eocd], { type: 'application/zip' });
}

export function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
