import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "ADMIN" && user.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  const quote = await prisma.quote.findUnique({ where: { id } });
  if (!quote) {
    return NextResponse.json({ error: "Quote not found" }, { status: 404 });
  }

  if (quote.status !== "accepted") {
    return NextResponse.json(
      { error: "Only accepted quotes can be converted to reservations" },
      { status: 400 }
    );
  }

  if (!quote.propertyId) {
    return NextResponse.json(
      { error: "Quote must have a property assigned" },
      { status: 400 }
    );
  }

  const pricing = (quote.pricingSnapshot as Record<string, unknown>) ?? {};
  const nights = Math.ceil(
    (quote.checkout.getTime() - quote.checkin.getTime()) / (1000 * 60 * 60 * 24)
  );

  // Create or find guest
  let guestId: string | null = null;
  if (quote.guestEmail) {
    const existingGuest = await prisma.guest.findFirst({
      where: { email: quote.guestEmail },
    });
    if (existingGuest) {
      guestId = existingGuest.id;
    } else {
      const newGuest = await prisma.guest.create({
        data: {
          name: quote.guestName,
          email: quote.guestEmail,
        },
      });
      guestId = newGuest.id;
    }
  } else {
    const newGuest = await prisma.guest.create({
      data: { name: quote.guestName },
    });
    guestId = newGuest.id;
  }

  // Get company tax rates
  const company = await prisma.company.findUnique({
    where: { id: user.companyId },
  });

  const accommodationBase = (pricing.accommodationBase as number) ?? 0;
  const salesTaxRate = company?.salesTaxPct ?? 0;
  const touristTaxRate = company?.touristTaxPct ?? 0;
  const salesTax = Math.round(accommodationBase * (salesTaxRate / 100));
  const touristTax = Math.round(accommodationBase * (touristTaxRate / 100));
  const accommodationTotal = accommodationBase + salesTax + touristTax;
  const servicesTotal = (pricing.servicesTotal as number) ?? 0;
  const reservationTotal = accommodationTotal + servicesTotal;

  const reservation = await prisma.reservation.create({
    data: {
      propertyId: quote.propertyId,
      guestId,
      integratorId: quote.integratorId,
      createdByUserId: user.id,
      checkin: quote.checkin,
      checkout: quote.checkout,
      nights,
      type: "GUEST",
      status: "ACTIVE",
      accommodationBase,
      accommodationTotal,
      salesTaxOnAccommodation: salesTax,
      touristTaxOnAccommodation: touristTax,
      reservationTotal,
      salesTaxRate,
      touristTaxRate,
      dailyRates: pricing.dailyRates ?? undefined,
      origin: "quote",
    },
  });

  // Create default services on the reservation
  const services = (pricing.services as Array<{
    title: string;
    amount: number;
    chargeType: string;
    isTaxable: boolean;
  }>) ?? [];

  if (services.length > 0) {
    await prisma.reservationService.createMany({
      data: services.map((s) => ({
        reservationId: reservation.id,
        title: s.title,
        category: "service",
        amount: s.amount,
        finalAmount: s.amount,
        chargeType: s.chargeType,
        isTaxable: s.isTaxable,
        isDefaultForBooking: true,
      })),
    });
  }

  // Mark quote as converted
  await prisma.quote.update({
    where: { id },
    data: { status: "converted" },
  });

  return NextResponse.json(reservation, { status: 201 });
}
