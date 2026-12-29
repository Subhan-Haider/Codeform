import test from 'node:test';
import assert from 'node:assert/strict';
import { barcodeFormats, buildQr, checkDigit, contrastRatio } from '../src/lib/symbols.ts';
import { buildBarcode } from '../src/lib/barcode.ts';
import { contentTypes, payloadFor } from '../src/lib/payload.ts';
import { importRows, makeIdentifiers, parseCsv, utmLink, validateGtin } from '../src/lib/batch.ts';
import { designImage, element, templates } from '../src/lib/design.ts';
import { invoiceTotals, newInvoice } from '../src/lib/invoice.ts';

const typed = {
  text: { value: 'Hello, 世界!' },
  wifi: { ssid: 'Guest;5G', password: 'abc:str' },
  email: { value: 'alex@example.com', subject: 'Hi & hello' },
  phone: { value: '(555) 222-3333' },
  sms: { value: '+15552223333', message: 'See you soon' },
  whatsapp: { value: '+15552223333', message: 'Hello' },
  vcard: { name: 'Morgan, Alex', email: 'alex@example.com' },
  mecard: { name: 'Morgan, Alex', phone: '+15552223333' },
  geo: { latitude: '40', longitude: '-72' },
  event: { name: 'Studio launch', start: '2027-01-02T11:00:00Z', end: '2027-01-02T13:00:00Z' },
  json: { value: '{"id":123}' },
  uri: { value: 'example://open' },
  'deep-link': { value: 'example://open' },
  structured: { value: 'field=value' },
};
test('all exposed QR content types produce a symbol from valid data', () => {
  for (const item of contentTypes) {
    const fields = typed[item.id] ?? { value: 'https://example.com' };
    const value = payloadFor(item.id, fields);
    assert.match(buildQr(value).svg, /<svg/, item.label);
    assert.throws(() => payloadFor(item.id, {}), undefined, item.label);
  }
  assert.equal(payloadFor('wifi', typed.wifi), 'WIFI:T:WPA;S:Guest\\;5G;P:abc\\:str;;');
  assert.equal(payloadFor('email', typed.email), 'mailto:alex@example.com?subject=Hi%20%26%20hello');
  assert.equal(payloadFor('geo', typed.geo), 'geo:40,-72');
  assert.throws(() => payloadFor('url', { value: 'javascript:void(0)' }), /HTTP/);
  assert.throws(() => payloadFor('json', { value: '{' }), /valid JSON/);
  assert.throws(() => payloadFor('deep-link', { value: 'file:///a' }), /supported URI/);
  assert.throws(() => payloadFor('geo', { latitude: '91', longitude: '10' }), /latitude/);
  assert.throws(() => buildQr('A'.repeat(3501)), /capacity/);
});
test('all exposed barcode formats encode their fixture', () => {
  for (const [, label, input] of barcodeFormats) {
    const image = buildBarcode(label, input);
    assert.match(image.svg, /<svg/, label);
    assert.ok(image.width > 0, label);
  }
});
test('GTIN and Code 128 validation', () => {
  assert.equal(checkDigit('590123412345'), '7');
  assert.equal(buildBarcode('UPC-A', '03600029145').payload, '036000291452');
  assert.equal(buildBarcode('EAN-13', '590123412345').payload, '5901234123457');
  assert.throws(() => buildBarcode('EAN-13', '5901234123450'), /Invalid check digit/);
  assert.throws(() => buildBarcode('Code 128 C', '123'), /subset/);
  assert.throws(() => buildBarcode('Code 128 A', 'lowercase'), /subset/);
  assert.ok(validateGtin('5901234123457'));
  assert.equal(validateGtin('5901234123450'), false);
  assert.equal(contrastRatio('#000000', '#ffffff'), 21);
});
test('batch imports, identifiers and link parameters', () => {
  assert.deepEqual(parseCsv('name,value\r\n"one, two","a""b"\r\n'), [['name', 'value'], ['one, two', 'a"b']]);
  assert.throws(() => parseCsv('a,"unterminated'), /unclosed/);
  assert.deepEqual(importRows('x.json', '[{"id":"001"},{"id":"002"}]'), [['id'], ['001'], ['002']]);
  assert.deepEqual(makeIdentifiers('sequence', 2, 9, 3, 'SKU-', ''), ['SKU-009', 'SKU-010']);
  const ids = makeIdentifiers('random', 100, 0, 3, '', '');
  assert.equal(new Set(ids).size, 100);
  assert.match(utmLink('https://example.com/?a=1#top', { source: 'news letter' }), /a=1&utm_source=news\+letter#top$/);
});
test('design templates retain vector outputs and escape text', () => {
  for (const template of templates) assert.match(designImage(template.design()).svg, /<svg/);
  const item = element('Text', { value: '<strong>Hi</strong>' });
  const svg = designImage({ width: 400, height: 200, background: '#ffffff', elements: [item] }).svg;
  assert.ok(svg.includes('&lt;strong&gt;'));
  assert.ok(!svg.includes('<strong>'));
});
test('invoice totals round in minor units and apply discounts before tax', () => {
  const invoice = newInvoice();
  invoice.lines[0].price = '9.99';
  invoice.lines[0].quantity = '2.5';
  invoice.discount = '5';
  invoice.tax = '8.25';
  assert.deepEqual(invoiceTotals(invoice), { lines: [2498n], subtotal: 2498n, discount: 125n, tax: 196n, total: 2569n });
  invoice.lines[0].price = '1.999';
  assert.throws(() => invoiceTotals(invoice), /decimal places/);
});
