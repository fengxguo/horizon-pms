import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const resorts = await prisma.resort.findMany({
    where: { companyId: user.companyId },
    orderBy: { name: "asc" },
    include: {
      _count: { select: { properties: true } },
    },
  });

  return NextResponse.json(resorts);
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
  const { name, address, city, state } = body;

  if (!name) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  const resort = await prisma.resort.create({
    data: {
      name,
      address: address || null,
      city: city || null,
      state: state || null,
      companyId: user.companyId,
    },
  });

  return NextResponse.json(resort, { status: 201 });
}
