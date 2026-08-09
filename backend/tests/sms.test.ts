import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// Forwarding mock: keep ALL real websocketService functions (emitCallStarted,
// emitCallCompleted, ...) and only override emitSmsSent. Subsequent test files
// sharing this worker therefore still get the real module, avoiding the ESM
// mock-registry pollution documented in jest.config (maxWorkers note).
// NOTE: must be a sync factory — an async one returns a Promise that Jest
// assigns as the module exports, leaving named imports undefined.
jest.mock("../src/services/websocketService.js", () => {
  const actual = jest.requireActual<typeof import("../src/services/websocketService.js")>(
    "../src/services/websocketService.js"
  );
  return { ...actual, emitSmsSent: jest.fn() };
});

import { emitSmsSent } from "../src/services/websocketService.js";
import { smsService } from "../src/services/smsService.js";

describe("SmsService — Live SMS Payment Link Broadcast", () => {
  beforeEach(() => {
    (emitSmsSent as jest.Mock).mockClear();
  });

  it("sendPaymentLink should broadcast an sms:sent event with customer context", async () => {
    await smsService.sendPaymentLink(
      "+15550192831",
      299,
      "http://localhost:3000/mock/checkout/abc",
      { customerName: "Jane Doe", scenario: "payment_failed" }
    );

    expect(emitSmsSent).toHaveBeenCalledWith(
      expect.objectContaining({
        phone: "+15550192831",
        amount: 299,
        paymentUrl: "http://localhost:3000/mock/checkout/abc",
        customerName: "Jane Doe",
        scenario: "payment_failed",
      })
    );
    expect(emitSmsSent).toHaveBeenCalledTimes(1);
  });

  it("sendPaymentLink should broadcast even without optional context", async () => {
    await smsService.sendPaymentLink("+15559998888", 500, "http://localhost:3000/mock/checkout/xyz");

    expect(emitSmsSent).toHaveBeenCalledWith(
      expect.objectContaining({
        phone: "+15559998888",
        amount: 500,
        timestamp: expect.any(String),
      })
    );
  });
});
