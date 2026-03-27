import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import prisma from "@/lib/db";

export async function PUT(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { name, phone, language, avatarUrl, password, gender, birthDate } = body;

  const data: Record<string, unknown> = {};
  if (name !== undefined) data.name = name;
  if (phone !== undefined) data.phone = phone;
  if (language !== undefined) data.language = language;
  if (avatarUrl !== undefined) data.avatarUrl = avatarUrl;
  if (gender !== undefined) data.gender = gender;
  if (birthDate !== undefined) data.birthDate = birthDate ? new Date(birthDate) : null;
  if (password) {
    data.passwordHash = await hashPassword(password);
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      language: true,
      avatarUrl: true,
      role: true,
      gender: true,
      birthDate: true,
    },
  });

  return NextResponse.json(updated);
}
