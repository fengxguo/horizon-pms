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

  const guest = await prisma.guest.findUnique({
    where: { id },
    include: {
      reservations: {
        include: {
          property: { select: { id: true, code: true, titleEn: true } },
        },
        orderBy: { checkin: "desc" },
        take: 20,
      },
    },
  });

  if (!guest) {
    return NextResponse.json({ error: "Guest not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: guest });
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

  const existing = await prisma.guest.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Guest not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const {
      name,
      email,
      phone,
      gender,
      birthDate,
      language,
      sourceChannel,
      address1,
      address2,
    } = body;

    const guest = await prisma.guest.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(email !== undefined && { email }),
        ...(phone !== undefined && { phone }),
        ...(gender !== undefined && { gender }),
        ...(birthDate !== undefined && {
          birthDate: birthDate ? new Date(birthDate) : null,
        }),
        ...(language !== undefined && { language }),
        ...(sourceChannel !== undefined && { sourceChannel }),
        ...(address1 !== undefined && { address1 }),
        ...(address2 !== undefined && { address2 }),
      },
    });

    return NextResponse.json({ success: true, data: guest });
  } catch (error) {
    console.error("Update guest error:", error);
    return NextResponse.json(
      { error: "Failed to update guest" },
      { status: 500 }
    );
  }
}
