import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const reservationId = searchParams.get("reservationId");

  if (!reservationId) {
    return NextResponse.json(
      { error: "reservationId query parameter is required" },
      { status: 400 }
    );
  }

  // Verify the reservation belongs to the user's company
  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
    include: { property: true },
  });

  if (!reservation) {
    return NextResponse.json(
      { error: "Reservation not found" },
      { status: 404 }
    );
  }

  // Homeowners can only see payments for their own properties
  if (
    user.role === "HOMEOWNER" &&
    reservation.property.ownerId !== user.id
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const payments = await prisma.payment.findMany({
    where: { reservationId },
    orderBy: { createdAt: "desc" },
  });

  // Compute summary
  const totalPaid = payments
    .filter((p) => p.type === "payment" && p.status === "completed")
    .reduce((sum, p) => sum + p.amount, 0);

  const totalRefunded = payments
    .filter((p) => p.type === "refund" && p.status === "completed")
    .reduce((sum, p) => sum + p.amount, 0);

  const totalDue = reservation.reservationTotal;
  const balance = totalDue - totalPaid + totalRefunded;

  return NextResponse.json({
    payments,
    summary: {
      totalDue,
      totalPaid,
      totalRefunded,
      balance,
    },
  });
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
    reservationId,
    amount,
    method,
    type = "payment",
    whoPays = "guest",
    description,
    isDownPayment = false,
  } = body;

  if (!reservationId || !amount || !method) {
    return NextResponse.json(
      { error: "reservationId, amount, and method are required" },
      { status: 400 }
    );
  }

  const validMethods = [
    "credit_card",
    "bank_transfer",
    "check",
    "cash",
    "ota_collected",
    "adjustment",
    "other",
  ];
  if (!validMethods.includes(method)) {
    return NextResponse.json(
      { error: `method must be one of: ${validMethods.join(", ")}` },
      { status: 400 }
    );
  }

  const validTypes = ["payment", "refund"];
  if (!validTypes.includes(type)) {
    return NextResponse.json(
      { error: `type must be one of: ${validTypes.join(", ")}` },
      { status: 400 }
    );
  }

  const validWhoPays = ["guest", "owner", "company"];
  if (!validWhoPays.includes(whoPays)) {
    return NextResponse.json(
      { error: `whoPays must be one of: ${validWhoPays.join(", ")}` },
      { status: 400 }
    );
  }

  if (typeof amount !== "number" || amount <= 0) {
    return NextResponse.json(
      { error: "amount must be a positive integer (in cents)" },
      { status: 400 }
    );
  }

  // Verify reservation exists
  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
  });

  if (!reservation) {
    return NextResponse.json(
      { error: "Reservation not found" },
      { status: 404 }
    );
  }

  const payment = await prisma.payment.create({
    data: {
      reservationId,
      propertyId: reservation.propertyId,
      amount,
      method,
      type,
      whoPays,
      description: description || null,
      isDownPayment,
      status: "completed",
    },
  });

  // Update reservation payment status
  const allPayments = await prisma.payment.findMany({
    where: { reservationId, status: "completed" },
  });

  const paid = allPayments
    .filter((p) => p.type === "payment")
    .reduce((sum, p) => sum + p.amount, 0);
  const refunded = allPayments
    .filter((p) => p.type === "refund")
    .reduce((sum, p) => sum + p.amount, 0);
  const net = paid - refunded;

  let paymentStatus = "pending";
  if (net >= reservation.reservationTotal) {
    paymentStatus = "paid";
  } else if (net > 0) {
    paymentStatus = "partial";
  }

  await prisma.reservation.update({
    where: { id: reservationId },
    data: { paymentStatus },
  });

  return NextResponse.json(payment, { status: 201 });
}
