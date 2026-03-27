import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const search = searchParams.get("search") ?? "";
  const resortId = searchParams.get("resortId");
  const status = searchParams.get("status");
  const page = parseInt(searchParams.get("page") ?? "1", 10);
  const pageSize = parseInt(searchParams.get("pageSize") ?? "50", 10);

  const where: Record<string, unknown> = {};

  // Role-based filtering: homeowner sees only own properties
  if (user.role === "HOMEOWNER") {
    where.ownerId = user.id;
  } else {
    // Admin/Manager see all properties in their company
    where.owner = { companyId: user.companyId };
  }

  if (search) {
    where.OR = [
      { code: { contains: search, mode: "insensitive" } },
      { titleEn: { contains: search, mode: "insensitive" } },
      { address: { contains: search, mode: "insensitive" } },
    ];
  }

  if (resortId) {
    where.resortId = resortId;
  }

  if (status) {
    where.status = status;
  }

  const [items, total] = await Promise.all([
    prisma.property.findMany({
      where,
      include: {
        owner: { select: { id: true, name: true, email: true } },
        resort: { select: { id: true, name: true } },
      },
      orderBy: { code: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.property.count({ where }),
  ]);

  return NextResponse.json({
    success: true,
    data: {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    },
  });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "ADMIN" && user.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      code,
      titleEn,
      titleEs,
      titlePt,
      address,
      city,
      state,
      zip,
      county,
      country,
      geoLat,
      geoLng,
      resortId,
      ownerId,
      bedroomsCount,
      bathroomsCount,
      livingAreaSqft,
      timezone,
      contractType,
      amenities,
    } = body;

    if (!code || !titleEn) {
      return NextResponse.json(
        { error: "code and titleEn are required" },
        { status: 400 }
      );
    }

    const property = await prisma.property.create({
      data: {
        code,
        titleEn,
        titleEs: titleEs ?? null,
        titlePt: titlePt ?? null,
        address: address ?? null,
        city: city ?? null,
        state: state ?? null,
        zip: zip ?? null,
        county: county ?? null,
        country: country ?? "US",
        geoLat: geoLat ?? null,
        geoLng: geoLng ?? null,
        resortId: resortId ?? null,
        ownerId: ownerId ?? null,
        bedroomsCount: bedroomsCount ?? 0,
        bathroomsCount: bathroomsCount ?? 0,
        livingAreaSqft: livingAreaSqft ?? null,
        timezone: timezone ?? "America/New_York",
        contractType: contractType ?? null,
        amenities: amenities ?? undefined,
        status: "ACTIVE",
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        resort: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ success: true, data: property }, { status: 201 });
  } catch (error) {
    console.error("Create property error:", error);
    return NextResponse.json(
      { error: "Failed to create property" },
      { status: 500 }
    );
  }
}
