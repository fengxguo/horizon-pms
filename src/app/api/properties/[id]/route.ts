import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const property = await prisma.property.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      resort: true,
      rooms: { orderBy: { isMaster: "desc" } },
      photos: { orderBy: { sortOrder: "asc" } },
      files: { orderBy: { createdAt: "desc" } },
      propertyServices: { orderBy: { category: "asc" } },
      bills: { orderBy: { category: "asc" } },
    },
  });

  if (!property) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  // Homeowner can only see own properties
  if (user.role === "HOMEOWNER" && property.ownerId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ success: true, data: property });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const existing = await prisma.property.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  if (
    user.role === "HOMEOWNER" &&
    existing.ownerId !== user.id
  ) {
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
      status,
    } = body;

    const property = await prisma.property.update({
      where: { id },
      data: {
        ...(code !== undefined && { code }),
        ...(titleEn !== undefined && { titleEn }),
        ...(titleEs !== undefined && { titleEs }),
        ...(titlePt !== undefined && { titlePt }),
        ...(address !== undefined && { address }),
        ...(city !== undefined && { city }),
        ...(state !== undefined && { state }),
        ...(zip !== undefined && { zip }),
        ...(county !== undefined && { county }),
        ...(country !== undefined && { country }),
        ...(geoLat !== undefined && { geoLat }),
        ...(geoLng !== undefined && { geoLng }),
        ...(resortId !== undefined && { resortId }),
        ...(ownerId !== undefined && { ownerId }),
        ...(bedroomsCount !== undefined && { bedroomsCount }),
        ...(bathroomsCount !== undefined && { bathroomsCount }),
        ...(livingAreaSqft !== undefined && { livingAreaSqft }),
        ...(timezone !== undefined && { timezone }),
        ...(contractType !== undefined && { contractType }),
        ...(amenities !== undefined && { amenities }),
        ...(status !== undefined && { status }),
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        resort: true,
      },
    });

    return NextResponse.json({ success: true, data: property });
  } catch (error) {
    console.error("Update property error:", error);
    return NextResponse.json(
      { error: "Failed to update property" },
      { status: 500 }
    );
  }
}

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

  const existing = await prisma.property.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  // Soft delete: set status to INACTIVE
  await prisma.property.update({
    where: { id },
    data: { status: "INACTIVE" },
  });

  return NextResponse.json({ success: true, message: "Property deactivated" });
}
