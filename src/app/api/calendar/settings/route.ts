import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [properties, integrators, company] = await Promise.all([
    prisma.property.findMany({
      where: {
        resort: { companyId: user.companyId },
        status: "ACTIVE",
      },
      select: {
        id: true,
        code: true,
        titleEn: true,
        resortId: true,
        resort: { select: { name: true } },
      },
      orderBy: { code: "asc" },
    }),
    prisma.integrator.findMany({
      where: { companyId: user.companyId },
      select: {
        id: true,
        name: true,
        color: true,
        type: true,
        isHomeownerStay: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.company.findUnique({
      where: { id: user.companyId },
      select: {
        timezone: true,
        defaultCurrency: true,
        salesTaxPct: true,
        touristTaxPct: true,
      },
    }),
  ]);

  return NextResponse.json({
    success: true,
    data: {
      properties,
      integrators,
      settings: {
        timezone: company?.timezone ?? "America/New_York",
        currency: company?.defaultCurrency ?? "USD",
        salesTaxPct: company?.salesTaxPct ?? 0,
        touristTaxPct: company?.touristTaxPct ?? 0,
      },
    },
  });
}
