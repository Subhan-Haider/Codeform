import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';

export type Notice = (message: string, error?: boolean) => void;
export const errorText = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong.';

export function Dialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return <dialog ref={dialog} className="dialog" aria-label={title} onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <section className="dialog-inner">
      <div className="dialog-title"><h2>{title}</h2><button className="icon-button" title="Close" aria-label="Close" onClick={close}><X size={19}/></button></div>
      {children}
    </section>
  </dialog>;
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
