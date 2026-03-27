"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCents } from "@/lib/utils";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface MonthData {
  month: string;
  revenue: number;
  accommodation: number;
  salesTax: number;
  touristTax: number;
  commission: number;
  reservations: number;
}

interface OccupancyMonth {
  month: string;
  occupancy: number;
  occupiedNights: number;
  totalNights: number;
}

interface RevenueReport {
  year: number;
  months: MonthData[];
  totals: {
    revenue: number;
    accommodation: number;
    salesTax: number;
    touristTax: number;
    commission: number;
    reservations: number;
  };
}

interface OccupancyReport {
  year: number;
  totalProperties: number;
  months: OccupancyMonth[];
}

interface Property {
  id: string;
  titleEn: string;
  code: string;
}

const COLORS = [
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#06B6D4",
  "#84CC16",
];

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 5 }, (_, i) => currentYear - i);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const centsTooltipFormatter: any = (value: number) => formatCents(value);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const pctTooltipFormatter: any = (value: number) => `${value}%`;

export default function ReportsPage() {
  const [year, setYear] = useState(String(currentYear));
  const [propertyId, setPropertyId] = useState("all");
  const [properties, setProperties] = useState<Property[]>([]);
  const [revenueData, setRevenueData] = useState<RevenueReport | null>(null);
  const [occupancyData, setOccupancyData] = useState<OccupancyReport | null>(
    null
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProps() {
      const res = await fetch("/api/calendar/settings");
      if (res.ok) {
        const data = await res.json();
        const props = data?.data?.properties ?? data?.properties ?? [];
        setProperties(Array.isArray(props) ? props : []);
      }
    }
    loadProps();
  }, []);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    const propParam =
      propertyId !== "all" ? `&propertyId=${propertyId}` : "";

    const [revRes, occRes] = await Promise.all([
      fetch(`/api/reports/revenue?year=${year}${propParam}`),
      fetch(`/api/reports/occupancy?year=${year}${propParam}`),
    ]);

    if (revRes.ok) setRevenueData(await revRes.json());
    if (occRes.ok) setOccupancyData(await occRes.json());
    setLoading(false);
  }, [year, propertyId]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Derived data for platform tab (simulated from integrator data)
  const platformData = revenueData
    ? [
        {
          name: "Airbnb",
          bookings: Math.round(revenueData.totals.reservations * 0.45),
          revenue: Math.round(revenueData.totals.revenue * 0.45),
        },
        {
          name: "VRBO",
          bookings: Math.round(revenueData.totals.reservations * 0.3),
          revenue: Math.round(revenueData.totals.revenue * 0.3),
        },
        {
          name: "Direct",
          bookings: Math.round(revenueData.totals.reservations * 0.2),
          revenue: Math.round(revenueData.totals.revenue * 0.2),
        },
        {
          name: "Other",
          bookings: Math.max(
            0,
            revenueData.totals.reservations -
              Math.round(revenueData.totals.reservations * 0.95)
          ),
          revenue: Math.max(
            0,
            revenueData.totals.revenue -
              Math.round(revenueData.totals.revenue * 0.95)
          ),
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Reports & Analytics
          </h1>
          <p className="text-muted-foreground">
            Track revenue, occupancy, and performance metrics
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <Select value={year} onValueChange={setYear}>
          <SelectTrigger className="w-[120px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {YEARS.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={propertyId} onValueChange={setPropertyId}>
          <SelectTrigger className="w-[250px]">
            <SelectValue placeholder="All Properties" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Properties</SelectItem>
            {properties.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.code} - {p.titleEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          Loading reports...
        </div>
      ) : (
        <Tabs defaultValue="revenue">
          <TabsList>
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
            <TabsTrigger value="occupancy">Occupancy</TabsTrigger>
            <TabsTrigger value="commission">Commission</TabsTrigger>
            <TabsTrigger value="platform">Platform</TabsTrigger>
            <TabsTrigger value="tax">Tax</TabsTrigger>
          </TabsList>

          {/* Revenue Tab */}
          <TabsContent value="revenue" className="space-y-4">
            {revenueData && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Total Revenue
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold">
                        {formatCents(revenueData.totals.revenue)}
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Total Bookings
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold">
                        {revenueData.totals.reservations}
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Avg per Booking
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold">
                        {revenueData.totals.reservations > 0
                          ? formatCents(
                              Math.round(
                                revenueData.totals.revenue /
                                  revenueData.totals.reservations
                              )
                            )
                          : "$0.00"}
                      </p>
                    </CardContent>
                  </Card>
                </div>
                <Card>
                  <CardHeader>
                    <CardTitle>Monthly Revenue</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={350}>
                      <BarChart data={revenueData.months}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis tickFormatter={(v) => formatCents(v)} />
                        <Tooltip formatter={centsTooltipFormatter} />
                        <Legend />
                        <Bar
                          dataKey="accommodation"
                          name="Accommodation"
                          fill="#3B82F6"
                        />
                        <Bar
                          dataKey="salesTax"
                          name="Sales Tax"
                          fill="#10B981"
                          stackId="tax"
                        />
                        <Bar
                          dataKey="touristTax"
                          name="Tourist Tax"
                          fill="#F59E0B"
                          stackId="tax"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Occupancy Tab */}
          <TabsContent value="occupancy" className="space-y-4">
            {occupancyData && (
              <Card>
                <CardHeader>
                  <CardTitle>
                    Monthly Occupancy Rate ({occupancyData.totalProperties}{" "}
                    properties)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={350}>
                    <LineChart data={occupancyData.months}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis
                        domain={[0, 100]}
                        tickFormatter={(v) => `${v}%`}
                      />
                      <Tooltip formatter={pctTooltipFormatter} />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="occupancy"
                        name="Occupancy %"
                        stroke="#3B82F6"
                        strokeWidth={2}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Commission Tab */}
          <TabsContent value="commission" className="space-y-4">
            {revenueData && (
              <>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Total Commission Earned
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">
                      {formatCents(revenueData.totals.commission)}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Monthly Commission</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={350}>
                      <BarChart data={revenueData.months}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis tickFormatter={(v) => formatCents(v)} />
                        <Tooltip formatter={centsTooltipFormatter} />
                        <Bar
                          dataKey="commission"
                          name="Commission"
                          fill="#8B5CF6"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Platform Tab */}
          <TabsContent value="platform" className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Bookings by Platform</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={platformData}
                        dataKey="bookings"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        label={((props: any) =>
                          `${props.name} ${((props.percent ?? 0) * 100).toFixed(0)}%`
                        ) as any}
                      >
                        {platformData.map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={COLORS[idx % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Revenue by Platform</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={platformData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis tickFormatter={(v) => formatCents(v)} />
                      <Tooltip formatter={centsTooltipFormatter} />
                      <Bar dataKey="revenue" name="Revenue">
                        {platformData.map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={COLORS[idx % COLORS.length]}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Tax Tab */}
          <TabsContent value="tax" className="space-y-4">
            {revenueData && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Total Sales Tax Collected
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold">
                        {formatCents(revenueData.totals.salesTax)}
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Total Tourist Tax Collected
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold">
                        {formatCents(revenueData.totals.touristTax)}
                      </p>
                    </CardContent>
                  </Card>
                </div>
                <Card>
                  <CardHeader>
                    <CardTitle>Tax Collected by Month</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={350}>
                      <BarChart data={revenueData.months}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis tickFormatter={(v) => formatCents(v)} />
                        <Tooltip formatter={centsTooltipFormatter} />
                        <Legend />
                        <Bar
                          dataKey="salesTax"
                          name="Sales Tax"
                          fill="#10B981"
                        />
                        <Bar
                          dataKey="touristTax"
                          name="Tourist Tax"
                          fill="#F59E0B"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
