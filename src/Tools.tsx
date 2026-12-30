import { lazy, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowRight, Barcode, Copy, FileUp, FolderOpen, Hash, Layers3, LayoutTemplate, Plus, QrCode, Search, Star, Trash2 } from 'lucide-react';
import { importRows, makeIdentifiers, utmLink, validateGtin } from './lib/batch.ts';
import type { BatchRequest, BatchResponse } from './batch.worker.ts';
import { barcodeFormats, buildQr, checkDigit } from './lib/symbols.ts';
import type { SymbolImage } from './lib/symbols.ts';
import { newProject, listProjects, putProject, deleteProject, readProject } from './lib/projects.ts';
import type { Project } from './lib/projects.ts';
import { csvRow, download, svgUrl } from './lib/files.ts';
import { blankDesign, designImage, readDesign, templates } from './lib/design.ts';
import { buildBarcode } from './lib/barcode.ts';
import { getBarcodeDraft, getQrDraft } from './lib/generator-drafts.ts';
import { payloadFor } from './lib/payload.ts';
import { Dialog, EmptyState, Field, LoadingState, Message, PageHeading, errorText } from './ui.tsx';
import type { Notice } from './ui.tsx';

const Print = lazy(() => import('./Print.tsx'));
type Props = { page: string; notify: Notice; navigate: (page: string) => void; openProject: (project: Project) => void; printImage?: SymbolImage };

function projectArtwork(tool: Project['tool'], data: unknown) {
  if (tool === 'qr') {
    const draft = getQrDraft(data);
    return draft && buildQr(payloadFor(draft.type, draft.fields), draft.appearance);
  }
  if (tool === 'barcode') {
    const draft = getBarcodeDraft(data);
    return draft && buildBarcode(draft.format, draft.value, draft.options);
  }
  const design = readDesign(data);
  return design === blankDesign ? undefined : designImage(design);
}

function ProjectThumbnail({ tool, data }: Pick<Project, 'tool' | 'data'>) {
  const frame = useRef<HTMLSpanElement>(null);
  const [nearViewport, setNearViewport] = useState(false);
  const [failedSource, setFailedSource] = useState<string>();
  useEffect(() => {
    if (nearViewport || !frame.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        setNearViewport(true);
      }
    }, { rootMargin: '200px' });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [nearViewport]);

  const preview = useMemo(() => {
    if (!nearViewport) return;
    try {
      const artwork = projectArtwork(tool, data);
      if (artwork) return { src: svgUrl(artwork.svg), width: artwork.width, height: artwork.height };
    } catch {
      // An invalid draft can still be opened and edited.
    }
  }, [tool, data, nearViewport]);
  const Icon = tool === 'qr' ? QrCode : tool === 'barcode' ? Barcode : LayoutTemplate;
  return <span className="project-thumbnail" ref={frame} aria-hidden="true">
    {preview && preview.src !== failedSource ? <img {...preview} alt="" decoding="async" style={{ width: `min(100%, calc(var(--project-thumbnail-art-height) * ${preview.width / preview.height}))` }} onError={() => setFailedSource(preview.src)}/> : <Icon size={21}/>}
  </span>;
}

