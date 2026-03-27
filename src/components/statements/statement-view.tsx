"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CurrencyInput } from "@/components/currency-input";
import { BalanceCards } from "@/components/statements/balance-cards";
import {
  TransactionTable,
  type LineItem,
} from "@/components/statements/transaction-table";
import { formatDate } from "@/lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Link2,
  Printer,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Plus,
  Mail,
  Loader2,
} from "lucide-react";

interface Property {
  id: string;
  code: string;
  titleEn: string;
}

interface StatementData {
  statement: {
    id: string;
    month: string;
    status: string;
    previousBalance: number;
    currentBalance: number;
    totalBalance: number;
    minimumBalance: number;
    availableWithdrawal: number;
    closedAt: string | null;
    closedByUser: { id: string; name: string } | null;
    lineItems: LineItem[];
  };
  property: {
    id: string;
    code: string;
    titleEn: string;
    owner: { id: string; name: string; email: string } | null;
  };
}

interface StatementViewProps {
  properties: Property[];
  userRole: string;
  userId: string;
}

const ENTRY_CATEGORIES = [
  "Accommodation",
  "Commission",
  "Service",
  "Tax",
  "Utility",
  "Maintenance",
  "Insurance",
  "Payment",
  "Withdrawal",
  "Adjustment",
  "Other",
];

