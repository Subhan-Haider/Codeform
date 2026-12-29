import QRCode from 'qrcode';


export type Appearance = {
  ink: string; paper: string; transparent: boolean; dots: 'square' | 'rounded' | 'circle';
  margin: number; correction: 'L' | 'M' | 'Q' | 'H'; version: number;
  fill: 'solid' | 'linear' | 'radial'; secondary: string; angle: number;
  finder: string; frame: string; logo: string; logoSize: number;
  logoTextEnabled: boolean; logoText: string; logoColor: string; logoBackground: string; logoShape: 'rounded' | 'square' | 'circle';
};
export type BarcodeOptions = {
  ink: string; paper: string; transparent: boolean; height: number; scale: number;
  margin: number; text: boolean; rotate: 'N' | 'R' | 'L' | 'I';
};
export type SymbolImage = { svg: string; width: number; height: number; payload: string };
export const defaultAppearance: Appearance = {
  ink: '#191936', paper: '#ffffff', transparent: false, dots: 'square', margin: 4, correction: 'M',
  version: 0, fill: 'solid', secondary: '#5546ea', angle: 45, finder: '', frame: '', logo: '', logoSize: 18, logoTextEnabled: false, logoText: '', logoColor: '#ffffff', logoBackground: '#191936', logoShape: 'rounded',
};
export const defaultBarcode: BarcodeOptions = {
  ink: '#191936', paper: '#ffffff', transparent: false, height: 20, scale: 2, margin: 12, text: true, rotate: 'N',
};
export const defaultPayload = 'https://example.com';

export const barcodeFormats = [
  ['code128', 'Code 128', 'CODEFORM-001'], ['code128', 'Code 128 A', 'CODEFORM'], ['code128', 'Code 128 B', 'Codeform'], ['code128', 'Code 128 C', '123456'],
  ['ean13','EAN-13','590123412345'], ['ean8','EAN-8','9638507'], ['upca','UPC-A','03600029145'], ['upce','UPC-E','0123456'],
  ['ean2','EAN-2','12'], ['ean5','EAN-5','12345'], ['code39','Code 39','CODEFORM-01'], ['code39ext','Extended Code 39','Codeform'],
  ['code93','Code 93','CODEFORM'], ['code93ext','Extended Code 93','Codeform'], ['code11','Code 11','12345'],
  ['rationalizedCodabar','Codabar','A12345B'], ['interleaved2of5','Interleaved 2 of 5','123456'], ['itf14','ITF-14','1001234500001'],
  ['code2of5','Standard 2 of 5','12345'], ['msi','MSI','12345'], ['plessey','Plessey','123ABC'],
  ['isbn','ISBN','978-0-14-300723'], ['issn','ISSN','0317-8471'], ['ismn','ISMN','979-0-060-11561'],
  ['gs1-128','GS1-128','(01)09506000134352'], ['databaromni','GS1 DataBar Omnidirectional','(01)09506000134352'],
  ['databarstacked','GS1 DataBar Stacked','(01)09506000134352'], ['databarexpanded','GS1 DataBar Expanded','(01)09506000134352(10)ABC123'],
  ['gs1datamatrix','GS1 DataMatrix','(01)09506000134352'], ['datamatrix','Data Matrix','CODEFORM-001'], ['pdf417','PDF417','CODEFORM-001'],
  ['micropdf417','MicroPDF417','CODEFORM-001'], ['azteccode','Aztec Code','CODEFORM-001'], ['microqrcode','Micro QR','123456'],
  ['maxicode','MaxiCode','CODEFORM-001'], ['dotcode','DotCode','CODEFORM-001'], ['postnet','POSTNET','12345'], ['planet','PLANET','12345678901'],
  ['onecode','Intelligent Mail','01234567094987654321'], ['pharmacode','Pharmacode','12345'],
] as const;
export const findBarcode = (label: string) => barcodeFormats.find(entry => entry[1] === label);
export const escapeXml = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);
export const symbolColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value) ? value : '#191936';
export const clamp = (value: number, min: number, max: number) => Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : min;
export function checkDigit(data: string) {
  if (!/^\d+$/.test(data)) throw new Error('Enter digits only.');
  const sum = [...data].reverse().reduce((total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 3 : 1), 0);
  return String((10 - sum % 10) % 10);
}

export function qrMatrix(payload: string, options = defaultAppearance) {
  if (!payload || new TextEncoder().encode(payload).length > 3500) throw new Error('Enter data within QR code capacity.');
  return QRCode.create(payload, {
    errorCorrectionLevel: options.correction,
    version: options.version ? Math.round(clamp(options.version, 1, 40)) : undefined,
  }).modules;
}

