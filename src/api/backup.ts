import { httpGet, httpPost } from './request';
import { getToken } from '../utils/auth';

export interface BackupFileItem {
  fileName: string;
  sizeBytes: number;
  createTime: string;
}

export interface BackupRestoreResult {
  fileName: string;
  executedStatements: number;
  restoredTables: number;
  restoredAt: string;
}

export function listBackupsApi(): Promise<BackupFileItem[]> {
  return httpGet<BackupFileItem[]>('/system/backups');
}

export function createBackupApi(): Promise<BackupFileItem> {
  return httpPost<BackupFileItem>('/system/backups');
}

export function restoreBackupApi(fileName: string): Promise<BackupRestoreResult> {
  return httpPost<BackupRestoreResult>(`/system/backups/${encodeURIComponent(fileName)}/restore`);
}

export function getBackupDownloadUrl(fileName: string): string {
  const baseURL = (import.meta.env.VITE_OUTBOUND_API_BASE_URL || '/api').replace(/\/$/, '');
  const token = encodeURIComponent(getToken());
  return `${baseURL}/system/backups/${encodeURIComponent(fileName)}/download?token=${token}`;
}
