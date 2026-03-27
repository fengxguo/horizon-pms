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
      { error: "propertyId and month (YYYY-MM) query parameters are required" },
      { status: 400 }
    );
  }

  // Validate month format
  if (!/^\d{4}-\d{2}$/.test(month)) {
    return NextResponse.json(
      { error: "month must be in YYYY-MM format" },
      { status: 400 }
    );
  }

  // Verify property access
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    include: { owner: { select: { id: true, name: true, email: true } } },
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

  // Find or create statement for this property/month
  let statement = await prisma.ownerStatement.findUnique({
    where: { propertyId_month: { propertyId, month } },
    include: {
      lineItems: { orderBy: { date: "asc" } },
      closedByUser: { select: { id: true, name: true } },
    },
  });

  if (!statement) {
    // Calculate previous balance from last month's statement
    const [year, mon] = month.split("-").map(Number);
    const prevDate = new Date(year, mon - 2, 1);
    const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;

    const prevStatement = await prisma.ownerStatement.findUnique({
      where: { propertyId_month: { propertyId, month: prevMonth } },
    });

    const previousBalance = prevStatement?.totalBalance ?? 0;

    statement = await prisma.ownerStatement.create({
      data: {
        propertyId,
        month,
        previousBalance,
        currentBalance: 0,
        totalBalance: previousBalance,
        availableWithdrawal: Math.max(0, previousBalance),
      },
      include: {
        lineItems: { orderBy: { date: "asc" } },
        closedByUser: { select: { id: true, name: true } },
      },
    });
  }

  // Compute running balances for line items display
  let runningBalance = statement.previousBalance;
  const itemsWithBalance = statement.lineItems.map((item) => {
    runningBalance = runningBalance + item.credit - item.debit;
    return { ...item, runningBalance };
  });

  return NextResponse.json({
    statement: {
      ...statement,
      lineItems: itemsWithBalance,
    },
    property: {
      id: property.id,
      code: property.code,
      titleEn: property.titleEn,
      owner: property.owner,
    },
  });
}
