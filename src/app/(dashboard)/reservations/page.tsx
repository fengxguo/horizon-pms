"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { type ColumnDef } from "@tanstack/react-table";
import { DataGrid } from "@/components/data-grid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Calendar } from "lucide-react";
import { formatCents, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface ReservationRow {
  id: string;
  createdAt: string;
  checkin: string;
  checkout: string;
  nights: number;
  status: string;
  type: string;
  paymentStatus: string;
  guestName: string;
  guestEmail: string | null;
  propertyCode: string;
  propertyTitle: string;
  resortName: string | null;
  integratorName: string | null;
  integratorColor: string;
  channelReferenceCode: string | null;
  accommodationBase: number;
  reservationTotal: number;
}

const statusColors: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-800",
  TENTATIVE: "bg-yellow-100 text-yellow-800",
  CANCELLED: "bg-red-100 text-red-800",
  COMPLETED: "bg-blue-100 text-blue-800",
};

const paymentStatusColors: Record<string, string> = {
  pending: "bg-orange-100 text-orange-800",
  partial: "bg-yellow-100 text-yellow-800",
  paid: "bg-green-100 text-green-800",
  refunded: "bg-red-100 text-red-800",
};

export default function ReservationsPage() {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  // Compute date range from quick filters
  const dateFilters = useMemo(() => {
    const today = new Date();
    const filters: Record<string, string> = {};

    if (statusFilter) {
      filters.status = statusFilter;
    }

    if (dateFilter) {
      const todayStr = today.toISOString().split("T")[0];
      switch (dateFilter) {
        case "today": {
          filters.startDate = todayStr;
          const tomorrow = new Date(today);
          tomorrow.setDate(tomorrow.getDate() + 1);
          filters.endDate = tomorrow.toISOString().split("T")[0];
          break;
        }
        case "this_week": {
          const weekStart = new Date(today);
          weekStart.setDate(today.getDate() - today.getDay());
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekStart.getDate() + 7);
          filters.startDate = weekStart.toISOString().split("T")[0];
          filters.endDate = weekEnd.toISOString().split("T")[0];
          break;
        }
        case "this_month": {
          const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
          const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
          filters.startDate = monthStart.toISOString().split("T")[0];
          filters.endDate = monthEnd.toISOString().split("T")[0];
          break;
        }
        case "next_month": {
          const nextMonthStart = new Date(today.getFullYear(), today.getMonth() + 1, 1);
          const nextMonthEnd = new Date(today.getFullYear(), today.getMonth() + 2, 0);
          filters.startDate = nextMonthStart.toISOString().split("T")[0];
          filters.endDate = nextMonthEnd.toISOString().split("T")[0];
          break;
        }
        case "past": {
          filters.endDate = todayStr;
          break;
        }
      }
    }

    return filters;
  }, [statusFilter, dateFilter]);

  const columns: ColumnDef<ReservationRow, unknown>[] = useMemo(
    () => [
      {
        accessorKey: "channelReferenceCode",
        header: "Booking #",
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {row.original.channelReferenceCode ?? row.original.id.slice(0, 8)}
          </span>
        ),
        enableSorting: false,
      },
      {
        accessorKey: "createdAt",
        header: "Created",
        cell: ({ row }) => (
          <span className="text-sm">
            {formatDate(row.original.createdAt, "MM/dd/yy")}
          </span>
        ),
      },
      {
        accessorKey: "checkin",
        header: "Check-in",
        cell: ({ row }) => (
          <span className="text-sm font-medium">
            {formatDate(row.original.checkin, "MMM d, yyyy")}
          </span>
        ),
      },
      {
        accessorKey: "checkout",
        header: "Check-out",
        cell: ({ row }) => (
          <span className="text-sm">
            {formatDate(row.original.checkout, "MMM d, yyyy")}
          </span>
        ),
      },
      {
        accessorKey: "guestName",
        header: "Guest",
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-sm">{row.original.guestName}</div>
            {row.original.guestEmail && (
              <div className="text-xs text-muted-foreground">
                {row.original.guestEmail}
              </div>
            )}
          </div>
        ),
        enableSorting: false,
      },
      {
        accessorKey: "propertyCode",
        header: "Property",
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-sm">
              {row.original.propertyCode}
            </div>
            <div className="text-xs text-muted-foreground truncate max-w-[120px]">
              {row.original.propertyTitle}
            </div>
          </div>
        ),
        enableSorting: false,
      },
      {
        accessorKey: "resortName",
        header: "Resort",
        cell: ({ row }) => (
          <span className="text-sm">{row.original.resortName ?? "--"}</span>
        ),
        enableSorting: false,
      },
      {
        accessorKey: "nights",
        header: "Nights",
        cell: ({ row }) => (
          <span className="text-sm text-center">{row.original.nights}</span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge
            className={cn(
              "text-xs",
              statusColors[row.original.status] ?? ""
            )}
            variant="outline"
          >
            {row.original.status}
          </Badge>
        ),
      },
      {
        accessorKey: "paymentStatus",
        header: "Payment",
        cell: ({ row }) => (
          <Badge
            className={cn(
              "text-xs",
              paymentStatusColors[row.original.paymentStatus] ?? ""
            )}
            variant="outline"
          >
            {row.original.paymentStatus}
          </Badge>
        ),
        enableSorting: false,
      },
    ],
    []
  );

  const rowClassName = (row: ReservationRow) => {
    if (row.status === "TENTATIVE") return "bg-yellow-50/50";
    if (row.status === "CANCELLED") return "bg-red-50/50 opacity-60";
    return "";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reservations</h1>
          <p className="text-muted-foreground">
            Manage all property reservations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => router.push("/calendar")}
          >
            <Calendar className="h-4 w-4 mr-2" />
            Calendar View
          </Button>
          <Button onClick={() => router.push("/reservations/new")}>
            <Plus className="h-4 w-4 mr-2" />
            New Reservation
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="TENTATIVE">Tentative</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
          </SelectContent>
        </Select>

        <Select value={dateFilter} onValueChange={setDateFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All Dates" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Dates</SelectItem>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="this_week">This Week</SelectItem>
            <SelectItem value="this_month">This Month</SelectItem>
            <SelectItem value="next_month">Next Month</SelectItem>
            <SelectItem value="past">Past</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataGrid<ReservationRow>
        columns={columns}
        fetchUrl="/api/reservations"
        searchPlaceholder="Search guest name, email, property..."
        filters={dateFilters}
        onRowClick={(row) => router.push(`/reservations/${row.id}`)}
        rowClassName={rowClassName}
      />
    </div>
  );
}
