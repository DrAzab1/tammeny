// Attached files stay in this browser (IndexedDB). Nothing here talks to a server, and a reset empties the store.
const DB = 'tammeny-files', STORE = 'files'
function open(): Promise<IDBDatabase> {
  return new Promise((ok, bad) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error) })
}
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  try { const db = await open(); return await new Promise<T>((ok, bad) => { const r = f(db.transaction(STORE, mode).objectStore(STORE)); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error) }) } catch { return null }
}
export const putFile = (id: string, f: Blob) => run('readwrite', (s) => s.put(f, id))
export const getFile = (id: string) => run<Blob | undefined>('readonly', (s) => s.get(id))
export const clearFiles = () => run('readwrite', (s) => s.clear())
