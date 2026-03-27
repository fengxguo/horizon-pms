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
  const { statementId, date, category, description, credit, debit } = body;

  if (!statementId || !date || !category || !description) {
    return NextResponse.json(
      { error: "statementId, date, category, and description are required" },
      { status: 400 }
    );
  }

  if (
    (credit === undefined || credit === null || credit === 0) &&
    (debit === undefined || debit === null || debit === 0)
  ) {
    return NextResponse.json(
      { error: "Either credit or debit amount must be provided" },
      { status: 400 }
    );
  }

  // Verify statement exists and is open
  const statement = await prisma.ownerStatement.findUnique({
    where: { id: statementId },
  });

  if (!statement) {
    return NextResponse.json(
      { error: "Statement not found" },
      { status: 404 }
    );
  }

  if (statement.status === "closed") {
    return NextResponse.json(
      { error: "Cannot add items to a closed statement" },
      { status: 400 }
    );
  }

  const creditAmount = Math.max(0, Math.round(credit || 0));
  const debitAmount = Math.max(0, Math.round(debit || 0));

  const lineItem = await prisma.statementLineItem.create({
    data: {
      statementId,
      date: new Date(date),
      category,
      description,
      credit: creditAmount,
      debit: debitAmount,
      sourceType: "manual",
    },
  });

  // Recalculate statement balances
  const allItems = await prisma.statementLineItem.findMany({
    where: { statementId },
  });

  const totalCredits = allItems.reduce((sum, item) => sum + item.credit, 0);
  const totalDebits = allItems.reduce((sum, item) => sum + item.debit, 0);
  const currentBalance = totalCredits - totalDebits;
  const totalBalance = statement.previousBalance + currentBalance;
  const availableWithdrawal = Math.max(0, totalBalance - statement.minimumBalance);

  await prisma.ownerStatement.update({
    where: { id: statementId },
    data: { currentBalance, totalBalance, availableWithdrawal },
  });

  return NextResponse.json(lineItem, { status: 201 });
}
