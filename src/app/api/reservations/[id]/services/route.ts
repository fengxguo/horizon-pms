import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();

  const reservation = await prisma.reservation.findUnique({
    where: { id },
    select: {
      id: true,
      nights: true,
      accommodationTotal: true,
      salesTaxRate: true,
      touristTaxRate: true,
    },
  });

  if (!reservation) {
    return NextResponse.json({ error: "Reservation not found" }, { status: 404 });
  }

  const {
    title,
    category = "general",
    amount = 0,
    cost = 0,
    chargeType = "flat_per_stay",
    isTaxable = false,
  } = body;

  if (!title) {
    return NextResponse.json({ error: "title is required" }, { status: 400 });
  }

  // Calculate final amount based on charge type
  let finalAmount: number;
  switch (chargeType) {
    case "per_night":
      finalAmount = amount * reservation.nights;
      break;
    case "percentage":
      finalAmount = Math.round((reservation.accommodationTotal * amount) / 10000);
      break;
    default:
      finalAmount = amount;
  }

  // Calculate taxes if applicable
  let salesTax = 0;
  let touristTax = 0;
  if (isTaxable) {
    salesTax = Math.round((finalAmount * reservation.salesTaxRate) / 100);
    touristTax = Math.round((finalAmount * reservation.touristTaxRate) / 100);
  }

  const service = await prisma.reservationService.create({
    data: {
      reservationId: id,
      title,
      category,
      amount,
      cost,
      finalAmount,
      salesTax,
      touristTax,
      chargeType,
      isTaxable,
    },
  });

  // Update reservation totals
  const allServices = await prisma.reservationService.findMany({
    where: { reservationId: id, status: "active" },
  });

  const servicesTotalSum = allServices.reduce(
    (sum: number, s: { finalAmount: number; salesTax: number; touristTax: number }) =>
      sum + s.finalAmount + s.salesTax + s.touristTax,
    0
  );

  await prisma.reservation.update({
    where: { id },
    data: {
      reservationTotal:
        reservation.accommodationTotal +
        Math.round((reservation.accommodationTotal * reservation.salesTaxRate) / 100) +
        Math.round((reservation.accommodationTotal * reservation.touristTaxRate) / 100) +
        servicesTotalSum,
    },
  });

  return NextResponse.json(
    { success: true, data: service },
    { status: 201 }
  );
}
