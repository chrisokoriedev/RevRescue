import request from "supertest";
import {
  describe,
  it,
  expect,
  jest,
  afterEach,
  beforeEach,
} from "@jest/globals";
import { app } from "../src/server.js";
import Stripe from "stripe";

jest.mock("stripe", () => {
  return jest.fn().mockImplementation(() => ({
    webhooks: {
      constructEvent: jest
        .fn()
        .mockImplementation((body: any, sig: any, secret: any) => {
          if (sig === "invalid_signature") {
            throw new Error("Invalid signature");
          }
          return {
            id: "evt_test123",
            type: "invoice.payment_failed",
            data: {
              object: {
                customer: "cus_test",
                amount_due: 10000,
                customer_email: "test@example.com",
              },
            },
          };
        }),
    },
    customers: {
      retrieve: jest.fn<any>().mockResolvedValue({
        id: "cus_test",
        name: "Test Customer",
        phone: "+15551234567",
        metadata: { companyName: "Test Inc" },
      }),
    },
  }));
});

// Mock services to avoid side effects
jest.mock("../src/services/calleService.js", () => ({
  calleService: {
    planCall: jest.fn<any>().mockResolvedValue({ planId: "plan_test" }),
    runCall: jest.fn<any>().mockResolvedValue({ callRunId: "run_test" }),
  },
}));

jest.mock("../src/services/slackService.js", () => ({
  slackService: {
    sendRecoveryAlert: jest.fn(),
  },
}));

describe("Webhook Endpoints", () => {
  beforeEach(() => {
    jest.spyOn(global, 'setTimeout').mockImplementation((cb: any) => {
      cb();
      return 0 as any;
    });
  });

  afterEach(() => {
    (global.setTimeout as any).mockRestore();
  });

  it("POST /api/webhooks/stripe should fail without signature", async () => {
    const res = await request(app).post("/api/webhooks/stripe").send({});
    expect(res.status).toBe(400);
    expect(res.text).toContain("Webhook Error");
  });

  it("POST /api/webhooks/stripe should return 400 for invalid signature", async () => {
    const res = await request(app)
      .post("/api/webhooks/stripe")
      .set("stripe-signature", "invalid_signature")
      .send({});
    expect(res.status).toBe(400);
  });

  it("POST /api/webhooks/stripe should return 200 for valid event", async () => {
    const res = await request(app)
      .post("/api/webhooks/stripe")
      .set("stripe-signature", "valid_signature")
      .send({ mock: true });

    expect(res.status).toBe(200);
    expect(res.body.received).toBe(true);

  });
});
