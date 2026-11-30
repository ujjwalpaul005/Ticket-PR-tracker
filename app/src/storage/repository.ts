import type {
  ActivityLog,
  BranchSynchronization,
  Deployment,
  FollowUpAction,
  PullRequest,
  Settings,
  Ticket,
} from '../types/models';

export const STORES = {
  tickets: 'tickets',
  prs: 'pullRequests',
  branches: 'branchSynchronizations',
  deployments: 'deployments',
  activities: 'activityLogs',
  followUps: 'followUpActions',
  settings: 'settings',
} as const;

export type StoreName = (typeof STORES)[keyof typeof STORES];

const DB_NAME = 'release-traceability-db';
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.tickets)) {
        const s = db.createObjectStore(STORES.tickets, { keyPath: 'id' });
        s.createIndex('ticketId', 'ticketId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.prs)) {
        const s = db.createObjectStore(STORES.prs, { keyPath: 'id' });
        s.createIndex('ticketId', 'ticketId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.branches)) {
        const s = db.createObjectStore(STORES.branches, { keyPath: 'id' });
        s.createIndex('ticketId', 'ticketId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.deployments)) {
        const s = db.createObjectStore(STORES.deployments, { keyPath: 'id' });
        s.createIndex('ticketId', 'ticketId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.activities)) {
        const s = db.createObjectStore(STORES.activities, { keyPath: 'id' });
        s.createIndex('ticketId', 'ticketId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.followUps)) {
        const s = db.createObjectStore(STORES.followUps, { keyPath: 'id' });
        s.createIndex('ticketId', 'ticketId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.settings)) {
        db.createObjectStore(STORES.settings, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(
  db: IDBDatabase,
  store: StoreName,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const req = fn(t.objectStore(store));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export interface Repository {
  getAll<T>(store: StoreName): Promise<T[]>;
  get<T>(store: StoreName, id: string): Promise<T | undefined>;
  put<T>(store: StoreName, value: T): Promise<void>;
  putMany<T>(store: StoreName, values: T[]): Promise<void>;
  delete(store: StoreName, id: string): Promise<void>;
  deleteByTicket(store: StoreName, ticketId: string): Promise<void>;
  clear(store: StoreName): Promise<void>;
  clearAll(): Promise<void>;
}

class IndexedDBRepository implements Repository {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private db(): Promise<IDBDatabase> {
    if (!this.dbPromise) this.dbPromise = openDB();
    return this.dbPromise;
  }

  async getAll<T>(store: StoreName): Promise<T[]> {
    const db = await this.db();
    return tx<T[]>(db, store, 'readonly', (s) => s.getAll() as IDBRequest<T[]>);
  }

  async get<T>(store: StoreName, id: string): Promise<T | undefined> {
    const db = await this.db();
    return tx<T | undefined>(db, store, 'readonly', (s) => s.get(id) as IDBRequest<T | undefined>);
  }

  async put<T>(store: StoreName, value: T): Promise<void> {
    const db = await this.db();
    await tx(db, store, 'readwrite', (s) => s.put(value as unknown as object));
  }

  async putMany<T>(store: StoreName, values: T[]): Promise<void> {
    const db = await this.db();
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction(store, 'readwrite');
      const s = t.objectStore(store);
      values.forEach((v) => s.put(v as unknown as object));
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  }

  async delete(store: StoreName, id: string): Promise<void> {
    const db = await this.db();
    await tx(db, store, 'readwrite', (s) => s.delete(id));
  }

  async deleteByTicket(store: StoreName, ticketId: string): Promise<void> {
    const db = await this.db();
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction(store, 'readwrite');
      const s = t.objectStore(store);
      const idx = s.index('ticketId');
      const req = idx.openCursor(IDBKeyRange.only(ticketId));
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  }

  async clear(store: StoreName): Promise<void> {
    const db = await this.db();
    await tx(db, store, 'readwrite', (s) => s.clear());
  }

  async clearAll(): Promise<void> {
    for (const store of Object.values(STORES)) {
      await this.clear(store);
    }
  }
}

export const repository: Repository = new IndexedDBRepository();

// Convenience typed accessors used by the data service.
export type TicketStore = Ticket;
export type PRStore = PullRequest;
export type BranchStore = BranchSynchronization;
export type DeploymentStore = Deployment;
export type ActivityStore = ActivityLog;
export type FollowUpStore = FollowUpAction;
export type SettingsStore = Settings;
