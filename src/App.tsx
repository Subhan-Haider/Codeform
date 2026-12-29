import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowDownToLine, Barcode, Boxes, ChevronRight, CircleCheck, CircleHelp, CircleAlert, Command, Folder, Grid2X2, Hash, Layers3, LayoutTemplate, Menu, Moon, PanelLeftClose, PanelLeftOpen, PenTool, Printer, QrCode, ReceiptText, ScanLine, Search, Settings, Sun, WifiOff, X } from 'lucide-react';
import Generator from './Generator.tsx';
import { Dialog, PageHeading, Field } from './ui.tsx';
import type { Project } from './lib/projects.ts';
import type { SymbolImage } from './lib/symbols.ts';

const Tools = lazy(() => import('./Tools.tsx'));
const Studio = lazy(() => import('./Studio.tsx'));
const Inventory = lazy(() => import('./Inventory.tsx'));
const Invoice = lazy(() => import('./Invoice.tsx'));

const sections = [
  { name: 'Workspace', items: [
    { id: 'projects', label: 'My projects', icon: Folder },
    { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  ] },
  { name: 'Create', items: [
    { id: 'qr', label: 'QR code generator', icon: QrCode },
    { id: 'barcode', label: 'Barcode generator', icon: Barcode },
    { id: 'identifiers', label: 'Custom codes', icon: Hash },
    { id: 'bulk', label: 'Bulk generator', icon: Layers3 },
    { id: 'studio', label: 'Design studio', icon: PenTool },
  ] },
  { name: 'Utilities', items: [
    { id: 'scanner', label: 'Scanner', icon: ScanLine },
    { id: 'print', label: 'Printing center', icon: Printer },
  ] },
  { name: 'Business', items: [
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'invoice', label: 'Invoice maker', icon: ReceiptText },
  ] },
];
const directory = { id: 'tools', label: 'All tools', icon: Grid2X2 };
const pages = [...sections.flatMap(item => item.items), directory, { id: 'settings', label: 'Settings', icon: Settings }, { id: 'help', label: 'Help & documentation', icon: CircleHelp }];
const mainLinks = [
  { id: 'qr', label: 'QR codes', icon: QrCode },
  { id: 'barcode', label: 'Barcodes', icon: Barcode },
  { id: 'scanner', label: 'Scanner', icon: ScanLine },
  { id: 'projects', label: 'My projects', icon: Folder },
  directory,
];
const locationPage = () => pages.find(item => item.id === location.hash.slice(1))?.id ?? 'qr';
type Theme = 'light' | 'dark' | 'system';

function readTheme(): Theme {
  try {
    const value = localStorage.getItem('codeform-theme');
    if (value === 'dark' || value === 'light') return value;
  } catch { /* browser storage may be disabled */ }
  return 'system';
}

