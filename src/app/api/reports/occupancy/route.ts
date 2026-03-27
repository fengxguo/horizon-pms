import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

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

  // Get total number of active properties
  const propertyWhere: Record<string, unknown> = {
    owner: { companyId: user.companyId },
    status: "ACTIVE",
  };
  if (propertyId) {
    propertyWhere.id = propertyId;
  }

  const totalProperties = await prisma.property.count({ where: propertyWhere });

  if (totalProperties === 0) {
    const emptyMonths = Array.from({ length: 12 }, (_, m) => ({
      month: new Date(year, m).toLocaleString("en-US", { month: "short" }),
      occupancy: 0,
      occupiedNights: 0,
      totalNights: 0,
    }));
    return NextResponse.json({ year, months: emptyMonths });
  }

  // Get all reservations for the year
  const startOfYear = new Date(year, 0, 1);
  const endOfYear = new Date(year + 1, 0, 1);

  const reservationWhere: Record<string, unknown> = {
    property: { owner: { companyId: user.companyId } },
    status: { in: ["ACTIVE", "COMPLETED"] },
    checkin: { lt: endOfYear },
    checkout: { gt: startOfYear },
  };

  if (propertyId) {
    reservationWhere.propertyId = propertyId;
  }

  const reservations = await prisma.reservation.findMany({
    where: reservationWhere,
    select: {
      checkin: true,
      checkout: true,
      nights: true,
    },
  });

  // Calculate occupancy per month
  const months = Array.from({ length: 12 }, (_, m) => {
    const monthStart = new Date(year, m, 1);
    const monthEnd = new Date(year, m + 1, 0);
    const daysInMonth = monthEnd.getDate();
    const totalNights = daysInMonth * totalProperties;

    // Count occupied nights for this month
    let occupiedNights = 0;
    for (const res of reservations) {
      const checkin = new Date(res.checkin);
      const checkout = new Date(res.checkout);

      // Overlap with this month
      const overlapStart = checkin > monthStart ? checkin : monthStart;
      const overlapEndDate = new Date(year, m + 1, 1);
      const overlapEnd = checkout < overlapEndDate ? checkout : overlapEndDate;

      if (overlapStart < overlapEnd) {
        const nights = Math.ceil(
          (overlapEnd.getTime() - overlapStart.getTime()) / (1000 * 60 * 60 * 24)
        );
        occupiedNights += nights;
      }
    }

    const occupancy =
      totalNights > 0 ? Math.round((occupiedNights / totalNights) * 100) : 0;

    return {
      month: monthStart.toLocaleString("en-US", { month: "short" }),
      occupancy,
      occupiedNights,
      totalNights,
    };
  });

  return NextResponse.json({ year, propertyId, totalProperties, months });
}
