"use client";

import { useEffect, useState } from "react";
import {
  fetchApiKeys,
  generateApiKey,
  revokeApiKey,
  fetchHealth,
  type ApiKey,
  type HealthStatus,
} from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Key,
  Shield,
  Server,
  Plus,
  Trash2,
  Copy,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

export default function SettingsPage() {
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [keys, h] = await Promise.all([
        fetchApiKeys().catch(() => []),
        fetchHealth().catch(() => null),
      ]);
      setApiKeys(keys);
      setHealth(h);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleGenerate = async () => {
    if (!newKeyName.trim()) return;
    try {
      const key = await generateApiKey({ name: newKeyName });
      setNewKey(key.key || null);
      setNewKeyName("");
      toast.success("API key generated");
      load();
    } catch (e: any) {
      toast.error(e.message || "Failed to generate key");
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await revokeApiKey(id);
      toast.success("API key revoked");
      load();
    } catch (e: any) {
      toast.error(e.message || "Failed to revoke key");
    }
  };

  const copyKey = () => {
    if (newKey) {
      navigator.clipboard.writeText(newKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground text-sm">
          System configuration and API key management
        </p>
      </div>

      {/* API Keys */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Key className="h-4 w-4" />
            API Keys
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* New key generated */}
          {newKey && (
            <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
              <p className="text-sm font-medium text-green-600 dark:text-green-400 mb-2">
                Save this key — it won&apos;t be shown again
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs bg-background p-2 rounded border font-mono break-all">
                  {newKey}
                </code>
                <Button variant="ghost" size="icon" onClick={copyKey}>
                  {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Generate new key */}
          <div className="flex gap-2">
            <Input
              placeholder="Key name (e.g., Flutter App)"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
            />
            <Button onClick={handleGenerate} disabled={!newKeyName.trim()}>
              <Plus className="mr-2 h-4 w-4" />
              Generate
            </Button>
          </div>

          <Separator />

          {/* Existing keys */}
          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : apiKeys.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No API keys yet
            </p>
          ) : (
            <div className="space-y-2">
              {apiKeys.map((k) => (
                <div
                  key={k.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-border"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{k.name}</span>
                      {k.revokedAt && (
                        <Badge variant="destructive" className="text-xs">
                          Revoked
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {k.prefix}•••• · {k.scopes.join(", ")} · Created{" "}
                      {format(new Date(k.createdAt), "MMM d, yyyy")}
                    </p>
                  </div>
                  {!k.revokedAt && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRevoke(k.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* System Health */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Server className="h-4 w-4" />
            System Health
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-32 w-full" />
          ) : !health ? (
            <p className="text-sm text-muted-foreground">
              Could not reach backend
            </p>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Status</span>
                <Badge variant={health.status === "ok" ? "default" : "destructive"}>
                  {health.status}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Version</span>
                <span className="text-sm font-mono">{health.version}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Uptime</span>
                <span className="text-sm font-mono">
                  {Math.floor(health.uptime / 3600)}h{" "}
                  {Math.floor((health.uptime % 3600) / 60)}m
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">DB Connected</span>
                <Badge variant={health.db.connected ? "default" : "destructive"}>
                  {health.db.connected ? "Yes" : "No"}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">DB Connections</span>
                <span className="text-sm font-mono">
                  {health.db.totalCount} total · {health.db.idleCount} idle
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Integrations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Shield className="h-4 w-4" />
            Integrations
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg border border-border">
            <div>
              <p className="text-sm font-medium">Stripe</p>
              <p className="text-xs text-muted-foreground">
                Billing & webhook processing
              </p>
            </div>
            <Badge variant="outline">Configure in .env</Badge>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg border border-border">
            <div>
              <p className="text-sm font-medium">CALL-E</p>
              <p className="text-xs text-muted-foreground">Voice AI integration</p>
            </div>
            <Badge variant="outline">Configure in .env</Badge>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg border border-border">
            <div>
              <p className="text-sm font-medium">Slack</p>
              <p className="text-xs text-muted-foreground">
                Recovery notifications
              </p>
            </div>
            <Badge variant="outline">Configure in .env</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
