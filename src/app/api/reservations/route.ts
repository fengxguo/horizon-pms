import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";
import { calculateReservationPricing } from "@/lib/pricing";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get("pageSize") ?? "25")));
  const search = searchParams.get("search") ?? "";
  const status = searchParams.get("status");
  const propertyId = searchParams.get("propertyId");
  const integratorId = searchParams.get("integratorId");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const sortBy = searchParams.get("sortBy") ?? "checkin";
  const sortDir = searchParams.get("sortDir") === "asc" ? "asc" : "desc";

  // Build where clause
  const where: Record<string, unknown> = {
    property: { resort: { companyId: user.companyId } },
  };

  if (status) {
    where.status = status;
  }

  if (propertyId) {
    where.propertyId = propertyId;
  }

  if (integratorId) {
    where.integratorId = integratorId;
  }

  if (startDate && endDate) {
    where.checkin = { gte: new Date(startDate) };
    where.checkout = { lte: new Date(endDate) };
  } else if (startDate) {
    where.checkin = { gte: new Date(startDate) };
  } else if (endDate) {
    where.checkout = { lte: new Date(endDate) };
  }

  if (search) {
    where.OR = [
      { guest: { name: { contains: search, mode: "insensitive" } } },
      { guest: { email: { contains: search, mode: "insensitive" } } },
      { property: { code: { contains: search, mode: "insensitive" } } },
      { property: { titleEn: { contains: search, mode: "insensitive" } } },
      { channelReferenceCode: { contains: search, mode: "insensitive" } },
    ];
  }

  // Determine sort field
  const validSortFields: Record<string, unknown> = {
    checkin: { checkin: sortDir },
    checkout: { checkout: sortDir },
    createdAt: { createdAt: sortDir },
    nights: { nights: sortDir },
    status: { status: sortDir },
    reservationTotal: { reservationTotal: sortDir },
  };

  const orderBy = validSortFields[sortBy] ?? { checkin: "desc" };

  const [items, total] = await Promise.all([
    prisma.reservation.findMany({
      where,
      include: {
        property: {
          select: {
            id: true,
            code: true,
            titleEn: true,
            resort: { select: { name: true } },
          },
        },
        guest: { select: { id: true, name: true, email: true } },
        integrator: { select: { id: true, name: true, color: true } },
      },
      orderBy: orderBy as Record<string, string>,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.reservation.count({ where }),
  ]);

  return NextResponse.json({
    success: true,
    data: {
      items: items.map((r: typeof items[number]) => ({
        id: r.id,
        createdAt: r.createdAt.toISOString(),
        checkin: r.checkin.toISOString().split("T")[0],
        checkout: r.checkout.toISOString().split("T")[0],
        nights: r.nights,
        status: r.status,
        type: r.type,
        paymentStatus: r.paymentStatus,
        guestName: r.guest?.name ?? "N/A",
        guestEmail: r.guest?.email ?? null,
        propertyCode: r.property.code,
        propertyTitle: r.property.titleEn,
        resortName: r.property.resort?.name ?? null,
        integratorName: r.integrator?.name ?? null,
        integratorColor: r.integrator?.color ?? "#6B7280",
        channelReferenceCode: r.channelReferenceCode,
        accommodationBase: r.accommodationBase,
        reservationTotal: r.reservationTotal,
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    },
  });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const {
    propertyId,
    guestId,
    integratorId,
    checkin,
    checkout,
    type = "GUEST",
    discount = 0,
    internalNotes,
    doorCode,
    channelReferenceCode,
    services: serviceInputs = [],
  } = body;

  if (!propertyId || !checkin || !checkout) {
    return NextResponse.json(
      { error: "propertyId, checkin, and checkout are required" },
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

  const nights = Math.round(
    (checkoutDate.getTime() - checkinDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  // Check for overlapping reservations
  const overlap = await prisma.reservation.findFirst({
    where: {
      propertyId,
      status: { not: "CANCELLED" },
      checkin: { lt: checkoutDate },
      checkout: { gt: checkinDate },
    },
  });

  if (overlap) {
    return NextResponse.json(
      { error: "This property is already booked for the selected dates" },
      { status: 409 }
    );
  }

  // Get company settings
  const company = await prisma.company.findFirst({
    where: { id: user.companyId },
    select: { salesTaxPct: true, touristTaxPct: true },
  });

  if (!company) {
    return NextResponse.json({ error: "Company not found" }, { status: 404 });
  }

  // Get nightly rates
  const rateRanges = await prisma.nightlyRateRange.findMany({
    where: {
      propertyId,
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

  // Get default services if none provided
  let services = serviceInputs;
  if (services.length === 0) {
    const defaultServices = await prisma.propertyService.findMany({
      where: { propertyId, isDefaultForBooking: true },
    });
    services = defaultServices.map((svc: { titleEn: string; amount: number; vendorCost: number; isTaxable: boolean; chargeType: string; category: string }) => ({
      title: svc.titleEn,
      amount: svc.amount,
      vendorCost: svc.vendorCost,
      isTaxable: svc.isTaxable,
      chargeType: svc.chargeType,
      category: svc.category,
    }));
  }

  // Determine commission rates
  let commissionOwnerPct = 30;
  let commissionCompanyPct = 70;
  if (integratorId) {
    const integrator = await prisma.integrator.findUnique({
      where: { id: integratorId },
    });
    if (integrator?.isHomeownerStay) {
      commissionOwnerPct = 100;
      commissionCompanyPct = 0;
    }
  }

  const pricingServices = services.map((svc: { title?: string; amount?: number; isTaxable?: boolean; chargeType?: string }) => ({
    title: svc.title as string,
    amount: svc.amount as number,
    isTaxable: svc.isTaxable as boolean,
    chargeType: (svc.chargeType as "flat_per_stay" | "per_night" | "percentage") ?? "flat_per_stay",
    nights,
  }));

  const pricing = calculateReservationPricing({
    dailyRates,
    services: pricingServices,
    salesTaxRate: company.salesTaxPct,
    touristTaxRate: company.touristTaxPct,
    commissionOwnerPct,
    commissionCompanyPct,
    discount,
  });

  // Create reservation with services in a transaction
  const reservation = await prisma.$transaction(async (tx) => {
    const res = await tx.reservation.create({
      data: {
        propertyId,
        guestId: guestId || null,
        integratorId: integratorId || null,
        createdByUserId: user.id,
        checkin: checkinDate,
        checkout: checkoutDate,
        nights,
        type,
        status: "ACTIVE",
        discount,
        accommodationBase: pricing.accommodationBase,
        accommodationTotal: pricing.accommodationTotal,
        salesTaxOnAccommodation: pricing.salesTaxOnAccommodation,
        touristTaxOnAccommodation: pricing.touristTaxOnAccommodation,
        houseTotal: pricing.houseTotal,
        reservationTotal: pricing.reservationTotal,
        salesTaxRate: company.salesTaxPct,
        touristTaxRate: company.touristTaxPct,
        commissionType: "percentage",
        commissionOwnerPct,
        commissionCompanyPct,
        baseCommissionAmount: pricing.baseCommissionAmount,
        dailyRates: dailyRates as Record<string, number>,
        monthlyTotals: pricing.monthlyTotals as unknown as Record<string, number>[],
        internalNotes,
        doorCode,
        channelReferenceCode,
      },
    });

    // Create reservation services
    if (services.length > 0) {
      const serviceTotals = pricing.servicesTotals;
      await tx.reservationService.createMany({
        data: services.map((svc: { title?: string; category?: string; amount?: number; vendorCost?: number; chargeType?: string; isTaxable?: boolean }, idx: number) => ({
          reservationId: res.id,
          title: svc.title ?? "Service",
          category: svc.category ?? "general",
          amount: svc.amount ?? 0,
          cost: svc.vendorCost ?? 0,
          finalAmount: serviceTotals[idx]?.finalAmount ?? 0,
          salesTax: serviceTotals[idx]?.salesTax ?? 0,
          touristTax: serviceTotals[idx]?.touristTax ?? 0,
          chargeType: svc.chargeType ?? "flat_per_stay",
          isTaxable: svc.isTaxable ?? false,
          isDefaultForBooking: true,
        })),
      });
    }

    return res;
  });

  return NextResponse.json(
    { success: true, data: { id: reservation.id } },
    { status: 201 }
  );
}
