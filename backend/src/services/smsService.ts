export class SmsService {
  async sendPaymentLink(phone: string, amount: number, paymentUrl: string) {
    console.log(`[SmsService] Dispatching SMS to ${phone}`);
    console.log(`[SmsService] Message: "Action required: Your payment of $${amount} failed. Please update your card here to avoid service interruption: ${paymentUrl}"`);
    // TODO: Integrate with Twilio or native CALL-E SMS if available
    return true;
  }
}

export const smsService = new SmsService();
