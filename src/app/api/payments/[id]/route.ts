import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function DELETE(
  request: NextRequest,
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

  const payment = await prisma.payment.findUnique({
    where: { id },
  });

  if (!payment) {
    return NextResponse.json(
      { error: "Payment not found" },
      { status: 404 }
    );
  }

  if (payment.status === "cancelled") {
    return NextResponse.json(
      { error: "Payment is already cancelled" },
      { status: 400 }
    );
  }

  const body = await request.json();
  const { reason } = body;

  if (!reason || typeof reason !== "string" || reason.trim().length === 0) {
    return NextResponse.json(
      { error: "A cancellation reason is required" },
      { status: 400 }
    );
  }

  const updated = await prisma.payment.update({
    where: { id },
    data: {
      status: "cancelled",
      cancelledReason: reason.trim(),
    },
  });

  // Recalculate reservation payment status if linked to a reservation
  if (payment.reservationId) {
    const reservation = await prisma.reservation.findUnique({
      where: { id: payment.reservationId },
    });

    if (reservation) {
      const allPayments = await prisma.payment.findMany({
        where: { reservationId: payment.reservationId, status: "completed" },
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
        where: { id: payment.reservationId },
        data: { paymentStatus },
      });
    }
  }

  return NextResponse.json(updated);
}

export async function PATCH(
  request: NextRequest,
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

  const payment = await prisma.payment.findUnique({
    where: { id },
  });

  if (!payment) {
    return NextResponse.json(
      { error: "Payment not found" },
      { status: 404 }
    );
  }

  const body = await request.json();
  const { status } = body;

  const validStatuses = ["completed", "pending", "failed"];
  if (!status || !validStatuses.includes(status)) {
    return NextResponse.json(
      { error: `status must be one of: ${validStatuses.join(", ")}` },
      { status: 400 }
    );
  }

  const updated = await prisma.payment.update({
    where: { id },
    data: { status },
  });

  return NextResponse.json(updated);
}
