import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Only administrators can re-open statements" },
      { status: 403 }
    );
  }

  const body = await request.json();
  const { propertyId, month } = body;

  if (!propertyId || !month) {
    return NextResponse.json(
      { error: "propertyId and month are required" },
      { status: 400 }
    );
  }

  if (!/^\d{4}-\d{2}$/.test(month)) {
    return NextResponse.json(
      { error: "month must be in YYYY-MM format" },
      { status: 400 }
    );
  }

  const statement = await prisma.ownerStatement.findUnique({
    where: { propertyId_month: { propertyId, month } },
  });

  if (!statement) {
    return NextResponse.json(
      { error: "Statement not found" },
      { status: 404 }
    );
  }

  if (statement.status === "open") {
    return NextResponse.json(
      { error: "Statement is already open" },
      { status: 400 }
    );
  }

  const updated = await prisma.ownerStatement.update({
    where: { id: statement.id },
    data: {
      status: "open",
      closedAt: null,
      closedByUserId: null,
    },
    include: {
      lineItems: { orderBy: { date: "asc" } },
      closedByUser: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json(updated);
}
