import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const status = searchParams.get("status");

  const where: Record<string, unknown> = {
    createdByUser: { companyId: user.companyId },
  };
  if (status) {
    where.status = status;
  }

  const quotes = await prisma.quote.findMany({
    where,
    include: {
      integrator: { select: { id: true, name: true, color: true } },
      createdByUser: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  // Enrich with property info if propertyId is set
  const propertyIds = quotes
    .map((q: { propertyId: string | null }) => q.propertyId)
    .filter(Boolean) as string[];
  const properties = propertyIds.length
    ? await prisma.property.findMany({
        where: { id: { in: propertyIds } },
        select: { id: true, titleEn: true, code: true },
      })
    : [];
  const propertyMap = Object.fromEntries(
    properties.map((p: { id: string; titleEn: string; code: string }) => [p.id, p])
  );

  const enriched = quotes.map((q: typeof quotes[number]) => ({
    ...q,
    property: q.propertyId ? propertyMap[q.propertyId] ?? null : null,
  }));

  return NextResponse.json(enriched);
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "ADMIN" && user.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const {
    guestName,
    guestEmail,
    propertyId,
    integratorId,
    checkin,
    checkout,
    contractType,
  } = body;

  if (!guestName || !checkin || !checkout) {
    return NextResponse.json(
      { error: "guestName, checkin, and checkout are required" },
      { status: 400 }
    );
  }

  const checkinDate = new Date(checkin);
  const checkoutDate = new Date(checkout);

  if (checkoutDate <= checkinDate) {
    return NextResponse.json(
      { error: "checkout must be after checkin" },
      { status: 400 }
    );
  }

  // Build pricing snapshot
  let pricingSnapshot: Record<string, unknown> = {};

  if (propertyId) {
    const nights = Math.ceil(
      (checkoutDate.getTime() - checkinDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    // Get nightly rates that overlap with the stay
    const rates = await prisma.nightlyRateRange.findMany({
      where: {
        propertyId,
        startDate: { lte: checkoutDate },
        endDate: { gte: checkinDate },
      },
      orderBy: { startDate: "asc" },
    });

    // Calculate nightly breakdown
    const dailyRates: { date: string; rate: number }[] = [];
    let accommodationBase = 0;

    for (let i = 0; i < nights; i++) {
      const day = new Date(checkinDate);
      day.setDate(day.getDate() + i);
      const dayStr = day.toISOString().split("T")[0];

      // Find matching rate
      const matchingRate = rates.find(
        (r: { startDate: Date; endDate: Date }) => day >= r.startDate && day <= r.endDate
      );
      const nightRate = matchingRate?.rate ?? 0;
      dailyRates.push({ date: dayStr, rate: nightRate });
      accommodationBase += nightRate;
    }

    // Get company tax rates
    const company = await prisma.company.findUnique({
      where: { id: user.companyId },
    });

    const salesTaxPct = company?.salesTaxPct ?? 0;
    const touristTaxPct = company?.touristTaxPct ?? 0;

    const salesTax = Math.round(accommodationBase * (salesTaxPct / 100));
    const touristTax = Math.round(accommodationBase * (touristTaxPct / 100));
    const total = accommodationBase + salesTax + touristTax;

    // Get default services for property
    const defaultServices = await prisma.propertyService.findMany({
      where: { propertyId, isDefaultForBooking: true },
    });

    const servicesTotal = defaultServices.reduce(
      (sum: number, s: { amount: number }) => sum + s.amount,
      0
    );

    pricingSnapshot = {
      nights,
      dailyRates,
      accommodationBase,
      salesTaxPct,
      touristTaxPct,
      salesTax,
      touristTax,
      accommodationTotal: accommodationBase + salesTax + touristTax,
      services: defaultServices.map((s: { titleEn: string; amount: number; chargeType: string; isTaxable: boolean }) => ({
        title: s.titleEn,
        amount: s.amount,
        chargeType: s.chargeType,
        isTaxable: s.isTaxable,
      })),
      servicesTotal,
      grandTotal: total + servicesTotal,
    };
  }

  const quote = await prisma.quote.create({
    data: {
      guestName,
      guestEmail: guestEmail || null,
      propertyId: propertyId || null,
      integratorId: integratorId || null,
      checkin: checkinDate,
      checkout: checkoutDate,
      contractType: contractType || null,
      pricingSnapshot: pricingSnapshot as unknown as Record<string, number | string>,
      status: "draft",
      createdByUserId: user.id,
    },
    include: {
      integrator: { select: { id: true, name: true, color: true } },
    },
  });

  return NextResponse.json(quote, { status: 201 });
}
