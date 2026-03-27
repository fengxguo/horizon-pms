"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { Plus } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = [
  { value: "created", label: "Created", color: "bg-gray-100 text-gray-700" },
  {
    value: "scheduled",
    label: "Scheduled",
    color: "bg-blue-100 text-blue-700",
  },
  {
    value: "in_progress",
    label: "In Progress",
    color: "bg-yellow-100 text-yellow-700",
  },
  {
    value: "executed",
    label: "Executed",
    color: "bg-orange-100 text-orange-700",
  },
  {
    value: "completed",
    label: "Completed",
    color: "bg-green-100 text-green-700",
  },
];

function getStatusBadgeClass(status: string): string {
  const found = STATUS_OPTIONS.find((s) => s.value === status);
  return found?.color ?? "bg-gray-100 text-gray-700";
}

function getStatusLabel(status: string): string {
  const found = STATUS_OPTIONS.find((s) => s.value === status);
  return found?.label ?? status;
}

interface WorkOrderListItem {
  id: string;
  description: string;
  status: string;
  createdAt: string;
  scheduledDate: string | null;
  property: { id: string; code: string; titleEn: string };
  assignedToUser: { id: string; name: string } | null;
  createdByUser: { id: string; name: string } | null;
  _count: { services: number; comments: number };
}

export default function WorkOrdersPage() {
  const router = useRouter();
  const [workOrders, setWorkOrders] = useState<WorkOrderListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const fetchWorkOrders = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (status && status !== "all") params.set("status", status);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);

    const res = await fetch(`/api/work-orders?${params.toString()}`);
    const json = await res.json();
    if (json.success) {
      setWorkOrders(json.data.items);
      setTotal(json.data.total);
    }
    setLoading(false);
  }, [status, dateFrom, dateTo]);

  useEffect(() => {
    fetchWorkOrders();
  }, [fetchWorkOrders]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Work Orders</h1>
          <p className="text-muted-foreground">
            {total} work {total === 1 ? "order" : "orders"} found
          </p>
        </div>
        <Button onClick={() => router.push("/work-orders/new")}>
          <Plus className="mr-2 h-4 w-4" />
          New Work Order
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-[150px]"
            placeholder="From"
          />
          <span className="text-muted-foreground">to</span>
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-[150px]"
            placeholder="To"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order ID</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Property</TableHead>
              <TableHead className="hidden md:table-cell">
                Description
              </TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">
                Assigned To
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : workOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  No work orders found.
                </TableCell>
              </TableRow>
            ) : (
              workOrders.map((wo) => (
                <TableRow
                  key={wo.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => router.push(`/work-orders/${wo.id}`)}
                >
                  <TableCell className="font-mono text-sm">
                    {wo.id.slice(-8).toUpperCase()}
                  </TableCell>
                  <TableCell>{formatDate(wo.createdAt)}</TableCell>
                  <TableCell>
                    <span className="font-medium">{wo.property.code}</span>
                    <span className="ml-1 text-muted-foreground hidden sm:inline">
                      {wo.property.titleEn}
                    </span>
                  </TableCell>
                  <TableCell className="hidden md:table-cell max-w-[300px] truncate">
                    {wo.description}
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        getStatusBadgeClass(wo.status)
                      )}
                    >
                      {getStatusLabel(wo.status)}
                    </span>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {wo.assignedToUser?.name ?? "-"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
