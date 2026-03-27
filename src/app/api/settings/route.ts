import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const company = await prisma.company.findUnique({
    where: { id: user.companyId },
  });

  if (!company) {
    return NextResponse.json({ error: "Company not found" }, { status: 404 });
  }

  return NextResponse.json(company);
}

export async function PUT(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const { name, logoUrl, timezone, defaultCurrency, salesTaxPct, touristTaxPct } = body;

  const data: Record<string, unknown> = {};
  if (name !== undefined) data.name = name;
  if (logoUrl !== undefined) data.logoUrl = logoUrl;
  if (timezone !== undefined) data.timezone = timezone;
  if (defaultCurrency !== undefined) data.defaultCurrency = defaultCurrency;
  if (salesTaxPct !== undefined) data.salesTaxPct = salesTaxPct;
  if (touristTaxPct !== undefined) data.touristTaxPct = touristTaxPct;

  const updated = await prisma.company.update({
    where: { id: user.companyId },
    data,
  });

  return NextResponse.json(updated);
}
