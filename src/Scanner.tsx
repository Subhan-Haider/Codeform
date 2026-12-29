import { useEffect, useRef, useState } from 'react';
import { Camera, Copy, Download, ImagePlus, ScanLine, Trash2, Upload } from 'lucide-react';
import { csvRow, download } from './lib/files.ts';
import { errorText, Field, PageHeading } from './ui.tsx';
import type { Notice } from './ui.tsx';

type Scan = { value: string; format: string; time: number };
const storageKey = 'codeform-scans';
function savedScans(): Scan[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(saved) ? saved.filter(item => typeof item?.value === 'string' && typeof item?.format === 'string' && typeof item?.time === 'number').slice(0, 100) : [];
  } catch { return []; }
}
function addScan(history: Scan[], next: Omit<Scan, 'time'>) {
  return [{ ...next, time: Date.now() }, ...history.filter(item => item.value !== next.value || item.format !== next.format)].slice(0, 100);
}
function destinationInfo(value: string) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) return 'This payload uses the ' + url.protocol + ' scheme. Review it before using it.';
    if (url.username || url.password || url.protocol !== 'https:' || url.hostname.includes('xn--')) return 'Review this destination carefully. Host: ' + url.hostname;
    return 'Destination host: ' + url.hostname;
  } catch { return ''; }
}

