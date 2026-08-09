import { emitSmsSent } from './websocketService.js';

export class SmsService {
  async sendPaymentLink(
    phone: string,
    amount: number,
    paymentUrl: string,
    context: { customerName?: string; scenario?: string } = {}
  ) {
    console.log(`[SmsService] Dispatching SMS to ${phone}`);
    console.log(`[SmsService] Message: "Action required: Your payment of $${amount} failed. Please update your card here to avoid service interruption: ${paymentUrl}"`);

    // Broadcast the fallback-channel event to the live dashboard (#21)
    emitSmsSent({
      phone,
      amount,
      paymentUrl,
      customerName: context.customerName,
      scenario: context.scenario,
      timestamp: new Date().toISOString(),
    });

    // TODO: Integrate with Twilio or native CALL-E SMS if available
    return true;
  }
}

export const smsService = new SmsService();
