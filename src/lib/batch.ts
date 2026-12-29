import { checkDigit } from './symbols.ts';
import { webUrl } from './payload.ts';

export function parseCsv(input: string) {
  const rows: string[][] = [];
  let record: string[] = [];
  let value = '';
  let quoted = false;
  let closed = false;
  const source = input.replace(/^\uFEFF/, '').replace(/\r\n|\r/g, '\n');
  for (let index = 0; index < source.length; index++) {
    const char = source[index];
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') { value += '"'; index++; }
      else if (char === '"') { quoted = false; closed = true; }
      else value += char;
    } else if (char === ',' || char === '\n') {
      record.push(value);
      value = '';
      closed = false;
      if (char === '\n') { rows.push(record); record = []; }
    } else if (closed) throw new Error('Unexpected text after a quoted CSV field.');
    else if (char === '"' && !value) quoted = true;
    else if (char === '"') throw new Error('CSV quotes must begin at the start of a field.');
    else value += char;
  }
  if (quoted) throw new Error('A CSV field has an unclosed quote.');
  if (value || record.length || closed) rows.push([...record, value]);
  return rows;
}

export function importRows(name: string, input: string) {
  if (name.endsWith('.csv')) return parseCsv(input);
  if (name.endsWith('.json')) {
    const data: unknown = JSON.parse(input);
    if (!Array.isArray(data)) throw new Error('Use a JSON array of values, rows or records.');
    if (data.every(item => item && typeof item === 'object' && !Array.isArray(item))) {
      const keys = [...new Set(data.flatMap(item => Object.keys(item)))];
      if (keys.length > 100) throw new Error('Use up to 100 columns.');
      return [keys, ...data.map(item => keys.map(key => item[key] == null ? '' : typeof item[key] === 'object' ? JSON.stringify(item[key]) : String(item[key])))];
    }
    if (data.some(item => item && typeof item === 'object' && !Array.isArray(item))) throw new Error('Use consistent JSON rows.');
    return data.map(item => Array.isArray(item) ? item.map(String) : [String(item)]);
  }
  return input.replace(/^\uFEFF/, '').split(/\r?\n/).map(value => [value]);
}

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function makeIdentifiers(mode: string, count: number, start: number, length: number, prefix: string, suffix: string) {
  if (!Number.isInteger(count) || count < 1 || count > 1000 || !Number.isSafeInteger(start) || start < 0 || start > Number.MAX_SAFE_INTEGER - count || !Number.isInteger(length) || length < 3 || length > 64) {
    throw new Error('Use 1–1,000 codes, a valid start number and a length of 3–64.');
  }
  const seen = new Set<string>();
  for (let index = 0; seen.size < count && index < count * 10; index++) {
    let body: string;
    if (mode === 'uuid') body = crypto.randomUUID();
    else if (mode === 'sequence') body = String(start + index).padStart(length, '0');
    else body = Array.from(crypto.getRandomValues(new Uint8Array(length)), value => alphabet[value & 31]).join('');
    seen.add(prefix + body + suffix);
  }
  if (seen.size !== count) throw new Error('Try a longer code to avoid collisions.');
  return [...seen];
}

export function utmLink(source: string, params: Record<string, string>) {
  const url = webUrl(source);
  for (const [key, value] of Object.entries(params)) if (value.trim()) url.searchParams.set('utm_' + key, value.trim());
  return url.href;
}

export function validateGtin(value: string) {
  if (!/^\d+$/.test(value) || ![8, 12, 13, 14].includes(value.length)) throw new Error('Enter a complete GTIN-8, GTIN-12, GTIN-13 or GTIN-14.');
  return value.at(-1) === checkDigit(value.slice(0, -1));
}
