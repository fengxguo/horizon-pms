import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";
import { calculateReservationPricing } from "@/lib/pricing";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const reservation = await prisma.reservation.findUnique({
    where: { id },
    include: {
      property: {
        select: {
          id: true,
          code: true,
          titleEn: true,
          resort: { select: { name: true } },
        },
      },
      guest: true,
      integrator: { select: { id: true, name: true, color: true, type: true } },
      createdByUser: { select: { id: true, name: true } },
      services: { orderBy: { createdAt: "asc" } },
      payments: { orderBy: { createdAt: "desc" } },
      comments: {
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!reservation) {
    return NextResponse.json({ error: "Reservation not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: reservation });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();

  const existing = await prisma.reservation.findUnique({
    where: { id },
    select: { id: true, propertyId: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Reservation not found" }, { status: 404 });
  }

  const {
    checkin,
    checkout,
    guestId,
    integratorId,
    type,
    status,
    discount,
    internalNotes,
    doorCode,
    channelReferenceCode,
    recalculate = false,
  } = body;

  const updateData: Record<string, unknown> = {};

  if (guestId !== undefined) updateData.guestId = guestId;
  if (integratorId !== undefined) updateData.integratorId = integratorId;
  if (type !== undefined) updateData.type = type;
  if (status !== undefined) updateData.status = status;
  if (internalNotes !== undefined) updateData.internalNotes = internalNotes;
  if (doorCode !== undefined) updateData.doorCode = doorCode;
  if (channelReferenceCode !== undefined) updateData.channelReferenceCode = channelReferenceCode;

  // If dates changed, recalculate pricing
  if (checkin && checkout) {
    const checkinDate = new Date(checkin);
    const checkoutDate = new Date(checkout);
    const nights = Math.round(
      (checkoutDate.getTime() - checkinDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    updateData.checkin = checkinDate;
    updateData.checkout = checkoutDate;
    updateData.nights = nights;

    if (recalculate) {
      const company = await prisma.company.findFirst({
        where: { id: user.companyId },
        select: { salesTaxPct: true, touristTaxPct: true },
      });

      const rateRanges = await prisma.nightlyRateRange.findMany({
        where: {
          propertyId: existing.propertyId,
          startDate: { lte: checkoutDate },
          endDate: { gte: checkinDate },
        },
        orderBy: { startDate: "asc" },
      });

      const dailyRates: Record<string, number> = {};
      const current = new Date(checkinDate);
      while (current < checkoutDate) {
        const dateStr = current.toISOString().split("T")[0];
        let rate = 0;
        for (const range of rateRanges) {
          if (current >= new Date(range.startDate) && current <= new Date(range.endDate)) {
            rate = range.rate;
          }
        }
        dailyRates[dateStr] = rate;
        current.setDate(current.getDate() + 1);
      }

      const existingServices = await prisma.reservationService.findMany({
        where: { reservationId: id },
      });

      const pricing = calculateReservationPricing({
        dailyRates,
        services: existingServices.map((svc: { title: string; amount: number; isTaxable: boolean; chargeType: string }) => ({
          title: svc.title,
          amount: svc.amount,
          isTaxable: svc.isTaxable,
          chargeType: svc.chargeType as "flat_per_stay" | "per_night" | "percentage",
          nights,
        })),
        salesTaxRate: company?.salesTaxPct ?? 0,
        touristTaxRate: company?.touristTaxPct ?? 0,
        commissionOwnerPct: 30,
        commissionCompanyPct: 70,
        discount: discount ?? 0,
      });

      Object.assign(updateData, {
        dailyRates,
        accommodationBase: pricing.accommodationBase,
        accommodationTotal: pricing.accommodationTotal,
        salesTaxOnAccommodation: pricing.salesTaxOnAccommodation,
        touristTaxOnAccommodation: pricing.touristTaxOnAccommodation,
        houseTotal: pricing.houseTotal,
        reservationTotal: pricing.reservationTotal,
        baseCommissionAmount: pricing.baseCommissionAmount,
        monthlyTotals: pricing.monthlyTotals,
      });
    }
  }

  if (discount !== undefined && !recalculate) {
    updateData.discount = discount;
  }

  const updated = await prisma.reservation.update({
    where: { id },
    data: updateData,
  });

  return NextResponse.json({ success: true, data: updated });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const reservation = await prisma.reservation.findUnique({
    where: { id },
    select: { id: true, status: true },
  });

  if (!reservation) {
    return NextResponse.json({ error: "Reservation not found" }, { status: 404 });
  }

  // Soft-delete by setting status to CANCELLED
  await prisma.reservation.update({
    where: { id },
    data: { status: "CANCELLED" },
  });

  return NextResponse.json({ success: true, message: "Reservation cancelled" });
}
