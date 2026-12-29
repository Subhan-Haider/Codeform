export type Fields = Record<string, string>;
type Field = { key: string; label: string; placeholder: string; multiline?: boolean; optional?: boolean };
type ContentType = { id: string; label: string; fields: Field[]; hosted?: boolean };
const field = (key: string, label: string, placeholder = '', optional = false): Field => ({ key, label, placeholder, optional });
const text = (label: string, placeholder: string): Field => ({ ...field('value', label, placeholder), multiline: true });

export const contentTypes: ContentType[] = [
  { id: 'url', label: 'Website', hosted: true, fields: [field('value', 'Website URL', 'https://example.com')] },
  { id: 'text', label: 'Text', fields: [text('Plain text', 'Enter a message')] },
  { id: 'wifi', label: 'Wi-Fi', fields: [field('ssid', 'Network name', 'Studio Wi-Fi'), field('password', 'Password', 'Network password', true)] },
  { id: 'email', label: 'Email', fields: [field('value', 'Email address', 'hello@example.com'), field('subject', 'Subject', 'Hello', true), field('message', 'Message', 'Write a message', true)] },
  { id: 'sms', label: 'SMS', fields: [field('value', 'Phone number', '+15551234567'), field('message', 'Message', 'Write a message', true)] },
  { id: 'vcard', label: 'Contact', fields: [field('name', 'Full name', 'Alex Morgan'), field('phone', 'Phone number', '+15551234567', true), field('email', 'Email address', 'hello@example.com', true), field('organization', 'Organization', 'Example Studio', true)] },
  { id: 'phone', label: 'Phone', fields: [field('value', 'Phone number', '+15551234567')] },
  { id: 'mecard', label: 'meCard', fields: [field('name', 'Full name', 'Alex Morgan'), field('phone', 'Phone number', '+15551234567', true), field('email', 'Email address', 'hello@example.com', true)] },
  { id: 'whatsapp', label: 'WhatsApp', hosted: true, fields: [field('value', 'International phone number', '+15551234567'), field('message', 'Message', 'Write a message', true)] },
  { id: 'geo', label: 'Coordinates', fields: [field('latitude', 'Latitude', '40.7128'), field('longitude', 'Longitude', '-74.0060')] },
  { id: 'event', label: 'Calendar event', fields: [field('name', 'Event name', 'Launch day'), field('start', 'Start time (ISO 8601)', '2027-01-01T10:00:00Z'), field('end', 'End time (ISO 8601)', '2027-01-01T11:00:00Z')] },
  { id: 'json', label: 'JSON', fields: [text('JSON data', '{"id": 42}')] },
  { id: 'structured', label: 'Structured data', fields: [text('Structured data', 'Enter serialized data')] },
  { id: 'uri', label: 'Custom URI', fields: [field('value', 'Custom URI', 'myapp://open/page')] },
  { id: 'deep-link', label: 'App deep link', fields: [field('value', 'App deep link', 'myapp://open/page')] },
];
const links = ['Telegram', 'Social media', 'Facebook', 'Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Digital business card', 'Business profile', 'Google Maps', 'App download', 'PDF document', 'Image', 'Video', 'Audio', 'File sharing', 'Restaurant menu', 'Product information', 'Product catalog', 'Payment link', 'Feedback', 'Customer review', 'Survey', 'Coupon', 'Event ticket', 'Attendance', 'Membership', 'Warranty', 'Registration form', 'Contact form', 'Multiple links'];
contentTypes.push(...links.map(label => ({ id: 'link-' + label.toLowerCase().replaceAll(' ', '-'), label, hosted: true, fields: [field('value', label + ' URL', 'https://example.com')] })));

