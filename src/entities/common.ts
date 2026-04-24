export interface ChangeLogEntry {
  id: string;
  action: string;
  timestamp: string;
  previous: unknown;
  next: unknown;
}

export interface RecordBase {
  id: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  deleted: boolean;
  deletedAt: string | null;
  changeLog: ChangeLogEntry[];
}
