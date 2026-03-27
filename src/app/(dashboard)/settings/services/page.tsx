"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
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
import { Switch } from "@/components/ui/switch";
import { Plus, Pencil } from "lucide-react";
import { formatCents } from "@/lib/utils";

interface ServiceDefinition {
  id: string;
  titleEn: string;
  category: string;
  defaultAmount: number;
  chargeType: string;
  isTaxable: boolean;
  isDefaultForBooking: boolean;
}

const CHARGE_TYPES = [
  { value: "flat_per_stay", label: "Flat per stay" },
  { value: "flat_per_night", label: "Per night" },
  { value: "flat_per_guest", label: "Per guest" },
  { value: "percentage", label: "Percentage" },
];

const CATEGORIES = [
  "cleaning",
  "maintenance",
  "amenity",
  "insurance",
  "tax",
  "other",
];

export default function ServicesPage() {
  const [services, setServices] = useState<ServiceDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<ServiceDefinition | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    titleEn: "",
    category: "cleaning",
    defaultAmount: "",
    chargeType: "flat_per_stay",
    isTaxable: false,
    isDefaultForBooking: false,
  });

  const fetchServices = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/service-definitions");
    if (res.ok) {
      setServices(await res.json());
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  function openCreate() {
    setEditItem(null);
    setForm({
      titleEn: "",
      category: "cleaning",
      defaultAmount: "",
      chargeType: "flat_per_stay",
      isTaxable: false,
      isDefaultForBooking: false,
    });
    setDialogOpen(true);
  }

  function openEdit(item: ServiceDefinition) {
    setEditItem(item);
    setForm({
      titleEn: item.titleEn,
      category: item.category,
      defaultAmount: String(item.defaultAmount / 100),
      chargeType: item.chargeType,
      isTaxable: item.isTaxable,
      isDefaultForBooking: item.isDefaultForBooking,
    });
    setDialogOpen(true);
  }

  async function handleSave() {
    if (!form.titleEn || !form.category) return;
    setSubmitting(true);

    const body = {
      titleEn: form.titleEn,
      category: form.category,
      defaultAmount: Math.round(parseFloat(form.defaultAmount || "0") * 100),
      chargeType: form.chargeType,
      isTaxable: form.isTaxable,
      isDefaultForBooking: form.isDefaultForBooking,
    };

    if (editItem) {
      await fetch(`/api/service-definitions/${editItem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } else {
      await fetch("/api/service-definitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    }

    setDialogOpen(false);
    setEditItem(null);
    fetchServices();
    setSubmitting(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Service Definitions
          </h1>
          <p className="text-muted-foreground">
            Manage default services and fees for bookings
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Add Service
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Default Amount</TableHead>
                <TableHead>Charge Type</TableHead>
                <TableHead>Taxable</TableHead>
                <TableHead>Default</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : services.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    No service definitions
                  </TableCell>
                </TableRow>
              ) : (
                services.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.titleEn}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{s.category}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCents(s.defaultAmount)}
                    </TableCell>
                    <TableCell>
                      {CHARGE_TYPES.find((ct) => ct.value === s.chargeType)
                        ?.label ?? s.chargeType}
                    </TableCell>
                    <TableCell>
                      {s.isTaxable ? (
                        <Badge variant="secondary">Yes</Badge>
                      ) : (
                        <span className="text-muted-foreground">No</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {s.isDefaultForBooking ? (
                        <Badge>Yes</Badge>
                      ) : (
                        <span className="text-muted-foreground">No</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(s)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editItem ? "Edit Service" : "Add Service"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="svcTitle">Title *</Label>
              <Input
                id="svcTitle"
                value={form.titleEn}
                onChange={(e) =>
                  setForm({ ...form, titleEn: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Category *</Label>
              <Select
                value={form.category}
                onValueChange={(v) => setForm({ ...form, category: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c.charAt(0).toUpperCase() + c.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="svcAmount">Default Amount ($)</Label>
              <Input
                id="svcAmount"
                type="number"
                step="0.01"
                value={form.defaultAmount}
                onChange={(e) =>
                  setForm({ ...form, defaultAmount: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Charge Type</Label>
              <Select
                value={form.chargeType}
                onValueChange={(v) => setForm({ ...form, chargeType: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHARGE_TYPES.map((ct) => (
                    <SelectItem key={ct.value} value={ct.value}>
                      {ct.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Switch
                  checked={form.isTaxable}
                  onCheckedChange={(v) => setForm({ ...form, isTaxable: v })}
                />
                <Label>Taxable</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={form.isDefaultForBooking}
                  onCheckedChange={(v) =>
                    setForm({ ...form, isDefaultForBooking: v })
                  }
                />
                <Label>Default for Booking</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={submitting || !form.titleEn || !form.category}
            >
              {submitting ? "Saving..." : editItem ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
