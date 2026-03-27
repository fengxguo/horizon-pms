"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Pencil, X, Check } from "lucide-react";
import { formatCents, parseCents } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface Service {
  id: string;
  title: string;
  category: string;
  amount: number;
  cost: number;
  finalAmount: number;
  salesTax: number;
  touristTax: number;
  chargeType: string;
  isTaxable: boolean;
  status: string;
}

interface DailyRate {
  date: string;
  rate: number;
}

interface FinancialBreakdownProps {
  reservationId: string;
  accommodationBase: number;
  accommodationTotal: number;
  discount: number;
  salesTaxOnAccommodation: number;
  touristTaxOnAccommodation: number;
  houseTotal: number;
  reservationTotal: number;
  salesTaxRate: number;
  touristTaxRate: number;
  commissionOwnerPct: number;
  commissionCompanyPct: number;
  baseCommissionAmount: number;
  dailyRates: Record<string, number>;
  services: Service[];
  editable: boolean;
  onServiceAdd?: () => void;
  onServiceRemove?: (serviceId: string) => void;
  onRefresh?: () => void;
}

export function FinancialBreakdown({
  reservationId,
  accommodationBase,
  accommodationTotal,
  discount,
  salesTaxOnAccommodation,
  touristTaxOnAccommodation,
  houseTotal,
  reservationTotal,
  salesTaxRate,
  touristTaxRate,
  commissionOwnerPct,
  commissionCompanyPct,
  baseCommissionAmount,
  dailyRates,
  services,
  editable,
  onRefresh,
}: FinancialBreakdownProps) {
  const [addingService, setAddingService] = useState(false);
  const [newServiceTitle, setNewServiceTitle] = useState("");
  const [newServiceAmount, setNewServiceAmount] = useState("");
  const [savingService, setSavingService] = useState(false);

  // Sort daily rates by date
  const sortedRates: DailyRate[] = Object.entries(dailyRates ?? {})
    .map(([date, rate]) => ({ date, rate: rate as number }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const handleAddService = async () => {
    if (!newServiceTitle.trim()) return;
    setSavingService(true);
    try {
      const res = await fetch(
        `/api/reservations/${reservationId}/services`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: newServiceTitle.trim(),
            amount: parseCents(newServiceAmount),
            category: "general",
            chargeType: "flat_per_stay",
            isTaxable: false,
          }),
        }
      );
      if (res.ok) {
        setAddingService(false);
        setNewServiceTitle("");
        setNewServiceAmount("");
        onRefresh?.();
      }
    } catch (err) {
      console.error("Failed to add service:", err);
    } finally {
      setSavingService(false);
    }
  };

  const handleRemoveService = async (serviceId: string) => {
    try {
      await fetch(
        `/api/reservations/${reservationId}/services/${serviceId}`,
        { method: "DELETE" }
      );
      onRefresh?.();
    } catch (err) {
      console.error("Failed to remove service:", err);
    }
  };

  const servicesTotalAmount = services
    .filter((s) => s.status === "active")
    .reduce((sum, s) => sum + s.finalAmount + s.salesTax + s.touristTax, 0);

  const ownerShare = baseCommissionAmount;
  const companyShare = accommodationTotal - baseCommissionAmount;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Column 1: Booking Items + Services */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Booking Items</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Accommodation */}
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <span>Accommodation ({sortedRates.length} nights)</span>
              <span className="font-medium">{formatCents(accommodationBase)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm text-green-600">
                <span>Discount</span>
                <span>-{formatCents(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-medium border-t pt-1">
              <span>Net Accommodation</span>
              <span>{formatCents(accommodationTotal)}</span>
            </div>
          </div>

          {/* Taxes on accommodation */}
          <div className="space-y-1 border-t pt-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Sales Tax ({salesTaxRate}%)</span>
              <span>{formatCents(salesTaxOnAccommodation)}</span>
            </div>
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Tourist Tax ({touristTaxRate}%)</span>
              <span>{formatCents(touristTaxOnAccommodation)}</span>
            </div>
            <div className="flex justify-between text-sm font-medium border-t pt-1">
              <span>House Total</span>
              <span>{formatCents(houseTotal)}</span>
            </div>
          </div>

          {/* Services */}
          <div className="border-t pt-3">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-medium">Services</h4>
              {editable && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setAddingService(true)}
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Add
                </Button>
              )}
            </div>

            {services.filter((s) => s.status === "active").length === 0 && !addingService && (
              <p className="text-xs text-muted-foreground">No services added.</p>
            )}

            {services
              .filter((s) => s.status === "active")
              .map((svc) => (
                <div
                  key={svc.id}
                  className="flex items-center justify-between py-1 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span>{svc.title}</span>
                    {svc.isTaxable && (
                      <Badge variant="outline" className="text-[10px] px-1 py-0">
                        taxable
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span>{formatCents(svc.finalAmount)}</span>
                    {editable && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => handleRemoveService(svc.id)}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}

            {/* Add service form */}
            {addingService && (
              <div className="flex items-center gap-2 mt-2">
                <Input
                  placeholder="Service name"
                  value={newServiceTitle}
                  onChange={(e) => setNewServiceTitle(e.target.value)}
                  className="h-8 text-sm"
                />
                <Input
                  placeholder="Amount"
                  value={newServiceAmount}
                  onChange={(e) => setNewServiceAmount(e.target.value)}
                  className="h-8 text-sm w-24"
                />
                <Button
                  size="icon"
                  className="h-8 w-8 flex-shrink-0"
                  onClick={handleAddService}
                  disabled={savingService}
                >
                  <Check className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 flex-shrink-0"
                  onClick={() => setAddingService(false)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            )}

            {services.filter((s) => s.status === "active").length > 0 && (
              <div className="flex justify-between text-sm font-medium border-t pt-1 mt-2">
                <span>Services Total</span>
                <span>{formatCents(servicesTotalAmount)}</span>
              </div>
            )}
          </div>

          {/* Grand total */}
          <div className="border-t pt-3">
            <div className="flex justify-between font-semibold">
              <span>Reservation Total</span>
              <span>{formatCents(reservationTotal)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Column 2: Per-Night Rate Breakdown */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Nightly Rates</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Date</TableHead>
                <TableHead className="text-xs text-right">Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedRates.map((rate) => (
                <TableRow key={rate.date}>
                  <TableCell className="text-xs py-1.5">{rate.date}</TableCell>
                  <TableCell className="text-xs py-1.5 text-right">
                    {formatCents(rate.rate)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell className="text-xs font-medium">Total</TableCell>
                <TableCell className="text-xs text-right font-medium">
                  {formatCents(accommodationBase)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </CardContent>
      </Card>

      {/* Column 3: Commission, Taxes, Net Summary */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Commission & Net</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground">
              Commission Split
            </h4>
            <div className="flex justify-between text-sm">
              <span>Owner ({commissionOwnerPct}%)</span>
              <span>{formatCents(ownerShare)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Company ({commissionCompanyPct}%)</span>
              <span>{formatCents(companyShare)}</span>
            </div>
          </div>

          <div className="border-t pt-3 space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground">
              Tax Summary
            </h4>
            <div className="flex justify-between text-sm">
              <span>Sales Tax</span>
              <span>{formatCents(salesTaxOnAccommodation)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Tourist Tax</span>
              <span>{formatCents(touristTaxOnAccommodation)}</span>
            </div>
            {services.some((s) => s.isTaxable && s.status === "active") && (
              <>
                <div className="flex justify-between text-sm">
                  <span>Service Sales Tax</span>
                  <span>
                    {formatCents(
                      services
                        .filter((s) => s.status === "active")
                        .reduce((sum, s) => sum + s.salesTax, 0)
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Service Tourist Tax</span>
                  <span>
                    {formatCents(
                      services
                        .filter((s) => s.status === "active")
                        .reduce((sum, s) => sum + s.touristTax, 0)
                    )}
                  </span>
                </div>
              </>
            )}
            <div className="flex justify-between text-sm font-medium border-t pt-1">
              <span>Total Taxes</span>
              <span>
                {formatCents(
                  salesTaxOnAccommodation +
                    touristTaxOnAccommodation +
                    services
                      .filter((s) => s.status === "active")
                      .reduce((sum, s) => sum + s.salesTax + s.touristTax, 0)
                )}
              </span>
            </div>
          </div>

          <div className="border-t pt-3">
            <div className="flex justify-between font-semibold text-lg">
              <span>Grand Total</span>
              <span>{formatCents(reservationTotal)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
