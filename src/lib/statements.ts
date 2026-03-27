import prisma from "@/lib/db";
import { startOfMonth, endOfMonth, parseISO } from "date-fns";

/**
 * Statement generation engine.
 * Creates or updates an OwnerStatement for a given property and month,
 * then populates line items from reservations whose checkout falls within that month.
 *
 * All monetary amounts are in cents (integers).
 */

export interface StatementResult {
  id: string;
  propertyId: string;
  month: string;
  status: string;
  previousBalance: number;
  currentBalance: number;
  totalBalance: number;
  lineItems: {
    id: string;
    date: Date;
    category: string;
    description: string;
    credit: number;
    debit: number;
    runningBalance: number;
  }[];
}

/**
 * Generate (or regenerate) a monthly owner statement for a property.
 *
 * @param propertyId - The property ID
 * @param month - Month string in "YYYY-MM" format (e.g. "2026-03")
 * @returns The generated statement with all line items
 */
export async function generateStatement(
  propertyId: string,
  month: string
): Promise<StatementResult> {
  const monthStart = startOfMonth(parseISO(`${month}-01`));
  const monthEnd = endOfMonth(monthStart);

  // Find or create the statement record
  let statement = await prisma.ownerStatement.upsert({
    where: {
      propertyId_month: { propertyId, month },
    },
    create: {
      propertyId,
      month,
      status: "open",
      previousBalance: 0,
      currentBalance: 0,
      totalBalance: 0,
    },
    update: {},
  });

  // Prevent regeneration of closed statements
  if (statement.status === "closed") {
    const lineItems = await prisma.statementLineItem.findMany({
      where: { statementId: statement.id },
      orderBy: { date: "asc" },
    });
    return {
      id: statement.id,
      propertyId: statement.propertyId,
      month: statement.month,
      status: statement.status,
      previousBalance: statement.previousBalance,
      currentBalance: statement.currentBalance,
      totalBalance: statement.totalBalance,
      lineItems,
    };
  }

  // Look up previous month's statement to carry forward balance
  const prevMonthDate = new Date(monthStart);
  prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
  const prevMonth = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, "0")}`;

  const prevStatement = await prisma.ownerStatement.findUnique({
    where: {
      propertyId_month: { propertyId, month: prevMonth },
    },
    select: { totalBalance: true },
  });

  const previousBalance = prevStatement?.totalBalance ?? 0;

  // Clear existing line items for regeneration
  await prisma.statementLineItem.deleteMany({
    where: { statementId: statement.id },
  });

  // Fetch all reservations whose checkout falls in this month
  const reservations = await prisma.reservation.findMany({
    where: {
      propertyId,
      checkout: {
        gte: monthStart,
        lte: monthEnd,
      },
      status: { in: ["ACTIVE", "COMPLETED"] },
    },
    include: {
      guest: { select: { name: true } },
      services: true,
      payments: true,
    },
    orderBy: { checkout: "asc" },
  });

  const lineItemsData: {
    statementId: string;
    date: Date;
    category: string;
    description: string;
    credit: number;
    debit: number;
    sourceType: string;
    sourceId: string;
  }[] = [];

  for (const reservation of reservations) {
    const guestName = reservation.guest?.name ?? "Guest";
    const dateLabel = reservation.checkout;

    // 1. Accommodation revenue (credit to owner)
    if (reservation.accommodationTotal > 0) {
      lineItemsData.push({
        statementId: statement.id,
        date: dateLabel,
        category: "accommodation",
        description: `Accommodation – ${guestName} (${reservation.nights} nights)`,
        credit: reservation.accommodationTotal,
        debit: 0,
        sourceType: "reservation",
        sourceId: reservation.id,
      });
    }

    // 2. Commission (debit from owner)
    if (reservation.baseCommissionAmount > 0) {
      lineItemsData.push({
        statementId: statement.id,
        date: dateLabel,
        category: "commission",
        description: `Commission – ${guestName} (${reservation.commissionOwnerPct}%)`,
        credit: 0,
        debit: reservation.baseCommissionAmount,
        sourceType: "reservation",
        sourceId: reservation.id,
      });
    }

    // 3. Taxes on accommodation (debit — owner portion remitted)
    const totalAccomTax =
      reservation.salesTaxOnAccommodation +
      reservation.touristTaxOnAccommodation;
    if (totalAccomTax > 0) {
      lineItemsData.push({
        statementId: statement.id,
        date: dateLabel,
        category: "tax",
        description: `Taxes – ${guestName}`,
        credit: 0,
        debit: totalAccomTax,
        sourceType: "reservation",
        sourceId: reservation.id,
      });
    }

    // 4. Services
    for (const svc of reservation.services) {
      if (svc.finalAmount === 0 && svc.salesTax === 0 && svc.touristTax === 0) {
        continue;
      }
      const svcTotal = svc.finalAmount + svc.salesTax + svc.touristTax;
      lineItemsData.push({
        statementId: statement.id,
        date: dateLabel,
        category: "service",
        description: `${svc.title} – ${guestName}`,
        credit: svcTotal,
        debit: 0,
        sourceType: "reservation_service",
        sourceId: svc.id,
      });

      // Service vendor cost is a debit
      if (svc.cost > 0) {
        lineItemsData.push({
          statementId: statement.id,
          date: dateLabel,
          category: "service_cost",
          description: `${svc.title} cost – ${guestName}`,
          credit: 0,
          debit: svc.cost,
          sourceType: "reservation_service",
          sourceId: svc.id,
        });
      }
    }

    // 5. Payments received
    for (const payment of reservation.payments) {
      if (payment.status !== "completed") continue;
      lineItemsData.push({
        statementId: statement.id,
        date: payment.createdAt,
        category: "payment",
        description: `Payment – ${guestName} (${payment.method})`,
        credit: payment.type === "refund" ? 0 : payment.amount,
        debit: payment.type === "refund" ? payment.amount : 0,
        sourceType: "payment",
        sourceId: payment.id,
      });
    }
  }

  // Sort by date, then calculate running balance
  lineItemsData.sort(
    (a, b) => a.date.getTime() - b.date.getTime()
  );

  let runningBalance = previousBalance;
  const lineItemsToCreate = lineItemsData.map((item) => {
    runningBalance += item.credit - item.debit;
    return {
      ...item,
      runningBalance,
    };
  });

  // Batch create all line items
  if (lineItemsToCreate.length > 0) {
    await prisma.statementLineItem.createMany({
      data: lineItemsToCreate,
    });
  }

  const currentBalance = runningBalance - previousBalance;
  const totalBalance = runningBalance;

  // Update statement balances
  statement = await prisma.ownerStatement.update({
    where: { id: statement.id },
    data: {
      previousBalance,
      currentBalance,
      totalBalance,
    },
  });

  // Fetch the created line items to return
  const createdLineItems = await prisma.statementLineItem.findMany({
    where: { statementId: statement.id },
    orderBy: { date: "asc" },
  });

  return {
    id: statement.id,
    propertyId: statement.propertyId,
    month: statement.month,
    status: statement.status,
    previousBalance,
    currentBalance,
    totalBalance,
    lineItems: createdLineItems,
  };
}
