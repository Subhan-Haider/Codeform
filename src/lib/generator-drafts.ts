import { contentTypes } from './payload.ts';
import type { Fields } from './payload.ts';
import { defaultAppearance, defaultBarcode, findBarcode } from './symbols.ts';
import type { Appearance, BarcodeOptions } from './symbols.ts';

export type QrDraft = { type: string; fields: Fields; appearance: Appearance };
export type BarcodeDraft = { format: string; value: string; options: BarcodeOptions };

export function getQrDraft(data: unknown): QrDraft | undefined {
  const draft = data as Partial<QrDraft> | undefined;
  if (!draft?.type || !contentTypes.some(item => item.id === draft.type)) return undefined;
  const fields = Object.fromEntries(Object.entries(draft.fields ?? {}).filter(([, value]) => typeof value === 'string'));
  const appearance = { ...defaultAppearance };
  Object.entries(appearance).forEach(([key, value]) => {
    const candidate = draft.appearance?.[key as keyof Appearance];
    if (typeof candidate === typeof value) Object.assign(appearance, { [key]: candidate });
  });
  return { type: draft.type, fields, appearance };
}

export function getBarcodeDraft(data: unknown): BarcodeDraft | undefined {
  const draft = data as Partial<BarcodeDraft> | undefined;
  if (!draft?.format || !findBarcode(draft.format) || typeof draft.value !== 'string') return undefined;
  const options = { ...defaultBarcode };
  Object.entries(options).forEach(([key, value]) => {
    const candidate = draft.options?.[key as keyof BarcodeOptions];
    if (typeof candidate === typeof value) Object.assign(options, { [key]: candidate });
  });
  return { format: draft.format, value: draft.value, options };
}
