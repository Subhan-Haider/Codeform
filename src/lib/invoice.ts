export type InvoiceLine = { id: string; description: string; quantity: string; price: string };
export type Invoice = { from: string; to: string; reference: string; date: string; due: string; currency: string; tax: string; discount: string; note: string; lines: InvoiceLine[] };
export const invoiceCurrencies = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'CHF', 'INR', 'PKR'];
export const newLine = (): InvoiceLine => ({ id: crypto.randomUUID(), description: '', quantity: '1', price: '0.00' });
export function newInvoice(): Invoice {
  return { from: '', to: '', reference: 'INV-001', date: new Date().toISOString().slice(0, 10), due: '', currency: 'USD', tax: '0', discount: '0', note: '', lines: [newLine()] };
}

function decimal(value: string, precision: number, limit: bigint, label: string) {
  if (!/^\d+(\.\d+)?$/.test(value) || value.length > 16) throw new Error(label + ' must be a positive decimal or zero.');
  const [whole, part = ''] = value.split('.');
  if (part.length > precision) throw new Error(label + ' supports up to ' + precision + ' decimal places.');
  const units = BigInt(whole + part.padEnd(precision, '0'));
  if (units > limit) throw new Error(label + ' is too large.');
  return units;
}
const round = (amount: bigint, units: bigint) => (amount + units / 2n) / units;

export function invoiceTotals(invoice: Invoice) {
  const lines = invoice.lines.map(line => {
    const quantity = decimal(line.quantity, 3, 1_000_000_000n, 'Quantity');
    const price = decimal(line.price, 2, 1_000_000_000n, 'Unit price');
    return round(quantity * price, 1000n);
  });
  const subtotal = lines.reduce((sum, line) => sum + line, 0n);
  const discount = round(subtotal * decimal(invoice.discount, 2, 10_000n, 'Discount rate'), 10_000n);
  const tax = round((subtotal - discount) * decimal(invoice.tax, 2, 10_000n, 'Tax rate'), 10_000n);
  return { lines, subtotal, discount, tax, total: subtotal - discount + tax };
}

export function sanitizeInvoice(value: unknown) {
  const data = value as Partial<Invoice> | null;
  if (!data || !Array.isArray(data.lines) || !data.lines.length || data.lines.length > 100) throw new Error('Choose a valid Codeform invoice.');
  const blank = newInvoice();
  for (const [key, field] of Object.entries(blank)) {
    if (typeof field === 'string' && typeof data[key as keyof Invoice] === 'string') Object.assign(blank, { [key]: (data[key as keyof Invoice] as string).slice(0, 2000) });
  }
  if (!invoiceCurrencies.includes(blank.currency)) throw new Error('The invoice currency is unsupported.');
  blank.lines = data.lines.map(line => {
    if (!line || !(['description', 'quantity', 'price'] as const).every(key => typeof line[key] === 'string')) throw new Error('The invoice contains an invalid line.');
    return { ...newLine(), description: line.description.slice(0, 300), quantity: line.quantity.slice(0, 16), price: line.price.slice(0, 16) };
  });
  return blank;
}
