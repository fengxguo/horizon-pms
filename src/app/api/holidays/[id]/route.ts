import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";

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

  const existing = await prisma.holiday.findUnique({ where: { id } });
  if (!existing || existing.companyId !== user.companyId) {
    return NextResponse.json({ error: "Holiday not found" }, { status: 404 });
  }

  await prisma.holiday.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
