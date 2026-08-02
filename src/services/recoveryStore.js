import { v4 as uuidv4 } from 'uuid';

class RecoveryStore {
  constructor() {
    this.logs = [];
    this.metrics = {
      totalCalls: 0,
      recoveredRevenue: 0,
      successfulRecoveries: 0,
      failedRecoveries: 0,
      activeCalls: 0
    };

    // Seed with initial realistic data for presentation/demo
    this.seedData();
  }

  seedData() {
    const seedRecords = [
      {
        id: uuidv4(),
        customerName: 'Sarah Jenkins',
        companyName: 'Acme Growth Labs',
        phone: '+1 (555) 234-5678',
        scenario: 'payment_failed',
        mrr: 450,
        status: 'recovered',
        planId: 'plan_rec_98214',
        callRunId: 'call_run_77102',
        outcome: 'Updated payment method via SMS link',
        churnReason: 'Expired Credit Card',
        timestamp: new Date(Date.now() - 3600000 * 4).toISOString()
      },
      {
        id: uuidv4(),
        customerName: 'Marcus Vance',
        companyName: 'CloudScale Inc',
        phone: '+1 (555) 876-5432',
        scenario: 'subscription_canceled',
        mrr: 1200,
        status: 'recovered',
        planId: 'plan_rec_66319',
        callRunId: 'call_run_44291',
        outcome: 'Accepted 50% retention discount for 3 months',
        churnReason: 'Budget constraints / ROI evaluation',
        timestamp: new Date(Date.now() - 3600000 * 12).toISOString()
      },
      {
        id: uuidv4(),
        customerName: 'Elena Rostova',
        companyName: 'DataSphere Tech',
        phone: '+1 (555) 432-1098',
        scenario: 'payment_failed',
        mrr: 800,
        status: 'failed',
        planId: 'plan_rec_11029',
        callRunId: 'call_run_88192',
        outcome: 'Voicemail left, follow-up queued',
        churnReason: 'Unreachable / Payment declined',
        timestamp: new Date(Date.now() - 3600000 * 24).toISOString()
      }
    ];

    this.logs.push(...seedRecords);
    this.recalculateMetrics();
  }

  recalculateMetrics() {
    this.metrics.totalCalls = this.logs.length;
    this.metrics.successfulRecoveries = this.logs.filter(l => l.status === 'recovered').length;
    this.metrics.failedRecoveries = this.logs.filter(l => l.status === 'failed').length;
    this.metrics.activeCalls = this.logs.filter(l => l.status === 'in_progress' || l.status === 'planned').length;
    this.metrics.recoveredRevenue = this.logs
      .filter(l => l.status === 'recovered')
      .reduce((sum, l) => sum + (l.mrr || 0), 0);
  }

  addLog(record) {
    const newRecord = {
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      status: 'planned',
      outcome: 'Call scheduled',
      mrr: record.mrr || 500,
      ...record
    };
    this.logs.unshift(newRecord);
    this.recalculateMetrics();
    return newRecord;
  }

  updateLog(id, updates) {
    const record = this.logs.find(l => l.id === id || l.planId === id || l.callRunId === id);
    if (record) {
      Object.assign(record, updates);
      this.recalculateMetrics();
    }
    return record;
  }

  getLogs() {
    return this.logs;
  }

  getMetrics() {
    this.recalculateMetrics();
    return {
      ...this.metrics,
      conversionRate: this.metrics.totalCalls > 0
        ? Math.round((this.metrics.successfulRecoveries / this.metrics.totalCalls) * 100)
        : 0
    };
  }
}

export const store = new RecoveryStore();
