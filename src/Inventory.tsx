import { useEffect, useState } from 'react';
import { ArrowDownToLine, Barcode, Boxes, History, Plus, Search } from 'lucide-react';
import { element, templates } from './lib/design.ts';
import { csvRow, download } from './lib/files.ts';
import { adjustStock, products, stockHistory, writeProduct } from './lib/inventory.ts';
import type { Movement, Product } from './lib/inventory.ts';
import { newProject, putProject } from './lib/projects.ts';
import type { Project } from './lib/projects.ts';
import { Dialog, EmptyState, errorText, Field, LoadingState, Message, PageHeading } from './ui.tsx';
import type { Notice } from './ui.tsx';

const empty = { sku: '', name: '', barcode: '', location: '', quantity: 0, minimum: 0, updated: 0 };

export default function Inventory({ notify, openProject }: { notify: Notice; openProject: (item: Project) => void }) {
  const [items, setItems] = useState<Product[]>([]);
  const [filter, setFilter] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [editor, setEditor] = useState<{ item: Product; create: boolean }>();
  const [adjust, setAdjust] = useState<Product>();
  const [delta, setDelta] = useState(1);
  const [reason, setReason] = useState('');
  const [history, setHistory] = useState<{ item: Product; rows: Movement[] }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let live = true;
    void products().then(values => { if (live) { setItems(values); setLoaded(true); } }).catch(error => { if (live) { setError(errorText(error)); setLoaded(true); } });
    return () => { live = false; };
  }, []);

  const matches = items.filter(item => (!lowOnly || item.quantity <= item.minimum) && [item.name, item.sku, item.barcode, item.location].some(value => value.toLowerCase().includes(filter.toLowerCase().trim())));
  function edit(item: Product, create = false) { setError(''); setEditor({ item, create }); }
  function change<T extends keyof Product>(key: T, value: Product[T]) {
    setEditor(current => current && ({ ...current, item: { ...current.item, [key]: value } }));
  }
  async function commit(action: () => Promise<Product>, message: string) {
    setBusy(true);
    setError('');
    try {
      await action();
      setItems(await products());
      setEditor(undefined);
      setAdjust(undefined);
      notify(message);
    } catch (error) { setError(errorText(error)); }
    finally { setBusy(false); }
  }
  async function label(item: Product) {
    const design = templates[0].design();
    design.elements = [
      design.elements[0],
      element('Text', { x: 44, y: 54, size: 28, value: item.name, w: 380 }),
      element('Text', { x: 44, y: 102, size: 17, value: item.sku, w: 360 }),
      element('Barcode', { x: 44, y: 152, w: 245, h: 75, value: item.barcode || item.sku }),
    ];
    const project = newProject('studio', design, item.name + ' label');
    try { await putProject(project); openProject(project); } catch (error) { notify(errorText(error), true); }
  }

  return <>
    <PageHeading title="Inventory" description="Track products, stock changes and locations on this device."><button className="button primary" onClick={() => edit(empty, true)}><Plus size={17}/> Add product</button></PageHeading>
    <dl className="inventory-summary">
      <div className="panel"><dt>Products</dt><dd>{loaded ? items.length : '—'}</dd></div>
      <div className="panel"><dt>In stock</dt><dd>{loaded ? items.filter(item => item.quantity > 0).length : '—'}</dd></div>
      <div className="panel"><dt>Low stock</dt><dd className="inventory-warning">{loaded ? items.filter(item => item.quantity <= item.minimum).length : '—'}</dd></div>
    </dl>
    <section className="panel utility-panel collection-panel">
      <div className="spread collection-heading"><h2>Products</h2><span className="collection-count">{matches.length} {matches.length === 1 ? 'result' : 'results'}</span></div>
      <div className="spread project-filters"><Field name="Search inventory"><span className="input-icon"><Search size={16}/><input value={filter} onChange={event => setFilter(event.target.value)} placeholder="Product name, SKU or barcode"/></span></Field>
        <div className="row"><label className="check-row"><input type="checkbox" checked={lowOnly} onChange={event => setLowOnly(event.target.checked)}/> Low stock only</label><button className="button" disabled={!items.length} onClick={() => download([
          csvRow(['SKU', 'Name', 'Barcode', 'Location', 'Quantity', 'Minimum']),
          ...items.map(item => csvRow([item.sku, item.name, item.barcode, item.location, String(item.quantity), String(item.minimum)])),
        ].join('\r\n'), 'codeform-inventory.csv', 'text/csv')}><ArrowDownToLine size={16}/> Export CSV</button></div>
      </div>
      {error && !editor && !adjust && <Message>{error}</Message>}
      {!loaded ? <LoadingState text="Loading inventory…"/> : matches.length ? <div className="table-scroll"><table className="data-table inventory-table" role="table">
        <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Product</th><th scope="col" role="columnheader">SKU</th><th scope="col" role="columnheader">Location</th><th scope="col" role="columnheader">Stock</th><th scope="col" role="columnheader">Actions</th></tr></thead>
        <tbody role="rowgroup">{matches.map(item => <tr key={item.sku} role="row">
          <td role="cell" className="inventory-product"><button className="link-button" onClick={() => edit(item)}>{item.name}</button></td>
          <td role="cell" className="inventory-sku"><span className="mobile-cell-label" aria-hidden>SKU</span><span>{item.sku}</span></td>
          <td role="cell"><span className="mobile-cell-label" aria-hidden>Location</span><span>{item.location || '—'}</span></td>
          <td role="cell"><span className="mobile-cell-label" aria-hidden>Stock</span><span><strong>{item.quantity}</strong> {item.quantity <= item.minimum && <span className="stock-low">Low</span>}</span></td>
          <td role="cell" className="inventory-actions"><div className="row"><button className="button" onClick={() => { setAdjust(item); setDelta(1); setReason(''); setError(''); }}>Adjust stock</button><button className="icon-button" title="Open label" aria-label={'Open label for ' + item.name} onClick={() => void label(item)}><Barcode size={17}/></button><button className="link-button" onClick={() => void stockHistory(item.sku).then(rows => setHistory({ item, rows })).catch(error => notify(errorText(error), true))}>History</button></div></td>
        </tr>)}</tbody>
      </table></div> : <EmptyState icon={Boxes} title={items.length ? 'No matching products' : 'Your inventory is empty'} description={items.length ? 'Try another search or remove the low stock filter.' : 'Add a product to begin tracking stock changes.'}>{items.length > 0 && <button className="button" onClick={() => { setFilter(''); setLowOnly(false); }}>Reset filters</button>}</EmptyState>}
    </section>
    {editor && <Dialog title={editor.create ? 'Add product' : 'Edit product'} description="Manage the product identifier, location and stock settings." close={() => { if (!busy) setEditor(undefined); }}><form className="utility-form" onSubmit={event => { event.preventDefault(); if (!busy) void commit(() => writeProduct(editor.item, editor.create), 'Product saved.'); }}>
      <div className="field-pair"><Field name="Product name"><input autoFocus required maxLength={100} value={editor.item.name} onChange={event => change('name', event.target.value)}/></Field><Field name="SKU"><input required maxLength={60} readOnly={!editor.create} value={editor.item.sku} onChange={event => change('sku', event.target.value)}/></Field></div>
      <div className="field-pair"><Field name="Barcode value"><input maxLength={100} value={editor.item.barcode} onChange={event => change('barcode', event.target.value)}/></Field><Field name="Location"><input maxLength={100} value={editor.item.location} onChange={event => change('location', event.target.value)}/></Field></div>
      <div className="field-pair">{editor.create && <Field name="Opening stock"><input type="number" min="0" value={editor.item.quantity} onChange={event => change('quantity', Number(event.target.value))}/></Field>}<Field name="Low stock threshold"><input type="number" min="0" value={editor.item.minimum} onChange={event => change('minimum', Number(event.target.value))}/></Field></div>
      {error && <Message>{error}</Message>}<div className="dialog-actions"><button type="button" className="button" disabled={busy} onClick={() => setEditor(undefined)}>Cancel</button><button className="button primary" disabled={busy}>Save product</button></div>
    </form></Dialog>}
    {adjust && <Dialog title={'Adjust stock · ' + adjust.name} close={() => { if (!busy) setAdjust(undefined); }}><form className="utility-form" onSubmit={event => { event.preventDefault(); if (!busy) void commit(() => adjustStock(adjust.sku, delta, reason), 'Stock adjustment recorded.'); }}>
      <div className="stock-adjust-summary"><span>Current stock</span><strong>{adjust.quantity}</strong></div><Message tone="info">Use a negative quantity for stock out.</Message>
      <Field name="Adjustment"><input type="number" autoFocus required value={delta} onChange={event => setDelta(Number(event.target.value))}/></Field><Field name="Reason"><input required maxLength={200} value={reason} onChange={event => setReason(event.target.value)}/></Field>
      {error && <Message>{error}</Message>}<div className="dialog-actions"><button type="button" className="button" disabled={busy} onClick={() => setAdjust(undefined)}>Cancel</button><button className="button primary" disabled={busy}>Record adjustment</button></div>
    </form></Dialog>}
    {history && <Dialog title={'Stock history · ' + history.item.name} close={() => setHistory(undefined)}>{history.rows.length ? <div className="stock-history">{history.rows.map(row => <article key={row.id}><span aria-hidden className={'movement-indicator ' + (row.delta > 0 ? 'movement-in' : 'movement-out')}>{row.delta > 0 ? '+' : '−'}</span><div><strong>{row.delta > 0 ? '+' : ''}{row.delta} · {row.note}</strong><p className="small muted">{new Date(row.at).toLocaleString()} · Stock after change: {row.quantity}</p></div></article>)}</div> : <EmptyState icon={History} title="No changes recorded." description="Stock adjustments will appear here."/>}</Dialog>}
  </>;
}