export default function Scanner({ notify }: { notify: Notice }) {
  const [history, setHistory] = useState(savedScans);
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState(false);
  const [facing, setFacing] = useState('environment');
  const [keepScanning, setKeepScanning] = useState(false);
  const [rotate, setRotate] = useState(0);
  const [contrast, setContrast] = useState(100);
  const [manual, setManual] = useState('');
  const [error, setError] = useState('');
  const [image, setImage] = useState<File>();
  const [asking, setAsking] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const processing = useRef(false);

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(history)); } catch { /* history remains in memory */ }
  }, [history]);

  async function scanImage(file: File, turns = rotate, level = contrast) {
    if (processing.current) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp'].includes(file.type) || file.size > 12_000_000) {
      setError('Choose a PNG, JPG, WebP, GIF or BMP image under 12 MB.');
      return;
    }
    processing.current = true;
    setBusy(true);
    setError('');
    setImage(file);
    const url = URL.createObjectURL(file);
    try {
      const { readCanvas } = await import('./lib/scan.ts');
      const image = new Image();
      image.src = url;
      await image.decode();
      const scale = Math.min(1, 2800 / Math.max(image.naturalWidth, image.naturalHeight));
      const width = Math.round(image.naturalWidth * scale);
      const height = Math.round(image.naturalHeight * scale);
      const canvas = document.createElement('canvas');
      const sideways = turns % 180 !== 0;
      canvas.width = sideways ? height : width;
      canvas.height = sideways ? width : height;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('Canvas unavailable.');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.translate(canvas.width / 2, canvas.height / 2);
      context.rotate(turns * Math.PI / 180);
      context.filter = 'contrast(' + level + '%)';
      context.drawImage(image, -width / 2, -height / 2, width, height);
      const result = readCanvas(canvas);
      setHistory(previous => addScan(previous, result));
      notify('Code decoded.');
    } catch { setError('No supported code was found in this image. Try rotating it or increasing contrast.'); }
    finally { URL.revokeObjectURL(url); setBusy(false); processing.current = false; }
  }

  useEffect(() => {
    if (!camera) return;
    let active = true;
    let stop: (() => void) | undefined;
    setAsking(true);
    setError('');
    void import('@zxing/browser').then(async ({ BrowserMultiFormatReader }) => {
      const target = video.current;
      if (!active || !target) return;
      let latest = '';
      const reader = new BrowserMultiFormatReader(undefined, { delayBetweenScanAttempts: 220, delayBetweenScanSuccess: 450 });
      const controls = await reader.decodeFromConstraints({ video: { facingMode: { ideal: facing } }, audio: false }, target, result => {
        if (!active || !result || result.getText() === latest) return;
        const value = result.getText();
        latest = value;
        setHistory(previous => addScan(previous, { value, format: 'Camera scan' }));
        if (!keepScanning) setCamera(false);
      });
      stop = () => controls.stop();
      if (!active) stop();
    }).catch(() => {
      if (!active) return;
      setError('Camera unavailable. Check permission and use HTTPS or localhost.');
      setCamera(false);
    }).finally(() => { if (active) setAsking(false); });
    return () => { active = false; stop?.(); };
  }, [camera, facing, keepScanning]);

  return <>
    <PageHeading title="Scanner" description="Decode QR codes and barcodes from an image or your camera."/>
    <div className="tool-grid">
      <section className="panel utility-panel" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); const file = event.dataTransfer.files[0]; if (file) void scanImage(file); }} onPaste={event => { const file = Array.from(event.clipboardData.files)[0]; if (file) void scanImage(file); }}>
        <h2>Scan a code</h2>
        <div className="tool-dropzone"><ScanLine size={38}/><strong>Drop an image here</strong><p>Or choose an image from your device.</p><label className="button file-button"><Upload size={16}/> Choose image<input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp" onChange={event => {
          const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (file) void scanImage(file);
        }}/></label></div>
        <div className="field-pair"><Field name="Rotation"><select value={rotate} onChange={event => setRotate(Number(event.target.value))}>{[0, 90, 180, 270].map(value => <option value={value} key={value}>{value}°</option>)}</select></Field><Field name="Contrast"><input type="range" min="50" max="200" value={contrast} onChange={event => setContrast(Number(event.target.value))}/></Field></div>
        {image && <button className="button" disabled={busy} onClick={() => void scanImage(image)}><ImagePlus size={17}/> Scan image again</button>}
        <div className="field-pair"><Field name="Camera"><select value={facing} onChange={event => setFacing(event.target.value)}><option value="environment">Rear camera</option><option value="user">Front camera</option></select></Field><button className="button" onClick={() => setCamera(active => !active)}><Camera size={17}/> {camera ? 'Stop camera' : 'Start camera'}</button></div>
        <label className="check-row"><input type="checkbox" checked={keepScanning} onChange={event => setKeepScanning(event.target.checked)}/> Continuous scanning</label>
        {camera && <><video ref={video} autoPlay muted playsInline className="camera-view"/>{asking && <p role="status">Waiting for camera access…</p>}</>}
        {busy && <p role="status">Decoding image…</p>}
        {error && <p className="error-line" role="alert">{error}</p>}
        <form className="inline-form" onSubmit={event => { event.preventDefault(); if (manual.trim()) { setHistory(previous => addScan(previous, { value: manual, format: 'Manual entry' })); setManual(''); } }}><Field name="Manual entry"><input value={manual} onChange={event => setManual(event.target.value)} maxLength={3500} required/></Field><button className="button">Add</button></form>
      </section>
      <section className="panel utility-panel">
        <div className="spread"><h2>Scan history</h2><div className="row"><button className="icon-button" aria-label="Download scan history" title="Download scan history" disabled={!history.length} onClick={() => download([csvRow(['Value','Format','Time']), ...history.map(item => csvRow([item.value, item.format, new Date(item.time).toISOString()]))].join('\r\n'), 'scan-history.csv', 'text/csv')}><Download size={17}/></button><button className="icon-button" aria-label="Clear history" title="Clear history" disabled={!history.length} onClick={() => { if (window.confirm('Clear the scan history on this device?')) setHistory([]); }}><Trash2 size={17}/></button></div></div>
        {history.length === 0 ? <p className="muted">Decoded values will appear here.</p> : <div className="scan-list">{history.map(item => <article key={item.format + ':' + item.value}>
          <div className="spread"><strong>{item.format}</strong><button className="icon-button" title="Copy value" aria-label="Copy value" onClick={() => void navigator.clipboard.writeText(item.value).then(() => notify('Copied.'), error => notify(errorText(error), true))}><Copy size={16}/></button></div><pre>{item.value}</pre>
          {destinationInfo(item.value) && <p className="small muted">{destinationInfo(item.value)}</p>}<time className="small muted" dateTime={new Date(item.time).toISOString()}>{new Date(item.time).toLocaleString()}</time>
        </article>)}</div>}
      </section>
    </div>
  </>;
}
