import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; sid: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, sid } = await params;
  const body = await request.json();

  const service = await prisma.reservationService.findFirst({
    where: { id: sid, reservationId: id },
  });

  if (!service) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  const reservation = await prisma.reservation.findUnique({
    where: { id },
    select: {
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
    title = service.title,
    category = service.category,
    amount = service.amount,
    cost = service.cost,
    chargeType = service.chargeType,
    isTaxable = service.isTaxable,
    status: serviceStatus = service.status,
  } = body;

  // Recalculate final amount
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

  let salesTax = 0;
  let touristTax = 0;
  if (isTaxable) {
    salesTax = Math.round((finalAmount * reservation.salesTaxRate) / 100);
    touristTax = Math.round((finalAmount * reservation.touristTaxRate) / 100);
  }

  const updated = await prisma.reservationService.update({
    where: { id: sid },
    data: {
      title,
      category,
      amount,
      cost,
      finalAmount,
      salesTax,
      touristTax,
      chargeType,
      isTaxable,
      status: serviceStatus,
    },
  });

  return NextResponse.json({ success: true, data: updated });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; sid: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, sid } = await params;

  const service = await prisma.reservationService.findFirst({
    where: { id: sid, reservationId: id },
  });

  if (!service) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  await prisma.reservationService.delete({ where: { id: sid } });

  return NextResponse.json({ success: true, message: "Service removed" });
}
