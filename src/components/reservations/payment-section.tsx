"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { CurrencyInput } from "@/components/currency-input";
import { formatCents, formatDate, cn } from "@/lib/utils";
import {
  Plus,
  XCircle,
  CreditCard,
  Landmark,
  Banknote,
  Wallet,
  Globe,
  ArrowLeftRight,
  HelpCircle,
  Loader2,
  CheckCircle2,
  Clock,
  Ban,
} from "lucide-react";

interface Payment {
  id: string;
  amount: number;
  currency: string;
  method: string;
  type: string;
  whoPays: string;
  isDownPayment: boolean;
  description: string | null;
  status: string;
  cancelledReason: string | null;
  createdAt: string;
}

interface PaymentSummary {
  totalDue: number;
  totalPaid: number;
  totalRefunded: number;
  balance: number;
}

interface PaymentSectionProps {
  reservationId: string;
  canEdit: boolean;
}

const METHOD_CONFIG: Record<
  string,
  { icon: typeof CreditCard; label: string; color: string }
> = {
  credit_card: {
    icon: CreditCard,
    label: "Credit Card",
    color: "bg-blue-100 text-blue-800",
  },
  bank_transfer: {
    icon: Landmark,
    label: "Bank Transfer",
    color: "bg-indigo-100 text-indigo-800",
  },
  check: {
    icon: Banknote,
    label: "Check",
    color: "bg-green-100 text-green-800",
  },
  cash: {
    icon: Wallet,
    label: "Cash",
    color: "bg-emerald-100 text-emerald-800",
  },
  ota_collected: {
    icon: Globe,
    label: "OTA Collected",
    color: "bg-purple-100 text-purple-800",
  },
  adjustment: {
    icon: ArrowLeftRight,
    label: "Adjustment",
    color: "bg-orange-100 text-orange-800",
  },
  other: {
    icon: HelpCircle,
    label: "Other",
    color: "bg-gray-100 text-gray-800",
  },
};

const STATUS_CONFIG: Record<
  string,
  { icon: typeof CheckCircle2; color: string }
> = {
  completed: { icon: CheckCircle2, color: "text-emerald-600" },
  pending: { icon: Clock, color: "text-yellow-600" },
  failed: { icon: XCircle, color: "text-red-600" },
  cancelled: { icon: Ban, color: "text-gray-500" },
};

const WHO_PAYS_LABELS: Record<string, string> = {
  guest: "Guest",
  owner: "Owner",
  company: "Company",
};

