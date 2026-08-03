import request from 'supertest';
import { describe, it, expect, jest, beforeEach } from '@jest/globals';

// Mock external services before importing app
jest.mock('../src/services/recoveryStore.js', () => ({
  store: {
    getMetrics: jest.fn<any>().mockResolvedValue({
      totalCalls: 0,
      recoveredRevenue: 0,
      successfulRecoveries: 0,
      failedRecoveries: 0,
      activeCalls: 0,
      conversionRate: 0,
    }),
    getLogs: jest.fn<any>().mockResolvedValue([]),
    addLog: jest.fn<any>().mockResolvedValue({ id: 'test-id' }),
    updateLog: jest.fn<any>().mockResolvedValue(undefined),
    hasEventBeenProcessed: jest.fn<any>().mockResolvedValue(false),
    clearInMemory: jest.fn(),
  },
}));

jest.mock('../src/services/calleService.js', () => ({
  calleService: {
    getAuthStatus: jest.fn<any>().mockResolvedValue({ authenticated: true }),
    startCall: jest.fn<any>().mockResolvedValue({ runId: 'run_test', status: 'PREPARING' }),
    waitForCompletion: jest.fn<any>().mockResolvedValue({ status: 'COMPLETED' }),
  },
}));

jest.mock('../src/services/slackService.js', () => ({
  slackService: {
    sendCallNotification: jest.fn<any>().mockResolvedValue(true),
    sendRecoveryAlert: jest.fn(),
  },
}));

jest.mock('../src/services/playbookService.js', () => ({
  playbookService: {
    getAllPlaybooks: jest.fn<any>().mockResolvedValue([]),
    getPlaybook: jest.fn<any>().mockResolvedValue(null),
    selectActivePlaybookVariant: jest.fn<any>().mockResolvedValue(null),
  },
}));

import { app } from '../src/server.js';

describe('Health & API Info', () => {
  it('GET /health should return status ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.service).toContain('RevRescue');
  });

  it('GET /api should return API info with v1 endpoints', async () => {
    const res = await request(app).get('/api');
    expect(res.status).toBe(200);
    expect(res.body.data.version).toBe('v1');
    expect(res.body.data.baseUrl).toBe('/api/v1');
    expect(res.body.data.endpoints).toBeDefined();
  });

  it('Response should include X-Request-Id header', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-request-id']).toBeDefined();
    expect(res.headers['x-request-id'].length).toBeGreaterThan(0);
  });
});

describe('API v1 Endpoints', () => {
  it('GET /api/v1/metrics should return metrics', async () => {
    const res = await request(app).get('/api/v1/metrics');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeDefined();
  });

  it('GET /api/v1/logs should return paginated logs', async () => {
    const res = await request(app).get('/api/v1/logs');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toBeDefined();
    expect(res.body.pagination.page).toBe(1);
    expect(res.body.pagination.limit).toBe(20);
    expect(typeof res.body.pagination.total).toBe('number');
    expect(typeof res.body.pagination.totalPages).toBe('number');
    expect(typeof res.body.pagination.hasNext).toBe('boolean');
    expect(typeof res.body.pagination.hasPrevious).toBe('boolean');
  });

  it('GET /api/v1/logs with pagination params', async () => {
    const res = await request(app).get('/api/v1/logs?page=2&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.pagination.page).toBe(2);
    expect(res.body.pagination.limit).toBe(5);
  });

  it('GET /api/v1/logs with invalid page returns 400', async () => {
    const res = await request(app).get('/api/v1/logs?page=0');
    expect(res.status).toBe(400);
  });

  it('GET /api/v1/playbooks should return playbooks', async () => {
    const res = await request(app).get('/api/v1/playbooks');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

describe('Backward-Compatible /api Routes', () => {
  it('GET /api/metrics should still work (no v1 prefix)', async () => {
    const res = await request(app).get('/api/metrics');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /api/logs should still work with pagination', async () => {
    const res = await request(app).get('/api/logs');
    expect(res.status).toBe(200);
    expect(res.body.pagination).toBeDefined();
  });
});

describe('Error Handling', () => {
  it('GET /nonexistent should return 404', async () => {
    const res = await request(app).get('/nonexistent');
    expect(res.status).toBe(404);
  });
});
