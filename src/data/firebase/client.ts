import { initializeApp } from "firebase/app";
import {
  collection,
  deleteDoc,
  doc,
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where
} from "firebase/firestore";
import { collections } from "../../core/constants";
import type { CollectionsState } from "../../core/transactions/transaction-types";
import { firebaseConfig } from "./config";

const app = initializeApp(firebaseConfig);

export const db = (() => {
  try {
    return initializeFirestore(app, {
      localCache: memoryLocalCache()
    });
  } catch {
    return getFirestore(app);
  }
})();

type BackendStatus = {
  mode: "firebase" | "local";
  issue: string;
};

let backendStatus: BackendStatus = {
  mode: "firebase",
  issue: ""
};

const listeners = new Set<(status: BackendStatus) => void>();
const collectionListeners = new Map<string, Array<(records: any[]) => void>>();

const stripUndefinedDeep = <T>(value: T): T => {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)).filter((item) => item !== undefined) as T;
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, entry]) => entry !== undefined)
        .map(([key, entry]) => [key, stripUndefinedDeep(entry)])
    ) as T;
  }

  return value;
};

const setBackendStatus = (next: Partial<BackendStatus>) => {
  backendStatus = { ...backendStatus, ...next };
  listeners.forEach((listener) => listener(backendStatus));
};

export const getBackendStatus = () => backendStatus;
export const subscribeBackendStatus = (listener: (status: BackendStatus) => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const isPermissionError = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  ("code" in error || "message" in error) &&
  (((error as any).code as string) === "permission-denied" ||
    String((error as any).message ?? "").includes("Missing or insufficient permissions"));

const localKey = (collectionName: keyof CollectionsState, ownerId: string) => `trifusion.local.${ownerId}.${collectionName}`;
const listenerKey = (collectionName: keyof CollectionsState, ownerId: string) => `${ownerId}:${collectionName}`;

const readLocalCollection = (collectionName: keyof CollectionsState, ownerId: string) => {
  try {
    return JSON.parse(window.localStorage.getItem(localKey(collectionName, ownerId)) || "[]");
  } catch {
    return [];
  }
};

const writeLocalCollection = (collectionName: keyof CollectionsState, ownerId: string, records: unknown[]) => {
  window.localStorage.setItem(localKey(collectionName, ownerId), JSON.stringify(records));
};

const emitLocalCollection = (collectionName: keyof CollectionsState, ownerId: string) => {
  const subscribers = collectionListeners.get(listenerKey(collectionName, ownerId)) || [];
  const records = readLocalCollection(collectionName, ownerId);
  subscribers.forEach((listener) => listener(records));
};

const upsertLocalRecord = (collectionName: keyof CollectionsState, ownerId: string, payload: any) => {
  const current = readLocalCollection(collectionName, ownerId);
  const next = [...current.filter((item: any) => item.id !== payload.id), payload];
  writeLocalCollection(collectionName, ownerId, next);
  emitLocalCollection(collectionName, ownerId);
};

const deleteLocalRecord = (collectionName: keyof CollectionsState, ownerId: string, id: string) => {
  const current = readLocalCollection(collectionName, ownerId);
  writeLocalCollection(
    collectionName,
    ownerId,
    current.filter((item: any) => item.id !== id)
  );
  emitLocalCollection(collectionName, ownerId);
};

export const listenOwnedCollection = (
  collectionName: keyof CollectionsState,
  ownerId: string,
  callback: (records: any[]) => void
) => {
  const key = listenerKey(collectionName, ownerId);
  const currentListeners = collectionListeners.get(key) || [];
  collectionListeners.set(key, [...currentListeners, callback]);
  callback(readLocalCollection(collectionName, ownerId));

  const unsubscribeStorage = (event: StorageEvent) => {
    if (event.key === localKey(collectionName, ownerId)) {
      callback(readLocalCollection(collectionName, ownerId));
    }
  };

  window.addEventListener("storage", unsubscribeStorage);

  const unsubscribeRemote = onSnapshot(
    query(collection(db, collectionName), where("ownerId", "==", ownerId)),
    (snapshot) => {
      const docs = snapshot.docs.map((item) => item.data());
      writeLocalCollection(collectionName, ownerId, docs);
      setBackendStatus({ mode: "firebase", issue: "" });
      callback(docs);
    },
    (error) => {
      if (isPermissionError(error)) {
        setBackendStatus({
          mode: "local",
          issue: "Firestore denego permisos. Trifusion sigue operando con almacenamiento local."
        });
        callback(readLocalCollection(collectionName, ownerId));
        return;
      }

      setBackendStatus({
        mode: "local",
        issue: error instanceof Error ? error.message : "No se pudo sincronizar con Firestore."
      });
      callback(readLocalCollection(collectionName, ownerId));
    }
  );

  return () => {
    window.removeEventListener("storage", unsubscribeStorage);
    unsubscribeRemote();
    const remaining = (collectionListeners.get(key) || []).filter((listener) => listener !== callback);
    collectionListeners.set(key, remaining);
  };
};

export const saveRecord = async <T extends { id: string; ownerId: string }>(
  collectionName: keyof CollectionsState,
  payload: T
) => {
  const sanitizedPayload = stripUndefinedDeep(payload);
  upsertLocalRecord(collectionName, payload.ownerId, sanitizedPayload);

  try {
    await setDoc(doc(db, collectionName, payload.id), sanitizedPayload, { merge: false });
    setBackendStatus({ mode: "firebase", issue: "" });
    return sanitizedPayload;
  } catch (error) {
    if (isPermissionError(error)) {
      setBackendStatus({
        mode: "local",
        issue: "Firestore denego permisos. Los datos se guardan localmente."
      });
      return sanitizedPayload;
    }
    throw error;
  }
};

export const patchRecord = async <T extends { id: string; ownerId: string }>(
  collectionName: keyof CollectionsState,
  ownerId: string,
  id: string,
  payload: Partial<T>
) => {
  const current = readLocalCollection(collectionName, ownerId).find((item: any) => item.id === id) || {};
  const sanitizedPayload = stripUndefinedDeep(payload);
  const next = stripUndefinedDeep({ ...current, ...sanitizedPayload });
  upsertLocalRecord(collectionName, ownerId, next);

  try {
    await updateDoc(doc(db, collectionName, id), sanitizedPayload as object);
    setBackendStatus({ mode: "firebase", issue: "" });
    return next;
  } catch (error) {
    if (isPermissionError(error)) {
      setBackendStatus({
        mode: "local",
        issue: "Firestore denego permisos. Los cambios quedan locales."
      });
      return next;
    }
    throw error;
  }
};

export const deleteRecordDoc = async (collectionName: keyof CollectionsState, ownerId: string, id: string) => {
  deleteLocalRecord(collectionName, ownerId, id);

  try {
    await deleteDoc(doc(db, collectionName, id));
    setBackendStatus({ mode: "firebase", issue: "" });
  } catch (error) {
    if (isPermissionError(error)) {
      setBackendStatus({
        mode: "local",
        issue: "Firestore denego permisos. La eliminacion queda aplicada localmente."
      });
      return;
    }
    throw error;
  }
};

export const bootstrapRealtimeCollections = (
  ownerId: string,
  onCollection: (name: keyof CollectionsState, records: any[]) => void
) => {
  const stops = collections.map((collectionName) =>
    listenOwnedCollection(collectionName, ownerId, (records) => onCollection(collectionName, records))
  );
  return () => stops.forEach((stop) => stop());
};
