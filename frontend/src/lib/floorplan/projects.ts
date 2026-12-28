import { rasterizePlan, type InferenceResult } from './model';

export type Access = NonNullable<InferenceResult['project']>;
export async function request(path: string, access?: Access, init: RequestInit = {}) {
  const res = await fetch('/api/floorplans/' + path, {
    ...init,
    cache: 'no-store',
    headers: access ? { 'X-Plan-Token': access.token, 'Content-Type': 'application/json' } : {},
  });
  if (!res.ok)
    throw Error(
      'Plan service unavailable or request declined (' +
        res.status +
        '). Try again or choose on-device detection.',
    );
  return res.json();
}
export async function serverPlan(file: File, progress: (s: string) => void): Promise<InferenceResult> {
  progress('Uploading to private storage…');
  const form = new FormData();
  form.append('file', file);
  const upload = await request('upload', undefined, { method: 'POST', body: form });
  const project = { id: upload.plan_id, token: upload.access_token };
  try {
    const db = await database();
    const tx = db.transaction('pending', 'readwrite');
    tx.objectStore('pending').put({ file, project }, project.id);
    db.close();
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  } catch {
    progress('Browser storage unavailable. Keep this tab open.');
  }
  return resumePlan(file, project, progress);
}
export async function resumePlan(
  file: File,
  project: Access,
  progress: (s: string) => void,
): Promise<InferenceResult> {
  const job = await request('recognize', project, {
    method: 'POST',
    body: JSON.stringify({ plan_id: project.id }),
  });
  for (let i = 0; i < 300; i++) {
    const state = await request('jobs/' + job.job_id, project);
    progress(state.progress_pct + '% · ' + state.stage);
    if (state.status === 'failed')
      throw Error('Detection failed. Try a clearer plan or use manual planning.');
    if (state.status === 'completed') {
      const result = await request('results/' + job.job_id, project);
      const { image, previewUrl } = await rasterizePlan(file);
      progress('Checking printed furniture and room labels on this device…');
      try {
        const { recogniseLabels } = await import('./labels');
        result.geometry = await recogniseLabels(image, result.geometry, true);
      } catch {
        /* Keep the server result if the local reader is unavailable. */
      }
      return { ...result, project, previewUrl };
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw Error('Recognition timed out. Try on-device detection.');
}

type Saved = { file: File; result: InferenceResult; key: string };
function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const db = indexedDB.open('lhasa-layouts', 2);
    db.onupgradeneeded = () => {
      if (!db.result.objectStoreNames.contains('plans'))
        db.result.createObjectStore('plans', { keyPath: 'key' });
      db.result.createObjectStore('pending');
    };
    db.onsuccess = () => resolve(db.result);
    db.onerror = () => reject(db.error);
  });
}
export async function remember(file: File, result: InferenceResult) {
  const db = await database();
  const tx = db.transaction('plans', 'readwrite');
  tx.objectStore('plans').put({ file, result: { ...result, previewUrl: '' }, key: result.key });
  db.close();
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}
export async function savedPlans(key?: string) {
  const db = await database();
  const op = db.transaction('plans').objectStore('plans').getAll(key);
  db.close();
  return new Promise<Saved[]>((resolve, reject) => {
    op.onsuccess = () => resolve(op.result);
    op.onerror = () => reject(op.error);
  });
}
export async function forget(key: string) {
  const db = await database();
  const tx = db.transaction('plans', 'readwrite');
  tx.objectStore('plans').delete(key);
  db.close();
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}

export async function pendingPlans() {
  const db = await database();
  const op = db.transaction('pending').objectStore('pending').getAll();
  db.close();
  return new Promise<{ file: File; project: Access }[]>((resolve, reject) => {
    op.onsuccess = () => resolve(op.result);
    op.onerror = () => reject(op.error);
  });
}
export async function dismissPending(id: string) {
  const db = await database();
  const tx = db.transaction('pending', 'readwrite');
  tx.objectStore('pending').delete(id);
  db.close();
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}
