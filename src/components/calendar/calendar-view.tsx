"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  addDays,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  format,
  differenceInDays,
  isSameDay,
  parseISO,
} from "date-fns";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ReservationBlock } from "./reservation-block";
import { RateCell } from "./rate-cell";

// --- Types ---

interface PropertyInfo {
  id: string;
  code: string;
  titleEn: string;
  resort?: { name: string } | null;
}

interface IntegratorInfo {
  id: string;
  name: string;
  color: string;
  type: string;
}

interface CalendarReservation {
  id: string;
  propertyId: string;
  propertyCode: string;
  guestName: string;
  checkin: string;
  checkout: string;
  nights: number;
  status: string;
  type: string;
  integratorName: string | null;
  integratorColor: string;
  accommodationBase: number;
  reservationTotal: number;
}

interface RateData {
  date: string;
  rate: number;
  minNights: number;
}

interface GapData {
  propertyId: string;
  propertyCode: string;
  startDate: string;
  endDate: string;
  nights: number;
}

interface CalendarViewProps {
  properties: PropertyInfo[];
  integrators: IntegratorInfo[];
  initialDate?: string;
}

// --- Component ---

export function CalendarView({
  properties,
  integrators,
  initialDate,
}: CalendarViewProps) {
  const router = useRouter();
  const [currentMonth, setCurrentMonth] = useState(() => {
    if (initialDate) return startOfMonth(parseISO(initialDate));
    return startOfMonth(new Date());
  });
  const [reservations, setReservations] = useState<CalendarReservation[]>([]);
  const [rates, setRates] = useState<Map<string, RateData>>(new Map());
  const [gaps, setGaps] = useState<GapData[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("reservations");
  const [propertyFilter, setPropertyFilter] = useState("all");

  // Generate date columns for the visible range (entire month + a few days buffer)
  const dateRange = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    const days: Date[] = [];
    let current = start;
    while (current <= end) {
      days.push(current);
      current = addDays(current, 1);
    }
    return { start, end: addDays(end, 1), days };
  }, [currentMonth]);

  // Filter properties
  const filteredProperties = useMemo(() => {
    if (propertyFilter === "all") return properties;
    return properties.filter((p) => p.id === propertyFilter);
  }, [properties, propertyFilter]);

  // Fetch calendar data
  const fetchData = useCallback(async () => {
    setLoading(true);
    const startStr = format(dateRange.start, "yyyy-MM-dd");
    const endStr = format(dateRange.end, "yyyy-MM-dd");

    try {
      const [resResponse, gapsResponse] = await Promise.all([
        fetch(
          `/api/calendar/reservations?start=${startStr}&end=${endStr}${
            propertyFilter !== "all" ? `&propertyId=${propertyFilter}&single_property=1` : ""
          }`
        ),
        fetch(`/api/calendar/gaps?start=${startStr}&end=${endStr}`),
      ]);

      const resJson = await resResponse.json();
      const gapsJson = await gapsResponse.json();

      if (resJson.success) {
        setReservations(resJson.data);
      }
      if (gapsJson.success) {
        setGaps(gapsJson.data);
      }

      // Fetch rates for filtered properties
      const propsToFetch =
        propertyFilter !== "all"
          ? properties.filter((p) => p.id === propertyFilter)
          : properties.slice(0, 20); // Limit rate fetches

      const rateResults = await Promise.all(
        propsToFetch.map(async (prop) => {
          const rateRes = await fetch(
            `/api/calendar/rates?propertyId=${prop.id}&start=${startStr}&end=${endStr}`
          );
          const rateJson = await rateRes.json();
          return {
            propertyId: prop.id,
            rates: rateJson.success ? (rateJson.data as RateData[]) : [],
          };
        })
      );

      const rateMap = new Map<string, RateData>();
      for (const result of rateResults) {
        for (const rate of result.rates) {
          rateMap.set(`${result.propertyId}:${rate.date}`, rate);
        }
      }
      setRates(rateMap);
    } catch (err) {
      console.error("Calendar fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [dateRange, propertyFilter, properties]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Navigation
  const goToPrevMonth = () => setCurrentMonth((m) => subMonths(m, 1));
  const goToNextMonth = () => setCurrentMonth((m) => addMonths(m, 1));
  const goToToday = () => setCurrentMonth(startOfMonth(new Date()));

  // Get reservations for a specific property
  const getPropertyReservations = useCallback(
    (propertyId: string) => {
      return reservations.filter((r) => r.propertyId === propertyId);
    },
    [reservations]
  );

  // Check if a date cell is a gap for a property
  const isGapCell = useCallback(
    (propertyId: string, date: Date) => {
      const dateStr = format(date, "yyyy-MM-dd");
      return gaps.some(
        (g) => g.propertyId === propertyId && dateStr >= g.startDate && dateStr < g.endDate
      );
    },
    [gaps]
  );

  // Handle clicking on an empty date cell
  const handleCellClick = (propertyId: string, date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    router.push(
      `/reservations/new?propertyId=${propertyId}&checkin=${dateStr}`
    );
  };

  // Calculate reservation position in grid
  const getReservationPosition = useCallback(
    (reservation: CalendarReservation) => {
      const checkin = parseISO(reservation.checkin);
      const checkout = parseISO(reservation.checkout);
      const rangeStart = dateRange.start;
      const rangeEnd = dateRange.end;

      const visibleStart = checkin < rangeStart ? rangeStart : checkin;
      const visibleEnd = checkout > rangeEnd ? rangeEnd : checkout;

      const startCol = differenceInDays(visibleStart, rangeStart);
      const span = differenceInDays(visibleEnd, visibleStart);

      return { startCol, span };
    },
    [dateRange]
  );

  const today = new Date();

  return (
    <div className="space-y-4">
      {/* Header controls */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={goToPrevMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="text-lg font-semibold min-w-[160px] text-center">
            {format(currentMonth, "MMMM yyyy")}
          </h2>
          <Button variant="outline" size="icon" onClick={goToNextMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={goToToday}>
            Today
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <Select value={propertyFilter} onValueChange={setPropertyFilter}>
            <SelectTrigger className="w-[220px]">
              <SelectValue placeholder="All Properties" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Properties</SelectItem>
              {properties.map((prop) => (
                <SelectItem key={prop.id} value={prop.id}>
                  {prop.code} - {prop.titleEn}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="reservations">Reservations</TabsTrigger>
          <TabsTrigger value="pricing">Pricing</TabsTrigger>
          <TabsTrigger value="gaps">Gaps</TabsTrigger>
        </TabsList>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-2 flex-wrap">
          {integrators.map((intg) => (
            <div key={intg.id} className="flex items-center gap-1.5 text-xs">
              <div
                className="w-3 h-3 rounded"
                style={{ backgroundColor: intg.color }}
              />
              <span>{intg.name}</span>
            </div>
          ))}
          {activeTab === "gaps" && (
            <div className="flex items-center gap-1.5 text-xs">
              <div className="w-3 h-3 rounded bg-orange-400" />
              <span>Gap (1-3 nights)</span>
            </div>
          )}
        </div>

        <TabsContent value="reservations" className="mt-3">
          <CalendarGrid
            days={dateRange.days}
            properties={filteredProperties}
            reservations={reservations}
            rates={rates}
            gaps={gaps}
            today={today}
            showRates={false}
            showGaps={false}
            getPropertyReservations={getPropertyReservations}
            getReservationPosition={getReservationPosition}
            isGapCell={isGapCell}
            onCellClick={handleCellClick}
          />
        </TabsContent>

        <TabsContent value="pricing" className="mt-3">
          <CalendarGrid
            days={dateRange.days}
            properties={filteredProperties}
            reservations={reservations}
            rates={rates}
            gaps={gaps}
            today={today}
            showRates={true}
            showGaps={false}
            getPropertyReservations={getPropertyReservations}
            getReservationPosition={getReservationPosition}
            isGapCell={isGapCell}
            onCellClick={handleCellClick}
          />
        </TabsContent>

        <TabsContent value="gaps" className="mt-3">
          <CalendarGrid
            days={dateRange.days}
            properties={filteredProperties}
            reservations={reservations}
            rates={rates}
            gaps={gaps}
            today={today}
            showRates={false}
            showGaps={true}
            getPropertyReservations={getPropertyReservations}
            getReservationPosition={getReservationPosition}
            isGapCell={isGapCell}
            onCellClick={handleCellClick}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// --- Calendar Grid ---

interface CalendarGridProps {
  days: Date[];
  properties: PropertyInfo[];
  reservations: CalendarReservation[];
  rates: Map<string, RateData>;
  gaps: GapData[];
  today: Date;
  showRates: boolean;
  showGaps: boolean;
  getPropertyReservations: (propertyId: string) => CalendarReservation[];
  getReservationPosition: (r: CalendarReservation) => {
    startCol: number;
    span: number;
  };
  isGapCell: (propertyId: string, date: Date) => boolean;
  onCellClick: (propertyId: string, date: Date) => void;
}

function CalendarGrid({
  days,
  properties,
  rates,
  today,
  showRates,
  showGaps,
  getPropertyReservations,
  getReservationPosition,
  isGapCell,
  onCellClick,
}: CalendarGridProps) {
  return (
    <ScrollArea className="w-full">
      <div className="min-w-[900px]">
        {/* Date header */}
        <div
          className="grid border-b bg-muted/50 sticky top-0 z-20"
          style={{
            gridTemplateColumns: `180px repeat(${days.length}, minmax(44px, 1fr))`,
          }}
        >
          <div className="px-3 py-2 font-medium text-sm border-r">
            Property
          </div>
          {days.map((day) => {
            const isToday = isSameDay(day, today);
            const isWeekend = day.getDay() === 0 || day.getDay() === 6;
            return (
              <div
                key={day.toISOString()}
                className={cn(
                  "px-1 py-1 text-center text-xs border-r",
                  isToday && "bg-blue-100 font-bold",
                  isWeekend && "bg-muted/80"
                )}
              >
                <div className="font-medium">{format(day, "d")}</div>
                <div className="text-[10px] text-muted-foreground">
                  {format(day, "EEE")}
                </div>
              </div>
            );
          })}
        </div>

        {/* Property rows */}
        {properties.map((prop) => {
          const propReservations = getPropertyReservations(prop.id);

          return (
            <div
              key={prop.id}
              className="grid border-b hover:bg-muted/20"
              style={{
                gridTemplateColumns: `180px repeat(${days.length}, minmax(44px, 1fr))`,
              }}
            >
              {/* Property label */}
              <div className="px-3 py-2 border-r flex flex-col justify-center">
                <span className="font-medium text-sm truncate">
                  {prop.code}
                </span>
                <span className="text-xs text-muted-foreground truncate">
                  {prop.titleEn}
                </span>
              </div>

              {/* Date cells */}
              {days.map((day, colIdx) => {
                const dateStr = format(day, "yyyy-MM-dd");
                const isToday = isSameDay(day, today);
                const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                const isGap = showGaps && isGapCell(prop.id, day);
                const rateKey = `${prop.id}:${dateStr}`;
                const rateData = rates.get(rateKey);

                // Check if any reservation starts on this day for this property
                const startingReservation = propReservations.find(
                  (r) => r.checkin === dateStr
                );

                return (
                  <div
                    key={dateStr}
                    className={cn(
                      "relative border-r min-h-[52px] p-0.5",
                      isToday && "bg-blue-50",
                      isWeekend && !isToday && "bg-gray-50",
                      isGap && "bg-orange-100",
                      "cursor-pointer hover:bg-muted/40"
                    )}
                    onClick={() => onCellClick(prop.id, day)}
                  >
                    {/* Rate display */}
                    {showRates && rateData && (
                      <RateCell
                        date={dateStr}
                        propertyId={prop.id}
                        rate={rateData.rate}
                        minNights={rateData.minNights}
                        editable={true}
                      />
                    )}

                    {/* Reservation block (only rendered at the start column) */}
                    {startingReservation && (() => {
                      const { span } = getReservationPosition(startingReservation);
                      if (span <= 0) return null;
                      return (
                        <ReservationBlock
                          id={startingReservation.id}
                          guestName={startingReservation.guestName}
                          nights={startingReservation.nights}
                          color={startingReservation.integratorColor}
                          status={startingReservation.status}
                          type={startingReservation.type}
                          integratorName={startingReservation.integratorName}
                          span={span}
                          offset={colIdx}
                        />
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          );
        })}

        {properties.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            No properties found. Adjust your filter.
          </div>
        )}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
