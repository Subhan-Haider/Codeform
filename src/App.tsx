import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, Barcode, Boxes, ChevronRight, CircleCheck, CircleHelp, CircleAlert, Ellipsis, Folder, Monitor, Grid2X2, Hash, Layers3, LayoutTemplate, Moon, PenTool, Printer, QrCode, ReceiptText, Search, Settings, Sun, WifiOff, X } from 'lucide-react';
import Generator from './Generator.tsx';
import { Dialog, EmptyState, LoadingState, PageHeading, Field } from './ui.tsx';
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
const directory = { id: 'tools', label: 'All tools', description: 'Browse the complete workspace', icon: Grid2X2 };
const pages = [...sections.flatMap(item => item.items), directory, { id: 'settings', label: 'Settings', description: 'Appearance and local storage', icon: Settings }, { id: 'help', label: 'Help & documentation', description: 'Answers and workspace guidance', icon: CircleHelp }];
const mainLinks = [
  { id: 'qr', label: 'QR codes' },
  { id: 'barcode', label: 'Barcodes' },
  { id: 'projects', label: 'My projects' },
  directory,
];
const locationPage = () => pages.find(item => item.id === location.hash.slice(1))?.id ?? 'qr';
type Theme = 'light' | 'dark' | 'system';
const themeOptions = [
  { id: 'system', label: 'System', icon: Monitor },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
] as const;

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
  const menuTrigger = useRef<HTMLButtonElement>(null);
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
            {mainLinks.map(({ id, label }) => <a className={'nav-item' + (id === page || (id === 'tools' && directoryActive) ? ' current' : '')} key={id} href={'#' + id} aria-current={id === page ? 'page' : undefined} onClick={event => { event.preventDefault(); navigate(id); }}>{label}</a>)}
          </nav>
          <div className="topbar-actions">
            {!online && <span className="offline-badge"><WifiOff size={15}/> Offline</span>}
            <button className="search-trigger" onClick={() => { setQuery(''); setPalette(true); setMenuOpen(false); }} aria-label="Search tools" aria-keyshortcuts="Control+K Meta+K"><Search size={17}/><span>Search</span></button>
            <button className="icon-button" aria-label="Toggle color theme" title="Toggle color theme" onClick={() => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' || (theme === 'system' && systemDark) ? <Moon size={18}/> : <Sun size={18}/>}</button>
            <button ref={menuTrigger} className={'icon-button' + (menuOpen || page === 'settings' || page === 'help' ? ' current' : '')} title={menuOpen ? 'Close navigation' : 'Settings and help'} aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls={menuOpen ? 'workspace-navigation' : undefined} onClick={() => setMenuOpen(current => !current)}>{menuOpen ? <X size={19}/> : <Ellipsis size={21}/>}</button>
          </div>
        </div>
        {menuOpen && <>
          <button className="nav-backdrop" onClick={() => setMenuOpen(false)} aria-label="Dismiss navigation" tabIndex={-1}/>
          <nav className="utility-navigation" id="workspace-navigation" aria-label="Workspace navigation" onKeyDown={event => { if (event.key === 'Escape') menuTrigger.current?.focus(); }}>
            <a className={'nav-item' + (page === 'settings' ? ' current' : '')} href="#settings" aria-current={page === 'settings' ? 'page' : undefined} onClick={event => { event.preventDefault(); navigate('settings'); }}><Settings size={19}/><span>Settings</span></a>
            <a className={'nav-item' + (page === 'help' ? ' current' : '')} href="#help" aria-current={page === 'help' ? 'page' : undefined} onClick={event => { event.preventDefault(); navigate('help'); }}><CircleHelp size={19}/><span>Help</span></a>
          </nav>
        </>}
      </header>
      <main id="main-content" className={'main-content' + (page === 'qr' || page === 'barcode' ? ' generator-page' : '')} tabIndex={-1}>
        <Suspense fallback={<div className="panel loading"><LoadingState text="Loading tool…"/></div>}>
          {page === 'qr' || page === 'barcode' ? <Generator key={page + editingKey} mode={page} project={project?.tool === page ? project : undefined} notify={notify} print={handlePrint} onSave={setProject}/> :
            page === 'tools' ? <>
              <PageHeading title="All tools" description="Find tools for codes, design, printing and business."/>
              <div className="tool-directory">
                {sections.map(({ name, items }) => <section className={'panel directory-group directory-' + name.toLowerCase()} key={name}>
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
              <div className="preferences-layout">
                <section className="panel preferences-panel">
                  <div className="preference-header"><span className="section-icon"><Sun size={19}/></span><div><h2>Appearance</h2><p className="muted">Choose how Codeform looks on this device.</p></div>
                    <Field name="Color theme"><select value={theme} onChange={event => setTheme(event.target.value as Theme)}>{themeOptions.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></Field>
                  </div>
                  <div className="theme-options" role="group" aria-label="Appearance previews">
                    {themeOptions.map(({id, label, icon: Icon}) => <button key={id} className={'theme-option' + (theme === id ? ' selected' : '')} aria-pressed={theme === id} onClick={() => setTheme(id)}>
                      <span className={'theme-example theme-' + id} aria-hidden><span className="example-header"/><span className="example-main"><span/><span/></span><span className="example-action"/></span>
                      <span className="theme-option-label"><Icon size={17}/>{label}{theme === id && <CircleCheck size={16} className="theme-choice-check"/>}</span>
                    </button>)}
                  </div>
                </section>
                <section className="panel preferences-panel storage-panel">
                  <div className="preference-header"><span className="section-icon"><Folder size={19}/></span><div><h2>Local storage</h2><p className="muted">Saved projects are stored in this browser. Export project files to keep a backup.</p></div></div>
                  <button className="button" onClick={() => navigate('projects')}><Folder size={17}/> Open projects <ChevronRight size={16}/></button>
                </section>
              </div>
            </> : page === 'help' ? <>
              <PageHeading title="Help & documentation" description="Create, check and export codes from your local workspace."/>
              <div className="help-layout"><section className="panel utility-panel help-panel"><h2>Frequently asked questions</h2>
                <details open><summary>What can a static QR code contain?</summary><p>It stores data such as contact details, text or a Wi-Fi configuration, or a link to a page hosted elsewhere. The encoded data cannot be changed after printing.</p></details>
                <details><summary>Does scan verified certify print quality?</summary><p>Codeform attempted to decode a rendered image and compare its content against the original. Test your final print with the scanner you plan to use. Certified verification requires purpose-built hardware.</p></details>
                <details><summary>How do I print at the correct scale?</summary><p>Choose paper and label dimensions in Printing Center. In the browser print dialog, select the matching paper and actual size or 100% scale. Turn off headers and footers.</p></details>
                <details><summary>Where is my workspace saved?</summary><p>Projects are kept in this browser. Use the project export action to download a backup before changing browsers or clearing site data.</p></details>
                <details><summary>How do I get a retail product identifier?</summary><p>Codeform creates barcode images and checks supported digits. <a href="https://www.gs1us.org/faqs/gs1-company-prefix-barcodes-and-indentification" target="_blank" rel="noreferrer">GS1 US explains GTIN licensing and ownership.</a></p></details>
                </section><section className="panel utility-panel help-actions"><h2>Open a tool</h2>
                  <button className="button" onClick={() => navigate('qr')}><QrCode size={19}/> Generate a QR code <ChevronRight size={16}/></button>
                  <button className="button" onClick={() => navigate('barcode')}><Barcode size={19}/> Generate a barcode <ChevronRight size={16}/></button>
                  <button className="button" onClick={() => navigate('print')}><ArrowDownToLine size={19}/> Prepare a print sheet <ChevronRight size={16}/></button>
                  <button className="button" onClick={() => navigate('projects')}><Folder size={19}/> Open projects <ChevronRight size={16}/></button>
                </section></div>
            </> : <Tools page={page} notify={notify} navigate={navigate} openProject={openProject} printImage={printImage}/>}
        </Suspense>
      </main>
    </div>
    <footer className="site-footer">
      <div className="site-footer-inner">
        <span className="footer-brand"><img src="/codeform.svg" alt="" width="26" height="26"/> codeform</span>
        <nav className="footer-links" aria-label="Footer">
          <a href="https://support.subhanh.com/">Help &amp; Support</a>
          <a href="https://about.subhanh.com/">About</a>
          <a href="https://privacy.subhanh.com/">Privacy &amp; Terms</a>
          <a href="https://github.com/Subhan-Haider/Codeform">GitHub</a>
        </nav>
      </div>
    </footer>
    {palette && <Dialog title="Search tools" description="Find any generator, design tool or setting." className="search-dialog" close={() => setPalette(false)}>
      <form onSubmit={event => { event.preventDefault(); if (match[0]) navigate(match[0].id); }}><Field name="Tool name"><span className="input-icon"><Search size={18}/><input autoFocus value={query} placeholder="Try barcodes or templates" onChange={event => setQuery(event.target.value)}/></span></Field></form>
      <div className="command-list">{match.length ? match.map(({id, icon: Icon, label, description}) => <button key={id} onClick={() => navigate(id)}><span className="command-icon"><Icon size={18}/></span><span className="command-copy"><strong>{label}</strong><small>{description}</small></span><ChevronRight size={15}/></button>) : <EmptyState icon={Search} title="No matching tools." description="Try a different tool name."/>}</div>
    </Dialog>}
    {toast && <div className={'toast' + (toast.error ? ' toast-error' : '')} role={toast.error ? 'alert' : 'status'}>{toast.error ? <CircleAlert size={19}/> : <CircleCheck size={19}/>}<span>{toast.message}</span><button className="icon-button" aria-label="Dismiss notification" onClick={() => setToast(undefined)}><X size={16}/></button></div>}
  </div>;
}
