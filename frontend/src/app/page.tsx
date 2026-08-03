"use client";

import { useEffect, useState } from "react";
import { fetchMetrics, fetchLogs, fetchAnalytics, type Metrics, type LogRecord, type AnalyticsSummary } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DollarSign,
  PhoneCall,
  TrendingUp,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// ─── KPI Card ───────────────────────────────────────────────────────
function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  loading,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
  trend?: "up" | "down";
  loading?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <div className="text-2xl font-bold">{value}</div>
        )}
        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
          {trend === "up" && <ArrowUpRight className="h-3 w-3 text-green-500" />}
          {trend === "down" && <ArrowDownRight className="h-3 w-3 text-red-500" />}
          {subtitle}
        </p>
      </CardContent>
    </Card>
  );
}

// ─── Status Badge ───────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    completed: "default",
    recovered: "default",
    in_progress: "secondary",
    planned: "outline",
    failed: "destructive",
  };
  return (
    <Badge variant={variants[status] || "outline"} className="capitalize">
      {status.replace("_", " ")}
    </Badge>
  );
}

// ─── Dashboard ──────────────────────────────────────────────────────
export default function Dashboard() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [logs, setLogs] = useState<LogRecord[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [m, l, a] = await Promise.all([
          fetchMetrics(),
          fetchLogs({ limit: 5, sortBy: "timestamp", order: "desc" }),
          fetchAnalytics().catch(() => null),
        ]);
        setMetrics(m);
        setLogs(l.data);
        setAnalytics(a);
      } catch (e) {
        console.error("Dashboard load failed:", e);
      } finally {
        setLoading(false);
      }
    }
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, []);

  // Mock chart data (replace with real time-series data when available)
  const chartData = [
    { name: "Mon", revenue: 400 },
    { name: "Tue", revenue: 800 },
    { name: "Wed", revenue: 600 },
    { name: "Thu", revenue: 1200 },
    { name: "Fri", revenue: 900 },
    { name: "Sat", revenue: 1400 },
    { name: "Sun", revenue: 1100 },
  ];

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-sm">
          Revenue recovery overview and system health
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Recovered Revenue"
          value={`$${(metrics?.recoveredRevenue || 0).toLocaleString()}`}
          subtitle="20% performance billing"
          icon={DollarSign}
          trend="up"
          loading={loading}
        />
        <KpiCard
          title="Total Calls"
          value={String(metrics?.totalCalls || 0)}
          subtitle="Triggered via webhooks"
          icon={PhoneCall}
          loading={loading}
        />
        <KpiCard
          title="Recovery Rate"
          value={`${metrics?.conversionRate || 0}%`}
          subtitle="vs 15% email dunning"
          icon={TrendingUp}
          trend="up"
          loading={loading}
        />
        <KpiCard
          title="Active Calls"
          value={String(metrics?.activeCalls || 0)}
          subtitle="In progress right now"
          icon={Activity}
          loading={loading}
        />
      </div>

      {/* Chart + Recent Activity */}
      <div className="grid gap-4 lg:grid-cols-7">
        {/* Chart */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              MRR Recovered (Last 7 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    dataKey="name"
                    className="text-xs"
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                  />
                  <YAxis
                    className="text-xs"
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="hsl(var(--primary))"
                    fill="hsl(var(--primary))"
                    fillOpacity={0.1}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : logs.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No recent activity
              </p>
            ) : (
              <div className="space-y-3">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-border"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-medium">{log.customerName}</p>
                      <p className="text-xs text-muted-foreground">
                        {log.companyName} · ${log.mrr}
                      </p>
                    </div>
                    <StatusBadge status={log.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
