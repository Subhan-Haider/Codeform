import { buildQr, clamp, defaultPayload, escapeXml } from './symbols.ts';
import { buildBarcode } from './barcode.ts';
import type { SymbolImage } from './symbols.ts';

export type Kind = 'Text' | 'Rectangle' | 'Ellipse' | 'QR code' | 'Barcode' | 'Image';
export type Element = { id: string; kind: Kind; x: number; y: number; w: number; h: number; rotation: number; color: string; value: string; size: number; locked?: boolean; hidden?: boolean; };
export type Design = { width: number; height: number; background: string; elements: Element[] };
export const kinds: Kind[] = ['Text', 'Rectangle', 'Ellipse', 'QR code', 'Barcode', 'Image'];
export const blankDesign: Design = { width: 560, height: 340, background: '#ffffff', elements: [] };
const defaults: Record<Kind, [number, number, string, string]> = {
  Text: [225, 43, '#191936', 'Your text'],
  Rectangle: [135, 80, '#e8e3ff', ''],
  Ellipse: [100, 100, '#e8e3ff', ''],
  'QR code': [110, 110, '#191936', defaultPayload],
  Barcode: [200, 80, '#191936', 'CODEFORM-001'],
  Image: [150, 110, '#191936', ''],
};
export function element(kind: Kind, settings: Partial<Element> = {}): Element {
  const [w, h, color, value] = defaults[kind];
  return { id: crypto.randomUUID(), kind, x: 24, y: 24, w, h, rotation: 0, color, value, size: 24, ...settings };
}
const safeColor = (value: unknown, fallback: string) => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value : fallback;
const validImage = (value: string) => /^data:image\/(png|jpeg|webp);base64,[a-z\d+/=]+$/i.test(value) && value.length <= 1100000;

export function readDesign(input: unknown): Design {
  const value = input as Partial<Design> | undefined;
  if (!value || !Array.isArray(value.elements)) return blankDesign;
  const elements = value.elements.slice(0, 80).flatMap(item => {
    if (!item || !kinds.includes(item.kind) || typeof item.value !== 'string') return [];
    return [element(item.kind, {
      value: item.kind === 'Image' ? validImage(item.value) ? item.value : '' : item.value.slice(0, 3500),
      x: clamp(Number(item.x), -3000, 3000), y: clamp(Number(item.y), -3000, 3000),
      w: clamp(Number(item.w), 8, 3000), h: clamp(Number(item.h), 8, 3000),
      rotation: clamp(Number(item.rotation), -360, 360), size: clamp(Number(item.size), 8, 240),
      locked: item.locked === true, hidden: item.hidden === true, color: safeColor(item.color, '#191936'),
    })];
  });
  return { elements, width: clamp(Number(value.width), 64, 2400), height: clamp(Number(value.height), 64, 2400), background: safeColor(value.background, '#ffffff') };
}

