import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { ArrowDown, ArrowUp, Barcode, Bookmark, Circle, Copy, Download, Eye, EyeOff, ImagePlus, Lock, Plus, Printer, QrCode, Redo2, Square, Trash2, Type, Undo2, Unlock } from 'lucide-react';
import { blankDesign, designImage, drawing, element, readDesign } from './lib/design.ts';
import type { Design, Element, Kind } from './lib/design.ts';
import { exportSymbol, rasterFile, rasterImageAccept } from './lib/files.ts';
import { newProject, putProject } from './lib/projects.ts';
import type { Project } from './lib/projects.ts';
import { clamp } from './lib/symbols.ts';
import type { SymbolImage } from './lib/symbols.ts';
import { ColorField, Dialog, errorText, Field, PageHeading } from './ui.tsx';
import type { Notice } from './ui.tsx';

type Gesture = { item: Element; original: Design; startX: number; startY: number; scaleX: number; scaleY: number; resize: boolean };
const gridStep = 8;
const buttons = [{ kind: 'Text', icon: Type }, { kind: 'Rectangle', icon: Square }, { kind: 'Ellipse', icon: Circle }, { kind: 'QR code', icon: QrCode }, { kind: 'Barcode', icon: Barcode }] as const;

export default function Studio({ project, onSave, print, notify }: { project?: Project; onSave: (project: Project) => void; print: (image: SymbolImage) => void; notify: Notice }) {
  const [design, setDesign] = useState(() => project ? readDesign(project.data) : blankDesign);
  const [past, setPast] = useState<Design[]>([]);
  const [future, setFuture] = useState<Design[]>([]);
  const [selected, setSelected] = useState('');
  const [zoom, setZoom] = useState(100);
  const [snap, setSnap] = useState(false);
  const gridId = useId();
  const [save, showSave] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preparingImage, setPreparingImage] = useState(false);
  const [name, setName] = useState(project?.name ?? 'Untitled design');
  const [format, setFormat] = useState('svg');
  const latestDesign = useRef(design);
  useLayoutEffect(() => { latestDesign.current = design; }, [design]);
  const canvas = useRef<SVGSVGElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const active = design.elements.find(item => item.id === selected);
  const validArtwork = useMemo(() => designImage(design), [design]);

  function commit(next: Design, previousDesign = design) {
    setPast(previous => [...previous.slice(-49), previousDesign]);
    setFuture([]);
    setDesign(next);
  }
  function update(item: Element, change: Partial<Element>) {
    commit({ ...design, elements: design.elements.map(current => current.id === item.id ? { ...current, ...change } : current) });
  }
  function undo() {
    if (!past.length) return;
    setFuture(previous => [design, ...previous]);
    setDesign(past.at(-1)!);
    setPast(previous => previous.slice(0, -1));
  }
  function redo() {
    if (!future.length) return;
    setPast(previous => [...previous, design]);
    setDesign(future[0]);
    setFuture(previous => previous.slice(1));
  }
  function add(kind: Kind, value?: string, currentDesign = design) {
    if (currentDesign.elements.length >= 80) { notify('A design can contain up to 80 objects.', true); return; }
    const index = currentDesign.elements.length;
    const item = element(kind, { x: 24 + index % 12 * 7, y: 24 + index % 12 * 7, ...(value ? { value } : {}) });
    commit({ ...currentDesign, elements: [...currentDesign.elements, item] }, currentDesign);
    setSelected(item.id);
  }
  function duplicate() {
    if (!active || design.elements.length >= 80) return;
    const copy = { ...active, id: crypto.randomUUID(), x: active.x + 12, y: active.y + 12, locked: false };
    commit({ ...design, elements: [...design.elements, copy] });
    setSelected(copy.id);
  }
  function remove() {
    if (!active || active.locked) return;
    commit({ ...design, elements: design.elements.filter(item => item.id !== active.id) });
    setSelected('');
  }
  function reorder(offset: number) {
    const index = design.elements.findIndex(item => item.id === selected);
    if (index === -1 || !design.elements[index + offset]) return;
    const elements = [...design.elements];
    [elements[index], elements[index + offset]] = [elements[index + offset], elements[index]];
    commit({ ...design, elements });
  }

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.matches('input, select, textarea, [contenteditable]') || save) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd' && active) { event.preventDefault(); duplicate(); }
      if (!active || active.locked) return;
      if (event.key === 'Delete') { event.preventDefault(); remove(); }
      const delta: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (delta[event.key] && canvas.current?.contains(target)) {
        event.preventDefault();
        const [x, y] = delta[event.key];
        const step = event.shiftKey ? 10 : 1;
        update(active, { x: active.x + x * step, y: active.y + y * step });
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  function start(event: PointerEvent<SVGElement>, item: Element, resize = false) {
    if (event.button !== 0) return;
    event.stopPropagation();
    setSelected(item.id);
    if (item.locked || !canvas.current) return;
    const rendered = canvas.current.getBoundingClientRect();
    if (!rendered.width || !rendered.height) return;
    gesture.current = { item, original: design, startX: event.clientX, startY: event.clientY, scaleX: design.width / rendered.width, scaleY: design.height / rendered.height, resize };
    canvas.current.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<SVGSVGElement>) {
    const current = gesture.current;
    if (!current) return;
    const dx = (event.clientX - current.startX) * current.scaleX;
    const dy = (event.clientY - current.startY) * current.scaleY;
    const grid = snap ? gridStep : 1;
    const align = (value: number) => Math.round(value / grid) * grid;
    const { item } = current;
    const change = current.resize ? { w: Math.max(8, align(item.w + dx)), h: Math.max(8, align(item.h + dy)) } : { x: align(item.x + dx), y: align(item.y + dy) };
    setDesign({ ...current.original, elements: current.original.elements.map(existing => existing.id === item.id ? { ...item, ...change } : existing) });
  }
  function finish(cancel = false) {
    const current = gesture.current;
    gesture.current = null;
    if (!current) return;
    if (cancel) setDesign(current.original);
    else if (design !== current.original) {
      setPast(previous => [...previous.slice(-49), current.original]);
      setFuture([]);
    }
  }
  async function saveProject() {
    if (!name.trim() || saving) return;
    setSaving(true);
    const next = project ? { ...project, name: name.trim(), data: design, updated: Date.now() } : newProject('studio', design, name);
    try { await putProject(next); onSave(next); showSave(false); notify('Design saved to this device.'); }
    catch (error) { notify(errorText(error), true); }
    finally { setSaving(false); }
  }

  return <>
    <PageHeading title="Design Studio" description="Build editable labels and cards with text, artwork and scannable codes."><button className="button studio-save" disabled={preparingImage} aria-label="Save project" title="Save project" onClick={() => showSave(true)}><Bookmark size={17}/><span>Save project</span></button></PageHeading>
    <div className="panel studio-workspace">
      <div className="studio-toolbar">
        <div className="row" role="group" aria-label="Editing controls">
          <button className="icon-button" title="Undo" aria-label="Undo" disabled={!past.length} onClick={undo}><Undo2 size={18}/></button>
          <button className="icon-button" title="Redo" aria-label="Redo" disabled={!future.length} onClick={redo}><Redo2 size={18}/></button>
          <label className="check-row studio-snap"><input type="checkbox" checked={snap} onChange={event => setSnap(event.target.checked)}/> Snap to grid</label>
        </div>
        <div className="row" role="group" aria-label="Output controls">
          <Field name="Export format"><select value={format} onChange={event => setFormat(event.target.value)}><option value="svg">SVG</option><option value="png">PNG</option></select></Field>
          <button className="button" disabled={preparingImage} onClick={() => print(validArtwork)}><Printer size={16}/> Print</button>
          <button className="button primary" disabled={preparingImage} onClick={() => void exportSymbol(validArtwork, format, Math.max(design.width, design.height) * 2, name.replace(/[^a-z\d]+/gi, '-').toLowerCase() || 'design').catch(error => notify(errorText(error), true))}><Download size={16}/> Export</button>
        </div>
      </div>
      <div className="studio-grid">
        <section className="studio-elements" aria-labelledby="studio-elements-title">
          <h2 id="studio-elements-title">Add elements</h2>
          <div className="studio-insert">
            {buttons.map(({ kind, icon: Icon }) => <button key={kind} className="button" onClick={() => add(kind)}><Icon size={17}/> {kind}</button>)}
            <label className="button file-button" aria-busy={preparingImage}><ImagePlus size={17}/> {preparingImage ? 'Preparing…' : 'Image'}<input type="file" aria-label="Image" disabled={preparingImage} accept={rasterImageAccept} onChange={async event => {
              const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (!file) return;
              setPreparingImage(true);
              try { const value = await rasterFile(file); add('Image', value, latestDesign.current); } catch (error) { notify(errorText(error), true); }
              finally { setPreparingImage(false); }
            }}/></label>
          </div>
        </section>
        <section className="studio-stage" aria-label="Design workspace">
          <div className="studio-viewport">
            <div className="studio-canvas-wrap" style={{ width: zoom + '%', minWidth: zoom > 100 ? zoom + '%' : undefined, maxWidth: zoom <= 100 ? 'calc((var(--stage-height) - 2 * var(--stage-padding)) * ' + (design.width / design.height * zoom / 100) + ')' : undefined }}>
              <svg ref={canvas} className="editor-canvas" tabIndex={0} aria-label="Design canvas. Use arrow keys to move the selected object." viewBox={'0 0 ' + design.width + ' ' + design.height} onPointerMove={move} onPointerUp={() => finish()} onPointerCancel={() => finish(true)} onPointerDown={() => setSelected('')}>
                <rect width="100%" height="100%" fill={design.background}/>
                {snap && <>
                  <defs><pattern id={gridId} width={gridStep} height={gridStep} patternUnits="userSpaceOnUse"><circle cx="0.5" cy="0.5" r="0.5" fill="var(--accent-strong)" opacity=".55"/></pattern></defs>
                  <rect width="100%" height="100%" fill={`url(#${gridId})`} pointerEvents="none"/>
                </>}
                {design.elements.filter(item => !item.hidden).map(item => <g key={item.id} transform={'translate(' + item.x + ' ' + item.y + ') rotate(' + item.rotation + ' ' + item.w / 2 + ' ' + item.h / 2 + ')'}>
                  <g style={{ cursor: item.locked ? 'default' : 'move' }} onPointerDown={event => start(event, item)}><rect width={item.w} height={item.h} fill="transparent"/><g dangerouslySetInnerHTML={{ __html: drawing(item) }}/></g>
                  {selected === item.id && <><rect width={item.w} height={item.h} fill="none" stroke="var(--accent-strong)" strokeWidth="1.4" strokeDasharray={item.locked ? '4 2' : undefined} pointerEvents="none"/>{!item.locked && <rect x={item.w - 4} y={item.h - 4} width="8" height="8" fill="#ffffff" stroke="var(--accent-strong)" cursor="nwse-resize" onPointerDown={event => start(event, item, true)}/>}</>}
                </g>)}
              </svg>
              {!design.elements.length && <button className="button canvas-empty" onClick={() => add('Text')}><Plus size={18}/> Add your first element</button>}
            </div>
          </div>
          <div className="studio-footer"><span>{design.width} × {design.height} px</span><label>Zoom <select value={zoom} onChange={event => setZoom(Number(event.target.value))}>{[50, 75, 100, 125, 150, 200].map(value => <option key={value} value={value}>{value}%</option>)}</select></label></div>
        </section>
        <section className="studio-layers" aria-labelledby="studio-layers-title">
          <h2 id="studio-layers-title">Layers</h2>
          <div className="layer-list">
            {!design.elements.length && <p className="small muted layer-empty">No layers</p>}
            {[...design.elements].reverse().map(item => {
              const Icon = buttons.find(tool => tool.kind === item.kind)?.icon ?? ImagePlus;
              return <div key={item.id} className={item.id === selected ? 'selected-layer' : undefined}>
                <button className="layer-select" aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>
                  <Icon size={16} aria-hidden="true"/>
                  <span><strong>{item.kind}</strong>{['Text', 'QR code', 'Barcode'].includes(item.kind) && item.value && <small title={item.value}>{item.value}</small>}</span>
                </button>
                <button className="icon-button" title={item.hidden ? 'Show layer' : 'Hide layer'} aria-label={item.hidden ? 'Show layer' : 'Hide layer'} onClick={() => update(item, { hidden: !item.hidden })}>{item.hidden ? <EyeOff size={14}/> : <Eye size={14}/>}</button>
              </div>;
            })}
          </div>
        </section>
        <aside className="studio-properties" aria-labelledby="studio-properties-title">
          <h2 id="studio-properties-title">{active ? active.kind + ' properties' : 'Canvas settings'}</h2>
          {active ? <>
            <div className="studio-arrange" role="group" aria-label="Layer actions">
              <button className="icon-button" aria-label="Move forward" title="Move forward" onClick={() => reorder(1)}><ArrowUp size={16}/></button>
              <button className="icon-button" aria-label="Move backward" title="Move backward" onClick={() => reorder(-1)}><ArrowDown size={16}/></button>
              <button className="icon-button" title="Duplicate" aria-label="Duplicate" onClick={duplicate}><Copy size={16}/></button>
              <button className="icon-button" aria-label={active.locked ? 'Unlock' : 'Lock'} title={active.locked ? 'Unlock' : 'Lock'} onClick={() => update(active, { locked: !active.locked })}>{active.locked ? <Unlock size={16}/> : <Lock size={16}/>}</button>
              <button className="icon-button destructive-icon" aria-label="Delete element" title="Delete element" disabled={active.locked} onClick={remove}><Trash2 size={16}/></button>
            </div>
            <fieldset disabled={active.locked} className="property-fields">
              <h3>Transform</h3>
              <div className="field-pair">{(['x', 'y', 'w', 'h', 'rotation'] as const).map(key => <Field name={{x: 'X', y: 'Y', w: 'Width', h: 'Height', rotation: 'Rotation'}[key]} key={key}><input type="number" value={active[key]} onChange={event => update(active, { [key]: clamp(Number(event.target.value), key === 'w' || key === 'h' ? 8 : -3000, 3000) })}/></Field>)}</div>
              {['Text', 'QR code', 'Barcode'].includes(active.kind) && <Field name={active.kind === 'Text' ? 'Text' : 'Encoded value'}><textarea value={active.value} maxLength={3500} onChange={event => update(active, { value: event.target.value })}/></Field>}
              {active.kind === 'Text' && <Field name="Font size"><input type="number" min="8" max="240" value={active.size} onChange={event => update(active, { size: clamp(Number(event.target.value), 8, 240) })}/></Field>}
              {!['Image', 'Barcode'].includes(active.kind) && <ColorField name="Color" color={active.color} change={color => update(active, { color })}/>}
            </fieldset>
          </> : <>
            <div className="field-pair">
              <Field name="Width (px)"><input type="number" key={'w' + design.width} defaultValue={design.width} min="64" max="2400" onBlur={event => commit({ ...design, width: clamp(Number(event.target.value), 64, 2400) })}/></Field>
              <Field name="Height (px)"><input type="number" key={'h' + design.height} defaultValue={design.height} min="64" max="2400" onBlur={event => commit({ ...design, height: clamp(Number(event.target.value), 64, 2400) })}/></Field>
            </div>
            <ColorField name="Canvas background" color={design.background} change={background => commit({ ...design, background })}/>
          </>}
        </aside>
      </div>
    </div>
    {save && <Dialog title="Save design" description="Save an editable version of this artwork to My projects." close={() => { if (!saving) showSave(false); }}><form onSubmit={event => { event.preventDefault(); void saveProject(); }}><Field name="Project name"><input autoFocus required maxLength={100} value={name} onChange={event => setName(event.target.value)}/></Field><div className="dialog-actions"><button type="button" className="button" disabled={saving} onClick={() => showSave(false)}>Cancel</button><button className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save project'}</button></div></form></Dialog>}
  </>;
}
