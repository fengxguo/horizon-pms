import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

interface Gap {
  propertyId: string;
  propertyCode: string;
  startDate: string;
  endDate: string;
  nights: number;
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const start = searchParams.get("start");
  const end = searchParams.get("end");

  if (!start || !end) {
    return NextResponse.json(
      { error: "start and end are required" },
      { status: 400 }
    );
  }

  const startDate = new Date(start);
  const endDate = new Date(end);

  // Get all active properties for the company
  const properties = await prisma.property.findMany({
    where: {
      resort: { companyId: user.companyId },
      status: "ACTIVE",
    },
    select: { id: true, code: true },
    orderBy: { code: "asc" },
  });

  // Get all reservations in the date range
  const reservations = await prisma.reservation.findMany({
    where: {
      propertyId: { in: properties.map((p: { id: string }) => p.id) },
      checkin: { lt: endDate },
      checkout: { gt: startDate },
      status: { not: "CANCELLED" },
    },
    select: {
      propertyId: true,
      checkin: true,
      checkout: true,
    },
    orderBy: { checkin: "asc" },
  });

  // Group reservations by property
  const resByProperty = new Map<
    string,
    { checkin: Date; checkout: Date }[]
  >();
  for (const r of reservations) {
    const list = resByProperty.get(r.propertyId) ?? [];
    list.push({ checkin: r.checkin, checkout: r.checkout });
    resByProperty.set(r.propertyId, list);
  }

  const gaps: Gap[] = [];

  for (const prop of properties) {
    const propRes = resByProperty.get(prop.id) ?? [];
    // Sort by checkin
    propRes.sort((a, b) => a.checkin.getTime() - b.checkin.getTime());

    // Check gap between range start and first reservation
    if (propRes.length > 0) {
      const firstCheckin = propRes[0].checkin;
      if (firstCheckin > startDate) {
        const gapNights = Math.round(
          (firstCheckin.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (gapNights >= 1 && gapNights <= 3) {
          gaps.push({
            propertyId: prop.id,
            propertyCode: prop.code,
            startDate: startDate.toISOString().split("T")[0],
            endDate: firstCheckin.toISOString().split("T")[0],
            nights: gapNights,
          });
        }
      }
    }

    // Check gaps between consecutive reservations
    for (let i = 0; i < propRes.length - 1; i++) {
      const currentCheckout = propRes[i].checkout;
      const nextCheckin = propRes[i + 1].checkin;
      const gapNights = Math.round(
        (nextCheckin.getTime() - currentCheckout.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (gapNights >= 1 && gapNights <= 3) {
        gaps.push({
          propertyId: prop.id,
          propertyCode: prop.code,
          startDate: currentCheckout.toISOString().split("T")[0],
          endDate: nextCheckin.toISOString().split("T")[0],
          nights: gapNights,
        });
      }
    }

    // Check gap between last reservation and range end
    if (propRes.length > 0) {
      const lastCheckout = propRes[propRes.length - 1].checkout;
      if (lastCheckout < endDate) {
        const gapNights = Math.round(
          (endDate.getTime() - lastCheckout.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (gapNights >= 1 && gapNights <= 3) {
          gaps.push({
            propertyId: prop.id,
            propertyCode: prop.code,
            startDate: lastCheckout.toISOString().split("T")[0],
            endDate: endDate.toISOString().split("T")[0],
            nights: gapNights,
          });
        }
      }
    }
  }

  return NextResponse.json({ success: true, data: gaps });
}
