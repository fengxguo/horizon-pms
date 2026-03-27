"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Settings, Users, Plug, Wrench } from "lucide-react";
import Link from "next/link";

interface CompanySettings {
  id: string;
  name: string;
  logoUrl: string | null;
  timezone: string;
  defaultCurrency: string;
  salesTaxPct: number;
  touristTaxPct: number;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    logoUrl: "",
    timezone: "",
    defaultCurrency: "",
    salesTaxPct: "",
    touristTaxPct: "",
  });

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
        setForm({
          name: data.name || "",
          logoUrl: data.logoUrl || "",
          timezone: data.timezone || "",
          defaultCurrency: data.defaultCurrency || "",
          salesTaxPct: String(data.salesTaxPct ?? ""),
          touristTaxPct: String(data.touristTaxPct ?? ""),
        });
      }
      setLoading(false);
    }
    load();
  }, []);

  async function handleSave() {
    setSaving(true);
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        logoUrl: form.logoUrl || null,
        timezone: form.timezone,
        defaultCurrency: form.defaultCurrency,
        salesTaxPct: parseFloat(form.salesTaxPct) || 0,
        touristTaxPct: parseFloat(form.touristTaxPct) || 0,
      }),
    });
    if (res.ok) {
      setSettings(await res.json());
    }
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        Loading settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your company settings and configuration
        </p>
      </div>

      {/* Quick links to sub-pages */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link href="/settings/users">
          <Card className="cursor-pointer transition-colors hover:bg-accent">
            <CardHeader className="flex flex-row items-center gap-3 pb-2">
              <Users className="h-5 w-5 text-primary" />
              <div>
                <CardTitle className="text-base">User Management</CardTitle>
                <CardDescription>Manage users and roles</CardDescription>
              </div>
            </CardHeader>
          </Card>
        </Link>
        <Link href="/settings/integrators">
          <Card className="cursor-pointer transition-colors hover:bg-accent">
            <CardHeader className="flex flex-row items-center gap-3 pb-2">
              <Plug className="h-5 w-5 text-primary" />
              <div>
                <CardTitle className="text-base">Channels</CardTitle>
                <CardDescription>Manage booking channels</CardDescription>
              </div>
            </CardHeader>
          </Card>
        </Link>
        <Link href="/settings/services">
          <Card className="cursor-pointer transition-colors hover:bg-accent">
            <CardHeader className="flex flex-row items-center gap-3 pb-2">
              <Wrench className="h-5 w-5 text-primary" />
              <div>
                <CardTitle className="text-base">Services</CardTitle>
                <CardDescription>Service definitions</CardDescription>
              </div>
            </CardHeader>
          </Card>
        </Link>
      </div>

      {/* Company Settings Form */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            <CardTitle>Company Settings</CardTitle>
          </div>
          <CardDescription>
            Update your company name, logo, and general configuration
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="companyName">Company Name</Label>
              <Input
                id="companyName"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="logoUrl">Logo URL</Label>
              <Input
                id="logoUrl"
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                placeholder="https://..."
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="timezone">Timezone</Label>
              <Input
                id="timezone"
                value={form.timezone}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                placeholder="America/New_York"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="currency">Currency</Label>
              <Input
                id="currency"
                value={form.defaultCurrency}
                onChange={(e) =>
                  setForm({ ...form, defaultCurrency: e.target.value })
                }
                placeholder="USD"
              />
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="mb-3 text-sm font-semibold">Tax Rates</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="salesTax">Sales Tax (%)</Label>
                <Input
                  id="salesTax"
                  type="number"
                  step="0.1"
                  value={form.salesTaxPct}
                  onChange={(e) =>
                    setForm({ ...form, salesTaxPct: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="touristTax">Tourist Tax (%)</Label>
                <Input
                  id="touristTax"
                  type="number"
                  step="0.1"
                  value={form.touristTaxPct}
                  onChange={(e) =>
                    setForm({ ...form, touristTaxPct: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save Settings"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