export default function App() {
  const [page, setPage] = useState(locationPage);
  const [project, setProject] = useState<Project>();
  const [editingKey, setEditingKey] = useState(0);
  const [printImage, setPrintImage] = useState<SymbolImage>();
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState('');
  const [sidebar, setSidebar] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState(readTheme);
  const [online, setOnline] = useState(navigator.onLine);
  const [toast, setToast] = useState<{ message: string; error?: boolean }>();
  const pageMeta = pages.find(item => item.id === page)!;
  const directoryActive = page === 'tools' || (sections.some(group => group.items.some(item => item.id === page)) && !mainLinks.some(item => item.id === page));
  const match = pages.filter(item => item.label.toLowerCase().includes(query.trim().toLowerCase()));
  const notify = (message: string, error?: boolean) => setToast({ message, error });

  useEffect(() => {
    const sync = () => { setPage(locationPage()); setSidebar(false); };
    const network = () => setOnline(navigator.onLine);
    const key = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setQuery('');
        setPalette(current => !current);
      }
    };
    window.addEventListener('hashchange', sync);
    window.addEventListener('online', network);
    window.addEventListener('offline', network);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('online', network);
      window.removeEventListener('offline', network);
      window.removeEventListener('keydown', key);
    };
  }, []);

  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => { document.documentElement.dataset.theme = theme === 'system' ? media.matches ? 'dark' : 'light' : theme; };
    apply();
    try { localStorage.setItem('codeform-theme', theme); } catch { /* preference remains in memory */ }
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  useEffect(() => { document.title = 'Codeform · ' + pageMeta.label; }, [pageMeta.label]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  function navigate(id: string, item?: Project) {
    if (item || id !== page) {
      setProject(item);
      setEditingKey(value => value + 1);
    }
    if (id !== page) window.scrollTo(0, 0);
    location.hash = id;
    setPage(id);
    setPalette(false);
    setSidebar(false);
  }

  const handlePrint = (image: SymbolImage) => { setPrintImage(image); navigate('print'); };
  const openProject = (item: Project) => navigate(item.tool, item);

  return <div className={'app-shell' + (collapsed ? ' nav-collapsed' : '')}>
    <a href="#main-content" className="skip-link" onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus(); }}>Skip to content</a>
    {sidebar && <button className="nav-backdrop" onClick={() => setSidebar(false)} aria-label="Close navigation"/>}
    <aside className={'sidebar' + (sidebar ? ' sidebar-open' : '')} aria-label="Workspace navigation">
      <div className="brand-row">
        <a className="brand" href="#qr" aria-label="Codeform home" onClick={event => { event.preventDefault(); navigate('qr'); }}><img src="/codeform.svg" alt="" width="34" height="34"/><span>codeform</span></a>
        <button className="icon-button desktop-collapse" title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(current => !current)}>{collapsed ? <PanelLeftOpen size={17}/> : <PanelLeftClose size={17}/>}</button>
        <button className="icon-button mobile-dismiss" title="Close navigation" aria-label="Close navigation" onClick={() => setSidebar(false)}><X size={18}/></button>
      </div>
      <nav className="side-nav">
        {mainLinks.map(({ id, icon: Icon, label }) => <a className={'nav-item' + (id === page || (id === 'tools' && directoryActive) ? ' current' : '')} key={id} href={'#' + id} title={label} aria-current={id === page ? 'page' : undefined} onClick={event => { event.preventDefault(); navigate(id); }}><Icon size={18}/><span>{label}</span></a>)}
      </nav>
      <div className="sidebar-bottom">
        <a className={'nav-item' + (page === 'settings' ? ' current' : '')} href="#settings" title="Settings" onClick={event => { event.preventDefault(); navigate('settings'); }}><Settings size={18}/><span>Settings</span></a>
        <a className={'nav-item' + (page === 'help' ? ' current' : '')} href="#help" title="Help & documentation" onClick={event => { event.preventDefault(); navigate('help'); }}><CircleHelp size={18}/><span>Help</span></a>
      </div>
    </aside>

    <div className="app-content">
      <header className="topbar">
        <div className="header-start">
          <button className="icon-button mobile-menu" title="Open navigation" aria-label="Open navigation" onClick={() => setSidebar(true)}><Menu size={21}/></button>
          <a className="brand mobile-brand" href="#qr" aria-label="Codeform home" onClick={event => { event.preventDefault(); navigate('qr'); }}><img src="/codeform.svg" alt="" width="27" height="27"/><span>codeform</span></a>
        </div>
        <div className="topbar-actions">
          {!online && <span className="offline-badge"><WifiOff size={15}/> Offline</span>}
          <button className="search-trigger" onClick={() => { setQuery(''); setPalette(true); }} aria-label="Search tools"><Search size={17}/><span>Search</span><kbd><Command size={11}/> K</kbd></button>
          <button className="icon-button theme-trigger" aria-label="Toggle color theme" title="Toggle color theme" onClick={() => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Moon size={18}/> : <Sun size={18}/>}</button>
        </div>
      </header>
      <main id="main-content" className={'main-content' + (page === 'qr' || page === 'barcode' ? ' generator-page' : '')} tabIndex={-1}>
        <Suspense fallback={<div className="panel loading" role="status">Loading tool…</div>}>
          {page === 'qr' || page === 'barcode' ? <Generator key={page + editingKey} mode={page} project={project?.tool === page ? project : undefined} notify={notify} print={handlePrint} onSave={setProject}/> :
            page === 'tools' ? <>
              <PageHeading title="All tools" description="Find tools for codes, design, printing and business."/>
              <div className="tool-directory">
                {sections.map(({ name, items }) => <section className="panel directory-group" key={name}>
                  <h2>{name}</h2>
                  {items.map(({ id, label, icon: Icon }) => <a key={id} href={'#' + id} onClick={event => { event.preventDefault(); navigate(id); }}><Icon size={18}/>{label}<ChevronRight size={15}/></a>)}
                </section>)}
              </div>
            </> :
            page === 'studio' ? <Studio key={page + editingKey} project={project?.tool === page ? project : undefined} notify={notify} onSave={setProject} print={handlePrint}/> :
            page === 'inventory' ? <Inventory notify={notify} openProject={openProject}/> :
            page === 'invoice' ? <Invoice notify={notify}/> :
            page === 'settings' ? <>
              <PageHeading title="Settings" description="Set up this browser’s Codeform workspace."/>
              <section className="panel utility-panel settings-panel"><h2>Appearance</h2><Field name="Color theme"><select value={theme} onChange={event => setTheme(event.target.value as Theme)}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></Field><h2>Local storage</h2><p className="muted">Saved projects are stored in this browser. Export project files from My projects to keep a backup.</p><button className="button" onClick={() => navigate('projects')}><Folder size={17}/> Open projects</button></section>
            </> : page === 'help' ? <>
              <PageHeading title="Help & documentation" description="Create, check and export codes from your local workspace."/>
              <section className="panel utility-panel help-panel">
                <details open><summary>What can a static QR code contain?</summary><p>It stores data such as contact details, text or a Wi-Fi configuration, or a link to a page hosted elsewhere. The encoded data cannot be changed after printing.</p></details>
                <details><summary>Does scan verified certify print quality?</summary><p>Codeform attempted to decode a rendered image and compare its content against the original. Test your final print with the scanner you plan to use. Certified verification requires purpose-built hardware.</p></details>
                <details><summary>How do I print at the correct scale?</summary><p>Choose paper and label dimensions in Printing Center. In the browser print dialog, select the matching paper and actual size or 100% scale. Turn off headers and footers.</p></details>
                <details><summary>Where is my workspace saved?</summary><p>Projects are kept in this browser. Use the project export action to download a backup before changing browsers or clearing site data.</p></details>
                <details><summary>How do I get a retail product identifier?</summary><p>Codeform creates barcode images and checks supported digits. <a href="https://www.gs1us.org/faqs/gs1-company-prefix-barcodes-and-indentification" target="_blank" rel="noreferrer">GS1 US explains GTIN licensing and ownership.</a></p></details>
                <div className="row"><button className="button" onClick={() => navigate('qr')}><QrCode size={17}/> Generate a QR code</button><button className="button" onClick={() => navigate('print')}><ArrowDownToLine size={17}/> Prepare a print sheet</button></div>
              </section>
            </> : <Tools page={page} notify={notify} navigate={navigate} openProject={openProject} printImage={printImage}/>}
        </Suspense>
      </main>
    </div>
    {palette && <Dialog title="Search tools" close={() => setPalette(false)}>
      <form onSubmit={event => { event.preventDefault(); if (match[0]) navigate(match[0].id); }}><Field name="Tool name"><input autoFocus value={query} placeholder="Try scanner or templates" onChange={event => setQuery(event.target.value)}/></Field></form>
      <div className="command-list">{match.length ? match.map(({id, icon: Icon, label}) => <button key={id} onClick={() => navigate(id)}><Icon size={18}/>{label}<ChevronRight size={15}/></button>) : <p className="muted">No matching tools.</p>}</div>
    </Dialog>}
    {toast && <div className={'toast' + (toast.error ? ' toast-error' : '')} role={toast.error ? 'alert' : 'status'}>{toast.error ? <CircleAlert size={19}/> : <CircleCheck size={19}/>}<span>{toast.message}</span><button className="icon-button" aria-label="Dismiss notification" onClick={() => setToast(undefined)}><X size={16}/></button></div>}
  </div>;
}
