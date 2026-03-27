import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  if (!token) {
    return NextResponse.json(
      { error: "Token is required" },
      { status: 400 }
    );
  }

  const statement = await prisma.ownerStatement.findUnique({
    where: { externalShareToken: token },
    include: {
      lineItems: { orderBy: { date: "asc" } },
      property: {
        select: {
          id: true,
          code: true,
          titleEn: true,
          address: true,
          city: true,
          state: true,
          owner: { select: { name: true } },
        },
      },
    },
  });

  if (!statement) {
    return NextResponse.json(
      { error: "Statement not found or link has expired" },
      { status: 404 }
    );
  }

  // Compute running balances
  let runningBalance = statement.previousBalance;
  const itemsWithBalance = statement.lineItems.map((item) => {
    runningBalance = runningBalance + item.credit - item.debit;
    return {
      date: item.date,
      category: item.category,
      description: item.description,
      credit: item.credit,
      debit: item.debit,
      runningBalance,
    };
  });

  return NextResponse.json({
    property: {
      code: statement.property.code,
      titleEn: statement.property.titleEn,
      address: statement.property.address,
      city: statement.property.city,
      state: statement.property.state,
      ownerName: statement.property.owner?.name ?? null,
    },
    statement: {
      month: statement.month,
      status: statement.status,
      previousBalance: statement.previousBalance,
      currentBalance: statement.currentBalance,
      totalBalance: statement.totalBalance,
      availableWithdrawal: statement.availableWithdrawal,
    },
    lineItems: itemsWithBalance,
  });
}
