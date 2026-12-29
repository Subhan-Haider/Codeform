import type { SymbolImage } from './symbols.ts';
export const svgUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
export function download(data: Blob | string, name: string, type = 'text/plain') {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
export async function raster(image: SymbolImage, maxSide: number, white = false) {
  const media = new Image();
  const url = URL.createObjectURL(new Blob([image.svg], { type: 'image/svg+xml' }));
  try {
    media.src = url;
    await media.decode();
    const canvas = document.createElement('canvas');
    const scale = maxSide / Math.max(image.width, image.height);
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas rendering is unavailable.');
    if (white) { context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height); }
    context.imageSmoothingEnabled = false;
    context.drawImage(media, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally { URL.revokeObjectURL(url); }
}
export async function exportSymbol(image: SymbolImage, format: string, size: number, name: string) {
  if (format === 'svg') { download(image.svg, name + '.svg', 'image/svg+xml'); return; }
  const mime = format === 'jpg' ? 'image/jpeg' : 'image/' + format;
  const canvas = await raster(image, size, format === 'jpg');
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, mime, 0.95));
  if (!blob || blob.type !== mime) throw new Error('This browser does not support that export format.');
  download(blob, name + '.' + format);
}
export const rasterImageAccept = '.png,.jpg,.jpeg,.webp,.gif,.bmp,.avif,image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif';

async function encodeImage(canvas: HTMLCanvasElement, type: string, quality?: number) {
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, quality));
  return blob?.type === type ? blob : null;
}

async function optimizeImage(preview: HTMLImageElement, type: string, limit: number) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas rendering is unavailable.');
  const originalWidth = preview.naturalWidth;
  const originalHeight = preview.naturalHeight;
  let side = Math.min(2400, Math.max(originalWidth, originalHeight));

  while (side >= 1) {
    const scale = side / Math.max(originalWidth, originalHeight);
    canvas.width = Math.max(1, Math.round(originalWidth * scale));
    canvas.height = Math.max(1, Math.round(originalHeight * scale));
    context.imageSmoothingQuality = 'high';
    context.drawImage(preview, 0, 0, canvas.width, canvas.height);

    // PNG preserves transparency and crisp artwork. WebP gives photos and
    // detailed transparent logos a more compact representation.
    const preferred = type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
    if (preferred === 'image/png') {
      const lossless = await encodeImage(canvas, 'image/png');
      if (lossless && lossless.size < limit) return lossless;
    }
    const compressedType = preferred === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
    for (const quality of [0.92, 0.78, 0.62]) {
      const compressed = await encodeImage(canvas, compressedType, quality);
      if (compressed && compressed.size < limit) return compressed;
    }
    if (side === 1) break;
    side = Math.max(1, Math.floor(side * 0.75));
  }
  throw new Error('This image could not be optimized for use in Codeform.');
}

export async function rasterFile(file: File, limit = 800000) {
  const unsupported = 'Choose a valid PNG, JPG, WebP, GIF, BMP or AVIF image.';
  const header = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  const matches = (signature: number[], offset = 0) => signature.every((byte, index) => header[offset + index] === byte);
  const ascii = (value: string, offset = 0) => matches([...value].map(character => character.charCodeAt(0)), offset);
  const avif = (offset: number) => ascii('avif', offset) || ascii('avis', offset);
  let type: string;
  if (matches([137, 80, 78, 71, 13, 10, 26, 10])) type = 'image/png';
  else if (matches([255, 216, 255])) type = 'image/jpeg';
  else if (ascii('RIFF') && ascii('WEBP', 8)) type = 'image/webp';
  else if (ascii('GIF87a') || ascii('GIF89a')) type = 'image/gif';
  else if (ascii('BM')) type = 'image/bmp';
  else if (ascii('ftyp', 4) && (avif(8) || Array.from({ length: Math.max(0, Math.floor((header.length - 16) / 4)) }, (_, index) => 16 + index * 4).some(avif))) type = 'image/avif';
  else throw new Error(unsupported);

  let image = new Blob([file], { type });
  const url = URL.createObjectURL(image);
  try {
    const preview = new Image();
    preview.src = url;
    await preview.decode().catch(() => { throw new Error('This image could not be opened by your browser.'); });
    const compatible = ['image/png', 'image/jpeg', 'image/webp'].includes(type);
    if (!compatible || image.size >= limit || preview.naturalWidth * preview.naturalHeight > 24000000) {
      image = await optimizeImage(preview, type, limit);
    }
  } finally { URL.revokeObjectURL(url); }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the image.'));
    reader.readAsDataURL(image);
  });
}
export function csvRow(values: string[]) {
  return values.map(value => {
    const safe = /^[=+\-@\t\r]/.test(value) || /^[=+\-@]/.test(value.trimStart()) ? "'" + value : value;
    return '"' + safe.replace(/"/g, '""') + '"';
  }).join(',');
}
