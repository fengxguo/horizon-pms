"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Plus, Trash2 } from "lucide-react";
import { formatCents } from "@/lib/utils";

const CHARGE_TYPES = [
  { value: "flat_per_stay", label: "Flat / Stay" },
  { value: "flat_per_night", label: "Flat / Night" },
  { value: "percentage", label: "Percentage" },
  { value: "per_person", label: "Per Person" },
  { value: "per_person_per_night", label: "Per Person / Night" },
];

const CATEGORIES = [
  { value: "cleaning", label: "Cleaning" },
  { value: "insurance", label: "Insurance" },
  { value: "management", label: "Management" },
  { value: "maintenance", label: "Maintenance" },
  { value: "amenity", label: "Amenity" },
  { value: "tax", label: "Tax" },
  { value: "other", label: "Other" },
];

interface ServiceItem {
  id?: string;
  titleEn: string;
  titleEs: string;
  titlePt: string;
  category: string;
  amount: number;
  vendorCost: number;
  chargeType: string;
  isTaxable: boolean;
  isDefaultForBooking: boolean;
}

interface PricingTableProps {
  propertyId: string;
  services: Array<{
    id: string;
    titleEn: string;
    titleEs: string | null;
    titlePt: string | null;
    category: string;
    amount: number;
    vendorCost: number;
    chargeType: string;
    isTaxable: boolean;
    isDefaultForBooking: boolean;
  }>;
  onSaved: () => void;
}

export function PricingTable({
  propertyId,
  services,
  onSaved,
}: PricingTableProps) {
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState<ServiceItem[]>(
    services.map((s) => ({
      id: s.id,
      titleEn: s.titleEn,
      titleEs: s.titleEs ?? "",
      titlePt: s.titlePt ?? "",
      category: s.category,
      amount: s.amount,
      vendorCost: s.vendorCost,
      chargeType: s.chargeType,
      isTaxable: s.isTaxable,
      isDefaultForBooking: s.isDefaultForBooking,
    }))
  );

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        titleEn: "",
        titleEs: "",
        titlePt: "",
        category: "cleaning",
        amount: 0,
        vendorCost: 0,
        chargeType: "flat_per_stay",
        isTaxable: false,
        isDefaultForBooking: false,
      },
    ]);
  };

  const removeRow = (index: number) => {
    setRows((prev) => prev.filter((_, i) => i !== index));
  };

  const updateRow = (index: number, field: string, value: unknown) => {
    setRows((prev) =>
      prev.map((row, i) =>
        i === index ? { ...row, [field]: value } : row
      )
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/properties/${propertyId}/pricing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          services: rows.map((r) => ({
            id: r.id,
            titleEn: r.titleEn,
            titleEs: r.titleEs || null,
            titlePt: r.titlePt || null,
            category: r.category,
            amount: r.amount,
            vendorCost: r.vendorCost,
            chargeType: r.chargeType,
            isTaxable: r.isTaxable,
            isDefaultForBooking: r.isDefaultForBooking,
          })),
        }),
      });
      if (res.ok) {
        onSaved();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">
          Service Pricing ({rows.length})
        </h3>
        <Button variant="outline" size="sm" onClick={addRow}>
          <Plus className="mr-1 h-4 w-4" />
          Add Service
        </Button>
      </div>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[160px]">Title</TableHead>
              <TableHead className="min-w-[120px]">Category</TableHead>
              <TableHead className="min-w-[100px] text-right">
                Amount
              </TableHead>
              <TableHead className="min-w-[100px] text-right">
                Vendor Cost
              </TableHead>
              <TableHead className="min-w-[140px]">Charge Type</TableHead>
              <TableHead className="text-center">Taxable</TableHead>
              <TableHead className="text-center">Default</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center">
                  No services configured. Click &quot;Add Service&quot; to add
                  pricing.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row, index) => (
                <TableRow key={row.id ?? `new-${index}`}>
                  <TableCell>
                    <Input
                      value={row.titleEn}
                      onChange={(e) =>
                        updateRow(index, "titleEn", e.target.value)
                      }
                      placeholder="Service name"
                      className="h-8"
                    />
                  </TableCell>
                  <TableCell>
                    <Select
                      value={row.category}
                      onValueChange={(v) => updateRow(index, "category", v)}
                    >
                      <SelectTrigger className="h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((c) => (
                          <SelectItem key={c.value} value={c.value}>
                            {c.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      value={(row.amount / 100).toFixed(2)}
                      onChange={(e) =>
                        updateRow(
                          index,
                          "amount",
                          Math.round(parseFloat(e.target.value || "0") * 100)
                        )
                      }
                      className="h-8 text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      value={(row.vendorCost / 100).toFixed(2)}
                      onChange={(e) =>
                        updateRow(
                          index,
                          "vendorCost",
                          Math.round(parseFloat(e.target.value || "0") * 100)
                        )
                      }
                      className="h-8 text-right"
                    />
                  </TableCell>
                  <TableCell>
                    <Select
                      value={row.chargeType}
                      onValueChange={(v) => updateRow(index, "chargeType", v)}
                    >
                      <SelectTrigger className="h-8">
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
                  </TableCell>
                  <TableCell className="text-center">
                    <Checkbox
                      checked={row.isTaxable}
                      onCheckedChange={(checked) =>
                        updateRow(index, "isTaxable", !!checked)
                      }
                    />
                  </TableCell>
                  <TableCell className="text-center">
                    <Checkbox
                      checked={row.isDefaultForBooking}
                      onCheckedChange={(checked) =>
                        updateRow(index, "isDefaultForBooking", !!checked)
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive"
                      onClick={() => removeRow(index)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save Pricing"}
        </Button>
      </div>
    </div>
  );
}
