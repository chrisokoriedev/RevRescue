import { exec } from 'child_process';
import { promisify } from 'util';
import { config } from '../config/index.js';

const execAsync = promisify(exec);

export interface CallStartResult {
  runId: string;
  status: string;
  message: string;
  ok: boolean;
}

export interface CallStatusResult {
  runId: string;
  status: string;
  message: string;
  summary: string | null;
  transcript: string | null;
  outcome: any;
  activity: any[];
  ok: boolean;
}

export class CalleService {
  private env: NodeJS.ProcessEnv;
  private cliPath: string;

  constructor() {
    this.env = {
      ...process.env,
      CALLE_SOURCE: config.calleEnv.CALLE_SOURCE,
      CALLE_INTEGRATION: config.calleEnv.CALLE_INTEGRATION,
      CALLE_INTEGRATION_VERSION: config.calleEnv.CALLE_INTEGRATION_VERSION,
    };
    this.cliPath = config.calleCliPath;
  }

  private async runCommand(commandStr: string, timeoutMs = 60000): Promise<string> {
    if (process.env.NODE_ENV === 'test') return '';
    try {
      const fullCmd = `${this.cliPath} ${commandStr}`;
      console.log(`[CALL-E Exec]: ${fullCmd}`);
      const { stdout, stderr } = await execAsync(fullCmd, {
        env: this.env,
        timeout: timeoutMs,
      });
      if (stderr) {
        console.warn(`[CALL-E Stderr]: ${stderr}`);
      }
      return stdout.trim();
    } catch (error: any) {
      console.error(`[CALL-E Exec Error]: ${error.message}`);
      throw error;
    }
  }

  async getAuthStatus(): Promise<{ success: boolean; usable?: boolean; expiresAt?: string; error?: string }> {
    try {
      const output = await this.runCommand('auth status');
      const parsed = JSON.parse(output);
      return {
        success: true,
        usable: parsed.usable,
        expiresAt: parsed.expires_at,
      };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  /**
   * Start a phone call using `calle call start`.
   * This combines planning + execution in one CLI command.
   */
  async startCall(params: {
    goal: string;
    phone: string;
    language?: string;
    region?: string;
    timezone?: string;
  }): Promise<CallStartResult> {
    if (process.env.NODE_ENV === 'test') {
      return {
        runId: `test_run_${Date.now()}`,
        status: 'PREPARING',
        message: 'Test mode — no real call placed',
        ok: true,
      };
    }

    const { goal, phone, language = 'English', region = 'NG', timezone = 'Africa/Lagos' } = params;

    const args = [
      'call', 'start',
      '--to-phone', `"${phone}"`,
      '--goal', `"${goal.replace(/"/g, '\\"')}"`,
      '--language', language,
      '--region', region,
      '--timezone', timezone,
      '--timeout-seconds', '180',
      '--poll-timeout-seconds', '180',
      '--json',
    ].join(' ');

    try {
      const output = await this.runCommand(args, 300000); // 5 min timeout for call placement
      const parsed = JSON.parse(output);

      if (!parsed.ok) {
        throw new Error(parsed.error?.message || 'CALL-E call start failed');
      }

      const structured = parsed.result?.structuredContent || parsed.status_result?.structuredContent;

      return {
        runId: parsed.run_id || structured?.run_id,
        status: structured?.status || 'PREPARING',
        message: structured?.message || 'Call initiated',
        ok: true,
      };
    } catch (err: any) {
      console.error(`[CALL-E startCall Error]: ${err.message}`);
      throw err;
    }
  }

  /**
   * Poll call status using `calle call status`.
   */
  async getCallStatus(runId: string, timezone = 'Africa/Lagos'): Promise<CallStatusResult> {
    if (process.env.NODE_ENV === 'test') {
      return {
        runId,
        status: 'COMPLETED',
        message: 'Test mode',
        summary: 'Test call completed',
        transcript: '[BOT] Hello\n[USER] Hi\n[BOT] Goodbye',
        outcome: { task_completed: true },
        activity: [],
        ok: true,
      };
    }

    const args = [
      'call', 'status',
      '--run-id', runId,
      '--timezone', timezone,
      '--json',
    ].join(' ');

    try {
      const output = await this.runCommand(args, 60000);
      const parsed = JSON.parse(output);

      if (!parsed.ok) {
        throw new Error(parsed.error?.message || 'CALL-E status check failed');
      }

      const structured = parsed.result?.structuredContent;
      const result = structured?.result;

      return {
        runId: structured?.run_id || runId,
        status: structured?.status || 'UNKNOWN',
        message: structured?.message || '',
        summary: result?.summary || result?.post_summary || null,
        transcript: result?.transcript || null,
        outcome: result?.outcome || null,
        activity: structured?.activity || [],
        ok: true,
      };
    } catch (err: any) {
      console.error(`[CALL-E getCallStatus Error]: ${err.message}`);
      throw err;
    }
  }

  /**
   * Poll until call reaches a terminal status.
   * Terminal: COMPLETED, FAILED, NO_ANSWER, DECLINED, CANCELED, CANCELLED, VOICEMAIL, BUSY, EXPIRED
   */
  async waitForCompletion(
    runId: string,
    options: { pollIntervalMs?: number; maxWaitMs?: number; timezone?: string } = {}
  ): Promise<CallStatusResult> {
    const { pollIntervalMs = 10000, maxWaitMs = 300000, timezone = 'Africa/Lagos' } = options;
    const terminalStatuses = ['COMPLETED', 'FAILED', 'NO_ANSWER', 'DECLINED', 'CANCELED', 'CANCELLED', 'VOICEMAIL', 'BUSY', 'EXPIRED'];

    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitMs) {
      const status = await this.getCallStatus(runId, timezone);

      if (terminalStatuses.includes(status.status)) {
        return status;
      }

      console.log(`[CALL-E Poll] ${runId}: ${status.status} — waiting ${pollIntervalMs / 1000}s...`);
      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
    }

    // Return last status even if not terminal (timeout)
    return this.getCallStatus(runId, timezone);
  }
}

export const calleService = new CalleService();
