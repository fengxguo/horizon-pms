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
  const propertyId = searchParams.get("propertyId");
  const integratorId = searchParams.get("integratorId");
  const checkin = searchParams.get("checkin");
  const checkout = searchParams.get("checkout");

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

  // Get company tax rates
  const company = await prisma.company.findFirst({
    where: { id: user.companyId },
    select: { salesTaxPct: true, touristTaxPct: true },
  });

  if (!company) {
    return NextResponse.json({ error: "Company not found" }, { status: 404 });
  }

  // Get integrator commission rates
  let commissionOwnerPct = 0;
  let commissionCompanyPct = 100;
  if (integratorId) {
    const integrator = await prisma.integrator.findUnique({
      where: { id: integratorId },
    });
    if (integrator?.isHomeownerStay) {
      commissionOwnerPct = 100;
      commissionCompanyPct = 0;
    }
  }

  // Get nightly rates for the period
  const rateRanges = await prisma.nightlyRateRange.findMany({
    where: {
      propertyId,
      startDate: { lte: checkoutDate },
      endDate: { gte: checkinDate },
    },
    orderBy: { startDate: "asc" },
  });

  // Build daily rates map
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

  // Get default services for the property
  const defaultServices = await prisma.propertyService.findMany({
    where: { propertyId, isDefaultForBooking: true },
  });

  const nights = Object.keys(dailyRates).length;
  const services = defaultServices.map((svc: { titleEn: string; amount: number; isTaxable: boolean; chargeType: string }) => ({
    title: svc.titleEn,
    amount: svc.amount,
    isTaxable: svc.isTaxable,
    chargeType: svc.chargeType as "flat_per_stay" | "per_night" | "percentage",
    nights,
  }));

  const pricing = calculateReservationPricing({
    dailyRates,
    services,
    salesTaxRate: company.salesTaxPct,
    touristTaxRate: company.touristTaxPct,
    commissionOwnerPct,
    commissionCompanyPct,
    discount: 0,
  });

  return NextResponse.json({
    success: true,
    data: {
      checkin,
      checkout,
      nights,
      dailyRates,
      ...pricing,
      commissionOwnerPct,
      commissionCompanyPct,
    },
  });
}
