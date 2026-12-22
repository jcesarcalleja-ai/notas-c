const BD = 'notas-c';
const ALMACEN = 'kv';

let abierta: Promise<IDBDatabase> | undefined;

function peticion<T>(p: IDBRequest<T>): Promise<T> {
  return new Promise((ok, mal) => {
    p.onsuccess = () => ok(p.result);
    p.onerror = () => mal(p.error ?? new Error('IndexedDB'));
  });
}

function abrir(): Promise<IDBDatabase> {
  abierta ??= new Promise((ok, mal) => {
    const p = indexedDB.open(BD, 1);
    p.onupgradeneeded = () => p.result.createObjectStore(ALMACEN);
    p.onsuccess = () => {
      // iOS may drop the connection while the app is suspended; reopen on next use.
      p.result.onclose = () => (abierta = undefined);
      ok(p.result);
    };
    p.onerror = () => {
      abierta = undefined;
      mal(p.error ?? new Error('IndexedDB'));
    };
  });
  return abierta;
}

export async function leer<T>(clave: string): Promise<T | undefined> {
  const db = await abrir();
  return peticion(db.transaction(ALMACEN).objectStore(ALMACEN).get(clave)) as Promise<T | undefined>;
}

/** Writes all entries in one transaction; `undefined` deletes. */
export async function escribir(entradas: Record<string, unknown>): Promise<void> {
  const db = await abrir();
  const tx = db.transaction(ALMACEN, 'readwrite');
  const almacen = tx.objectStore(ALMACEN);
  for (const [clave, valor] of Object.entries(entradas)) {
    if (valor === undefined) almacen.delete(clave);
    else almacen.put(valor, clave);
  }
  await new Promise<void>((ok, mal) => {
    tx.oncomplete = () => ok();
    tx.onabort = tx.onerror = () => mal(tx.error ?? new Error('No se pudo guardar'));
  });
}
