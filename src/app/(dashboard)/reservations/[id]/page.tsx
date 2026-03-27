"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Calendar,
  Loader2,
  Pencil,
  Trash2,
  User,
  Home,
  CreditCard,
} from "lucide-react";
import { formatCents, formatDate, formatDateRange } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { FinancialBreakdown } from "@/components/reservations/financial-breakdown";
import { CommentThread } from "@/components/comment-thread";

interface ReservationDetail {
  id: string;
  propertyId: string;
  checkin: string;
  checkout: string;
  nights: number;
  status: string;
  type: string;
  paymentStatus: string;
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
  internalNotes: string | null;
  doorCode: string | null;
  channelReferenceCode: string | null;
  createdAt: string;
  property: {
    id: string;
    code: string;
    titleEn: string;
    resort: { name: string } | null;
  };
  guest: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
  } | null;
  integrator: {
    id: string;
    name: string;
    color: string;
    type: string;
  } | null;
  createdByUser: { id: string; name: string } | null;
  services: {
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
  }[];
  payments: {
    id: string;
    amount: number;
    method: string;
    type: string;
    status: string;
    createdAt: string;
  }[];
  comments: {
    id: string;
    text: string;
    createdAt: string;
    user: { id: string; name: string; avatarUrl: string | null };
  }[];
}

const statusColors: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-800",
  TENTATIVE: "bg-yellow-100 text-yellow-800",
  CANCELLED: "bg-red-100 text-red-800",
  COMPLETED: "bg-blue-100 text-blue-800",
};

export default function ReservationDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [reservation, setReservation] = useState<ReservationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editMode, setEditMode] = useState(false);

  const fetchReservation = useCallback(async () => {
    try {
      const res = await fetch(`/api/reservations/${id}`);
      const json = await res.json();
      if (json.success) {
        setReservation(json.data);
      }
    } catch (err) {
      console.error("Failed to fetch reservation:", err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchReservation();
  }, [fetchReservation]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/reservations/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        router.push("/reservations");
      }
    } catch (err) {
      console.error("Failed to cancel reservation:", err);
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!reservation) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Reservation not found.</p>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => router.push("/reservations")}
        >
          Back to Reservations
        </Button>
      </div>
    );
  }

  const totalPaid = reservation.payments
    .filter((p) => p.status === "completed")
    .reduce((sum, p) => sum + p.amount, 0);
  const balance = reservation.reservationTotal - totalPaid;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push("/reservations")}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-2xl font-bold tracking-tight">
              {reservation.property.code}
            </h1>
            <Badge
              className={cn(
                "text-xs",
                statusColors[reservation.status] ?? ""
              )}
              variant="outline"
            >
              {reservation.status}
            </Badge>
            {reservation.integrator && (
              <Badge
                className="text-xs text-white"
                style={{ backgroundColor: reservation.integrator.color }}
              >
                {reservation.integrator.name}
              </Badge>
            )}
          </div>
          <p className="text-muted-foreground ml-12">
            {formatDateRange(reservation.checkin, reservation.checkout)} ({reservation.nights} nights)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditMode(!editMode)}
          >
            <Pencil className="h-4 w-4 mr-1" />
            {editMode ? "View Mode" : "Edit Mode"}
          </Button>
          {reservation.status !== "CANCELLED" && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setDeleteDialogOpen(true)}
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Cancel
            </Button>
          )}
        </div>
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Guest info */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <User className="h-4 w-4" />
              Guest
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-medium">
              {reservation.guest?.name ?? "N/A"}
            </p>
            {reservation.guest?.email && (
              <p className="text-sm text-muted-foreground">
                {reservation.guest.email}
              </p>
            )}
            {reservation.guest?.phone && (
              <p className="text-sm text-muted-foreground">
                {reservation.guest.phone}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Property info */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Home className="h-4 w-4" />
              Property
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-medium">{reservation.property.titleEn}</p>
            <p className="text-sm text-muted-foreground">
              {reservation.property.code}
              {reservation.property.resort && ` - ${reservation.property.resort.name}`}
            </p>
            {reservation.doorCode && (
              <p className="text-sm mt-1">
                Door Code: <span className="font-mono">{reservation.doorCode}</span>
              </p>
            )}
          </CardContent>
        </Card>

        {/* Dates info */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Dates
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-muted-foreground">Check-in</span>
                <p className="font-medium">
                  {formatDate(reservation.checkin, "MMM d, yyyy")}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Check-out</span>
                <p className="font-medium">
                  {formatDate(reservation.checkout, "MMM d, yyyy")}
                </p>
              </div>
            </div>
            <p className="text-sm mt-1">
              {reservation.nights} nights | Created{" "}
              {formatDate(reservation.createdAt, "MMM d, yyyy")}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Financial Breakdown */}
      <FinancialBreakdown
        reservationId={reservation.id}
        accommodationBase={reservation.accommodationBase}
        accommodationTotal={reservation.accommodationTotal}
        discount={reservation.discount}
        salesTaxOnAccommodation={reservation.salesTaxOnAccommodation}
        touristTaxOnAccommodation={reservation.touristTaxOnAccommodation}
        houseTotal={reservation.houseTotal}
        reservationTotal={reservation.reservationTotal}
        salesTaxRate={reservation.salesTaxRate}
        touristTaxRate={reservation.touristTaxRate}
        commissionOwnerPct={reservation.commissionOwnerPct}
        commissionCompanyPct={reservation.commissionCompanyPct}
        baseCommissionAmount={reservation.baseCommissionAmount}
        dailyRates={reservation.dailyRates ?? {}}
        services={reservation.services}
        editable={editMode}
        onRefresh={fetchReservation}
      />

      {/* Payment section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            Payments
          </CardTitle>
        </CardHeader>
        <CardContent>
          {reservation.payments.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No payments recorded.
            </p>
          ) : (
            <div className="space-y-2">
              {reservation.payments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex items-center justify-between py-2 border-b last:border-0"
                >
                  <div>
                    <span className="text-sm font-medium capitalize">
                      {payment.method}
                    </span>
                    <span className="text-xs text-muted-foreground ml-2">
                      {formatDate(payment.createdAt, "MMM d, yyyy")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">
                      {formatCents(payment.amount)}
                    </span>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-xs",
                        payment.status === "completed"
                          ? "text-green-600"
                          : "text-orange-600"
                      )}
                    >
                      {payment.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}

          <Separator className="my-3" />
          <div className="flex justify-between text-sm">
            <span>Total Paid</span>
            <span className="font-medium">{formatCents(totalPaid)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Balance</span>
            <span
              className={cn(
                "font-semibold",
                balance > 0 ? "text-red-600" : "text-green-600"
              )}
            >
              {formatCents(balance)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Internal Notes */}
      {reservation.internalNotes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Internal Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">
              {reservation.internalNotes}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Comments */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Comments</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <CommentThread
            reservationId={reservation.id}
            initialComments={reservation.comments}
          />
        </CardContent>
      </Card>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Reservation</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this reservation? The reservation
              for {reservation.guest?.name ?? "this guest"} at{" "}
              {reservation.property.code} ({formatDateRange(reservation.checkin, reservation.checkout)})
              will be marked as cancelled.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Keep Reservation
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Cancelling...
                </>
              ) : (
                "Cancel Reservation"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
