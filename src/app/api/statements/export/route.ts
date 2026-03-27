import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const propertyId = searchParams.get("propertyId");
  const month = searchParams.get("month");

  if (!propertyId || !month) {
    return NextResponse.json(
      { error: "propertyId and month query parameters are required" },
      { status: 400 }
    );
  }

  if (!/^\d{4}-\d{2}$/.test(month)) {
    return NextResponse.json(
      { error: "month must be in YYYY-MM format" },
      { status: 400 }
    );
  }

  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      resort: { select: { name: true } },
    },
  });

  if (!property) {
    return NextResponse.json(
      { error: "Property not found" },
      { status: 404 }
    );
  }

  if (user.role === "HOMEOWNER" && property.ownerId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const statement = await prisma.ownerStatement.findUnique({
    where: { propertyId_month: { propertyId, month } },
    include: {
      lineItems: { orderBy: { date: "asc" } },
      closedByUser: { select: { id: true, name: true } },
    },
  });

  if (!statement) {
    return NextResponse.json(
      { error: "Statement not found for this property/month" },
      { status: 404 }
    );
  }

  // Compute running balances
  let runningBalance = statement.previousBalance;
  const itemsWithBalance = statement.lineItems.map((item) => {
    runningBalance = runningBalance + item.credit - item.debit;
    return { ...item, runningBalance };
  });

  return NextResponse.json({
    property: {
      id: property.id,
      code: property.code,
      titleEn: property.titleEn,
      address: property.address,
      city: property.city,
      state: property.state,
      resort: property.resort?.name ?? null,
      owner: property.owner,
    },
    statement: {
      id: statement.id,
      month: statement.month,
      status: statement.status,
      previousBalance: statement.previousBalance,
      currentBalance: statement.currentBalance,
      totalBalance: statement.totalBalance,
      minimumBalance: statement.minimumBalance,
      availableWithdrawal: statement.availableWithdrawal,
      closedAt: statement.closedAt,
      closedByUser: statement.closedByUser,
    },
    lineItems: itemsWithBalance,
    exportedAt: new Date().toISOString(),
    exportedBy: { id: user.id, name: user.name },
  });
}