export function webUrl(value: string) {
  let url: URL;
  try { url = new URL(value); } catch { throw new Error('Enter a complete http:// or https:// URL.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Use an HTTP(S) URL without credentials.');
  return url;
}
function phone(value: string) {
  const normalized = value.replace(/[().\s-]/g, '');
  if (!/^\+?\d{3,15}$/.test(normalized)) throw new Error('Enter a valid phone number.');
  return normalized;
}
function email(value: string) {
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value)) throw new Error('Enter a valid email address.');
  return value;
}
const escapeWifi = (value = '') => value.replace(/[\\;,":]/g, '\\$&');
const escapeRecord = (value = '') => value.replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n');
const terms = (entries: [string, string][]) => entries.filter(([, value]) => value);
const blockedSchemes = new Set(['javascript:', 'data:', 'blob:', 'file:', 'vbscript:']);

export function payloadFor(id: string, fields: Fields) {
  const type = contentTypes.find(item => item.id === id);
  if (!type) throw new Error('Choose a supported content type.');
  for (const item of type.fields) {
    if (!item.optional && !fields[item.key]?.trim()) throw new Error('Enter ' + item.label.toLowerCase() + ' to generate a code.');
  }
  const value = fields.value?.trim();
  if (id === 'whatsapp') {
    const number = phone(value).replace(/^\+/, '');
    if (!/^\d{7,15}$/.test(number)) throw new Error('Use an international number with country code.');
    return 'https://wa.me/' + number + (fields.message ? '?text=' + encodeURIComponent(fields.message) : '');
  }
  if (type.hosted) { webUrl(value); return value; }
  if (id === 'text' || id === 'structured') return fields.value;
  if (id === 'email') {
    const query = terms([['subject', fields.subject], ['body', fields.message]])
      .map(([key, item]) => key + '=' + encodeURIComponent(item)).join('&');
    const address = email(value).split('@').map(encodeURIComponent).join('@');
    return 'mailto:' + address + (query ? '?' + query : '');
  }
  if (id === 'phone') return 'tel:' + phone(value);
  if (id === 'sms') return 'sms:' + phone(value) + (fields.message ? '?body=' + encodeURIComponent(fields.message) : '');
  if (id === 'wifi') {
    const encryption = fields.encryption || 'WPA';
    if (!['WPA', 'WEP', 'nopass'].includes(encryption)) throw new Error('Choose a supported Wi-Fi security mode.');
    if (encryption !== 'nopass' && !fields.password) throw new Error('Enter the Wi-Fi password or select Open network.');
    const password = encryption === 'nopass' ? '' : 'P:' + escapeWifi(fields.password) + ';';
    return 'WIFI:T:' + encryption + ';S:' + escapeWifi(fields.ssid) + ';' + password + (fields.hidden === 'true' ? 'H:true;' : '') + ';';
  }
  if (id === 'vcard' || id === 'mecard') {
    const contact = terms([['TEL', fields.phone ? phone(fields.phone) : ''], ['EMAIL', fields.email ? email(fields.email) : ''], ['ORG', fields.organization]]);
    if (id === 'mecard') return 'MECARD:N:' + escapeRecord(fields.name) + ';' + contact.map(([key, item]) => key + ':' + escapeRecord(item) + ';').join('') + ';';
    const escaped = escapeRecord(fields.name);
    return ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + escaped + ';;;;', 'FN:' + escaped, ...contact.map(([key, item]) => key + ':' + escapeRecord(item)), 'END:VCARD'].join('\r\n');
  }
  if (id === 'geo') {
    const lat = Number(fields.latitude);
    const lon = Number(fields.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new Error('Use latitude −90 to 90 and longitude −180 to 180.');
    return 'geo:' + lat + ',' + lon;
  }
  if (id === 'event') {
    const timestamps = [fields.start, fields.end].map(item => {
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/.test(item)) throw new Error('Enter an ISO date and time with a time zone.');
      const date = new Date(item);
      if (!Number.isFinite(date.getTime())) throw new Error('Enter a valid date and time.');
      return date;
    });
    if (timestamps[0] >= timestamps[1]) throw new Error('The end time must follow the start time.');
    const format = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Codeform//QR Event//EN', 'BEGIN:VEVENT', 'UID:' + crypto.randomUUID(), 'DTSTAMP:' + format(new Date()), 'SUMMARY:' + escapeRecord(fields.name), 'DTSTART:' + format(timestamps[0]), 'DTEND:' + format(timestamps[1]), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }
  if (id === 'json') {
    try { JSON.parse(value); } catch { throw new Error('Enter valid JSON.'); }
    return value;
  }
  let uri: URL;
  try { uri = new URL(value); } catch { throw new Error('Enter a valid URI with a supported scheme.'); }
  if (blockedSchemes.has(uri.protocol)) throw new Error('Enter a supported URI scheme.');
  return value;
}
