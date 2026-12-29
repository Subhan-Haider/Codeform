import { useEffect, useMemo, useRef, useState } from 'react';
import { Printer } from 'lucide-react';
import { buildQr, clamp, defaultPayload } from './lib/symbols.ts';
import type { SymbolImage } from './lib/symbols.ts';
import { svgUrl } from './lib/files.ts';
import { Field, PageHeading } from './ui.tsx';

const stocks = { A4: [210, 297], A3: [297, 420], Letter: [215.9, 279.4], Legal: [215.9, 355.6], Thermal: [100, 150], Custom: [100, 150] };

export default function Print({ image }: { image?: SymbolImage }) {
  const [stock, setStock] = useState<keyof typeof stocks>('A4');
  const [orientation, setOrientation] = useState('portrait');
  const [customWidth, setCustomWidth] = useState(100);
  const [customHeight, setCustomHeight] = useState(150);
  const [width, setWidth] = useState(44);
  const [height, setHeight] = useState(44);
  const [margin, setMargin] = useState(10);
  const [gap, setGap] = useState(4);
  const [copies, setCopies] = useState(12);
  const [crop, setCrop] = useState(false);
  const previewArea = useRef<HTMLDivElement>(null);
  const [previewWidth, setPreviewWidth] = useState(310);
  useEffect(() => {
    const area = previewArea.current;
    if (!area) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setPreviewWidth(Math.min(310, entry.contentRect.width));
    });
    observer.observe(area);
    return () => observer.disconnect();
  }, []);
  const art = useMemo(() => svgUrl((image ?? buildQr(defaultPayload)).svg), [image]);
  const [naturalWidth, naturalHeight] = stock === 'Custom' ? [clamp(customWidth, 25, 600), clamp(customHeight, 25, 600)] : stocks[stock];
  const [paperWidth, paperHeight] = orientation === 'portrait' ? [naturalWidth, naturalHeight] : [naturalHeight, naturalWidth];
  const labelWidth = clamp(width, 5, 500);
  const labelHeight = clamp(height, 5, 500);
  const edge = clamp(margin, 0, 80);
  const gutter = clamp(gap, 0, 80);
  const cols = Math.max(0, Math.floor((paperWidth - edge * 2 + gutter) / (labelWidth + gutter)));
  const rows = Math.max(0, Math.floor((paperHeight - edge * 2 + gutter) / (labelHeight + gutter)));
  const perPage = cols * rows;
  const total = Math.round(clamp(copies, 1, 200));
  const pages = perPage ? Math.ceil(total / perPage) : 0;
  const sheet = (page: number, preview: boolean) => {
    const scale = preview ? Math.min(1.85, previewWidth / paperWidth, 375 / paperHeight) : 1;
    const unit = preview ? 'px' : 'mm';
    const dimension = (value: number) => (value * scale) + unit;
    return <div className={'paper-sheet' + (preview ? ' paper-preview' : ' paper-output')} key={page} style={{ width: dimension(paperWidth), height: dimension(paperHeight), padding: dimension(edge), gap: dimension(gutter), gridTemplateColumns: 'repeat(' + cols + ', ' + dimension(labelWidth) + ')', gridAutoRows: dimension(labelHeight) }}>
      {Array.from({ length: Math.min(perPage, total - page * perPage) }, (_, index) => <div key={index} className={'print-label' + (crop ? ' crop-label' : '')}><img src={art} alt="Label artwork"/></div>)}
    </div>;
  };
  return <>
    <div className="print-interface">
      <PageHeading title="Printing Center" description="Arrange your artwork on a sheet using physical dimensions."/>
      <div className="panel tool-grid tool-workspace">
        <section className="utility-panel tool-input">
          <h2>Sheet setup</h2>
          <div className="field-pair"><Field name="Paper stock"><select value={stock} onChange={event => setStock(event.target.value as keyof typeof stocks)}>{Object.keys(stocks).map(key => <option key={key}>{key}</option>)}</select></Field><Field name="Orientation"><select value={orientation} onChange={event => setOrientation(event.target.value)}><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></Field></div>
          {stock === 'Custom' && <div className="field-pair"><Field name="Paper width (mm)"><input type="number" min="25" max="600" value={customWidth} onChange={event => setCustomWidth(Number(event.target.value))}/></Field><Field name="Paper height (mm)"><input type="number" min="25" max="600" value={customHeight} onChange={event => setCustomHeight(Number(event.target.value))}/></Field></div>}
          <h3 className="form-subheading">Label layout</h3>
          <div className="field-pair"><Field name="Label width (mm)"><input type="number" min="5" max="500" value={width} onChange={event => setWidth(Number(event.target.value))}/></Field><Field name="Label height (mm)"><input type="number" min="5" max="500" value={height} onChange={event => setHeight(Number(event.target.value))}/></Field></div>
          <div className="field-pair"><Field name="Margins (mm)"><input type="number" min="0" max="80" value={margin} onChange={event => setMargin(Number(event.target.value))}/></Field><Field name="Spacing (mm)"><input type="number" min="0" max="80" value={gap} onChange={event => setGap(Number(event.target.value))}/></Field></div>
          <Field name="Copies"><input type="number" min="1" max="200" value={copies} onChange={event => setCopies(Number(event.target.value))}/></Field>
          <label className="check-row"><input type="checkbox" checked={crop} onChange={event => setCrop(event.target.checked)}/> Label outline</label>
          <p className="print-note muted">{image ? 'Using artwork sent from another Codeform tool.' : 'A sample QR code is loaded. Send your own artwork from a generator or the Design Studio.'}</p>
          {!pages && <p className="error-line" role="alert">The label does not fit the selected paper and margins.</p>}
        </section>
        <section className="utility-panel tool-output"><div className="output-inner">
          <div className="spread"><h2>Sheet preview</h2><span className="collection-count">{pages} {pages === 1 ? 'sheet' : 'sheets'}</span></div>
          <div className="print-preview" ref={previewArea}>{pages > 0 ? sheet(0, true) : <p className="muted">Adjust the label size to preview a sheet.</p>}</div>
          <dl className="sheet-summary"><div><dt>Paper</dt><dd>{paperWidth} × {paperHeight} mm</dd></div><div><dt>Grid</dt><dd>{cols} × {rows}</dd></div><div><dt>Copies</dt><dd>{total}</dd></div></dl>
          <button className="button primary output-action" disabled={!pages} onClick={() => window.print()}><Printer size={17}/> Print sheets</button>
          <p className="small muted">Choose actual size or 100% scale in the print dialog. Use Save as PDF for a PDF sheet.</p>
        </div></section>
      </div>
    </div>
    <style>{'@page { size: ' + paperWidth + 'mm ' + paperHeight + 'mm; margin: 0; }'}</style>
    <div className="print-document" aria-hidden="true">{Array.from({ length: pages }, (_, page) => sheet(page, false))}</div>
  </>;
}
