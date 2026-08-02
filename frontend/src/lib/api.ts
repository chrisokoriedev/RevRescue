const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export interface Metrics {
  totalCalls: number;
  recoveredRevenue: number;
  successfulRecoveries: number;
  failedRecoveries: number;
  activeCalls: number;
  conversionRate: number;
}

export interface LogRecord {
  id: string;
  customerName: string;
  companyName: string;
  phone: string;
  scenario: string;
  mrr: number;
  status: 'planned' | 'in_progress' | 'recovered' | 'failed';
  planId?: string;
  callRunId?: string;
  outcome?: string;
  churnReason?: string;
  timestamp: string;
}

export async function fetchMetrics(): Promise<Metrics> {
  const res = await fetch(`${API_BASE}/metrics`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch metrics');
  return res.json();
}

export async function fetchLogs(): Promise<LogRecord[]> {
  const res = await fetch(`${API_BASE}/logs`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch logs');
  return res.json();
}

export async function getPromptPreview(data: any): Promise<string> {
  const res = await fetch(`${API_BASE}/preview-prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to fetch prompt');
  const json = await res.json();
  return json.prompt;
}

export async function triggerMockCall(data: any): Promise<any> {
  const res = await fetch(`${API_BASE}/mock/trigger-call`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to trigger mock call');
  return res.json();
}
