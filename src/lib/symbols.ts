import QRCode from 'qrcode';
import {
  siWhatsapp, siInstagram, siFacebook, siYoutube, siTiktok, siTelegram, siDiscord, siX,
  siThreads, siReddit, siSnapchat, siPinterest, siTwitch, siBluesky, siSignal, siMastodon,
} from 'simple-icons';

export const socialLogoIcons = [
  siWhatsapp, siInstagram, siFacebook, siYoutube, siTiktok, siTelegram, siDiscord, siX,
  siThreads, siReddit, siSnapchat, siPinterest, siTwitch, siBluesky, siSignal, siMastodon,
].map(icon => ({
  id: 'social-' + icon.slug,
  label: icon.title,
  path: icon.path,
  background: '#' + icon.hex,
}));

export const logoShapes = ['rounded', 'square', 'circle', 'diamond', 'hexagon', 'shield'] as const;
export type LogoShape = typeof logoShapes[number];

export const logoIcons = [
  { id: 'star', label: 'Star', path: 'M12 2 15 9l7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z' },
  { id: 'heart', label: 'Heart', path: 'M12 21 4 13C-1 7 6 1 12 7c6-6 13 0 8 6Z' },
  { id: 'bolt', label: 'Lightning', path: 'm13 2-9 12h7l-1 8 10-13h-7Z' },
  { id: 'check', label: 'Check', path: 'm3 12 5 5L21 4l2 3L8 22 1 15Z' },
  { id: 'mail', label: 'Email', path: 'M2 5h20v14H2Zm2 2v2l8 6 8-6V7l-8 6Z' },
  { id: 'wifi', label: 'Wi-Fi', path: 'M1 8a18 18 0 0 1 22 0l-2 3a14 14 0 0 0-18 0Zm5 5a10 10 0 0 1 12 0l-2 3a6 6 0 0 0-8 0Zm6 4a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5Z' },
  { id: 'pin', label: 'Location', path: 'M12 1a8 8 0 0 0-8 8c0 6 8 14 8 14s8-8 8-14a8 8 0 0 0-8-8Zm0 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z' },
  { id: 'play', label: 'Play', path: 'M6 2 22 12 6 22Z' },
  { id: 'camera', label: 'Camera', path: 'M3 6h5l2-3h4l2 3h5a2 2 0 0 1 2 2v12H1V8a2 2 0 0 1 2-2Zm9 3a5 5 0 1 0 0 10 5 5 0 1 0 0-10Z' },
  { id: 'shop', label: 'Shop', path: 'M4 8h16l2 14H2Zm4 0V6a4 4 0 1 1 8 0v2h-2V6a2 2 0 1 0-4 0v2Z' },
  { id: 'leaf', label: 'Leaf', path: 'M22 2C9 1 2 7 3 16l-2 5 2 1 3-5C15 21 23 13 22 2ZM6 16l9-8 1 1-9 9Z' },
  { id: 'spark', label: 'Sparkle', path: 'M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9Z' },
] as const;

