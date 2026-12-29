import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowRight, Barcode, Bookmark, ChevronDown, CircleAlert, CircleCheck, Expand, FileImage, Grid2X2, ImagePlus, Link2, LockKeyhole, Mail, MessageSquare, QrCode, RotateCcw, ScanLine, Settings2, Text, UserRound, Wifi } from 'lucide-react';
import { buildQr, barcodeFormats, contrastRatio, defaultAppearance, defaultBarcode, defaultPayload, findBarcode, logoIcons, logoShapes, socialLogoIcons } from './lib/symbols.ts';
import type { Appearance, BarcodeOptions, SymbolImage } from './lib/symbols.ts';
import { contentTypes, payloadFor } from './lib/payload.ts';
import type { Fields } from './lib/payload.ts';
import { exportSymbol, rasterFile, rasterImageAccept, svgUrl } from './lib/files.ts';
import { newProject, putProject } from './lib/projects.ts';
import type { Project } from './lib/projects.ts';
import { ColorField, Dialog, Field, Message, PageHeading, errorText } from './ui.tsx';
import type { Notice } from './ui.tsx';

type QrDraft = { type: string; fields: Fields; appearance: Appearance };
type BarcodeDraft = { format: string; value: string; options: BarcodeOptions };
const baseQr: QrDraft = { type: 'url', fields: { value: defaultPayload }, appearance: defaultAppearance };
const baseBarcode: BarcodeDraft = { format: 'Code 128', value: 'CODEFORM-001', options: defaultBarcode };
const commonQrTypes = [
  { id: 'url', label: 'Website', icon: Link2 },
  { id: 'text', label: 'Text', icon: Text },
  { id: 'wifi', label: 'Wi-Fi', icon: Wifi },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'sms', label: 'SMS', icon: MessageSquare },
  { id: 'vcard', label: 'Contact', icon: UserRound },
];
const commonBarcodeFormats = [
  { id: 'Code 128', label: 'Code 128', icon: Barcode },
  { id: 'EAN-13', label: 'EAN-13', icon: Barcode },
  { id: 'UPC-A', label: 'UPC-A', icon: Barcode },
  { id: 'Code 39', label: 'Code 39', icon: Barcode },
  { id: 'Data Matrix', label: 'Data Matrix', icon: Grid2X2 },
  { id: 'PDF417', label: 'PDF417', icon: Barcode },
];
const patterns = [
  { value: 'square', label: 'Square' },
  { value: 'rounded', label: 'Rounded' },
  { value: 'circle', label: 'Dots' },
] as const;

function getQrDraft(data: unknown): QrDraft {
  const draft = data as Partial<QrDraft> | undefined;
  if (!draft?.type || !contentTypes.some(item => item.id === draft.type)) return baseQr;
  const fields = Object.fromEntries(Object.entries(draft.fields ?? {}).filter(([, value]) => typeof value === 'string'));
  const appearance = { ...defaultAppearance };
  Object.entries(appearance).forEach(([key, value]) => {
    const candidate = draft.appearance?.[key as keyof Appearance];
    if (typeof candidate === typeof value) Object.assign(appearance, { [key]: candidate });
  });
  return { type: draft.type, fields, appearance };
}
function getBarcodeDraft(data: unknown): BarcodeDraft {
  const draft = data as Partial<BarcodeDraft> | undefined;
  if (!draft?.format || !findBarcode(draft.format) || typeof draft.value !== 'string') return baseBarcode;
  const options = { ...defaultBarcode };
  Object.entries(options).forEach(([key, value]) => {
    const candidate = draft.options?.[key as keyof BarcodeOptions];
    if (typeof candidate === typeof value) Object.assign(options, { [key]: candidate });
  });
  return { format: draft.format, value: draft.value, options };
}

function focusContent(fields: HTMLDivElement | null) {
  const input = fields?.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea');
  input?.focus();
  input?.select();
}

