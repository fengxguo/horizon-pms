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

  const files = await prisma.propertyFile.findMany({
    where: { propertyId: id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ success: true, data: files });
}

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
    const {
      titleEn,
      titleEs,
      titlePt,
      category,
      descriptionEn,
      descriptionEs,
      descriptionPt,
      fileUrl,
      fileType,
    } = body;

    if (!titleEn || !category || !fileUrl) {
      return NextResponse.json(
        { error: "titleEn, category, and fileUrl are required" },
        { status: 400 }
      );
    }

    const file = await prisma.propertyFile.create({
      data: {
        propertyId: id,
        titleEn,
        titleEs: titleEs ?? null,
        titlePt: titlePt ?? null,
        category,
        descriptionEn: descriptionEn ?? null,
        descriptionEs: descriptionEs ?? null,
        descriptionPt: descriptionPt ?? null,
        fileUrl,
        fileType: fileType ?? null,
        uploadedByUserId: user.id,
      },
    });

    return NextResponse.json({ success: true, data: file }, { status: 201 });
  } catch (error) {
    console.error("Add file error:", error);
    return NextResponse.json(
      { error: "Failed to add file" },
      { status: 500 }
    );
  }
}
