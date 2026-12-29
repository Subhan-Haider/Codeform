import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, LoaderCircle, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type Notice = (message: string, error?: boolean) => void;
export const errorText = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong.';

export function Dialog({ title, description, close, children, className = '' }: { title: string; description?: string; close: () => void; children: ReactNode; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return <dialog ref={dialog} className={'dialog ' + className} aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <section className="dialog-inner">
      <header className="dialog-title">
        <div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div>
        <button className="icon-button" title="Close" aria-label="Close" onClick={close}><X size={19}/></button>
      </header>
      <div className="dialog-body">{children}</div>
    </section>
  </dialog>;
}

export function EmptyState({ icon: Icon, title, description, children }: { icon: LucideIcon; title: string; description: string; children?: ReactNode }) {
  return <div className="empty-state">
    <span className="empty-icon" aria-hidden><Icon size={28}/></span>
    <strong>{title}</strong>
    <p>{description}</p>
    {children && <div className="empty-actions">{children}</div>}
  </div>;
}

export function Message({ tone = 'error', children, role }: { tone?: 'error' | 'warning' | 'info' | 'success'; children: ReactNode; role?: 'alert' | 'status' }) {
  const Icon = tone === 'success' ? CircleCheck : tone === 'info' ? Info : CircleAlert;
  return <div className={'inline-message message-' + tone} role={role ?? (tone === 'error' ? 'alert' : 'status')}><Icon size={18} aria-hidden/><span>{children}</span></div>;
}

export function LoadingState({ text }: { text: string }) {
  return <div className="loading-state" role="status"><LoaderCircle size={20} aria-hidden/><span>{text}</span></div>;
}

export function Field({ name, children }: { name: string; children: ReactNode }) {
  return <label className="field"><span>{name}</span>{children}</label>;
}

export function ColorField({ name, color, change }: { name: string; color: string; change: (value: string) => void }) {
  return <label className="field"><span>{name}</span><span className="color-input">
    <input type="color" aria-label={name} value={color} onChange={event => change(event.target.value)}/>
    <span>{color.toUpperCase()}</span>
  </span></label>;
}

export function PageHeading({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{children && <div className="heading-actions">{children}</div>}</div>;
}
