export type Project = {
  id: string; name: string; tool: 'qr' | 'barcode' | 'studio'; data: unknown;
  updated: number; favorite?: boolean;
};
function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('codeform', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('projects', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction('projects', mode);
      const request = action(transaction.objectStore('projects'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? request.error ?? new Error('Project storage interrupted.'));
    });
  } finally { database.close(); }
}
export const listProjects = async () => (await run('readonly', store => store.getAll()) as Project[]).sort((a, b) => b.updated - a.updated);
export const putProject = (project: Project) => run('readwrite', store => store.put(project));
export const deleteProject = (id: string) => run('readwrite', store => store.delete(id));
export const newProject = (tool: Project['tool'], data: unknown, name: string): Project => ({
  id: crypto.randomUUID(), tool, data, name: name.trim().slice(0, 100) || 'Untitled project', updated: Date.now(),
});
export function readProject(value: unknown): Project {
  const record = value as { version?: number; project?: Project } | null;
  const project = record?.project;
  if (record?.version !== 1 || !project || !['qr', 'barcode', 'studio'].includes(project.tool) || typeof project.name !== 'string' || !project.data || typeof project.data !== 'object') {
    throw new Error('Choose a valid Codeform project file.');
  }
  return newProject(project.tool, project.data, project.name);
}
