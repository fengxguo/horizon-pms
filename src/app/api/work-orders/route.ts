import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const propertyId = searchParams.get("propertyId");
  const status = searchParams.get("status");
  const assignedUserId = searchParams.get("assignedUserId");
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");
  const page = parseInt(searchParams.get("page") ?? "1", 10);
  const pageSize = parseInt(searchParams.get("pageSize") ?? "50", 10);

  const where: Record<string, unknown> = {
    property: { owner: { companyId: user.companyId } },
  };

  if (user.role === "HOMEOWNER") {
    where.property = { ownerId: user.id };
  } else if (user.role === "VENDOR") {
    where.assignedToUserId = user.id;
  }

  if (propertyId) {
    where.propertyId = propertyId;
  }

  if (status) {
    where.status = status;
  }

  if (assignedUserId) {
    where.assignedToUserId = assignedUserId;
  }

  if (dateFrom || dateTo) {
    where.createdAt = {
      ...(dateFrom && { gte: new Date(dateFrom) }),
      ...(dateTo && { lte: new Date(dateTo) }),
    };
  }

  const [items, total] = await Promise.all([
    prisma.workOrder.findMany({
      where,
      include: {
        property: { select: { id: true, code: true, titleEn: true } },
        assignedToUser: { select: { id: true, name: true } },
        createdByUser: { select: { id: true, name: true } },
        _count: { select: { services: true, comments: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.workOrder.count({ where }),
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

  try {
    const body = await request.json();
    const {
      propertyId,
      description,
      assignedToUserId,
      scheduledDate,
      invoiceNumber,
    } = body;

    if (!propertyId || !description) {
      return NextResponse.json(
        { error: "propertyId and description are required" },
        { status: 400 }
      );
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
    });
    if (!property) {
      return NextResponse.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }

    const workOrder = await prisma.workOrder.create({
      data: {
        propertyId,
        description,
        createdByUserId: user.id,
        assignedToUserId: assignedToUserId ?? null,
        scheduledDate: scheduledDate ? new Date(scheduledDate) : null,
        invoiceNumber: invoiceNumber ?? null,
        status: "created",
      },
      include: {
        property: { select: { id: true, code: true, titleEn: true } },
        assignedToUser: { select: { id: true, name: true } },
        createdByUser: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(
      { success: true, data: workOrder },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create work order error:", error);
    return NextResponse.json(
      { error: "Failed to create work order" },
      { status: 500 }
    );
  }
}
