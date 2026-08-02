import { v4 as uuidv4 } from 'uuid';
import pkg from 'pg';
const { Pool } = pkg;
import { config } from '../config/index.js';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export interface LogRecord {
  id?: string;
  customerName: string;
  companyName: string;
  phone: string;
  scenario: string;
  mrr: number;
  status?: string;
  planId?: string;
  callRunId?: string;
  outcome?: string;
  churnReason?: string;
  timestamp?: string;
  prompt?: string;
}

export interface Metrics {
  totalCalls: number;
  recoveredRevenue: number;
  successfulRecoveries: number;
  failedRecoveries: number;
  activeCalls: number;
  conversionRate?: number;
}

class RecoveryStore {
  async addLog(record: LogRecord): Promise<LogRecord> {
    const id = uuidv4();
    const newRecord = {
      ...record,
      id,
      status: 'planned',
      outcome: 'Call scheduled',
      mrr: record.mrr || 500
    };

    const query = `
      INSERT INTO recovery_logs 
      (id, customer_name, company_name, phone, scenario, mrr, status, outcome, prompt) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *;
    `;
    const values = [
      newRecord.id, newRecord.customerName, newRecord.companyName, newRecord.phone, 
      newRecord.scenario, newRecord.mrr, newRecord.status, newRecord.outcome, newRecord.prompt
    ];

    const result = await pool.query(query, values);
    return this.mapToCamelCase(result.rows[0]);
  }

  async updateLog(id: string, updates: Partial<LogRecord>): Promise<LogRecord | undefined> {
    const setFields: string[] = [];
    const values: any[] = [];
    let queryIndex = 1;

    const dbMap: Record<string, string> = {
      status: 'status',
      planId: 'plan_id',
      callRunId: 'call_run_id',
      outcome: 'outcome',
      churnReason: 'churn_reason',
      customerName: 'customer_name',
      companyName: 'company_name',
      phone: 'phone',
      scenario: 'scenario',
      mrr: 'mrr'
    };

    for (const [key, val] of Object.entries(updates)) {
      if (dbMap[key] !== undefined && val !== undefined) {
        setFields.push(`${dbMap[key]} = $${queryIndex}`);
        values.push(val);
        queryIndex++;
      }
    }

    if (setFields.length === 0) return undefined;

    values.push(id);
    const query = `
      UPDATE recovery_logs 
      SET ${setFields.join(', ')} 
      WHERE id = $${queryIndex} OR plan_id = $${queryIndex} OR call_run_id = $${queryIndex}
      RETURNING *;
    `;

    const result = await pool.query(query, values);
    if (result.rows.length === 0) return undefined;
    
    return this.mapToCamelCase(result.rows[0]);
  }

  async getLogs(): Promise<LogRecord[]> {
    const result = await pool.query('SELECT * FROM recovery_logs ORDER BY timestamp DESC LIMIT 100;');
    return result.rows.map(this.mapToCamelCase);
  }

  async getMetrics(): Promise<Metrics> {
    const countQuery = await pool.query(`
      SELECT 
        COUNT(*) as total_calls,
        COUNT(*) FILTER (WHERE status = 'recovered') as successful_recoveries,
        COUNT(*) FILTER (WHERE status = 'failed') as failed_recoveries,
        COUNT(*) FILTER (WHERE status IN ('planned', 'in_progress')) as active_calls,
        COALESCE(SUM(mrr) FILTER (WHERE status = 'recovered'), 0) as recovered_revenue
      FROM recovery_logs;
    `);

    const row = countQuery.rows[0];
    const totalCalls = parseInt(row.total_calls) || 0;
    const successfulRecoveries = parseInt(row.successful_recoveries) || 0;
    
    const conversionRate = totalCalls > 0 
      ? Math.round((successfulRecoveries / totalCalls) * 100) 
      : 0;

    return {
      totalCalls,
      successfulRecoveries,
      failedRecoveries: parseInt(row.failed_recoveries) || 0,
      activeCalls: parseInt(row.active_calls) || 0,
      recoveredRevenue: parseFloat(row.recovered_revenue) || 0,
      conversionRate
    };
  }

  private mapToCamelCase(row: any): LogRecord {
    return {
      id: row.id,
      customerName: row.customer_name,
      companyName: row.company_name,
      phone: row.phone,
      scenario: row.scenario,
      mrr: parseFloat(row.mrr),
      status: row.status,
      planId: row.plan_id,
      callRunId: row.call_run_id,
      outcome: row.outcome,
      churnReason: row.churn_reason,
      timestamp: row.timestamp,
      prompt: row.prompt
    };
  }
}

export const store = new RecoveryStore();
