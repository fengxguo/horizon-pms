import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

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

  const existing = await prisma.serviceDefinition.findUnique({ where: { id } });
  if (!existing || existing.companyId !== user.companyId) {
    return NextResponse.json(
      { error: "Service definition not found" },
      { status: 404 }
    );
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

  const data: Record<string, unknown> = {};
  if (titleEn !== undefined) data.titleEn = titleEn;
  if (titleEs !== undefined) data.titleEs = titleEs;
  if (titlePt !== undefined) data.titlePt = titlePt;
  if (category !== undefined) data.category = category;
  if (group !== undefined) data.group = group;
  if (defaultAmount !== undefined) data.defaultAmount = defaultAmount;
  if (variableAmount !== undefined) data.variableAmount = variableAmount;
  if (chargeType !== undefined) data.chargeType = chargeType;
  if (isTaxable !== undefined) data.isTaxable = isTaxable;
  if (isDefaultForBooking !== undefined) data.isDefaultForBooking = isDefaultForBooking;
  if (commissionNormalPct !== undefined) data.commissionNormalPct = commissionNormalPct;
  if (commissionOwnerPct !== undefined) data.commissionOwnerPct = commissionOwnerPct;
  if (generatesWorkOrder !== undefined) data.generatesWorkOrder = generatesWorkOrder;

  const updated = await prisma.serviceDefinition.update({ where: { id }, data });
  return NextResponse.json(updated);
}
