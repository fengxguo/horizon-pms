import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

interface ResRow {
  checkin: Date;
  accommodationTotal: number;
  reservationTotal: number;
  salesTaxOnAccommodation: number;
  touristTaxOnAccommodation: number;
  baseCommissionAmount: number;
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "ADMIN" && user.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = request.nextUrl;
  const year = parseInt(searchParams.get("year") || String(new Date().getFullYear()));
  const propertyId = searchParams.get("propertyId");

  const startOfYear = new Date(year, 0, 1);
  const endOfYear = new Date(year + 1, 0, 1);

  const reservations: ResRow[] = await prisma.reservation.findMany({
    where: {
      property: { owner: { companyId: user.companyId } },
      checkin: { gte: startOfYear, lt: endOfYear },
      status: { in: ["ACTIVE", "COMPLETED"] },
      ...(propertyId ? { propertyId } : {}),
    },
    select: {
      checkin: true,
      accommodationTotal: true,
      reservationTotal: true,
      salesTaxOnAccommodation: true,
      touristTaxOnAccommodation: true,
      baseCommissionAmount: true,
    },
  });

  // Aggregate by month
  const months: {
    month: string;
    revenue: number;
    accommodation: number;
    salesTax: number;
    touristTax: number;
    commission: number;
    reservations: number;
  }[] = [];

  for (let m = 0; m < 12; m++) {
    const monthStr = new Date(year, m).toLocaleString("en-US", { month: "short" });
    const monthReservations = reservations.filter(
      (r: ResRow) => new Date(r.checkin).getMonth() === m
    );

    months.push({
      month: monthStr,
      revenue: monthReservations.reduce((sum: number, r: ResRow) => sum + r.reservationTotal, 0),
      accommodation: monthReservations.reduce(
        (sum: number, r: ResRow) => sum + r.accommodationTotal,
        0
      ),
      salesTax: monthReservations.reduce(
        (sum: number, r: ResRow) => sum + r.salesTaxOnAccommodation,
        0
      ),
      touristTax: monthReservations.reduce(
        (sum: number, r: ResRow) => sum + r.touristTaxOnAccommodation,
        0
      ),
      commission: monthReservations.reduce(
        (sum: number, r: ResRow) => sum + r.baseCommissionAmount,
        0
      ),
      reservations: monthReservations.length,
    });
  }

  return NextResponse.json({
    year,
    propertyId,
    months,
    totals: {
      revenue: months.reduce((s, m) => s + m.revenue, 0),
      accommodation: months.reduce((s, m) => s + m.accommodation, 0),
      salesTax: months.reduce((s, m) => s + m.salesTax, 0),
      touristTax: months.reduce((s, m) => s + m.touristTax, 0),
      commission: months.reduce((s, m) => s + m.commission, 0),
      reservations: months.reduce((s, m) => s + m.reservations, 0),
    },
  });
}