export const templates = [
  { name: 'Product label', category: 'Retail', tone: 'lavender', design: () => ({
    width: 480, height: 280, background: '#f0eaff', elements: [
      element('Rectangle', { x: 22, y: 22, w: 436, h: 236, color: '#ffffff' }),
      element('Text', { x: 44, y: 49, size: 33, value: 'Field Notes', w: 280 }),
      element('Text', { x: 44, y: 100, size: 16, value: 'Grid notebook · 64 pages', w: 295 }),
      element('Barcode', { x: 43, y: 164, w: 199, h: 63, value: 'FIELD-NOTES-01' }),
      element('Text', { x: 350, y: 176, size: 27, value: '$14', w: 70 }),
    ],
  }) },
  { name: 'Menu table card', category: 'Restaurants', tone: 'green', design: () => ({
    width: 350, height: 430, background: '#e4f5ed', elements: [
      element('Text', { x: 35, y: 39, size: 26, value: 'THE GARDEN CAFÉ', color: '#163d34', w: 280 }),
      element('QR code', { x: 79, y: 113, w: 192, h: 192, value: defaultPayload }),
      element('Text', { x: 88, y: 346, size: 26, value: 'Explore the menu', color: '#163d34', w: 230 }),
    ],
  }) },
  { name: 'Asset tag', category: 'Inventory', tone: 'blue', design: () => ({
    width: 470, height: 250, background: '#e5eeff', elements: [
      element('Text', { x: 29, y: 38, size: 31, value: 'EQUIPMENT TAG', color: '#173965', w: 315 }),
      element('Text', { x: 30, y: 91, size: 19, value: 'ASSET · CF-0001', color: '#173965', w: 280 }),
      element('QR code', { x: 290, y: 99, w: 122, h: 122, value: 'CF-0001' }),
    ],
  }) },
  { name: 'Business card', category: 'Business', tone: 'peach', design: () => ({
    width: 480, height: 260, background: '#fff1e4', elements: [
      element('Text', { x: 28, y: 50, size: 35, value: 'Alex Morgan', color: '#502a34', w: 285 }),
      element('Text', { x: 28, y: 106, size: 18, value: 'Creative Studio', color: '#502a34', w: 225 }),
      element('Text', { x: 28, y: 159, size: 15, value: 'hello@example.com', color: '#502a34', w: 260 }),
      element('QR code', { x: 336, y: 73, w: 120, h: 120 }),
    ],
  }) },
];

export function symbolFor(item: Element) {
  if (item.kind === 'QR code') return buildQr(item.value, { ink: item.color, paper: '#ffffff', transparent: false, dots: 'square', margin: 4, correction: 'M', version: 0, fill: 'solid', secondary: item.color, angle: 0, finder: '', frame: '', logo: '', logoSize: 18 });
  return buildBarcode('Code 128', item.value);
}

export function drawing(item: Element) {
  const color = safeColor(item.color, '#191936');
  if (item.kind === 'Text') {
    return '<text x="1" y="' + item.size + '" font-family="Arial,sans-serif" font-weight="700" font-size="' + item.size + '" fill="' + color + '">' +
      item.value.split('\n').slice(0, 30).map((line, index) => '<tspan x="1" dy="' + (index ? item.size * 1.2 : 0) + '">' + escapeXml(line) + '</tspan>').join('') + '</text>';
  }
  if (item.kind === 'Ellipse') return '<ellipse cx="' + item.w / 2 + '" cy="' + item.h / 2 + '" rx="' + item.w / 2 + '" ry="' + item.h / 2 + '" fill="' + color + '"/>';
  if (item.kind === 'Rectangle') return '<rect width="' + item.w + '" height="' + item.h + '" fill="' + color + '"/>';
  if (item.kind === 'Image') return validImage(item.value) ? '<image width="' + item.w + '" height="' + item.h + '" href="' + item.value + '"/>' : '';
  try {
    const art = symbolFor(item);
    const inner = art.svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    return '<svg width="' + item.w + '" height="' + item.h + '" viewBox="0 0 ' + art.width + ' ' + art.height + '">' + inner + '</svg>';
  } catch { return '<rect width="' + item.w + '" height="' + item.h + '" fill="#f3dadd"/><text x="5" y="16" fill="#8a2c3a" font-size="11">Invalid code</text>'; }
}

export function designImage(design: Design): SymbolImage {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + design.width + '" height="' + design.height + '" viewBox="0 0 ' + design.width + ' ' + design.height + '">' +
    '<rect width="100%" height="100%" fill="' + safeColor(design.background, '#ffffff') + '"/>' +
    design.elements.filter(item => !item.hidden).map(item => '<g transform="translate(' + item.x + ' ' + item.y + ') rotate(' + item.rotation + ' ' + item.w / 2 + ' ' + item.h / 2 + ')">' + drawing(item) + '</g>').join('') + '</svg>';
  return { svg, width: design.width, height: design.height, payload: '' };
}