export type Appearance = {
  ink: string; paper: string; transparent: boolean; dots: 'square' | 'rounded' | 'circle';
  margin: number; correction: 'L' | 'M' | 'Q' | 'H'; version: number;
  fill: 'solid' | 'linear' | 'radial'; secondary: string; angle: number;
  finder: string; frame: string; logo: string; logoSize: number;
  logoTextEnabled: boolean; logoText: string; logoColor: string; logoBackground: string; logoShape: LogoShape;
  logoIcon: string; logoTypeface: 'sans-serif' | 'serif' | 'monospace'; logoWeight: '400' | '600' | '700' | '900';
  logoImageShape: LogoShape | 'original'; logoImageFit: 'contain' | 'cover';
  logoPadding: number; logoBorder: number; logoBorderColor: string;
};
export type BarcodeOptions = {
  ink: string; paper: string; transparent: boolean; height: number; scale: number;
  margin: number; text: boolean; rotate: 'N' | 'R' | 'L' | 'I';
};
export type SymbolImage = { svg: string; width: number; height: number; payload: string };
export const defaultAppearance: Appearance = {
  ink: '#191936', paper: '#ffffff', transparent: false, dots: 'square', margin: 4, correction: 'M',
  version: 0, fill: 'solid', secondary: '#5546ea', angle: 45, finder: '', frame: '', logo: '', logoSize: 18, logoTextEnabled: false, logoText: '', logoColor: '#ffffff', logoBackground: '#191936', logoShape: 'rounded',
  logoIcon: '', logoTypeface: 'sans-serif', logoWeight: '700', logoImageShape: 'original', logoImageFit: 'contain',
  logoPadding: 0, logoBorder: 0, logoBorderColor: '#ffffff',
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

function logoSilhouette(shape: LogoShape | 'original', attributes: string) {
  if (shape === 'diamond') return '<path d="M50 2 98 50 50 98 2 50Z" ' + attributes + '/>';
  if (shape === 'hexagon') return '<path d="M25 5h50l25 45-25 45H25L0 50Z" ' + attributes + '/>';
  if (shape === 'shield') return '<path d="M50 2 95 16v33Q95 81 50 98 5 81 5 49V16Z" ' + attributes + '/>';
  const radius = shape === 'circle' ? 50 : shape === 'rounded' ? 23 : 0;
  return '<rect width="100" height="100" rx="' + radius + '" ' + attributes + '/>';
}

function qrLogo(options: Appearance, size: number, matrixSize: number, paper: string) {
  const uploaded = /^data:image\/(png|jpeg|webp);base64,[a-z\d+/=]+$/i.test(options.logo) && options.logo.length <= 1100000;
  const monogram = options.logoTextEnabled ? Array.from(options.logoText).slice(0, 3).join('').trim() : '';
  const icon = options.logoTextEnabled
    ? logoIcons.find(item => item.id === options.logoIcon) ?? socialLogoIcons.find(item => item.id === options.logoIcon)
    : undefined;
  if (!uploaded && !monogram && !icon) return '';

  const width = matrixSize * clamp(options.logoSize, 8, 25) / 100;
  const position = (size - width) / 2;
  const backing = '<rect x="' + (position - .55) + '" y="' + (position - .55) + '" width="' + (width + 1.1) + '" height="' + (width + 1.1) + '" rx=".65" fill="' + paper + '"/>';
  const shape = uploaded ? options.logoImageShape : options.logoShape;
  const padding = clamp(options.logoPadding, 0, 24);
  const contentSize = 100 - 2 * padding;
  const foreground = symbolColor(options.logoColor);
  const background = shape === 'original' ? paper : symbolColor(options.logoBackground);
  const border = clamp(options.logoBorder, 0, 8);
  const borderColor = symbolColor(options.logoBorderColor);
  const clipId = 'qr-logo-clip-' + (logoShapes.some(item => item === shape) ? shape : 'original');
  const silhouette = logoSilhouette(shape, 'fill="' + background + '"');
  const clip = '<defs><clipPath id="' + clipId + '">' + logoSilhouette(shape, '') + '</clipPath></defs>';
  const outline = border ? logoSilhouette(shape, 'fill="none" stroke="' + borderColor + '" stroke-width="' + border * 2 + '" stroke-linejoin="round"') : '';
  let artwork: string;
  if (uploaded) {
    const fit = options.logoImageFit === 'cover' ? 'slice' : 'meet';
    artwork = '<image x="' + padding + '" y="' + padding + '" width="' + contentSize + '" height="' + contentSize + '" preserveAspectRatio="xMidYMid ' + fit + '" href="' + options.logo + '"/>';
  } else if (icon) {
    const iconSize = contentSize * .62;
    artwork = '<svg x="' + (100 - iconSize) / 2 + '" y="' + (100 - iconSize) / 2 + '" width="' + iconSize + '" height="' + iconSize + '" viewBox="0 0 24 24"><path d="' + icon.path + '" fill="' + foreground + '" fill-rule="evenodd"/></svg>';
  } else {
    const fontSize = contentSize * (monogram.length === 1 ? .62 : monogram.length === 2 ? .42 : .29);
    const font = ['sans-serif', 'serif', 'monospace'].includes(options.logoTypeface) ? options.logoTypeface : 'sans-serif';
    const weight = ['400', '600', '700', '900'].includes(options.logoWeight) ? options.logoWeight : '700';
    artwork = '<text x="50" y="' + (50 + fontSize * .34) + '" text-anchor="middle" font-family="' + font + '" font-weight="' + weight + '" font-size="' + fontSize + '" fill="' + foreground + '">' + escapeXml(monogram) + '</text>';
  }
  return backing + '<svg x="' + position + '" y="' + position + '" width="' + width + '" height="' + width + '" viewBox="0 0 100 100">' +
    clip + silhouette + '<g clip-path="url(#' + clipId + ')">' + artwork + outline + '</g></svg>';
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
  const logo = qrLogo(options, size, matrix.size, paper);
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
