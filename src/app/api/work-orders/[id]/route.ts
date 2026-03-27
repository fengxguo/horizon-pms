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

  const workOrder = await prisma.workOrder.findUnique({
    where: { id },
    include: {
      property: {
        select: { id: true, code: true, titleEn: true, address: true },
      },
      createdByUser: { select: { id: true, name: true } },
      assignedToUser: { select: { id: true, name: true } },
      services: { orderBy: { createdAt: "asc" } },
      comments: {
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
        },
        orderBy: { createdAt: "asc" },
      },
      alerts: { orderBy: { date: "asc" } },
    },
  });

  if (!workOrder) {
    return NextResponse.json(
      { error: "Work order not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, data: workOrder });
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

  const existing = await prisma.workOrder.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Work order not found" },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const {
      status,
      description,
      assignedToUserId,
      scheduledDate,
      executedDate,
      completedDate,
      invoiceNumber,
      photosBefore,
      photosAfter,
    } = body;

    // Auto-set date fields based on status transitions
    const dateUpdates: Record<string, Date | null> = {};
    if (status === "executed" && !existing.executedDate && !executedDate) {
      dateUpdates.executedDate = new Date();
    }
    if (status === "completed" && !existing.completedDate && !completedDate) {
      dateUpdates.completedDate = new Date();
    }

    const workOrder = await prisma.workOrder.update({
      where: { id },
      data: {
        ...(status !== undefined && { status }),
        ...(description !== undefined && { description }),
        ...(assignedToUserId !== undefined && { assignedToUserId }),
        ...(scheduledDate !== undefined && {
          scheduledDate: scheduledDate ? new Date(scheduledDate) : null,
        }),
        ...(executedDate !== undefined && {
          executedDate: executedDate ? new Date(executedDate) : null,
        }),
        ...(completedDate !== undefined && {
          completedDate: completedDate ? new Date(completedDate) : null,
        }),
        ...(invoiceNumber !== undefined && { invoiceNumber }),
        ...(photosBefore !== undefined && { photosBefore }),
        ...(photosAfter !== undefined && { photosAfter }),
        ...dateUpdates,
      },
      include: {
        property: {
          select: { id: true, code: true, titleEn: true, address: true },
        },
        createdByUser: { select: { id: true, name: true } },
        assignedToUser: { select: { id: true, name: true } },
        services: true,
        comments: {
          include: {
            user: { select: { id: true, name: true, avatarUrl: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        alerts: { orderBy: { date: "asc" } },
      },
    });

    return NextResponse.json({ success: true, data: workOrder });
  } catch (error) {
    console.error("Update work order error:", error);
    return NextResponse.json(
      { error: "Failed to update work order" },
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

  const existing = await prisma.workOrder.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Work order not found" },
      { status: 404 }
    );
  }

  await prisma.workOrder.delete({ where: { id } });

  return NextResponse.json({ success: true, message: "Work order deleted" });
}
