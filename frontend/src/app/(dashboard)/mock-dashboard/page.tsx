"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { triggerMockWebhook } from "@/lib/api";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function MockDashboardPage() {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    customerName: "John Doe",
    phone: "+15550192831",
    email: "john@example.com",
    mrr: "500",
    hasSavedCard: "yes",
    eventType: "invoice.payment_failed",
  });

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSimulate = async () => {
    setLoading(true);
    try {
      await triggerMockWebhook({
        customerName: formData.customerName,
        phone: formData.phone,
        email: formData.email,
        mrr: Number(formData.mrr),
        hasSavedCard: formData.hasSavedCard === "yes",
        eventType: formData.eventType,
      });
      toast.success("Mock webhook triggered successfully! Call initiated.");
    } catch (err: any) {
      toast.error(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Mock Webhook Dashboard</h1>
        <p className="text-muted-foreground text-sm">
          Simulate Stripe events to test the RevRescue call flow.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Simulate Event</CardTitle>
          <CardDescription>
            Enter mock customer details and trigger a fake Stripe webhook.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Customer Name</Label>
              <Input
                value={formData.customerName}
                onChange={(e) => handleChange("customerName", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Phone Number</Label>
              <Input
                value={formData.phone}
                onChange={(e) => handleChange("phone", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                value={formData.email}
                onChange={(e) => handleChange("email", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>MRR Amount ($)</Label>
              <Input
                type="number"
                value={formData.mrr}
                onChange={(e) => handleChange("mrr", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Event Type</Label>
              <Select
                value={formData.eventType}
                onValueChange={(v) => handleChange("eventType", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="invoice.payment_failed">Payment Failed</SelectItem>
                  <SelectItem value="customer.subscription.deleted">Subscription Deleted</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Has Saved Card?</Label>
              <Select
                value={formData.hasSavedCard}
                onValueChange={(v) => handleChange("hasSavedCard", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="no">No</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button onClick={handleSimulate} disabled={loading} className="w-full">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Trigger Webhook
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
