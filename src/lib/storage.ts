import { openDB, type IDBPDatabase } from 'idb';
import type { Museum } from '../types';
import { isMuseum } from './museum';

const DB_NAME = 'the-keep';
const STORE = 'museum';
const KEY = 'current';
const SEALED_KEY = 'sealed-boxes';

/** Kept on this device so the person who sealed a box can copy its link again or destroy it. */
export type SealedRecord = {
  ref: string;
  key: string;
  destroyToken: string;
  title: string;
  sealedAt: number;
  opensAt: number;
  keptUntil: number;
};

let dbPromise: Promise<IDBPDatabase> | null = null;

function database(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      }
    });
  }
  return dbPromise;
}

export async function loadMuseum(): Promise<Museum | null> {
  try {
    const db = await database();
    const value = await db.get(STORE, KEY);
    return isMuseum(value) ? value : null;
  } catch {
    return null;
  }
}

export async function saveMuseum(museum: Museum): Promise<boolean> {
  try {
    const db = await database();
    await db.put(STORE, museum, KEY);
    return true;
  } catch {
    // A private-mode browser may refuse IndexedDB. The app still works for this visit.
    return false;
  }
}

export async function clearMuseum(): Promise<void> {
  try {
    const db = await database();
    await db.delete(STORE, KEY);
  } catch {
    // Nothing to clear.
  }
}

export async function loadSealedBoxes(now = Date.now()): Promise<SealedRecord[]> {
  try {
    const value = await (await database()).get(STORE, SEALED_KEY);
    return Array.isArray(value) ? (value as SealedRecord[]).filter((item) => item.keptUntil > now) : [];
  } catch {
    return [];
  }
}

export async function saveSealedBoxes(records: SealedRecord[]): Promise<boolean> {
  try {
    await (await database()).put(STORE, records, SEALED_KEY);
    return true;
  } catch {
    return false;
  }
}
