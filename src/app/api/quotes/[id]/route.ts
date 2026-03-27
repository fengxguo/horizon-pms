import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const quote = await prisma.quote.findUnique({
    where: { id },
    include: {
      integrator: { select: { id: true, name: true, color: true } },
      createdByUser: { select: { id: true, name: true } },
    },
  });

  if (!quote) {
    return NextResponse.json({ error: "Quote not found" }, { status: 404 });
  }

  // Enrich with property
  let property = null;
  if (quote.propertyId) {
    property = await prisma.property.findUnique({
      where: { id: quote.propertyId },
      select: { id: true, titleEn: true, code: true },
    });
  }

  return NextResponse.json({ ...quote, property });
}

export async function PUT(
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
  const body = await request.json();

  const existing = await prisma.quote.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Quote not found" }, { status: 404 });
  }

  const {
    guestName,
    guestEmail,
    propertyId,
    integratorId,
    checkin,
    checkout,
    contractType,
    status,
    pricingSnapshot,
  } = body;

  const data: Record<string, unknown> = {};
  if (guestName !== undefined) data.guestName = guestName;
  if (guestEmail !== undefined) data.guestEmail = guestEmail;
  if (propertyId !== undefined) data.propertyId = propertyId;
  if (integratorId !== undefined) data.integratorId = integratorId;
  if (checkin !== undefined) data.checkin = new Date(checkin);
  if (checkout !== undefined) data.checkout = new Date(checkout);
  if (contractType !== undefined) data.contractType = contractType;
  if (status !== undefined) data.status = status;
  if (pricingSnapshot !== undefined) data.pricingSnapshot = pricingSnapshot;

  const updated = await prisma.quote.update({
    where: { id },
    data,
    include: {
      integrator: { select: { id: true, name: true, color: true } },
    },
  });

  return NextResponse.json(updated);
}
