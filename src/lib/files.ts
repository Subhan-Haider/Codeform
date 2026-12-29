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
export async function rasterFile(file: File, limit = 800000) {
  const unsupported = 'Use a PNG, JPG or WebP image under ' + Math.round(limit / 1000) + ' KB.';
  if (file.size >= limit) throw new Error(unsupported);
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const matches = (signature: number[], offset = 0) => signature.every((byte, index) => header[offset + index] === byte);
  let type: string;
  if (matches([137, 80, 78, 71, 13, 10, 26, 10])) type = 'image/png';
  else if (matches([255, 216, 255])) type = 'image/jpeg';
  else if (matches([82, 73, 70, 70]) && matches([87, 69, 66, 80], 8)) type = 'image/webp';
  else throw new Error(unsupported);
  const image = new Blob([file], { type });
  const url = URL.createObjectURL(image);
  try {
    const preview = new Image();
    preview.src = url;
    await preview.decode().catch(() => { throw new Error('This image could not be opened.'); });
    if (preview.naturalWidth * preview.naturalHeight > 24000000) throw new Error('This image has too many pixels.');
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
