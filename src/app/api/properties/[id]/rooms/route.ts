import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const property = await prisma.property.findUnique({ where: { id } });
  if (!property) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  if (user.role === "HOMEOWNER" && property.ownerId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { rooms } = body as {
      rooms: Array<{
        id?: string;
        type?: string;
        beds?: unknown;
        isMaster?: boolean;
        isPrivate?: boolean;
        hasTv?: boolean;
        hasDvd?: boolean;
        hasBalcony?: boolean;
        hasSharedBathroom?: boolean;
      }>;
    };

    if (!Array.isArray(rooms)) {
      return NextResponse.json(
        { error: "rooms must be an array" },
        { status: 400 }
      );
    }

    // Use a transaction: delete rooms not in the list, upsert the rest
    const existingRoomIds = rooms
      .filter((r) => r.id)
      .map((r) => r.id as string);

    await prisma.$transaction(async (tx) => {
      // Remove rooms that are no longer in the list
      await tx.room.deleteMany({
        where: {
          propertyId: id,
          id: { notIn: existingRoomIds },
        },
      });

      // Upsert each room
      for (const room of rooms) {
        if (room.id) {
          await tx.room.update({
            where: { id: room.id },
            data: {
              type: room.type ?? "bedroom",
              beds: room.beds ?? undefined,
              isMaster: room.isMaster ?? false,
              isPrivate: room.isPrivate ?? true,
              hasTv: room.hasTv ?? false,
              hasDvd: room.hasDvd ?? false,
              hasBalcony: room.hasBalcony ?? false,
              hasSharedBathroom: room.hasSharedBathroom ?? false,
            },
          });
        } else {
          await tx.room.create({
            data: {
              propertyId: id,
              type: room.type ?? "bedroom",
              beds: room.beds ?? undefined,
              isMaster: room.isMaster ?? false,
              isPrivate: room.isPrivate ?? true,
              hasTv: room.hasTv ?? false,
              hasDvd: room.hasDvd ?? false,
              hasBalcony: room.hasBalcony ?? false,
              hasSharedBathroom: room.hasSharedBathroom ?? false,
            },
          });
        }
      }

      // Update bedroom count on property
      const bedroomCount = await tx.room.count({
        where: { propertyId: id, type: "bedroom" },
      });
      const bathroomCount = await tx.room.count({
        where: { propertyId: id, type: "bathroom" },
      });

      await tx.property.update({
        where: { id },
        data: {
          bedroomsCount: bedroomCount,
          bathroomsCount: bathroomCount,
        },
      });
    });

    const updatedRooms = await prisma.room.findMany({
      where: { propertyId: id },
      orderBy: { isMaster: "desc" },
    });

    return NextResponse.json({ success: true, data: updatedRooms });
  } catch (error) {
    console.error("Update rooms error:", error);
    return NextResponse.json(
      { error: "Failed to update rooms" },
      { status: 500 }
    );
  }
}
