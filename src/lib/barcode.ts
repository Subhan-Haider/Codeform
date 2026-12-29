import { toSVG } from 'bwip-js/generic';
import { checkDigit, clamp, defaultBarcode, findBarcode, symbolColor } from './symbols.ts';
import type { SymbolImage } from './symbols.ts';

const gtinLengths: Record<string, number> = { ean13: 13, ean8: 8, upca: 12, itf14: 14 };
const subsets: Partial<Record<string, (value: string) => boolean>> = {
  'Code 128 A': value => [...value].every(character => character.charCodeAt(0) <= 95),
  'Code 128 B': value => /^[\x20-\x7f]+$/.test(value),
  'Code 128 C': value => /^(\d{2})+$/.test(value),
};
function rawCode128(payload: string, subset: string) {
  const start = subset === 'A' ? 103 : subset === 'B' ? 104 : 105;
  const digits = subset === 'C' ? (payload.match(/../g) ?? []).map(Number) : Array.from(payload, character => {
    const code = character.charCodeAt(0);
    return code < 32 ? code + 64 : code - 32;
  });
  return [start, ...digits].map(codeword => '^' + String(codeword).padStart(3, '0')).join('');
}

export function buildBarcode(label: string, input: string, options = defaultBarcode): SymbolImage {
  const format = findBarcode(label);
  if (!format) throw new Error('Choose a supported barcode format.');
  const [bcid] = format;
  let payload = bcid === 'code128' ? input : input.trim();
  if (!payload || payload.length > 2048) throw new Error('Enter between 1 and 2,048 characters.');
  const gtinLength = gtinLengths[bcid];
  if (gtinLength) {
    if (!/^\d+$/.test(payload) || ![gtinLength - 1, gtinLength].includes(payload.length)) {
      throw new Error('Enter ' + (gtinLength - 1) + ' digits, with an optional check digit.');
    }
    const body = payload.slice(0, gtinLength - 1);
    const digit = checkDigit(body);
    if (payload.length === gtinLength && !payload.endsWith(digit)) throw new Error('Invalid check digit. Expected ' + digit + '.');
    payload = body + digit;
  }
  const subset = subsets[label];
  if (subset && !subset(payload)) throw new Error('This Code 128 subset cannot represent the entered data.');
  const code128Text = subset ? rawCode128(payload, label.at(-1)!) : payload;
  const svg = toSVG({
    bcid, text: code128Text, ...(subset ? { raw: true, alttext: Array.from(payload, char => char < ' ' || char.charCodeAt(0) === 127 ? ' ' : char).join('') } : {}), scale: clamp(options.scale, 1, 5),
    height: clamp(options.height, 5, 80), padding: clamp(options.margin, 0, 80),
    includetext: options.text, textxalign: 'center',
    barcolor: symbolColor(options.ink).slice(1), textcolor: symbolColor(options.ink).slice(1),
    ...(options.transparent ? {} : { backgroundcolor: symbolColor(options.paper).slice(1) }),
    rotate: ['N', 'R', 'L', 'I'].includes(options.rotate) ? options.rotate : 'N',
  });
  const box = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  if (!box) throw new Error('The encoder did not return SVG dimensions.');
  return { svg, width: Number(box[1]), height: Number(box[2]), payload };
}
