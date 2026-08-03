import { DashboardLayout } from "@/components/dashboard-layout";
import { BarChart3 } from "lucide-react";

export default function AnalyticsPage() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center rounded-lg bg-green-500/10 p-2">
            <BarChart3 className="h-5 w-5 text-green-500" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
            <p className="text-sm text-muted-foreground">
              A/B test performance and recovery metrics
            </p>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-8 text-center">
          <BarChart3 className="mx-auto h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-semibold">Analytics Coming Soon</h3>
          <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
            Variant performance tables, winning variant detection, scenario
            breakdowns, and trend charts over time.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
