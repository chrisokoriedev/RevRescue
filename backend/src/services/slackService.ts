export class SlackService {
  private webhookUrl: string;

  constructor() {
    this.webhookUrl = process.env.SLACK_WEBHOOK_URL || '';
  }

  async sendRecoveryAlert(customerName: string, amount: number) {
    if (!this.webhookUrl) {
      console.log(`[SlackService] Webhook URL not configured. Skipping alert for ${customerName}`);
      return;
    }

    const payload = {
      text: `🎉 *MRR Recovered!*\nRevRescue just saved a churning customer: *${customerName}*\nAmount: *$${amount}*`
    };

    try {
      await fetch(this.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      console.log(`[SlackService] Alert sent for ${customerName}`);
    } catch (err: any) {
      console.error(`[SlackService Error] Failed to send alert: ${err.message}`);
    }
  }
}

export const slackService = new SlackService();
