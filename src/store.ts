import type { Asset, Project } from './types';

const DB_NAME = 'toonstudio';
let dbPromise: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 2);
      req.onupgradeneeded = (e) => {
        const old = e.oldVersion;
        if (old < 1) {
          req.result.createObjectStore('projects', { keyPath: 'id' });
          req.result.createObjectStore('blobs');
        }
        if (old < 2) req.result.createObjectStore('assets', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function run<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const req = fn(d.transaction(store, mode).objectStore(store));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
  });
}

export const listProjects = () => run<Project[]>('projects', 'readonly', (s) => s.getAll());
export const getProject = (id: string) => run<Project | undefined>('projects', 'readonly', (s) => s.get(id));
export const saveProject = (p: Project) => run<void>('projects', 'readwrite', (s) => s.put(p));
export const deleteProject = (id: string) => run<void>('projects', 'readwrite', (s) => s.delete(id));
export const putBlob = (id: string, b: Blob) => run<void>('blobs', 'readwrite', (s) => s.put(b, id));
export const getBlob = (id: string) => run<Blob | undefined>('blobs', 'readonly', (s) => s.get(id));

export const uid = () => Math.random().toString(36).slice(2, 10);

// User uploads (images, outfits, sounds): metadata in 'assets', file in 'blobs' under the same id
export const listAssets = () => run<Asset[]>('assets', 'readonly', (s) => s.getAll());
export async function addAsset(kind: Asset['kind'], name: string, blob: Blob): Promise<Asset> {
  const a: Asset = { id: uid(), kind, name, createdAt: Date.now() };
  await putBlob(a.id, blob);
  await run<void>('assets', 'readwrite', (s) => s.put(a));
  notifyAssets();
  return a;
}
export async function registerAsset(a: Asset) { await run<void>('assets', 'readwrite', (s) => s.put(a)); notifyAssets(); }
export async function deleteAsset(id: string) {
  await run<void>('assets', 'readwrite', (s) => s.delete(id));
  await run<void>('blobs', 'readwrite', (s) => s.delete(id));
  notifyAssets();
}
const assetListeners = new Set<() => void>();
export const onAssetsChange = (fn: () => void) => { assetListeners.add(fn); return () => { assetListeners.delete(fn); }; };
const notifyAssets = () => assetListeners.forEach((fn) => fn());

// Last exported video of each story, kept so it can be downloaded again later
export const saveExport = (projectId: string, blob: Blob) => putBlob('export:' + projectId, blob);
export const getExport = (projectId: string) => getBlob('export:' + projectId);
export const deleteExport = (projectId: string) => run<void>('blobs', 'readwrite', (s) => s.delete('export:' + projectId));

export function downloadBlob(blob: Blob, title: string) {
  const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
  const name = (title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'story') + '.' + ext;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
