import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const propertyId = searchParams.get("propertyId");
  const start = searchParams.get("start");
  const end = searchParams.get("end");
  const singleProperty = searchParams.get("single_property");

  if (!start || !end) {
    return NextResponse.json(
      { error: "start and end query parameters are required" },
      { status: 400 }
    );
  }

  const startDate = new Date(start);
  const endDate = new Date(end);

  // Build the where clause
  const where: Record<string, unknown> = {
    property: { resort: { companyId: user.companyId } },
    // Reservation overlaps with the date range if checkin < end AND checkout > start
    checkin: { lt: endDate },
    checkout: { gt: startDate },
    status: { not: "CANCELLED" as const },
  };

  if (propertyId) {
    where.propertyId = propertyId;
  }

  const reservations = await prisma.reservation.findMany({
    where,
    include: {
      property: { select: { id: true, code: true, titleEn: true } },
      guest: { select: { name: true } },
      integrator: { select: { id: true, name: true, color: true } },
    },
    orderBy: { checkin: "asc" },
  });

  const result = reservations.map((r: typeof reservations[number]) => ({
    id: r.id,
    propertyId: r.propertyId,
    propertyCode: r.property.code,
    guestName: r.guest?.name ?? "N/A",
    checkin: r.checkin.toISOString().split("T")[0],
    checkout: r.checkout.toISOString().split("T")[0],
    nights: r.nights,
    status: r.status,
    type: r.type,
    integratorName: r.integrator?.name ?? null,
    integratorColor: r.integrator?.color ?? "#6B7280",
    accommodationBase: r.accommodationBase,
    reservationTotal: r.reservationTotal,
  }));

  // If single_property mode, return flat array; otherwise group by property
  if (singleProperty === "1" && propertyId) {
    return NextResponse.json({ success: true, data: result });
  }

  return NextResponse.json({ success: true, data: result });
}
