import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowDownToLine, Barcode, Boxes, ChevronRight, CircleCheck, CircleHelp, CircleAlert, Command, Folder, Grid2X2, Hash, Layers3, LayoutTemplate, Menu, Moon, PenTool, Printer, QrCode, ReceiptText, Search, Settings, Sun, WifiOff, X } from 'lucide-react';
import Generator from './Generator.tsx';
import { Dialog, PageHeading, Field } from './ui.tsx';
import type { Project } from './lib/projects.ts';
import type { SymbolImage } from './lib/symbols.ts';

const Tools = lazy(() => import('./Tools.tsx'));
const Studio = lazy(() => import('./Studio.tsx'));
const Inventory = lazy(() => import('./Inventory.tsx'));
const Invoice = lazy(() => import('./Invoice.tsx'));

const sections = [
  { name: 'Create', items: [
    { id: 'qr', label: 'QR code generator', description: 'Create scannable links and text', icon: QrCode },
    { id: 'barcode', label: 'Barcode generator', description: 'Generate retail and asset codes', icon: Barcode },
    { id: 'identifiers', label: 'Custom codes', description: 'Identifiers, links and check digits', icon: Hash },
    { id: 'bulk', label: 'Bulk generator', description: 'Create codes from a list', icon: Layers3 },
    { id: 'studio', label: 'Design studio', description: 'Edit labels and artwork', icon: PenTool },
  ] },
  { name: 'Workspace', items: [
    { id: 'projects', label: 'My projects', description: 'Reopen and organize saved work', icon: Folder },
    { id: 'templates', label: 'Templates', description: 'Start with a prebuilt design', icon: LayoutTemplate },
  ] },
  { name: 'Utilities', items: [
    { id: 'print', label: 'Printing center', description: 'Arrange artwork on paper', icon: Printer },
  ] },
  { name: 'Business', items: [
    { id: 'inventory', label: 'Inventory', description: 'Manage products and stock', icon: Boxes },
    { id: 'invoice', label: 'Invoice maker', description: 'Create printable invoices', icon: ReceiptText },
  ] },
];
const directory = { id: 'tools', label: 'All tools', icon: Grid2X2 };
const pages = [...sections.flatMap(item => item.items), directory, { id: 'settings', label: 'Settings', icon: Settings }, { id: 'help', label: 'Help & documentation', icon: CircleHelp }];
const mainLinks = [
  { id: 'qr', label: 'QR codes', icon: QrCode },
  { id: 'barcode', label: 'Barcodes', icon: Barcode },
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(readTheme);
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  const [online, setOnline] = useState(navigator.onLine);
  const [toast, setToast] = useState<{ message: string; error?: boolean }>();
  const pageMeta = pages.find(item => item.id === page)!;
  const directoryActive = page === 'tools' || (sections.some(group => group.items.some(item => item.id === page)) && !mainLinks.some(item => item.id === page));
  const match = pages.filter(item => item.label.toLowerCase().includes(query.trim().toLowerCase()));
  const notify = (message: string, error?: boolean) => setToast({ message, error });

  useEffect(() => {
    const sync = () => { setPage(locationPage()); setMenuOpen(false); };
    const network = () => setOnline(navigator.onLine);
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setQuery('');
        setMenuOpen(false);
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
    const apply = () => { document.documentElement.dataset.theme = theme === 'system' ? media.matches ? 'dark' : 'light' : theme; setSystemDark(media.matches); };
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
    setMenuOpen(false);
  }

  const handlePrint = (image: SymbolImage) => { setPrintImage(image); navigate('print'); };
  const openProject = (item: Project) => navigate(item.tool, item);

  return <div className="app-shell">
    <a href="#main-content" className="skip-link" onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus(); }}>Skip to content</a>
    <div className="app-content">
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href="#qr" aria-label="Codeform home" onClick={event => { event.preventDefault(); navigate('qr'); }}><img src="/codeform.svg" alt="" width="34" height="34"/><span>codeform</span></a>
          <nav className="primary-navigation" aria-label="Main tools">
            {mainLinks.map(({ id, icon: Icon, label }) => <a className={'nav-item' + (id === page || (id === 'tools' && directoryActive) ? ' current' : '')} key={id} href={'#' + id} aria-current={id === page ? 'page' : undefined} onClick={event => { event.preventDefault(); navigate(id); }}><Icon size={17}/><span>{label}</span></a>)}
          </nav>
          <div className="topbar-actions">
            {!online && <span className="offline-badge"><WifiOff size={15}/> Offline</span>}
            <button className="search-trigger" onClick={() => { setQuery(''); setPalette(true); setMenuOpen(false); }} aria-label="Search tools"><Search size={17}/><span>Search</span><kbd><Command size={11}/> K</kbd></button>
            <button className="icon-button theme-trigger" aria-label="Toggle color theme" title="Toggle color theme" onClick={() => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' || (theme === 'system' && systemDark) ? <Moon size={18}/> : <Sun size={18}/>}</button>
            <a className={'icon-button desktop-preference' + (page === 'settings' ? ' current' : '')} aria-label="Settings" title="Settings" href="#settings" aria-current={page === 'settings' ? 'page' : undefined} onClick={event => { event.preventDefault(); navigate('settings'); }}><Settings size={19}/></a>
            <a className={'icon-button desktop-preference' + (page === 'help' ? ' current' : '')} aria-label="Help" title="Help" href="#help" aria-current={page === 'help' ? 'page' : undefined} onClick={event => { event.preventDefault(); navigate('help'); }}><CircleHelp size={19}/></a>
            <button className="icon-button mobile-menu" title={menuOpen ? 'Close navigation' : 'Open navigation'} aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls="workspace-navigation" onClick={() => setMenuOpen(current => !current)}>{menuOpen ? <X size={21}/> : <Menu size={21}/>}</button>
          </div>
        </div>
        {menuOpen && <>
          <button className="nav-backdrop" onClick={() => setMenuOpen(false)} aria-label="Close navigation" tabIndex={-1}/>
          <nav className="mobile-navigation" id="workspace-navigation" aria-label="Workspace navigation">
            <a className={'nav-item' + (page === 'settings' ? ' current' : '')} href="#settings" aria-current={page === 'settings' ? 'page' : undefined} onClick={event => { event.preventDefault(); navigate('settings'); }}><Settings size={19}/><span>Settings</span></a>
            <a className={'nav-item' + (page === 'help' ? ' current' : '')} href="#help" aria-current={page === 'help' ? 'page' : undefined} onClick={event => { event.preventDefault(); navigate('help'); }}><CircleHelp size={19}/><span>Help</span></a>
          </nav>
        </>}
      </header>
      <main id="main-content" className={'main-content' + (page === 'qr' || page === 'barcode' ? ' generator-page' : '')} tabIndex={-1}>
        <Suspense fallback={<div className="panel loading" role="status">Loading tool…</div>}>
          {page === 'qr' || page === 'barcode' ? <Generator key={page + editingKey} mode={page} project={project?.tool === page ? project : undefined} notify={notify} print={handlePrint} onSave={setProject}/> :
            page === 'tools' ? <>
              <PageHeading title="All tools" description="Find tools for codes, design, printing and business."/>
              <div className="panel tool-directory">
                {sections.map(({ name, items }) => <section className={'directory-group directory-' + name.toLowerCase()} key={name}>
                  <h2>{name}</h2>
                  {items.map(({ id, label, description, icon: Icon }) => <a key={id} href={'#' + id} aria-label={label} onClick={event => { event.preventDefault(); navigate(id); }}><span className="directory-icon"><Icon size={19}/></span><span className="directory-copy"><strong>{label}</strong><small>{description}</small></span><ChevronRight size={16}/></a>)}
                </section>)}
              </div>
            </> :
            page === 'studio' ? <Studio key={page + editingKey} project={project?.tool === page ? project : undefined} notify={notify} onSave={setProject} print={handlePrint}/> :
            page === 'inventory' ? <Inventory notify={notify} openProject={openProject}/> :
            page === 'invoice' ? <Invoice notify={notify}/> :
            page === 'settings' ? <>
              <PageHeading title="Settings" description="Set up this browser’s Codeform workspace."/>
              <section className="panel utility-panel settings-panel"><h2 className="settings-heading"><Sun size={19}/> Appearance</h2><Field name="Color theme"><select value={theme} onChange={event => setTheme(event.target.value as Theme)}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></Field><h2 className="settings-heading"><Folder size={19}/> Local storage</h2><p className="muted">Saved projects are stored in this browser. Export project files from My projects to keep a backup.</p><button className="button" onClick={() => navigate('projects')}><Folder size={17}/> Open projects</button></section>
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
      <form onSubmit={event => { event.preventDefault(); if (match[0]) navigate(match[0].id); }}><Field name="Tool name"><input autoFocus value={query} placeholder="Try barcodes or templates" onChange={event => setQuery(event.target.value)}/></Field></form>
      <div className="command-list">{match.length ? match.map(({id, icon: Icon, label}) => <button key={id} onClick={() => navigate(id)}><Icon size={18}/>{label}<ChevronRight size={15}/></button>) : <p className="muted">No matching tools.</p>}</div>
    </Dialog>}
    {toast && <div className={'toast' + (toast.error ? ' toast-error' : '')} role={toast.error ? 'alert' : 'status'}>{toast.error ? <CircleAlert size={19}/> : <CircleCheck size={19}/>}<span>{toast.message}</span><button className="icon-button" aria-label="Dismiss notification" onClick={() => setToast(undefined)}><X size={16}/></button></div>}
  </div>;
}
