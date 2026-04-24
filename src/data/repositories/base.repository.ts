import type { CollectionsState, RecordBase } from "../../core/transactions/transaction-types";
import { deleteRecordDoc, patchRecord, saveRecord } from "../firebase/client";

export const buildChangeLogEntry = (action: string, previous: unknown, next: unknown) => ({
  id: crypto.randomUUID(),
  action,
  timestamp: new Date().toISOString(),
  previous,
  next
});

export const withTrace = <T extends { id: string; ownerId: string }>(
  payload: T & Partial<RecordBase>,
  previous?: Partial<RecordBase>
) => {
  const now = new Date().toISOString();
  return {
    deleted: false,
    deletedAt: null,
    changeLog: previous?.changeLog || [],
    createdAt: previous?.createdAt || now,
    updatedAt: now,
    ...payload
  };
};

export const saveEntityRecord = async <T extends { id: string; ownerId: string }>(
  collectionName: keyof CollectionsState,
  payload: T & Partial<RecordBase>
) => saveRecord(collectionName, withTrace(payload));

export const updateEntityRecord = async <T extends { id: string; ownerId: string }>(
  collectionName: keyof CollectionsState,
  previous: T & RecordBase,
  updates: Partial<T>
) => {
  const next = withTrace(
    {
      ...previous,
      ...updates,
      changeLog: [...(previous.changeLog || []), buildChangeLogEntry("update", previous, { ...previous, ...updates })]
    },
    previous
  );

  await patchRecord(collectionName, previous.ownerId, previous.id, next);
  return next;
};

export const archiveEntityRecord = async <T extends { id: string; ownerId: string } & RecordBase>(
  collectionName: keyof CollectionsState,
  previous: T
) => {
  const next = {
    ...previous,
    deleted: true,
    deletedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    changeLog: [...previous.changeLog, buildChangeLogEntry("archive", previous, { ...previous, deleted: true })]
  };

  await patchRecord(collectionName, previous.ownerId, previous.id, next);
  return next;
};

export const deleteEntityRecord = async <T extends { id: string; ownerId: string }>(
  collectionName: keyof CollectionsState,
  previous: T
) => {
  await deleteRecordDoc(collectionName, previous.ownerId, previous.id);
  return previous;
};
