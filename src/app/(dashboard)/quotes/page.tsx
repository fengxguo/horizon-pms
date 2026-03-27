"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, ArrowRightLeft, Eye } from "lucide-react";
import { formatCents, formatDate } from "@/lib/utils";

interface Quote {
  id: string;
  guestName: string;
  guestEmail: string | null;
  checkin: string;
  checkout: string;
  status: string;
  pricingSnapshot: Record<string, unknown> | null;
  createdAt: string;
  property: { id: string; titleEn: string; code: string } | null;
  integrator: { id: string; name: string; color: string } | null;
  createdByUser: { id: string; name: string } | null;
}

interface Property {
  id: string;
  titleEn: string;
  code: string;
}

interface Integrator {
  id: string;
  name: string;
  color: string;
}

const STATUS_OPTIONS = ["all", "draft", "sent", "accepted", "expired", "converted"];

function statusBadgeVariant(status: string) {
  switch (status) {
    case "draft":
      return "secondary";
    case "sent":
      return "outline";
    case "accepted":
      return "default";
    case "expired":
      return "destructive";
    case "converted":
      return "default";
    default:
      return "secondary";
  }
}

export default function QuotesPage() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [integrators, setIntegrators] = useState<Integrator[]>([]);
  const [converting, setConverting] = useState(false);

  // Create form state
  const [form, setForm] = useState({
    guestName: "",
    guestEmail: "",
    propertyId: "",
    integratorId: "",
    checkin: "",
    checkout: "",
  });
  const [pricingPreview, setPricingPreview] = useState<Record<string, unknown> | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchQuotes = useCallback(async () => {
    setLoading(true);
    const params = statusFilter !== "all" ? `?status=${statusFilter}` : "";
    const res = await fetch(`/api/quotes${params}`);
    if (res.ok) {
      setQuotes(await res.json());
    }
    setLoading(false);
  }, [statusFilter]);

  useEffect(() => {
    fetchQuotes();
  }, [fetchQuotes]);

  useEffect(() => {
    async function loadOptions() {
      const [propRes, intRes] = await Promise.all([
        fetch("/api/calendar/settings"),
        fetch("/api/integrators"),
      ]);
      if (propRes.ok) {
        const data = await propRes.json();
        const props = data?.data?.properties ?? data?.properties ?? [];
        setProperties(Array.isArray(props) ? props : []);
      }
      if (intRes.ok) {
        setIntegrators(await intRes.json());
      }
    }
    loadOptions();
  }, []);

  // Fetch pricing preview when property and dates change
  useEffect(() => {
    async function fetchPreview() {
      if (!form.propertyId || !form.checkin || !form.checkout) {
        setPricingPreview(null);
        return;
      }
      const res = await fetch(
        `/api/calendar/quote?propertyId=${form.propertyId}&checkin=${form.checkin}&checkout=${form.checkout}`
      );
      if (res.ok) {
        setPricingPreview(await res.json());
      }
    }
    fetchPreview();
  }, [form.propertyId, form.checkin, form.checkout]);

  async function handleCreate() {
    if (!form.guestName || !form.checkin || !form.checkout) return;
    setSubmitting(true);
    const res = await fetch("/api/quotes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guestName: form.guestName,
        guestEmail: form.guestEmail || null,
        propertyId: form.propertyId || null,
        integratorId: form.integratorId || null,
        checkin: form.checkin,
        checkout: form.checkout,
      }),
    });
    if (res.ok) {
      setCreateOpen(false);
      setForm({
        guestName: "",
        guestEmail: "",
        propertyId: "",
        integratorId: "",
        checkin: "",
        checkout: "",
      });
      setPricingPreview(null);
      fetchQuotes();
    }
    setSubmitting(false);
  }

  async function handleConvert(quoteId: string) {
    setConverting(true);
    const res = await fetch(`/api/quotes/${quoteId}/convert`, {
      method: "POST",
    });
    if (res.ok) {
      setDetailOpen(false);
      setSelectedQuote(null);
      fetchQuotes();
    }
    setConverting(false);
  }

  function openDetail(quote: Quote) {
    setSelectedQuote(quote);
    setDetailOpen(true);
  }

  const grandTotal = (q: Quote) => {
    const snap = q.pricingSnapshot as Record<string, unknown> | null;
    return (snap?.grandTotal as number) ?? (snap?.accommodationTotal as number) ?? 0;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Quotes</h1>
          <p className="text-muted-foreground">
            Create and manage pricing quotes for guests
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Create Quote
        </Button>
      </div>

      {/* Status filter */}
      <div className="flex gap-2">
        {STATUS_OPTIONS.map((s) => (
          <Button
            key={s}
            variant={statusFilter === s ? "default" : "outline"}
            size="sm"
            onClick={() => setStatusFilter(s)}
          >
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </Button>
        ))}
      </div>

      {/* Quotes table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Guest Name</TableHead>
                <TableHead>Property</TableHead>
                <TableHead>Check-in</TableHead>
                <TableHead>Check-out</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : quotes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                    No quotes found
                  </TableCell>
                </TableRow>
              ) : (
                quotes.map((q) => (
                  <TableRow
                    key={q.id}
                    className="cursor-pointer"
                    onClick={() => openDetail(q)}
                  >
                    <TableCell className="font-medium">{q.guestName}</TableCell>
                    <TableCell>
                      {q.property ? q.property.titleEn : "--"}
                    </TableCell>
                    <TableCell>{formatDate(q.checkin)}</TableCell>
                    <TableCell>{formatDate(q.checkout)}</TableCell>
                    <TableCell>
                      {q.integrator ? (
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: q.integrator.color }}
                          />
                          {q.integrator.name}
                        </span>
                      ) : (
                        "--"
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCents(grandTotal(q))}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusBadgeVariant(q.status)}>
                        {q.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDetail(q);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create Quote Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Quote</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="guestName">Guest Name *</Label>
                <Input
                  id="guestName"
                  value={form.guestName}
                  onChange={(e) =>
                    setForm({ ...form, guestName: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="guestEmail">Guest Email</Label>
                <Input
                  id="guestEmail"
                  type="email"
                  value={form.guestEmail}
                  onChange={(e) =>
                    setForm({ ...form, guestEmail: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Property</Label>
              <Select
                value={form.propertyId}
                onValueChange={(v) => setForm({ ...form, propertyId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select property" />
                </SelectTrigger>
                <SelectContent>
                  {properties.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.code} - {p.titleEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Channel</Label>
              <Select
                value={form.integratorId}
                onValueChange={(v) => setForm({ ...form, integratorId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select channel" />
                </SelectTrigger>
                <SelectContent>
                  {integrators.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="checkin">Check-in *</Label>
                <Input
                  id="checkin"
                  type="date"
                  value={form.checkin}
                  onChange={(e) =>
                    setForm({ ...form, checkin: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="checkout">Check-out *</Label>
                <Input
                  id="checkout"
                  type="date"
                  value={form.checkout}
                  onChange={(e) =>
                    setForm({ ...form, checkout: e.target.value })
                  }
                />
              </div>
            </div>

            {/* Pricing preview */}
            {pricingPreview && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Pricing Preview</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Nights</span>
                    <span>{(pricingPreview as Record<string, unknown>).nights as number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Accommodation</span>
                    <span>
                      {formatCents(
                        ((pricingPreview as Record<string, unknown>).accommodationBase as number) ?? 0
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Taxes</span>
                    <span>
                      {formatCents(
                        (((pricingPreview as Record<string, unknown>).salesTax as number) ?? 0) +
                          (((pricingPreview as Record<string, unknown>).touristTax as number) ?? 0)
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-1 font-medium">
                    <span>Total</span>
                    <span>
                      {formatCents(
                        ((pricingPreview as Record<string, unknown>).grandTotal as number) ??
                          ((pricingPreview as Record<string, unknown>).total as number) ??
                          0
                      )}
                    </span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={submitting || !form.guestName || !form.checkin || !form.checkout}
            >
              {submitting ? "Creating..." : "Create Quote"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Quote Details</DialogTitle>
          </DialogHeader>
          {selectedQuote && (
            <div className="space-y-4">
              <div className="grid gap-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Guest</span>
                  <span className="font-medium">{selectedQuote.guestName}</span>
                </div>
                {selectedQuote.guestEmail && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Email</span>
                    <span>{selectedQuote.guestEmail}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Property</span>
                  <span>{selectedQuote.property?.titleEn ?? "--"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Dates</span>
                  <span>
                    {formatDate(selectedQuote.checkin)} -{" "}
                    {formatDate(selectedQuote.checkout)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Channel</span>
                  <span>{selectedQuote.integrator?.name ?? "--"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total</span>
                  <span className="font-medium">
                    {formatCents(grandTotal(selectedQuote))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge variant={statusBadgeVariant(selectedQuote.status)}>
                    {selectedQuote.status}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Created</span>
                  <span>{formatDate(selectedQuote.createdAt)}</span>
                </div>
              </div>

              {selectedQuote.status === "accepted" && (
                <Button
                  className="w-full"
                  onClick={() => handleConvert(selectedQuote.id)}
                  disabled={converting}
                >
                  <ArrowRightLeft className="mr-2 h-4 w-4" />
                  {converting ? "Converting..." : "Convert to Reservation"}
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
