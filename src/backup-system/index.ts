import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { decryptEnvelope, encryptEnvelope, type EncryptedEnvelope } from '../security/envelopeEncryption';
export interface BackupMetadata { backupId: string; createdAt: string; source: string; schemaVersion: string; recordCount: number; sha256: string; }
interface Artifact { metadata: BackupMetadata; encryption: EncryptedEnvelope; }
function env(name: string): string { const v=process.env[name]?.trim(); if(!v) throw new Error(name+' is required; backup is not complete.'); return v; }
/** Live Neon DB is copy 1; this creates a persistent-volume copy and an independent offsite copy. */
export async function createEncryptedBackup(snapshot: unknown, recordCount: number): Promise<BackupMetadata> {
  const localDir=env('BACKUP_LOCAL_DIR'), remote=env('BACKUP_OFFSITE_UPLOAD_URL'), token=env('BACKUP_OFFSITE_TOKEN');
  if(!remote.startsWith('https://')) throw new Error('Offsite backup endpoint must use HTTPS.');
  if(!Number.isSafeInteger(recordCount)||recordCount<0) throw new Error('Invalid record count.');
  const createdAt=new Date().toISOString(), backupId='seba-'+createdAt.replace(/[:.]/g,'-')+'-'+crypto.randomUUID().slice(0,8);
  const plain=Buffer.from(JSON.stringify({snapshot,createdAt,source:'SEBA Preview Neon app_state'}));
  const sha256=crypto.createHash('sha256').update(plain).digest('hex');
  const metadata={backupId,createdAt,source:'Neon Preview app_state',schemaVersion:process.env.APP_SCHEMA_VERSION||'jsonb-state-v1',recordCount,sha256};
  const body=Buffer.from(JSON.stringify({metadata,encryption:encryptEnvelope(plain)}));
  await fs.mkdir(localDir,{recursive:true});
  const target=path.join(localDir,backupId+'.backup.json'), temp=target+'.tmp';
  await fs.writeFile(temp,body,{mode:0o600}); await fs.rename(temp,target);
  try {
    const response=await fetch(remote,{method:'PUT',headers:{authorization:'Bearer '+token,'content-type':'application/vnd.seba.encrypted-backup+json','x-backup-id':backupId,'x-backup-sha256':sha256},body,signal:AbortSignal.timeout(30000)});
    if(!response.ok) throw new Error('Offsite upload failed: HTTP '+response.status);
  } catch(e) { await fs.rm(target,{force:true}).catch(()=>undefined); throw e; }
  return metadata;
}
export async function inspectEncryptedBackup(filePath: string): Promise<{metadata:BackupMetadata;plaintext:Buffer}> {
  const artifact=JSON.parse(await fs.readFile(filePath,'utf8')) as Artifact;
  const plaintext=decryptEnvelope(artifact.encryption);
  const actual=crypto.createHash('sha256').update(plaintext).digest('hex');
  if(actual!==artifact.metadata.sha256) throw new Error('Backup checksum verification failed.');
  return {metadata:artifact.metadata,plaintext};
}