function Projects({ openProject, navigate, notify }: Pick<Props, 'openProject' | 'navigate' | 'notify'>) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [favorites, setFavorites] = useState(false);
  const [rename, setRename] = useState<Project>();
  const [remove, setRemove] = useState<Project>();
  const [name, setName] = useState('');
  useEffect(() => {
    let active = true;
    void listProjects().then(items => { if (active) setProjects(items); }).catch(error => { if (active) notify(errorText(error), true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  // The initial list is read once per visit. Mutations update it below.
  }, []);
  async function update(action: () => Promise<unknown>, message: string) {
    try { await action(); setProjects(await listProjects()); notify(message); }
    catch (error) { notify(errorText(error), true); }
  }
  const results = projects.filter(project => (!favorites || project.favorite) && project.name.toLowerCase().includes(search.trim().toLowerCase()));
  return <>
    <PageHeading title="My projects" description="Open, organize and back up designs and codes saved on this device."><button className="button primary" onClick={() => navigate('qr')}><Plus size={17}/> New code</button></PageHeading>
    <section className="panel utility-panel collection-panel">
      <div className="spread collection-heading"><h2>Saved projects</h2><span className="collection-count">{results.length} {results.length === 1 ? 'project' : 'projects'}</span></div>
      <div className="spread project-filters">
        <Field name="Search projects"><span className="input-icon"><Search size={16}/><input placeholder="Project name" value={search} onChange={event => setSearch(event.target.value)}/></span></Field>
        <div className="row"><button className={'button' + (favorites ? ' active' : '')} aria-pressed={favorites} onClick={() => setFavorites(current => !current)}><Star size={16}/> Favorites</button>
          <label className="button file-button"><FileUp size={16}/> Import<input type="file" accept=".json,application/json" onChange={async event => {
            const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (!file) return;
            await update(async () => {
              if (file.size > 20_000_000) throw new Error('Project files must be smaller than 20 MB.');
              await putProject(readProject(JSON.parse(await file.text())));
            }, 'Project imported.');
          }}/></label></div>
      </div>
      {loading ? <LoadingState text="Loading projects…"/> : results.length === 0 ? <EmptyState icon={FolderOpen} title={projects.length ? 'No matching projects' : 'No saved projects yet'} description={projects.length ? 'Adjust your search or show all projects.' : 'Save a code or design to find it here.'}>
        {projects.length ? <button className="button" onClick={() => { setSearch(''); setFavorites(false); }}>Reset filters</button> : <button className="button primary" onClick={() => navigate('qr')}>Create a QR code <ArrowRight size={16}/></button>}
      </EmptyState> :
        <div className="project-list">{results.map(item => <article key={item.id} className="project-row">
            <button className="project-open" onClick={() => openProject(item)}><ProjectThumbnail tool={item.tool} data={item.data}/><span><strong>{item.name}</strong><small>{item.tool === 'qr' ? 'QR code' : item.tool === 'barcode' ? 'Barcode' : 'Design'} · {new Date(item.updated).toLocaleDateString()}</small></span></button>
            <div className="row project-actions" role="group" aria-label={'Actions for ' + item.name}><button className={'icon-button' + (item.favorite ? ' favorite-on' : '')} aria-label={item.favorite ? 'Remove favorite' : 'Favorite'} title={item.favorite ? 'Remove favorite' : 'Favorite'} onClick={() => void update(() => putProject({ ...item, favorite: !item.favorite }), item.favorite ? 'Removed from favorites.' : 'Added to favorites.')}><Star size={16} fill={item.favorite ? 'currentColor' : 'none'}/></button>
              <button className="link-button" onClick={() => { setRename(item); setName(item.name); }}>Rename</button>
              <button className="icon-button" aria-label="Duplicate project" title="Duplicate project" onClick={() => void update(() => putProject(newProject(item.tool, item.data, item.name + ' copy')), 'Project duplicated.')}><Copy size={16}/></button>
              <button className="icon-button" aria-label="Export project" title="Export project" onClick={() => download(JSON.stringify({ version: 1, project: item }, null, 2), 'codeform-' + item.id + '.json', 'application/json')}><ArrowDownToLine size={16}/></button>
              <button className="icon-button destructive-icon" title="Delete project" aria-label="Delete project" onClick={() => setRemove(item)}><Trash2 size={16}/></button>
            </div>
          </article>)}</div>}
    </section>
    {remove && <Dialog title="Delete project" close={() => setRemove(undefined)}>
      <p className="dialog-copy">Delete “{remove.name}” from this device? This cannot be undone.</p>
      <div className="dialog-actions"><button className="button" autoFocus onClick={() => setRemove(undefined)}>Cancel</button><button className="button danger-button" onClick={() => { void update(() => deleteProject(remove.id), 'Project deleted.'); setRemove(undefined); }}>Delete project</button></div>
    </Dialog>}
    {rename && <Dialog title="Rename project" description="Give this saved project a recognizable name." close={() => setRename(undefined)}><form onSubmit={event => {
      event.preventDefault();
      if (name.trim()) { void update(() => putProject({ ...rename, name: name.trim(), updated: Date.now() }), 'Project renamed.'); setRename(undefined); }
    }}><Field name="Project name"><input autoFocus required maxLength={100} value={name} onChange={event => setName(event.target.value)}/></Field><div className="dialog-actions"><button type="button" className="button" onClick={() => setRename(undefined)}>Cancel</button><button className="button primary">Save name</button></div></form></Dialog>}
  </>;
}

function Templates({ openProject, notify }: Pick<Props, 'openProject' | 'notify'>) {
  return <>
    <PageHeading title="Templates" description="Choose a layout and customize it in Design Studio."/>
    <div className="template-grid">
      {templates.map(template => {
        const design = template.design();
        return <article className="panel template-card" key={template.name}>
          <div className={'template-art tone-' + template.tone}>
            <img src={svgUrl(designImage(design).svg)} width={design.width} height={design.height} alt={template.name + ' preview'}/>
          </div>
          <div className="template-copy">
            <div>
              <h2>{template.name}</h2>
              <p className="template-meta">{template.category}<span aria-hidden="true">·</span>{design.width} × {design.height} px</p>
            </div>
            <button className="button template-use" onClick={async () => {
              const item = newProject('studio', template.design(), template.name);
              try { await putProject(item); openProject(item); } catch (error) { notify(errorText(error), true); }
            }}>Use template <ArrowRight size={16}/></button>
          </div>
        </article>;
      })}
    </div>
  </>;
}

function Identifiers({ notify }: Pick<Props, 'notify'>) {
  const [tool, setTool] = useState('codes');
  const [mode, setMode] = useState('sequence');
  const [count, setCount] = useState(10);
  const [start, setStart] = useState(1);
  const [length, setLength] = useState(5);
  const [prefix, setPrefix] = useState('SKU-');
  const [suffix, setSuffix] = useState('');
  const [result, setResult] = useState<string[]>([]);
  const [value, setValue] = useState('');
  const [utm, setUtm] = useState({ source: '', medium: '', campaign: '', term: '', content: '' });
  const [error, setError] = useState('');
  const tabs = [['codes', 'Identifiers'], ['links', 'UTM links'], ['gtin', 'GTIN tools']];
  function generate(validate = false) {
    setError('');
    try {
      if (tool === 'codes') setResult(makeIdentifiers(mode, count, start, length, prefix, suffix));
      else if (tool === 'links') setResult([utmLink(value, utm)]);
      else if (validate) setResult([validateGtin(value) ? 'Valid GTIN check digit' : 'Invalid GTIN check digit']);
      else {
        if (![7, 11, 12, 13].includes(value.length)) throw new Error('Enter 7, 11, 12 or 13 digits before the check digit.');
        setResult([value + checkDigit(value)]);
      }
    } catch (error) { setResult([]); setError(errorText(error)); }
  }
  return <><PageHeading title="Custom Code Generator" description="Create identifiers, add campaign parameters, or check a GTIN."/>
    <div className="tool-workspace">
      <section className="panel utility-panel tool-input">
        <h2>Generator settings</h2>
        <div className="segmented-control" aria-label="Custom code tools">{tabs.map(([id, label]) => <button className={'button' + (tool === id ? ' active' : '')} aria-pressed={tool === id} key={id} onClick={() => { setTool(id); setResult([]); setError(''); setValue(''); }}>{label}</button>)}</div>
        <form className="utility-form" onSubmit={event => { event.preventDefault(); generate(); }}>
          {tool === 'codes' ? <>
            <Field name="Pattern"><select value={mode} onChange={event => setMode(event.target.value)}><option value="sequence">Sequential numbers</option><option value="random">Random alphanumeric</option><option value="uuid">UUID v4</option></select></Field>
            <div className="field-pair"><Field name="Prefix"><input value={prefix} maxLength={50} onChange={event => setPrefix(event.target.value)}/></Field><Field name="Suffix"><input value={suffix} maxLength={50} onChange={event => setSuffix(event.target.value)}/></Field></div>
            <div className="field-pair"><Field name="Quantity"><input type="number" min="1" max="1000" value={count} onChange={event => setCount(Number(event.target.value))}/></Field>{mode !== 'uuid' && <Field name="Minimum length"><input type="number" min="3" max="64" value={length} onChange={event => setLength(Number(event.target.value))}/></Field>}</div>
            {mode === 'sequence' && <Field name="Start at"><input type="number" min="0" value={start} onChange={event => setStart(Number(event.target.value))}/></Field>}
          </> : <Field name={tool === 'links' ? 'Destination URL' : 'Digits'}><input value={value} placeholder={tool === 'links' ? 'https://example.com' : '590123412345'} onChange={event => setValue(event.target.value)} required/></Field>}
          {tool === 'links' && Object.entries(utm).map(([key, text]) => <Field key={key} name={key[0].toUpperCase() + key.slice(1)}><input value={text} onChange={event => setUtm(previous => ({ ...previous, [key]: event.target.value }))}/></Field>)}
          <div className="row"><button className="button primary">{tool === 'gtin' ? 'Calculate check digit' : 'Generate'}</button>{tool === 'gtin' && <button className="button" type="button" onClick={() => generate(true)}>Validate full GTIN</button>}</div>
        </form>
        {error && <Message>{error}</Message>}
      </section>
      <section className="panel utility-panel tool-output"><div className="output-inner"><div className="spread"><h2>Results</h2>{result.length > 0 && <span className="collection-count">{result.length} generated</span>}</div>
        {result.length ? <><pre className="results-box">{result.join('\n')}</pre><div className="row"><button className="button" onClick={() => void navigator.clipboard.writeText(result.join('\n')).then(() => notify('Copied.'), error => notify(errorText(error), true))}><Copy size={16}/> Copy</button><button className="button" onClick={() => download(result.join('\n'), 'codeform-results.txt')}><ArrowDownToLine size={16}/> Download TXT</button></div></> : <EmptyState icon={Hash} title="Ready to generate" description="Generated values will appear here."/>}
      </div></section>
    </div>
  </>;
}

function Bulk({ notify }: Pick<Props, 'notify'>) {
  const [source, setSource] = useState('');
  const [rows, setRows] = useState<string[][]>();
  const [column, setColumn] = useState(0);
  const [header, setHeader] = useState(false);
  const [type, setType] = useState<'qr' | 'barcode'>('qr');
  const [format, setFormat] = useState('Code 128');
  const [name, setName] = useState('code');
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ count: number; issues: string[]; file: Blob }>();
  const [error, setError] = useState('');
  const worker = useRef<Worker | null>(null);
  const data = rows ?? source.split(/\r?\n/).map(value => [value]);
  const values = (header ? data.slice(1) : data).map(row => row[column] ?? '').filter(value => value.trim());
  const columns = Math.max(1, ...data.slice(0, 1001).map(row => row.length));
  useEffect(() => () => { worker.current?.terminate(); }, []);
  function stop() { worker.current?.terminate(); worker.current = null; setRunning(false); }
  function start() {
    if (!values.length || values.length > 1000) { setError('Enter between 1 and 1,000 nonempty values.'); return; }
    if (values.some(value => value.length > 3500)) { setError('A value exceeds 3,500 characters.'); return; }
    setError(''); setProgress(0); setResult(undefined); setRunning(true);
    const instance = new Worker(new URL('./batch.worker.ts', import.meta.url), { type: 'module' });
    worker.current = instance;
    instance.onmessage = ({ data }: MessageEvent<BatchResponse>) => {
      if (data.type === 'progress') { setProgress(data.completed); return; }
      if (data.type === 'error') setError(data.message);
      if (data.type === 'done') { setProgress(values.length); setResult(data); notify('Batch complete.'); }
      stop();
    };
    instance.onerror = () => { setError('The batch worker could not run.'); stop(); };
    instance.postMessage({ values, type, format, name } satisfies BatchRequest);
  }
  return <><PageHeading title="Bulk Generator" description="Generate up to 1,000 codes from one list and download them together."/>
    <div className="tool-workspace">
      <section className="panel utility-panel tool-input"><div className="spread"><h2>Batch data</h2><span className="collection-count" aria-live="polite">{values.length} values</span></div>
        <label className="button file-button batch-import"><FileUp size={19}/> Import CSV, JSON or TXT<input disabled={running} type="file" accept=".csv,.json,.txt" onChange={async event => {
          const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (!file) return;
          try {
            if (file.size > 2_000_000) throw new Error('The import must be under 2 MB.');
            const items = importRows(file.name.toLowerCase(), await file.text());
            setRows(items); setColumn(0); setHeader(file.name.toLowerCase().endsWith('.csv')); setError(''); setResult(undefined);
          } catch (error) { setError(errorText(error)); }
        }}/></label>
        {rows ? <><div className="field-pair"><Field name="Column"><select value={column} disabled={running} onChange={event => setColumn(Number(event.target.value))}>{Array.from({ length: Math.min(columns, 100) }, (_, index) => <option key={index} value={index}>{header ? rows[0]?.[index] || 'Column ' + (index + 1) : 'Column ' + (index + 1)}</option>)}</select></Field><button className="button" disabled={running} onClick={() => { setRows(undefined); setColumn(0); setHeader(false); }}>Clear import</button></div><label className="check-row"><input type="checkbox" checked={header} disabled={running} onChange={event => setHeader(event.target.checked)}/> First row contains headers</label></> :
          <Field name="Values, one per line"><textarea value={source} disabled={running} placeholder={'https://example.com/menu\nhttps://example.com/contact'} maxLength={2_000_000} onChange={event => setSource(event.target.value)}/></Field>}
        {rows && <div className="batch-sample"><strong>Imported values</strong><ul>{values.slice(0, 4).map((value, index) => <li key={index}>{value}</li>)}</ul>{values.length > 4 && <span className="small muted">+ {values.length - 4} more</span>}</div>}
        <h3 className="form-subheading">Output settings</h3>
        <div className="field-pair"><Field name="Code type"><select disabled={running} value={type} onChange={event => setType(event.target.value as typeof type)}><option value="qr">QR code</option><option value="barcode">Barcode</option></select></Field><Field name="Filename prefix"><input value={name} disabled={running} maxLength={50} onChange={event => setName(event.target.value)}/></Field></div>
        {type === 'barcode' && <Field name="Barcode format"><select disabled={running} value={format} onChange={event => setFormat(event.target.value)}>{barcodeFormats.map(([, label]) => <option key={label}>{label}</option>)}</select></Field>}
        <div className="row"><button className="button primary" disabled={running || !values.length} onClick={start}>Generate batch</button>{running && <button className="button" onClick={stop}>Cancel</button>}</div>
        {error && <Message>{error}</Message>}
      </section>
      <section className="panel utility-panel tool-output"><div className="output-inner"><h2>Batch output</h2>
        {running && <><progress value={progress} max={values.length}/><p role="status">Processed {progress} of {values.length} values</p></>}
        {result ? <><Message tone="success"><strong>{result.count} SVG files · {result.issues.length} skipped</strong></Message><button className="button primary" onClick={() => download(result.file, 'codeform-batch.zip')}><ArrowDownToLine size={16}/> Download ZIP</button><button className="button" onClick={() => download([csvRow(['Issue']), ...result.issues.map(issue => csvRow([issue]))].join('\r\n'), 'batch-issues.csv', 'text/csv')} disabled={!result.issues.length}>Export issues</button>{result.issues.length > 0 && <ul className="issue-list">{result.issues.slice(0, 12).map(issue => <li key={issue}>{issue}</li>)}</ul>}</> :
          !running && <EmptyState icon={Layers3} title="Ready for your batch" description="Your ZIP will include SVG images and a CSV report for duplicate or invalid rows."/>}
      </div></section>
    </div>
  </>;
}

export default function Tools({ page, notify, navigate, openProject, printImage }: Props) {
  if (page === 'projects') return <Projects openProject={openProject} notify={notify} navigate={navigate}/>;
  if (page === 'templates') return <Templates openProject={openProject} notify={notify}/>;
  if (page === 'identifiers') return <Identifiers notify={notify}/>;
  if (page === 'bulk') return <Bulk notify={notify}/>;
  return <Print image={printImage}/>;
}
