import { BarcodeFormat, BinaryBitmap, HybridBinarizer, MultiFormatReader, RGBLuminanceSource } from '@zxing/library';
import { raster } from './files.ts';
import type { SymbolImage } from './symbols.ts';

export function readCanvas(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas is unavailable.');
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const gray = new Uint8ClampedArray(canvas.width * canvas.height);
  for (let index = 0; index < gray.length; index++) {
    const pixel = index * 4;
    const alpha = data[pixel + 3] / 255;
    gray[index] = (data[pixel] * 0.299 + data[pixel + 1] * 0.587 + data[pixel + 2] * 0.114) * alpha + 255 * (1 - alpha);
  }
  const source = new RGBLuminanceSource(gray, canvas.width, canvas.height);
  const result = new MultiFormatReader().decodeWithState(new BinaryBitmap(new HybridBinarizer(source)));
  return { value: result.getText(), format: BarcodeFormat[result.getBarcodeFormat()] };
}

export async function verifySymbol(image: SymbolImage, size: number) {
  try {
    const canvas = await raster(image, Math.min(size, 1600), true);
    const result = readCanvas(canvas);
    return result.value === image.payload || (result.format === 'UPC_A' && '0' + result.value === image.payload);
  } catch { return false; }
}
