/**
 * CALL-E REST API Client (#20)
 * 
 * Foundation for migrating from CLI to REST API.
 * Phase 1: Dual-mode (CLI primary, REST fallback)
 * Phase 2: REST primary, CLI fallback
 * Phase 3: REST only
 * 
 * This is Phase 1 — the REST client is ready but CLI remains primary.
 * When CALL-E provides a REST API endpoint, update config to use it.
 */

export interface CalleRestConfig {
  baseUrl: string;
  apiKey?: string;
  timeoutMs?: number;
}

export interface CalleRestResponse<T = any> {
  ok: boolean;
  data?: T;
  error?: string;
  statusCode?: number;
}

export class CalleRestClient {
  private config: CalleRestConfig;

  constructor(config?: Partial<CalleRestConfig>) {
    this.config = {
      baseUrl: config?.baseUrl || process.env.CALLE_API_URL || 'https://api.calle.sh',
      apiKey: config?.apiKey || process.env.CALLE_API_KEY,
      timeoutMs: config?.timeoutMs || 30000,
    };
  }

  private async request<T>(method: string, path: string, body?: any): Promise<CalleRestResponse<T>> {
    const url = `${this.config.baseUrl}${path}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.config.apiKey) {
      headers['Authorization'] = `Bearer ${this.config.apiKey}`;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), this.config.timeoutMs);

      const response = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        const errorBody = await response.text();
        return {
          ok: false,
          error: `HTTP ${response.status}: ${errorBody}`,
          statusCode: response.status,
        };
      }

      const data = await response.json();
      return { ok: true, data };
    } catch (err: any) {
      return {
        ok: false,
        error: err.name === 'AbortError' ? 'Request timeout' : err.message,
      };
    }
  }

  /**
   * Start a phone call via REST API.
   */
  async startCall(params: {
    goal: string;
    phone: string;
    language?: string;
    region?: string;
    timezone?: string;
  }): Promise<CalleRestResponse<{ runId: string; status: string; message: string }>> {
    return this.request('POST', '/v1/calls', {
      to_phone: params.phone,
      goal: params.goal,
      language: params.language || 'English',
      region: params.region || 'NG',
      timezone: params.timezone || 'Africa/Lagos',
    });
  }

  /**
   * Get call status via REST API.
   */
  async getCallStatus(runId: string): Promise<CalleRestResponse<{
    runId: string;
    status: string;
    summary: string | null;
    transcript: string | null;
  }>> {
    return this.request('GET', `/v1/calls/${runId}/status`);
  }

  /**
   * List recent calls via REST API.
   */
  async listCalls(limit?: number): Promise<CalleRestResponse<{
    calls: Array<{ runId: string; status: string; phone: string; createdAt: string }>;
    total: number;
  }>> {
    return this.request('GET', `/v1/calls?limit=${limit || 20}`);
  }

  /**
   * Cancel a running call via REST API.
   */
  async cancelCall(runId: string): Promise<CalleRestResponse<{ success: boolean }>> {
    return this.request('POST', `/v1/calls/${runId}/cancel`);
  }

  /**
   * Health check — verify REST API is reachable.
   */
  async healthCheck(): Promise<CalleRestResponse<{ status: string; version: string }>> {
    return this.request('GET', '/v1/health');
  }
}

// Singleton instance
export const calleRestClient = new CalleRestClient();
