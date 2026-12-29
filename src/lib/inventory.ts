export type Product = { sku: string; name: string; barcode: string; location: string; quantity: number; minimum: number; updated: number };
export type Movement = { id?: number; sku: string; delta: number; quantity: number; note: string; at: number };

function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('codeform-inventory', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('products', { keyPath: 'sku' });
      const movements = request.result.createObjectStore('movements', { keyPath: 'id', autoIncrement: true });
      movements.createIndex('sku', 'sku');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transaction<T>(names: string[], mode: IDBTransactionMode, operation: (tx: IDBTransaction, output: (value: T) => void, reject: (error: Error) => void) => void) {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(names, mode);
      let output: T;
      let failure: Error | undefined;
      tx.oncomplete = () => resolve(output);
      tx.onabort = () => reject(failure ?? tx.error ?? new Error('The inventory transaction was interrupted.'));
      operation(tx, value => { output = value; }, error => { failure = error; tx.abort(); });
    });
  } finally { db.close(); }
}

export const products = () => transaction<Product[]>(['products'], 'readonly', (tx, output) => {
  const request = tx.objectStore('products').getAll();
  request.onsuccess = () => output(request.result as Product[]);
});

export const stockHistory = (sku: string) => transaction<Movement[]>(['movements'], 'readonly', (tx, output) => {
  const rows: Movement[] = [];
  const request = tx.objectStore('movements').index('sku').openCursor(IDBKeyRange.only(sku), 'prev');
  request.onsuccess = () => {
    const cursor = request.result;
    if (!cursor || rows.length >= 100) { output(rows); return; }
    rows.push(cursor.value as Movement);
    cursor.continue();
  };
});

export function writeProduct(input: Omit<Product, 'updated'>, create: boolean) {
  const sku = input.sku.trim().toUpperCase();
  const name = input.name.trim();
  if (!sku || sku.length > 60 || !name || name.length > 100 ||
      !Number.isSafeInteger(input.minimum) || input.minimum < 0 ||
      !Number.isSafeInteger(input.quantity) || input.quantity < 0) throw new Error('Enter a SKU, product name and valid stock quantities.');
  return transaction<Product>(['products', 'movements'], 'readwrite', (tx, output, reject) => {
    const store = tx.objectStore('products');
    const request = store.get(sku);
    request.onsuccess = () => {
      const existing = request.result as Product | undefined;
      if (create === Boolean(existing)) { reject(new Error(create ? 'This SKU already exists.' : 'This product could not be found.')); return; }
      const updated = Date.now();
      const item = { ...input, sku, name, updated, quantity: existing?.quantity ?? input.quantity };
      store.put(item);
      if (!existing && item.quantity) tx.objectStore('movements').add({ sku, delta: item.quantity, quantity: item.quantity, note: 'Opening stock', at: updated } satisfies Movement);
      output(item);
    };
  });
}

export function adjustStock(sku: string, delta: number, note: string) {
  if (!Number.isSafeInteger(delta) || !delta || !note.trim()) throw new Error('Enter a nonzero whole-number adjustment and a reason.');
  return transaction<Product>(['products', 'movements'], 'readwrite', (tx, output, reject) => {
    const store = tx.objectStore('products');
    const request = store.get(sku);
    request.onsuccess = () => {
      const existing = request.result as Product | undefined;
      if (!existing) { reject(new Error('Product could not be found.')); return; }
      const quantity = existing.quantity + delta;
      if (!Number.isSafeInteger(quantity) || quantity < 0) { reject(new Error('This adjustment would create an invalid stock quantity.')); return; }
      const at = Date.now();
      const item = { ...existing, quantity, updated: at };
      store.put(item);
      tx.objectStore('movements').add({ sku, delta, quantity, note: note.trim().slice(0, 200), at } satisfies Movement);
      output(item);
    };
  });
}