export function PaymentSection({
  reservationId,
  canEdit,
}: PaymentSectionProps) {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [summary, setSummary] = useState<PaymentSummary>({
    totalDue: 0,
    totalPaid: 0,
    totalRefunded: 0,
    balance: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Add payment dialog
  const [addOpen, setAddOpen] = useState(false);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState("credit_card");
  const [payType, setPayType] = useState("payment");
  const [payWhoPays, setPayWhoPays] = useState("guest");
  const [payDescription, setPayDescription] = useState("");
  const [payIsDownPayment, setPayIsDownPayment] = useState(false);

  // Cancel dialog
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelPaymentId, setCancelPaymentId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/payments?reservationId=${reservationId}`
      );
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to load payments");
      }
      const json = await res.json();
      setPayments(json.payments);
      setSummary(json.summary);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load payments");
    } finally {
      setLoading(false);
    }
  }, [reservationId]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const handleAddPayment = async () => {
    if (payAmount <= 0) return;
    setActionLoading(true);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservationId,
          amount: payAmount,
          method: payMethod,
          type: payType,
          whoPays: payWhoPays,
          description: payDescription || undefined,
          isDownPayment: payIsDownPayment,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to add payment");
      }
      setAddOpen(false);
      resetAddForm();
      await fetchPayments();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to add payment");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelPayment = async () => {
    if (!cancelPaymentId || !cancelReason.trim()) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/payments/${cancelPaymentId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to cancel payment");
      }
      setCancelOpen(false);
      setCancelPaymentId(null);
      setCancelReason("");
      await fetchPayments();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to cancel payment");
    } finally {
      setActionLoading(false);
    }
  };

  const resetAddForm = () => {
    setPayAmount(0);
    setPayMethod("credit_card");
    setPayType("payment");
    setPayWhoPays("guest");
    setPayDescription("");
    setPayIsDownPayment(false);
  };

  const openCancelDialog = (paymentId: string) => {
    setCancelPaymentId(paymentId);
    setCancelReason("");
    setCancelOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Payment status summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">Total Due</p>
          <p className="text-lg font-semibold">
            {formatCents(summary.totalDue)}
          </p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">Total Paid</p>
          <p className="text-lg font-semibold text-emerald-600">
            {formatCents(summary.totalPaid)}
          </p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">Total Refunded</p>
          <p className="text-lg font-semibold text-red-600">
            {formatCents(summary.totalRefunded)}
          </p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">Balance</p>
          <p
            className={cn(
              "text-lg font-semibold",
              summary.balance > 0
                ? "text-red-600"
                : summary.balance === 0
                  ? "text-emerald-600"
                  : "text-foreground"
            )}
          >
            {formatCents(summary.balance)}
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
          <Button
            variant="ghost"
            size="sm"
            className="ml-2"
            onClick={() => setError(null)}
          >
            Dismiss
          </Button>
        </div>
      )}

      {/* Add payment button */}
      {canEdit && (
        <Button
          size="sm"
          onClick={() => {
            resetAddForm();
            setAddOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-1" />
          Add Payment
        </Button>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Payments table */}
      {!loading && payments.length > 0 && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Who Pays</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Description</TableHead>
                {canEdit && <TableHead className="w-10" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => {
                const methodCfg = METHOD_CONFIG[payment.method] ??
                  METHOD_CONFIG.other;
                const MethodIcon = methodCfg.icon;
                const statusCfg = STATUS_CONFIG[payment.status] ??
                  STATUS_CONFIG.pending;
                const StatusIcon = statusCfg.icon;

                return (
                  <TableRow
                    key={payment.id}
                    className={cn(
                      payment.status === "cancelled" && "opacity-50"
                    )}
                  >
                    <TableCell className="whitespace-nowrap">
                      {formatDate(payment.createdAt, "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("gap-1", methodCfg.color)}
                      >
                        <MethodIcon className="h-3 w-3" />
                        {methodCfg.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          payment.type === "refund"
                            ? "destructive"
                            : "default"
                        }
                      >
                        {payment.type === "refund" ? "Refund" : "Payment"}
                      </Badge>
                      {payment.isDownPayment && (
                        <Badge variant="outline" className="ml-1 text-xs">
                          Down Payment
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {WHO_PAYS_LABELS[payment.whoPays] ?? payment.whoPays}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-medium whitespace-nowrap",
                        payment.type === "refund"
                          ? "text-red-600"
                          : "text-emerald-600"
                      )}
                    >
                      {payment.type === "refund" ? "-" : ""}
                      {formatCents(payment.amount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <StatusIcon
                          className={cn("h-4 w-4", statusCfg.color)}
                        />
                        <span className="text-sm capitalize">
                          {payment.status}
                        </span>
                      </div>
                      {payment.cancelledReason && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Reason: {payment.cancelledReason}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                      {payment.description}
                    </TableCell>
                    {canEdit && (
                      <TableCell>
                        {payment.status === "completed" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => openCancelDialog(payment.id)}
                          >
                            <XCircle className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {!loading && payments.length === 0 && (
        <div className="rounded-md border p-6 text-center text-muted-foreground">
          No payments recorded yet.
        </div>
      )}

      {/* Add Payment Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Payment</DialogTitle>
            <DialogDescription>
              Record a payment or refund for this reservation.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="pay-amount">Amount</Label>
              <CurrencyInput
                id="pay-amount"
                value={payAmount}
                onChange={setPayAmount}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pay-method">Payment Method</Label>
              <Select value={payMethod} onValueChange={setPayMethod}>
                <SelectTrigger id="pay-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(METHOD_CONFIG).map(([value, cfg]) => (
                    <SelectItem key={value} value={value}>
                      {cfg.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="pay-type">Type</Label>
                <Select value={payType} onValueChange={setPayType}>
                  <SelectTrigger id="pay-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="payment">Payment</SelectItem>
                    <SelectItem value="refund">Refund</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="pay-who">Who Pays</Label>
                <Select value={payWhoPays} onValueChange={setPayWhoPays}>
                  <SelectTrigger id="pay-who">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="guest">Guest</SelectItem>
                    <SelectItem value="owner">Owner</SelectItem>
                    <SelectItem value="company">Company</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pay-description">Description (optional)</Label>
              <Input
                id="pay-description"
                value={payDescription}
                onChange={(e) => setPayDescription(e.target.value)}
                placeholder="Payment notes"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="pay-downpayment"
                checked={payIsDownPayment}
                onCheckedChange={(checked) =>
                  setPayIsDownPayment(checked === true)
                }
              />
              <Label htmlFor="pay-downpayment" className="text-sm">
                This is a down payment
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddPayment}
              disabled={actionLoading || payAmount <= 0}
            >
              {actionLoading && (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              )}
              {payType === "refund" ? "Record Refund" : "Record Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Payment Dialog */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Payment</DialogTitle>
            <DialogDescription>
              Please provide a reason for cancelling this payment. This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="cancel-reason">Cancellation Reason</Label>
              <Textarea
                id="cancel-reason"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Enter the reason for cancellation"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Keep Payment
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelPayment}
              disabled={actionLoading || !cancelReason.trim()}
            >
              {actionLoading && (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              )}
              Cancel Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
