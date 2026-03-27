import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "ADMIN" && user.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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
    include: { lineItems: true },
  });

  if (!statement) {
    return NextResponse.json(
      { error: "Statement not found" },
      { status: 404 }
    );
  }

  if (statement.status === "closed") {
    return NextResponse.json(
      { error: "Statement is already closed" },
      { status: 400 }
    );
  }

  // Recalculate balances before closing
  const totalCredits = statement.lineItems.reduce((sum, item) => sum + item.credit, 0);
  const totalDebits = statement.lineItems.reduce((sum, item) => sum + item.debit, 0);
  const currentBalance = totalCredits - totalDebits;
  const totalBalance = statement.previousBalance + currentBalance;
  const availableWithdrawal = Math.max(0, totalBalance - statement.minimumBalance);

  const updated = await prisma.ownerStatement.update({
    where: { id: statement.id },
    data: {
      status: "closed",
      currentBalance,
      totalBalance,
      availableWithdrawal,
      closedAt: new Date(),
      closedByUserId: user.id,
    },
    include: {
      lineItems: { orderBy: { date: "asc" } },
      closedByUser: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json(updated);
}
