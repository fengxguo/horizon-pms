"use client";

import { useState, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCents, formatDate, cn } from "@/lib/utils";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Trash2,
  Home,
  CreditCard,
  Wrench,
  FileText,
  Zap,
  DollarSign,
} from "lucide-react";

export interface LineItem {
  id: string;
  date: string;
  category: string;
  description: string;
  credit: number;
  debit: number;
  runningBalance: number;
  sourceType?: string | null;
  sourceId?: string | null;
}

interface TransactionTableProps {
  items: LineItem[];
  previousBalance: number;
  onDeleteItem?: (id: string) => void;
  canEdit: boolean;
  statementStatus: string;
}

type SortField = "date" | "category" | "description" | "credit" | "debit" | "runningBalance";
type SortDir = "asc" | "desc";

const CATEGORY_CONFIG: Record<string, { icon: typeof Home; color: string }> = {
  accommodation: { icon: Home, color: "bg-blue-100 text-blue-800" },
  payment: { icon: CreditCard, color: "bg-emerald-100 text-emerald-800" },
  service: { icon: Wrench, color: "bg-orange-100 text-orange-800" },
  tax: { icon: FileText, color: "bg-purple-100 text-purple-800" },
  utility: { icon: Zap, color: "bg-yellow-100 text-yellow-800" },
  commission: { icon: DollarSign, color: "bg-pink-100 text-pink-800" },
  adjustment: { icon: ArrowUpDown, color: "bg-gray-100 text-gray-800" },
};

function getCategoryConfig(category: string) {
  const key = category.toLowerCase().replace(/[^a-z]/g, "");
  for (const [k, v] of Object.entries(CATEGORY_CONFIG)) {
    if (key.includes(k)) return v;
  }
  return { icon: FileText, color: "bg-gray-100 text-gray-800" };
}

export function TransactionTable({
  items,
  previousBalance,
  onDeleteItem,
  canEdit,
  statementStatus,
}: TransactionTableProps) {
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const sortedItems = useMemo(() => {
    const sorted = [...items].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "date":
          cmp = new Date(a.date).getTime() - new Date(b.date).getTime();
          break;
        case "category":
          cmp = a.category.localeCompare(b.category);
          break;
        case "description":
          cmp = a.description.localeCompare(b.description);
          break;
        case "credit":
          cmp = a.credit - b.credit;
          break;
        case "debit":
          cmp = a.debit - b.debit;
          break;
        case "runningBalance":
          cmp = a.runningBalance - b.runningBalance;
          break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    // Recalculate running balance after sort if sorting by date
    if (sortField === "date") {
      let balance = previousBalance;
      return sorted.map((item) => {
        balance = balance + item.credit - item.debit;
        return { ...item, runningBalance: balance };
      });
    }

    return sorted;
  }, [items, sortField, sortDir, previousBalance]);

  const totalCredits = items.reduce((sum, item) => sum + item.credit, 0);
  const totalDebits = items.reduce((sum, item) => sum + item.debit, 0);

  function SortIcon({ field }: { field: SortField }) {
    if (sortField !== field) {
      return <ArrowUpDown className="ml-1 h-3 w-3 inline" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="ml-1 h-3 w-3 inline" />
    ) : (
      <ArrowDown className="ml-1 h-3 w-3 inline" />
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-md border p-8 text-center text-muted-foreground">
        No transactions for this period.
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <button
                className="inline-flex items-center hover:text-foreground"
                onClick={() => handleSort("date")}
              >
                Date
                <SortIcon field="date" />
              </button>
            </TableHead>
            <TableHead>
              <button
                className="inline-flex items-center hover:text-foreground"
                onClick={() => handleSort("category")}
              >
                Category
                <SortIcon field="category" />
              </button>
            </TableHead>
            <TableHead>
              <button
                className="inline-flex items-center hover:text-foreground"
                onClick={() => handleSort("description")}
              >
                Description
                <SortIcon field="description" />
              </button>
            </TableHead>
            <TableHead className="text-right">
              <button
                className="inline-flex items-center hover:text-foreground"
                onClick={() => handleSort("credit")}
              >
                Credit
                <SortIcon field="credit" />
              </button>
            </TableHead>
            <TableHead className="text-right">
              <button
                className="inline-flex items-center hover:text-foreground"
                onClick={() => handleSort("debit")}
              >
                Debit
                <SortIcon field="debit" />
              </button>
            </TableHead>
            <TableHead className="text-right">
              <button
                className="inline-flex items-center hover:text-foreground"
                onClick={() => handleSort("runningBalance")}
              >
                Balance
                <SortIcon field="runningBalance" />
              </button>
            </TableHead>
            {canEdit && statementStatus === "open" && (
              <TableHead className="w-10" />
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedItems.map((item) => {
            const catConfig = getCategoryConfig(item.category);
            const CatIcon = catConfig.icon;

            return (
              <TableRow key={item.id}>
                <TableCell className="whitespace-nowrap">
                  {formatDate(item.date, "MMM d, yyyy")}
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={cn("gap-1", catConfig.color)}
                  >
                    <CatIcon className="h-3 w-3" />
                    {item.category}
                  </Badge>
                </TableCell>
                <TableCell className="max-w-[300px] truncate">
                  {item.description}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-right whitespace-nowrap font-medium",
                    item.credit > 0 && "text-emerald-600"
                  )}
                >
                  {item.credit > 0 ? formatCents(item.credit) : ""}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-right whitespace-nowrap font-medium",
                    item.debit > 0 && "text-red-600"
                  )}
                >
                  {item.debit > 0 ? formatCents(item.debit) : ""}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-right whitespace-nowrap font-medium",
                    item.runningBalance > 0
                      ? "text-emerald-600"
                      : item.runningBalance < 0
                        ? "text-red-600"
                        : ""
                  )}
                >
                  {formatCents(item.runningBalance)}
                </TableCell>
                {canEdit && statementStatus === "open" && (
                  <TableCell>
                    {item.sourceType === "manual" && onDeleteItem && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => onDeleteItem(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={3} className="font-semibold">
              Totals
            </TableCell>
            <TableCell className="text-right font-semibold text-emerald-600">
              {formatCents(totalCredits)}
            </TableCell>
            <TableCell className="text-right font-semibold text-red-600">
              {formatCents(totalDebits)}
            </TableCell>
            <TableCell className="text-right font-semibold">
              {formatCents(previousBalance + totalCredits - totalDebits)}
            </TableCell>
            {canEdit && statementStatus === "open" && <TableCell />}
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}
