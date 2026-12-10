import type { Project } from './types';

const DB_NAME = 'toonstudio';
let dbPromise: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore('projects', { keyPath: 'id' });
        req.result.createObjectStore('blobs');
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
