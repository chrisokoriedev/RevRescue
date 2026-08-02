import { store } from './recoveryStore.js';

export class ExportService {
  async generateRecoveryLogsCSV(): Promise<string> {
    const logs = await store.getLogs();
    if (logs.length === 0) {
      return 'id,customerName,companyName,phone,scenario,mrr,status,outcome,timestamp\n';
    }

    const header = ['id', 'customerName', 'companyName', 'phone', 'scenario', 'mrr', 'status', 'outcome', 'timestamp'].join(',');
    const rows = logs.map(log => {
      return [
        log.id,
        `"${log.customerName}"`,
        `"${log.companyName}"`,
        `"${log.phone}"`,
        log.scenario,
        log.mrr,
        log.status,
        `"${log.outcome || ''}"`,
        log.timestamp
      ].join(',');
    });

    return [header, ...rows].join('\n');
  }
}

export const exportService = new ExportService();
