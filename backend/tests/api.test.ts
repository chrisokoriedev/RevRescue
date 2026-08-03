import request from 'supertest';
import { describe, it, expect } from '@jest/globals';
import { app } from '../src/server.js';

describe('API Endpoints', () => {
  it('GET /health should return status ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/playbooks should return playbooks', async () => {
    const res = await request(app).get('/api/playbooks');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBeTruthy();
  });
});
