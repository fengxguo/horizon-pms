import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function DELETE(
  _request: NextRequest,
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

  const lineItem = await prisma.statementLineItem.findUnique({
    where: { id },
    include: { statement: true },
  });

  if (!lineItem) {
    return NextResponse.json(
      { error: "Line item not found" },
      { status: 404 }
    );
  }

  if (lineItem.statement.status === "closed") {
    return NextResponse.json(
      { error: "Cannot remove items from a closed statement" },
      { status: 400 }
    );
  }

  // Only allow deleting manual entries
  if (lineItem.sourceType !== "manual") {
    return NextResponse.json(
      { error: "Only manual line items can be deleted" },
      { status: 400 }
    );
  }

  await prisma.statementLineItem.delete({
    where: { id },
  });

  // Recalculate statement balances
  const statementId = lineItem.statementId;
  const statement = await prisma.ownerStatement.findUnique({
    where: { id: statementId },
  });

  if (statement) {
    const remainingItems = await prisma.statementLineItem.findMany({
      where: { statementId },
    });

    const totalCredits = remainingItems.reduce((sum, item) => sum + item.credit, 0);
    const totalDebits = remainingItems.reduce((sum, item) => sum + item.debit, 0);
    const currentBalance = totalCredits - totalDebits;
    const totalBalance = statement.previousBalance + currentBalance;
    const availableWithdrawal = Math.max(0, totalBalance - statement.minimumBalance);

    await prisma.ownerStatement.update({
      where: { id: statementId },
      data: { currentBalance, totalBalance, availableWithdrawal },
    });
  }

  return NextResponse.json({ success: true });
}
