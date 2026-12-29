import { useMemo, useState } from 'react';
import { Download, Plus, Printer, Trash2, Upload } from 'lucide-react';
import { download } from './lib/files.ts';
import { invoiceCurrencies, invoiceTotals, newInvoice, newLine, sanitizeInvoice } from './lib/invoice.ts';
import type { Invoice as InvoiceDraft, InvoiceLine } from './lib/invoice.ts';
import { errorText, Field, Message, PageHeading } from './ui.tsx';
import type { Notice } from './ui.tsx';

export default function Invoice({ notify }: { notify: Notice }) {
  const [invoice, setInvoice] = useState(newInvoice);
  const totals = useMemo(() => {
    try { return { money: invoiceTotals(invoice), error: '' }; }
    catch (error) { return { money: undefined, error: errorText(error) }; }
  }, [invoice]);
  const currency = new Intl.NumberFormat(undefined, { style: 'currency', currency: invoice.currency });
  const money = (amount: bigint | undefined) => amount === undefined ? '—' : currency.format(Number(amount) / 100);
  const set = <K extends keyof InvoiceDraft>(key: K, value: InvoiceDraft[K]) => setInvoice(previous => ({ ...previous, [key]: value }));
  const editLine = (id: string, patch: Partial<InvoiceLine>) => setInvoice(previous => ({ ...previous, lines: previous.lines.map(line => line.id === id ? { ...line, ...patch } : line) }));

  const preview = (print = false) => <article className={'invoice-paper' + (print ? ' invoice-output' : '')}>
    <div className="spread invoice-head"><div><span>Invoice</span><h2>{invoice.reference || 'Invoice'}</h2></div><div><p>Issued {invoice.date || '—'}</p>{invoice.due && <p>Due {invoice.due}</p>}</div></div>
    <div className="field-pair invoice-parties"><div><strong>From</strong><p>{invoice.from || 'Business details'}</p></div><div><strong>Bill to</strong><p>{invoice.to || 'Customer details'}</p></div></div>
    <table className="data-table invoice-table"><thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>{invoice.lines.map((line, index) => <tr key={line.id}><td>{line.description || 'Item ' + (index + 1)}</td><td>{line.quantity}</td><td>{line.price} {invoice.currency}</td><td>{money(totals.money?.lines[index])}</td></tr>)}</tbody></table>
    <dl className="invoice-totals"><div><dt>Subtotal</dt><dd>{money(totals.money?.subtotal)}</dd></div><div><dt>Discount</dt><dd>{money(totals.money?.discount)}</dd></div><div><dt>Tax</dt><dd>{money(totals.money?.tax)}</dd></div><div><dt>Total</dt><dd>{money(totals.money?.total)}</dd></div></dl>
    {invoice.note && <p className="invoice-note">{invoice.note}</p>}
  </article>;

  return <>
    <div className="print-interface">
      <PageHeading title="Invoice Maker" description="Create a printable invoice with editable items, tax and discounts."/>
      <div className="panel tool-grid tool-workspace">
        <section className="utility-panel tool-input">
          <h2>Invoice details</h2>
          <div className="field-pair"><Field name="Invoice number"><input value={invoice.reference} maxLength={70} onChange={event => set('reference', event.target.value)}/></Field><Field name="Currency"><select value={invoice.currency} onChange={event => set('currency', event.target.value)}>{invoiceCurrencies.map(currency => <option key={currency}>{currency}</option>)}</select></Field></div>
          <div className="field-pair"><Field name="Issue date"><input type="date" value={invoice.date} onChange={event => set('date', event.target.value)}/></Field><Field name="Due date"><input type="date" value={invoice.due} onChange={event => set('due', event.target.value)}/></Field></div>
          <h3 className="form-subheading">Billing details</h3>
          <div className="field-pair"><Field name="From"><textarea value={invoice.from} maxLength={500} onChange={event => set('from', event.target.value)}/></Field><Field name="Bill to"><textarea value={invoice.to} maxLength={500} onChange={event => set('to', event.target.value)}/></Field></div>
          <div className="spread form-subheading"><h3>Line items</h3><button className="button" disabled={invoice.lines.length >= 100} onClick={() => set('lines', [...invoice.lines, newLine()])}><Plus size={16}/> Add item</button></div>
          <div className="invoice-lines">{invoice.lines.map((line, index) => <div key={line.id} className="invoice-line">
            <div className="spread"><strong className="small">Item {index + 1}</strong><div className="invoice-item-actions"><span>{money(totals.money?.lines[index])}</span><button className="icon-button destructive-icon" aria-label={'Remove item ' + (index + 1)} disabled={invoice.lines.length === 1} onClick={() => set('lines', invoice.lines.filter(item => item.id !== line.id))}><Trash2 size={16}/></button></div></div>
            <div className="invoice-line-fields"><Field name={'Description ' + (index + 1)}><input value={line.description} maxLength={300} onChange={event => editLine(line.id, { description: event.target.value })}/></Field>
            <Field name={'Quantity ' + (index + 1)}><input inputMode="decimal" value={line.quantity} maxLength={16} onChange={event => editLine(line.id, { quantity: event.target.value })}/></Field><Field name={'Unit price ' + (index + 1)}><input inputMode="decimal" value={line.price} maxLength={16} onChange={event => editLine(line.id, { price: event.target.value })}/></Field></div>
          </div>)}</div>
          <h3 className="form-subheading">Totals and notes</h3>
          <div className="field-pair"><Field name="Discount (%)"><input inputMode="decimal" value={invoice.discount} maxLength={6} onChange={event => set('discount', event.target.value)}/></Field><Field name="Tax (%)"><input inputMode="decimal" value={invoice.tax} maxLength={6} onChange={event => set('tax', event.target.value)}/></Field></div>
          <Field name="Notes"><textarea value={invoice.note} maxLength={1200} onChange={event => set('note', event.target.value)}/></Field>
          {totals.error && <Message>{totals.error}</Message>}
          <div className="row"><button className="button" onClick={() => download(JSON.stringify({ version: 1, invoice }, null, 2), 'codeform-invoice.json', 'application/json')}><Download size={16}/> Export draft</button>
            <label className="button file-button"><Upload size={16}/> Import draft<input type="file" accept=".json,application/json" onChange={async event => {
              const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (!file) return;
              try {
                if (file.size > 300_000) throw new Error('Choose an invoice draft under 300 KB.');
                const data = JSON.parse(await file.text());
                if (data?.version !== 1) throw new Error('Unsupported invoice draft version.');
                setInvoice(sanitizeInvoice(data.invoice)); notify('Invoice draft loaded.');
              } catch (error) { notify(errorText(error), true); }
            }}/></label>
          </div>
        </section>
        <section className="utility-panel tool-output"><div className="output-inner">
          <div className="spread"><h2>Invoice preview</h2><span className="collection-count">{invoice.currency}</span></div>
          <div className="document-preview">{preview()}</div>
          <button className="button primary output-action" disabled={!totals.money || !invoice.from.trim() || !invoice.to.trim()} onClick={() => window.print()}><Printer size={17}/> Print invoice</button>
          {(!invoice.from.trim() || !invoice.to.trim()) && <p className="small muted">Add your business and customer details to print.</p>}
        </div></section>
      </div>
    </div>
    <style>{'@page { size: A4; margin: 14mm; }'}</style>
    <div className="print-document" aria-hidden="true">{preview(true)}</div>
  </>;
}