export default function Generator({ mode, project, notify, print, onSave }: {
  mode: 'qr' | 'barcode'; project?: Project; notify: Notice; print: (image: SymbolImage) => void; onSave: (project: Project) => void;
}) {
  const isQr = mode === 'qr';
  const [qr, setQr] = useState(() => getQrDraft(isQr ? project?.data : undefined));
  const [bar, setBar] = useState(() => getBarcodeDraft(isQr ? undefined : project?.data));
  const [save, showSave] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preparingLogo, setPreparingLogo] = useState(false);
  const [zoom, showZoom] = useState(false);
  const [name, setName] = useState(project?.name ?? (isQr ? 'Untitled QR code' : 'Untitled barcode'));
  const [exportFormat, setExportFormat] = useState('png');
  const [resolution, setResolution] = useState(1024);
  const [exporting, setExporting] = useState(false);
  const [encoder, setEncoder] = useState<{ buildBarcode: typeof import('./lib/barcode.ts')['buildBarcode'] }>();
  const [encoderError, setEncoderError] = useState('');
  const [verification, setVerification] = useState<{ image: SymbolImage; resolution: number; passed: boolean }>();
  const contentFields = useRef<HTMLDivElement>(null);
  const focusRequested = useRef(false);
  useLayoutEffect(() => {
    if (focusRequested.current) {
      focusRequested.current = false;
      focusContent(contentFields.current);
    }
  }, [qr.type, bar.format]);
  const type = contentTypes.find(item => item.id === qr.type)!;
  const appearance = qr.appearance;
  const socialLogo = socialLogoIcons.find(icon => icon.id === appearance.logoIcon);
  const colors = isQr ? appearance : bar.options;
  const styled = useMemo(() => {
    try {
      return { image: isQr ? buildQr(payloadFor(qr.type, qr.fields), qr.appearance) : encoder?.buildBarcode(bar.format, bar.value, bar.options), error: isQr ? undefined : encoderError };
    } catch (error) { return { error: errorText(error) }; }
  }, [qr, bar, isQr, encoder, encoderError]);
  const image = styled.image;
  const imageUrl = useMemo(() => image ? svgUrl(image.svg) : '', [image]);
  const verified = verification?.image === image && verification?.resolution === resolution ? verification?.passed : undefined;
  const caution = isQr && appearance.margin < 4 ? 'Use a quiet zone of at least four modules.' :
    contrastRatio(colors.ink, colors.transparent ? '#ffffff' : colors.paper) < 3 ? 'Increase the contrast between the code and background.' :
    isQr && (appearance.logo || appearance.logoTextEnabled) && appearance.correction !== 'H' ? 'Try high error correction when using a logo.' : '';

  useEffect(() => {
    if (isQr) return;
    let active = true;
    void import('./lib/barcode.ts').then(module => { if (active) setEncoder(module); }).catch(error => { if (active) setEncoderError(errorText(error)); });
    return () => { active = false; };
  }, [isQr]);

  useEffect(() => {
    if (!image) return;
    let active = true;
    const timer = setTimeout(() => {
      void import('./lib/scan.ts').then(({ verifySymbol }) => verifySymbol(image, resolution)).then(passed => {
        if (active) setVerification({ image, resolution, passed });
      }).catch(() => { if (active) setVerification({ image, resolution, passed: false }); });
    }, 180);
    return () => { active = false; clearTimeout(timer); };
  }, [image, resolution]);

  function selectType(id: string) {
    if (id === qr.type) {
      focusContent(contentFields.current);
      return;
    }
    focusRequested.current = true;
    const fields: Fields = id === 'url' ? { value: defaultPayload } : {};
    setQr(previous => ({ ...previous, type: id, fields }));
  }
  function selectBarcodeFormat(label: string) {
    const format = findBarcode(label);
    if (!format) return;
    if (label === bar.format) {
      focusContent(contentFields.current);
      return;
    }
    focusRequested.current = true;
    setBar(previous => ({ ...previous, format: format[1], value: previous.value === findBarcode(previous.format)?.[2] ? format[2] : previous.value }));
  }
  const setField = (key: string, value: string) => setQr(previous => ({ ...previous, fields: { ...previous.fields, [key]: value } }));
  const setLook = (update: Partial<Appearance>) => setQr(previous => ({ ...previous, appearance: { ...previous.appearance, ...update } }));
  const setBarLook = (update: Partial<BarcodeOptions>) => setBar(previous => ({ ...previous, options: { ...previous.options, ...update } }));
  const updateColors = (update: Partial<Pick<Appearance, 'ink' | 'paper' | 'transparent'>>) => isQr ? setLook(update) : setBarLook(update);

  function selectSocialLogo(icon: typeof socialLogoIcons[number]) {
    const whiteContrast = contrastRatio('#ffffff', icon.background);
    const blackContrast = contrastRatio('#000000', icon.background);
    setLook({
      logoIcon: icon.id,
      logoColor: whiteContrast >= blackContrast ? '#ffffff' : '#000000',
      logoBackground: icon.background,
    });
  }

  async function saveProject() {
    if (!name.trim() || saving) return;
    setSaving(true);
    const next = project ? { ...project, name: name.trim(), data: isQr ? qr : bar, updated: Date.now() } : newProject(mode, isQr ? qr : bar, name);
    try { await putProject(next); onSave(next); showSave(false); notify('Project saved to this device.'); }
    catch (error) { notify(errorText(error), true); }
    finally { setSaving(false); }
  }
  async function download() {
    if (!image) return;
    setExporting(true);
    try {
      const filename = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      await exportSymbol(image, exportFormat, resolution, filename || mode + '-code');
      notify('Download ready.');
    } catch (error) { notify(errorText(error), true); }
    finally { setExporting(false); }
  }

  return <>
    <PageHeading title={isQr ? 'QR Code Generator' : 'Barcode Generator'} description={isQr ? 'Create a QR code for a link, text or contact details.' : 'Create a barcode for a product, asset or label.'}>
      <button className="button generator-save" disabled={preparingLogo} aria-label="Save project" title="Save project" onClick={() => showSave(true)}><Bookmark size={17}/><span>Save project</span></button>
    </PageHeading>
    <div className={isQr ? 'generator-grid qr-generator' : 'panel generator-grid'}>
      <div className={isQr ? 'panel generator-content' : 'generator-content'}>
        <div className="section-heading">
          <h2>{isQr ? 'Content' : 'Barcode data'}</h2>
          {isQr && <label className="content-type-select">
            <span>Content type</span>
            <select value={type.id} onChange={event => selectType(event.target.value)}>
              {contentTypes.slice(0, 6).map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
              <optgroup label="More types">{contentTypes.slice(6).map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</optgroup>
            </select>
          </label>}
          {!isQr && <label className="content-type-select">
            <span>Barcode format</span>
            <select value={bar.format} onChange={event => selectBarcodeFormat(event.target.value)}>
              {barcodeFormats.map(([, label]) => <option key={label}>{label}</option>)}
            </select>
          </label>}
        </div>
        <section aria-label={isQr ? 'QR content' : 'Barcode data'}>
          {isQr && <div className="type-shortcuts" role="group" aria-label="Popular QR formats">
            {commonQrTypes.map(({id, label, icon: Icon}) => <button className={type.id === id ? 'selected' : ''} key={id} aria-pressed={type.id === id} onClick={() => selectType(id)}><Icon size={19}/><span>{label}</span></button>)}
          </div>}
          {!isQr && <div className="type-shortcuts" role="group" aria-label="Popular symbologies">
            {commonBarcodeFormats.map(({id, label, icon: Icon}) => <button className={bar.format === id ? 'selected' : ''} key={id} aria-pressed={bar.format === id} onClick={() => selectBarcodeFormat(id)}><Icon size={19}/><span>{label}</span></button>)}
          </div>}
          {isQr ? <>
            <div className="content-fields" ref={contentFields}>
              {type.fields.map(field => <Field name={field.label} key={field.key}>
                {field.multiline ? <textarea value={qr.fields[field.key] ?? ''} placeholder={field.placeholder} maxLength={3500} onChange={event => setField(field.key, event.target.value)}/> :
                  <span className={type.hosted && field.key === 'value' && type.id !== 'whatsapp' ? 'input-icon' : ''}>
                    {type.hosted && field.key === 'value' && type.id !== 'whatsapp' && <Link2 size={16}/>}
                    <input value={qr.fields[field.key] ?? ''} placeholder={field.placeholder} type={type.id === 'wifi' && field.key === 'password' ? 'password' : 'text'} maxLength={3500} onChange={event => setField(field.key, event.target.value)}/>
                  </span>}
              </Field>)}
              {type.id === 'wifi' && <>
                <Field name="Security"><select value={qr.fields.encryption || 'WPA'} onChange={event => setField('encryption', event.target.value)}><option value="WPA">WPA / WPA2</option><option value="WEP">WEP</option><option value="nopass">Open network</option></select></Field>
                <label className="check-row"><input type="checkbox" checked={qr.fields.hidden === 'true'} onChange={event => setField('hidden', String(event.target.checked))}/> Hidden network</label>
              </>}
              {type.hosted && type.id !== 'url' && <p className="small muted">This code links to content hosted elsewhere.</p>}
            </div>
          </> : <div className="content-fields" ref={contentFields}>
            <Field name="Barcode value"><input value={bar.value} onChange={event => setBar(previous => ({ ...previous, value: event.target.value }))} maxLength={2048}/></Field>
            {/^(EAN|UPC|ITF-14|GS1)/.test(bar.format) && <p className="muted small">Use your assigned GTIN for retail.</p>}
          </div>}
          {styled.error && <Message role="status">{styled.error}</Message>}
        </section>
      </div>

      <aside className={isQr ? 'panel preview-panel' : 'preview-panel'} aria-label="Code preview">
        <div className="preview-inner">
          <div className="preview-heading"><h2>Live preview</h2><button className="icon-button expand-preview" disabled={!image} onClick={() => showZoom(true)} aria-label="Enlarge preview" title="Enlarge preview"><Expand size={16}/></button></div>
          <div className={'preview-stage' + (!isQr ? ' barcode-stage' : '')}>
            <div className="symbol-frame" style={!isQr && image ? { aspectRatio: image.width / image.height, maxWidth: Math.min(360, 220 * image.width / image.height) } : undefined}>
              <div className={'symbol-paper' + (colors.transparent ? ' checker' : '')}>
                {image ? <img src={imageUrl} alt={isQr ? 'Generated QR code' : 'Generated barcode'}/> : <div className="symbol-empty">{isQr ? <QrCode size={35}/> : <Barcode size={35}/>} <span>{!isQr && !encoder && !encoderError ? 'Loading barcode preview…' : 'Waiting for valid data'}</span></div>}
              </div>
            </div>
          </div>
          <div className="preview-status" aria-live="polite">
            {image && verified === true ? <><CircleCheck size={16} className="good"/><strong>Scan verified</strong></> :
              image && verified === false ? <><CircleAlert size={17} className="warn"/><span>Software could not verify this code.</span></> :
                <><ScanLine size={17}/><span>{image ? 'Checking scan readability…' : !isQr && !encoder && !encoderError ? 'Preparing barcode generator…' : 'Enter valid data to test readability.'}</span></>}
          </div>
          {caution && <Message tone="warning">{caution}</Message>}
          <div className="preview-export">
            <button className="button primary download-button" disabled={!image || exporting || preparingLogo} onClick={() => void download()}>
              <ArrowDownToLine size={18}/>{exporting ? 'Preparing download…' : 'Download ' + (isQr ? 'QR Code' : 'Barcode')}
            </button>
          </div>
          <details className="generator-disclosure">
            <summary><FileImage size={17}/><span>Export options</span><small>{exportFormat.toUpperCase()}{exportFormat !== 'svg' ? ' · ' + resolution + ' px' : ''}</small><ChevronDown size={16}/></summary>
            <div className="disclosure-body">
              <div className="field-pair">
                <Field name="Format"><select value={exportFormat} onChange={event => setExportFormat(event.target.value)}><option value="png">PNG image</option><option value="svg">SVG vector</option><option value="jpg">JPG image</option><option value="webp">WebP image</option></select></Field>
                <Field name="Size"><select value={resolution} disabled={exportFormat === 'svg'} onChange={event => setResolution(Number(event.target.value))}><option value={256}>256 px</option><option value={512}>512 px</option><option value={1024}>1024 px</option><option value={2048}>2048 px</option><option value={4096}>4096 px</option></select></Field>
              </div>
              <button className="link-button print-link" disabled={!image || preparingLogo} onClick={() => image && print(image)}>Open in Printing Center <ArrowRight size={15}/></button>
            </div>
          </details>
        </div>
      </aside>

      <div className={isQr ? 'panel generator-options' : 'generator-options'}>
        <section className="appearance-quick" aria-label="Appearance">
          <div className="spread">
            <h2>Appearance</h2>
            <button className="link-button subdued" disabled={preparingLogo} onClick={() => isQr ? setLook(defaultAppearance) : setBarLook(defaultBarcode)}><RotateCcw size={14}/> Reset</button>
          </div>
          <div className="field-pair">
            <ColorField name="Foreground" color={colors.ink} change={ink => updateColors({ ink })}/>
            <ColorField name="Background" color={colors.paper} change={paper => updateColors({ paper })}/>
          </div>
        </section>
        <details className="generator-disclosure">
          <summary><Settings2 size={17}/><span>Customize</span><ChevronDown size={16}/></summary>
          <div className="disclosure-body appearance-panel">
            {isQr ? <div className="field pattern-field"><span>Pattern</span><div className="pattern-grid">
              {patterns.map(({value, label}) => <button key={value} className={appearance.dots === value ? 'active' : ''} aria-pressed={appearance.dots === value} onClick={() => setLook({ dots: value })}><span className={'pattern-sample pattern-' + value} aria-hidden>{Array.from({length: 9}, (_, index) => <i key={index}/>)}</span>{label}</button>)}
            </div></div> : <>
              <div className="field-pair">
                <Field name="Bar height (mm)"><input type="number" min="5" max="80" value={bar.options.height} onChange={event => setBarLook({ height: event.target.valueAsNumber })}/></Field>
                <Field name="Rotation"><select value={bar.options.rotate} onChange={event => setBarLook({ rotate: event.target.value as BarcodeOptions['rotate'] })}><option value="N">0°</option><option value="R">90°</option><option value="I">180°</option><option value="L">270°</option></select></Field>
              </div>
              <label className="check-row"><input type="checkbox" checked={bar.options.text} onChange={event => setBarLook({ text: event.target.checked })}/> Human-readable text where supported</label>
            </>}
            {isQr && <section className="qr-logo-editor" aria-label="QR logo">
              <div className="spread"><h3>Logo</h3>{(appearance.logo || appearance.logoTextEnabled) && <button className="link-button subdued" disabled={preparingLogo} onClick={() => setLook({ logo: '', logoTextEnabled: false, logoText: '', logoIcon: '' })}>Remove logo</button>}</div>
              <div className="qr-logo-actions">
                <button className="button" disabled={preparingLogo} aria-pressed={appearance.logoTextEnabled} onClick={() => setLook({ logo: '', logoTextEnabled: true, logoText: appearance.logoText || 'A', correction: 'H' })}><Text size={16}/> Design logo</button>
                <label className="button file-button" aria-busy={preparingLogo}><ImagePlus size={17}/> {preparingLogo ? 'Preparing logo…' : 'Upload logo'}<input type="file" aria-label="Upload logo" disabled={preparingLogo} accept={rasterImageAccept} onChange={async event => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = '';
                  if (!file) return;
                  setPreparingLogo(true);
                  try { setLook({ logo: await rasterFile(file), logoTextEnabled: false, logoText: '', logoIcon: '', correction: 'H' }); } catch (error) { notify(errorText(error), true); }
                  finally { setPreparingLogo(false); }
                }}/></label>
              </div>
              {appearance.logoTextEnabled && <>
                <div className="logo-mode-switch" role="group" aria-label="Logo type">
                  <button type="button" aria-pressed={!appearance.logoIcon} onClick={() => setLook({ logoIcon: '', logoText: appearance.logoText || 'A' })}>Initials</button>
                  <button type="button" aria-pressed={Boolean(appearance.logoIcon && !socialLogo)} onClick={() => {
                    if (!appearance.logoIcon || socialLogo) setLook({ logoIcon: 'star' });
                  }}>Symbol</button>
                  <button type="button" aria-pressed={Boolean(socialLogo)} onClick={() => {
                    if (!socialLogo) selectSocialLogo(socialLogoIcons[0]);
                  }}>Social media</button>
                </div>
                {socialLogo ? <div className="social-logo-grid" role="group" aria-label="Social media logos">
                  {socialLogoIcons.map(icon => <button type="button" key={icon.id} aria-pressed={socialLogo.id === icon.id} onClick={() => {
                    if (socialLogo.id !== icon.id) selectSocialLogo(icon);
                  }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d={icon.path} fill="currentColor"/></svg>
                    <span>{icon.label}</span>
                  </button>)}
                </div> : appearance.logoIcon ? <div className="logo-icon-grid" role="group" aria-label="Logo symbols">
                  {logoIcons.map(icon => <button type="button" key={icon.id} aria-label={icon.label + ' symbol'} title={icon.label} aria-pressed={appearance.logoIcon === icon.id} onClick={() => setLook({ logoIcon: icon.id })}>
                    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d={icon.path} fill="currentColor" fillRule="evenodd"/></svg>
                  </button>)}
                </div> : <Field name="Logo initials"><input maxLength={3} value={appearance.logoText} placeholder="ABC" onChange={event => setLook({ logoText: event.target.value })}/></Field>}
              </>}
              {(appearance.logo || appearance.logoTextEnabled) && <>
                <div className="field-pair">
                  <Field name="Logo shape"><select value={appearance.logo ? appearance.logoImageShape : appearance.logoShape} onChange={event => appearance.logo ? setLook({ logoImageShape: event.target.value as Appearance['logoImageShape'] }) : setLook({ logoShape: event.target.value as Appearance['logoShape'] })}>
                    {appearance.logo && <option value="original">Original image</option>}
                    {logoShapes.map(shape => <option value={shape} key={shape}>{shape[0].toUpperCase() + shape.slice(1)}</option>)}
                  </select></Field>
                  <Field name="Logo size (%)"><input type="number" min="8" max="25" value={appearance.logoSize} onChange={event => setLook({ logoSize: Number(event.target.value) })}/></Field>
                </div>
                {appearance.logoTextEnabled && <div className="field-pair">
                  <ColorField name={socialLogo ? 'Logo icon color' : appearance.logoIcon ? 'Logo symbol color' : 'Logo text color'} color={appearance.logoColor} change={logoColor => setLook({ logoColor })}/>
                  <ColorField name="Logo background" color={appearance.logoBackground} change={logoBackground => setLook({ logoBackground })}/>
                </div>}
                {socialLogo && <button type="button" className="link-button logo-reset-colors" onClick={() => selectSocialLogo(socialLogo)}><RotateCcw size={14}/> Reset brand colors</button>}
                {appearance.logo && <div className={appearance.logoImageShape !== 'original' ? 'field-pair' : ''}>
                  <Field name="Image fit"><select value={appearance.logoImageFit} onChange={event => setLook({ logoImageFit: event.target.value as Appearance['logoImageFit'] })}><option value="contain">Fit inside</option><option value="cover">Fill shape</option></select></Field>
                  {appearance.logoImageShape !== 'original' && <ColorField name="Logo background" color={appearance.logoBackground} change={logoBackground => setLook({ logoBackground })}/>}
                </div>}
                <details className="logo-details">
                  <summary>More logo options <ChevronDown size={14}/></summary>
                  <div className="detail-fields">
                    {appearance.logoTextEnabled && !appearance.logoIcon && <div className="field-pair">
                      <Field name="Logo font"><select value={appearance.logoTypeface} onChange={event => setLook({ logoTypeface: event.target.value as Appearance['logoTypeface'] })}><option value="sans-serif">Modern</option><option value="serif">Classic</option><option value="monospace">Monospace</option></select></Field>
                      <Field name="Logo weight"><select value={appearance.logoWeight} onChange={event => setLook({ logoWeight: event.target.value as Appearance['logoWeight'] })}><option value="400">Regular</option><option value="600">Semibold</option><option value="700">Bold</option><option value="900">Heavy</option></select></Field>
                    </div>}
                    <div className="field-pair">
                      <Field name="Logo inset (%)"><input type="number" min="0" max="24" value={appearance.logoPadding} onChange={event => setLook({ logoPadding: Number(event.target.value) })}/></Field>
                      <Field name="Logo border (%)"><input type="number" min="0" max="8" value={appearance.logoBorder} onChange={event => setLook({ logoBorder: Number(event.target.value) })}/></Field>
                    </div>
                    {appearance.logoBorder > 0 && <ColorField name="Logo border color" color={appearance.logoBorderColor} change={logoBorderColor => setLook({ logoBorderColor })}/>}
                  </div>
                </details>
              </>}
              <p className="small muted">Uploaded images are optimized automatically.</p>
            </section>}
            <details className="advanced">
              <summary>Advanced settings <ChevronDown size={16}/></summary>
              <div className="detail-fields">
                <label className="check-row"><input type="checkbox" checked={colors.transparent} onChange={event => updateColors({ transparent: event.target.checked })}/> Transparent background</label>
                <div className="field-pair">
                  <Field name={isQr ? 'Quiet zone (modules)' : 'Padding (points)'}><input type="number" min="0" max={isQr ? 16 : 80} value={(isQr ? appearance.margin : bar.options.margin) || 0} onChange={event => isQr ? setLook({ margin: Number(event.target.value) }) : setBarLook({ margin: Number(event.target.value) })}/></Field>
                  {isQr ? <Field name="Error correction"><select value={appearance.correction} onChange={event => setLook({ correction: event.target.value as Appearance['correction'] })}><option value="L">Low</option><option value="M">Medium</option><option value="Q">Quartile</option><option value="H">High</option></select></Field> :
                    <Field name="Module scale"><input type="number" min="1" max="5" value={bar.options.scale} onChange={event => setBarLook({ scale: Number(event.target.value) })}/></Field>}
                </div>
                {isQr && <>
                  <div className="field-pair">
                    <Field name="Fill"><select value={appearance.fill} onChange={event => setLook({ fill: event.target.value as Appearance['fill'] })}><option value="solid">Solid</option><option value="linear">Linear gradient</option><option value="radial">Radial gradient</option></select></Field>
                    <Field name="QR version (0 = automatic)"><input type="number" min="0" max="40" value={appearance.version} onChange={event => setLook({ version: Number(event.target.value) })}/></Field>
                  </div>
                  {appearance.fill !== 'solid' && <div className="field-pair"><ColorField name="Second color" color={appearance.secondary} change={secondary => setLook({ secondary })}/>{appearance.fill === 'linear' && <Field name="Gradient angle"><input type="number" min="0" max="360" value={appearance.angle} onChange={event => setLook({ angle: Number(event.target.value) })}/></Field>}</div>}
                  <div className="field-pair"><ColorField name="Finder color" color={appearance.finder || appearance.ink} change={finder => setLook({ finder })}/><Field name="Frame text"><input maxLength={30} value={appearance.frame} placeholder="Scan me" onChange={event => setLook({ frame: event.target.value })}/></Field></div>
                </>}
              </div>
            </details>
          </div>
        </details>
      </div>
    </div>
    <div className="privacy-note"><LockKeyhole size={14}/> Codes are generated on your device.</div>
    {save && <Dialog title="Save project" description="Keep this code and its settings in My projects." close={() => { if (!saving) showSave(false); }}><form onSubmit={event => { event.preventDefault(); void saveProject(); }}><Field name="Project name"><input autoFocus value={name} required maxLength={100} onChange={event => setName(event.target.value)}/></Field><div className="dialog-actions"><button type="button" className="button" disabled={saving} onClick={() => showSave(false)}>Cancel</button><button className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save project'}</button></div></form></Dialog>}
    {zoom && image && <Dialog title={isQr ? 'QR code preview' : 'Barcode preview'} close={() => showZoom(false)}><img className="zoom-image" src={imageUrl} alt="Enlarged code preview"/><p className="small muted">Software decoding tests one rendered image. Check the finished print with the intended scanner.</p></Dialog>}
  </>;
}