export function buildQr(payload: string, options = defaultAppearance): SymbolImage {
  const matrix = qrMatrix(payload, options);
  const margin = Math.round(clamp(options.margin, 0, 16));
  const size = matrix.size + margin * 2;
  const frame = options.frame.trim().slice(0, 30);
  const height = size + (frame ? 7 : 0);
  const ink = symbolColor(options.ink);
  const paper = symbolColor(options.paper);
  const secondary = symbolColor(options.secondary);
  const fill = options.fill === 'solid' ? ink : 'url(#qr-ink)';
  const gradient = options.fill === 'radial'
    ? '<radialGradient id="qr-ink"><stop stop-color="' + ink + '"/><stop offset="100%" stop-color="' + secondary + '"/></radialGradient>'
    : '<linearGradient id="qr-ink" gradientTransform="rotate(' + clamp(options.angle, 0, 360) + ' .5 .5)"><stop stop-color="' + ink + '"/><stop offset="100%" stop-color="' + secondary + '"/></linearGradient>';
  let modules = '';
  let finderModules = '';
  let squareModules = '';
  for (let y = 0; y < matrix.size; y++) {
    for (let x = 0; x < matrix.size; x++) {
      if (!matrix.get(y, x)) continue;
      const left = x + margin;
      const top = y + margin;
      const finder = (x < 7 && (y < 7 || y >= matrix.size - 7)) || (y < 7 && x >= matrix.size - 7);
      if (finder) finderModules += 'M' + left + ' ' + top + 'h1v1h-1z';
      else if (matrix.isReserved(y, x) || options.dots === 'square') squareModules += 'M' + left + ' ' + top + 'h1v1h-1z';
      else if (options.dots === 'circle') modules += '<circle cx="' + (left + 0.5) + '" cy="' + (top + 0.5) + '" r=".46"/>';
      else modules += '<rect x="' + left + '" y="' + top + '" width="1" height="1" rx=".26"/>';
    }
  }
  const background = options.transparent ? '' : '<rect width="' + size + '" height="' + height + '" fill="' + paper + '"/>';
  let logo = '';
  const uploadedLogo = /^data:image\/(png|jpeg|webp);base64,[a-z\d+/=]+$/i.test(options.logo) && options.logo.length <= 1100000;
  const monogram = options.logoTextEnabled ? Array.from(options.logoText).slice(0, 3).join('').trim() : '';
  if (uploadedLogo || monogram) {
    const width = matrix.size * clamp(options.logoSize, 8, 25) / 100;
    const position = (size - width) / 2;
    const backing = '<rect x="' + (position - 0.55) + '" y="' + (position - 0.55) + '" width="' + (width + 1.1) + '" height="' + (width + 1.1) + '" rx=".65" fill="' + paper + '"/>';
    if (uploadedLogo) {
      logo = backing + '<image x="' + position + '" y="' + position + '" width="' + width + '" height="' + width + '" href="' + options.logo + '"/>';
    } else {
      const radius = options.logoShape === 'circle' ? width / 2 : options.logoShape === 'square' ? 0 : width * .23;
      const fontSize = width * (monogram.length === 1 ? .62 : monogram.length === 2 ? .42 : .29);
      logo = backing + '<rect x="' + position + '" y="' + position + '" width="' + width + '" height="' + width + '" rx="' + radius + '" fill="' + symbolColor(options.logoBackground) + '"/>' +
        '<text x="' + size / 2 + '" y="' + (size / 2 + fontSize * .34) + '" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="' + fontSize + '" fill="' + symbolColor(options.logoColor) + '">' + escapeXml(monogram) + '</text>';
    }
  }
  const footer = frame ? '<rect y="' + size + '" width="' + size + '" height="7" fill="' + ink + '"/><text x="' + size / 2 + '" y="' + (size + 4.65) + '" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="' + Math.min(2.8, size / (frame.length * 0.66)) + '" fill="' + paper + '">' + escapeXml(frame) + '</text>' : '';
  return {
    svg: '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + height + '" viewBox="0 0 ' + size + ' ' + height + '">' +
      (options.fill === 'solid' ? '' : '<defs>' + gradient + '</defs>') + background +
      '<path shape-rendering="crispEdges" d="' + squareModules + '" fill="' + fill + '"/>' +
      '<path shape-rendering="crispEdges" d="' + finderModules + '" fill="' + (options.finder ? symbolColor(options.finder) : fill) + '"/>' +
      '<g fill="' + fill + '">' + modules + '</g>' + logo + footer + '</svg>', width: size, height, payload,
  };
}

export function contrastRatio(a: string, b: string) {
  const brightness = (hex: string) => symbolColor(hex).slice(1).match(/../g)!.map(color => {
    const channel = parseInt(color, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }).reduce((sum, component, i) => sum + component * [0.2126, 0.7152, 0.0722][i], 0);
  const values = [brightness(a), brightness(b)].sort((first, second) => second - first);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