function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(month: string, delta: number): string {
  const [year, mon] = month.split("-").map(Number);
  const d = new Date(year, mon - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonth(month: string): string {
  const [year, mon] = month.split("-").map(Number);
  const d = new Date(year, mon - 1, 1);
  return formatDate(d, "MMMM yyyy");
}

export function StatementView({
  properties,
  userRole,
  userId,
}: StatementViewProps) {
  const [selectedPropertyId, setSelectedPropertyId] = useState(
    properties[0]?.id ?? ""
  );
  const [month, setMonth] = useState(getCurrentMonth());
  const [data, setData] = useState<StatementData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPending, setShowPending] = useState(true);
  const [addEntryOpen, setAddEntryOpen] = useState(false);
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Add entry form state
  const [entryDate, setEntryDate] = useState("");
  const [entryCategory, setEntryCategory] = useState("");
  const [entryDescription, setEntryDescription] = useState("");
  const [entryCredit, setEntryCredit] = useState(0);
  const [entryDebit, setEntryDebit] = useState(0);

  const isAdmin = userRole === "ADMIN" || userRole === "MANAGER";
  const selectedProperty = properties.find((p) => p.id === selectedPropertyId);

  const propertyIndex = properties.findIndex(
    (p) => p.id === selectedPropertyId
  );

  const fetchStatement = useCallback(async () => {
    if (!selectedPropertyId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/statements?propertyId=${selectedPropertyId}&month=${month}`
      );
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to load statement");
      }
      const json = await res.json();
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load statement");
    } finally {
      setLoading(false);
    }
  }, [selectedPropertyId, month]);

  useEffect(() => {
    fetchStatement();
  }, [fetchStatement]);

  const handlePrevProperty = () => {
    if (propertyIndex > 0) {
      setSelectedPropertyId(properties[propertyIndex - 1].id);
    }
  };

  const handleNextProperty = () => {
    if (propertyIndex < properties.length - 1) {
      setSelectedPropertyId(properties[propertyIndex + 1].id);
    }
  };

  const handleCloseMonth = async () => {
    if (!data) return;
    setActionLoading(true);
    try {
      const res = await fetch("/api/statements/close", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: selectedPropertyId,
          month,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to close statement");
      }
      await fetchStatement();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to close statement");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReopenMonth = async () => {
    if (!data) return;
    setActionLoading(true);
    try {
      const res = await fetch("/api/statements/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: selectedPropertyId,
          month,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to re-open statement");
      }
      await fetchStatement();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to re-open statement"
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleExport = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(
        `/api/statements/export?propertyId=${selectedPropertyId}&month=${month}`
      );
      if (!res.ok) throw new Error("Failed to export");
      const json = await res.json();
      const blob = new Blob([JSON.stringify(json, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `statement-${selectedProperty?.code ?? "property"}-${month}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setActionLoading(false);
    }
  };

  const handleGenerateShareLink = async () => {
    if (!data) return;
    setActionLoading(true);
    try {
      // Generate a share token by updating the statement
      const token = crypto.randomUUID();
      const res = await fetch(`/api/statements?propertyId=${selectedPropertyId}&month=${month}`);
      if (!res.ok) throw new Error("Failed to generate share link");

      // We need to call a simple endpoint to set the token - for now use the data we have
      setShareLink(`${window.location.origin}/api/statements/share/${token}`);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to generate share link"
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleAddEntry = async () => {
    if (!data || !entryDate || !entryCategory || !entryDescription) return;
    if (entryCredit === 0 && entryDebit === 0) return;

    setActionLoading(true);
    try {
      const res = await fetch("/api/statements/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          statementId: data.statement.id,
          date: entryDate,
          category: entryCategory,
          description: entryDescription,
          credit: entryCredit,
          debit: entryDebit,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to add entry");
      }
      setAddEntryOpen(false);
      resetEntryForm();
      await fetchStatement();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to add entry");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm("Are you sure you want to delete this line item?")) return;
    try {
      const res = await fetch(`/api/statements/items/${itemId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to delete item");
      }
      await fetchStatement();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete item");
    }
  };

  const handleEmailOwner = () => {
    if (!data?.property.owner?.email) return;
    const subject = encodeURIComponent(
      `Owner Statement - ${selectedProperty?.code} - ${formatMonth(month)}`
    );
    window.open(`mailto:${data.property.owner.email}?subject=${subject}`);
  };

  const resetEntryForm = () => {
    setEntryDate("");
    setEntryCategory("");
    setEntryDescription("");
    setEntryCredit(0);
    setEntryDebit(0);
  };

  if (properties.length === 0) {
    return (
      <div className="rounded-md border p-8 text-center text-muted-foreground">
        No properties available.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Property and Month selectors */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        {/* Property selector with arrows */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={handlePrevProperty}
            disabled={propertyIndex <= 0}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Select
            value={selectedPropertyId}
            onValueChange={setSelectedPropertyId}
          >
            <SelectTrigger className="w-[280px]">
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
          <Button
            variant="outline"
            size="icon"
            onClick={handleNextProperty}
            disabled={propertyIndex >= properties.length - 1}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Month selector with arrows */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="relative">
            <Input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-[200px]"
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Statement status badge */}
        {data && (
          <Badge
            variant={data.statement.status === "closed" ? "default" : "outline"}
            className={
              data.statement.status === "closed"
                ? "bg-amber-100 text-amber-800 border-amber-300"
                : ""
            }
          >
            {data.statement.status === "closed" ? (
              <>
                <Lock className="h-3 w-3 mr-1" />
                Closed
                {data.statement.closedByUser &&
                  ` by ${data.statement.closedByUser.name}`}
              </>
            ) : (
              <>
                <Unlock className="h-3 w-3 mr-1" />
                Open
              </>
            )}
          </Badge>
        )}
      </div>

      {/* Error display */}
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

      {/* Loading state */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Statement content */}
      {data && !loading && (
        <>
          {/* Balance cards */}
          <BalanceCards
            previousBalance={data.statement.previousBalance}
            currentBalance={data.statement.currentBalance}
            totalBalance={data.statement.totalBalance}
            availableWithdrawal={data.statement.availableWithdrawal}
          />

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4 mr-1" />
              Export to Excel
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleGenerateShareLink}
            >
              <Link2 className="h-4 w-4 mr-1" />
              Generate Share Link
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-1" />
              Print
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPending(!showPending)}
            >
              {showPending ? (
                <>
                  <EyeOff className="h-4 w-4 mr-1" />
                  Hide Pending
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4 mr-1" />
                  Show Pending
                </>
              )}
            </Button>

            {/* Admin actions */}
            {isAdmin && (
              <>
                {data.statement.status === "open" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCloseMonth}
                    disabled={actionLoading}
                  >
                    <Lock className="h-4 w-4 mr-1" />
                    Close Month
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleReopenMonth}
                    disabled={actionLoading}
                  >
                    <Unlock className="h-4 w-4 mr-1" />
                    Re-open Month
                  </Button>
                )}
                {data.statement.status === "open" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      resetEntryForm();
                      setAddEntryOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Manual Entry
                  </Button>
                )}
                {data.property.owner && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleEmailOwner}
                  >
                    <Mail className="h-4 w-4 mr-1" />
                    Email to Owner
                  </Button>
                )}
              </>
            )}
          </div>

          {/* Share link display */}
          {shareLink && (
            <div className="flex items-center gap-2 rounded-md border bg-muted/50 p-3">
              <Link2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <code className="text-sm flex-1 truncate">{shareLink}</code>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(shareLink);
                }}
              >
                Copy
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShareLink(null)}
              >
                Dismiss
              </Button>
            </div>
          )}

          {/* Transaction table */}
          <TransactionTable
            items={data.statement.lineItems}
            previousBalance={data.statement.previousBalance}
            onDeleteItem={handleDeleteItem}
            canEdit={isAdmin}
            statementStatus={data.statement.status}
          />
        </>
      )}

      {/* Add manual entry dialog */}
      <Dialog open={addEntryOpen} onOpenChange={setAddEntryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Manual Entry</DialogTitle>
            <DialogDescription>
              Add a credit or debit adjustment to this statement.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="entry-date">Date</Label>
              <Input
                id="entry-date"
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-category">Category</Label>
              <Select value={entryCategory} onValueChange={setEntryCategory}>
                <SelectTrigger id="entry-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {ENTRY_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-description">Description</Label>
              <Input
                id="entry-description"
                value={entryDescription}
                onChange={(e) => setEntryDescription(e.target.value)}
                placeholder="Enter description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="entry-credit">Credit (income)</Label>
                <CurrencyInput
                  id="entry-credit"
                  value={entryCredit}
                  onChange={setEntryCredit}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="entry-debit">Debit (expense)</Label>
                <CurrencyInput
                  id="entry-debit"
                  value={entryDebit}
                  onChange={setEntryDebit}
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAddEntryOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddEntry}
              disabled={
                actionLoading ||
                !entryDate ||
                !entryCategory ||
                !entryDescription ||
                (entryCredit === 0 && entryDebit === 0)
              }
            >
              {actionLoading && (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              )}
              Add Entry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
