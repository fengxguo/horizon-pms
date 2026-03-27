import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const definitions = await prisma.serviceDefinition.findMany({
    where: { companyId: user.companyId },
    orderBy: { titleEn: "asc" },
  });

  return NextResponse.json(definitions);
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "ADMIN" && user.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const {
    titleEn,
    titleEs,
    titlePt,
    category,
    group,
    defaultAmount,
    variableAmount,
    chargeType,
    isTaxable,
    isDefaultForBooking,
    commissionNormalPct,
    commissionOwnerPct,
    generatesWorkOrder,
  } = body;

  if (!titleEn || !category) {
    return NextResponse.json(
      { error: "titleEn and category are required" },
      { status: 400 }
    );
  }

  const definition = await prisma.serviceDefinition.create({
    data: {
      companyId: user.companyId,
      titleEn,
      titleEs: titleEs || null,
      titlePt: titlePt || null,
      category,
      group: group || "general_services",
      defaultAmount: defaultAmount ?? 0,
      variableAmount: variableAmount ?? false,
      chargeType: chargeType || "flat_per_stay",
      isTaxable: isTaxable ?? false,
      isDefaultForBooking: isDefaultForBooking ?? false,
      commissionNormalPct: commissionNormalPct ?? null,
      commissionOwnerPct: commissionOwnerPct ?? null,
      generatesWorkOrder: generatesWorkOrder ?? false,
    },
  });

  return NextResponse.json(definition, { status: 201 });
}
