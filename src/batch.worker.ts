import JSZip from 'jszip';
import { buildQr } from './lib/symbols.ts';
import { buildBarcode } from './lib/barcode.ts';
import { csvRow } from './lib/files.ts';

export type BatchRequest = { values: string[]; type: 'qr' | 'barcode'; format: string; name: string };
export type BatchResponse = { type: 'progress'; completed: number } | { type: 'done'; file: Blob; count: number; issues: string[] } | { type: 'error'; message: string };

self.onmessage = async ({ data }: MessageEvent<BatchRequest>) => {
  const report = (result: BatchResponse) => self.postMessage(result);
  try {
    const zip = new JSZip();
    const seen = new Set<string>();
    const issues: string[] = [];
    const manifest = [csvRow(['Row', 'Value', 'File', 'Status'])];
    let count = 0;
    const stem = data.name.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 50) || 'code';
    for (const [index, value] of data.values.slice(0, 1000).entries()) {
      let filename = '';
      let status = 'OK';
      try {
        if (seen.has(value)) throw new Error('Duplicate value');
        const image = data.type === 'qr' ? buildQr(value) : buildBarcode(data.format, value);
        filename = stem + '-' + String(index + 1).padStart(4, '0') + '.svg';
        zip.file(filename, image.svg);
        seen.add(value);
        count++;
      } catch (error) {
        status = error instanceof Error ? error.message : String(error);
        issues.push('Row ' + (index + 1) + ' · ' + status);
      }
      manifest.push(csvRow([String(index + 1), value, filename, status]));
      if (index % 10 === 0) report({ type: 'progress', completed: index + 1 });
    }
    zip.file('manifest.csv', manifest.join('\r\n'));
    const file = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    report({ type: 'done', file, count, issues });
  } catch (error) {
    report({ type: 'error', message: error instanceof Error ? error.message : String(error) });
  }
};
