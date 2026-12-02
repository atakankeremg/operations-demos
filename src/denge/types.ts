export type Locale = 'TR' | 'EN'
export type DengeView = 'control' | 'queues' | 'flows' | 'reconciliation' | 'failures' | 'mappings' | 'audit'

export type FlowStatus = 'healthy' | 'warning' | 'failed' | 'paused'
export type Flow = {
  id:string; name:string; description:string; source:string; target:string; entity:string;
  mode:'API'|'SQL'|'SFTP'|'Webhook'; schedule:string; status:FlowStatus; successRate:number;
  records:number; latency:number; lastRun:string; nextRun:string; owner:string; mismatches:number;
}

export type Discrepancy = {
  id:string; flowId:string; entity:string; recordKey:string; field:string; sourceValue:string;
  targetValue:string; severity:'critical'|'high'|'medium'; status:'open'|'review'|'resolved';
  detectedAt:string; owner:string;
}

export type Failure = {
  id:string; flowId:string; runId:string; code:string; message:string; recordCount:number;
  attempts:number; status:'waiting'|'retrying'|'resolved'; detectedAt:string;
}

export type MappingRule = {
  id:string; flowId:string; sourceField:string; targetField:string; transform:string;
  required:boolean; version:number; status:'active'|'draft';
}

export type AuditEvent = {
  id:string; at:string; actor:string; action:string; resource:string; detail:string;
  level:'info'|'warning'|'success';
}

export type PendingRecord = {
  id:string; system:string; category:string; reference:string; title:string; itemCount:number;
  amount?:number; currency?:'TRY'|'USD'; waitingSince:string; ageHours:number; reason:string;
  status:'waiting'|'blocked'|'review'; owner:string; flowId:string;
}

export type DengeState = {
  flows:Flow[]; pendingRecords:PendingRecord[]; discrepancies:Discrepancy[]; failures:Failure[]; mappings:MappingRule[]; audit:AuditEvent[];
}
