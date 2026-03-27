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

  const services = await prisma.propertyService.findMany({
    where: { propertyId: id },
    orderBy: { category: "asc" },
  });

  return NextResponse.json({ success: true, data: services });
}

export async function POST(
  request: NextRequest,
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

  const property = await prisma.property.findUnique({ where: { id } });
  if (!property) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const { services } = body as {
      services: Array<{
        id?: string;
        titleEn: string;
        titleEs?: string;
        titlePt?: string;
        category: string;
        amount?: number;
        vendorCost?: number;
        chargeType?: string;
        isTaxable?: boolean;
        isDefaultForBooking?: boolean;
      }>;
    };

    if (!Array.isArray(services)) {
      return NextResponse.json(
        { error: "services must be an array" },
        { status: 400 }
      );
    }

    const existingIds = services
      .filter((s) => s.id)
      .map((s) => s.id as string);

    await prisma.$transaction(async (tx) => {
      // Remove services no longer in the list
      await tx.propertyService.deleteMany({
        where: {
          propertyId: id,
          id: { notIn: existingIds },
        },
      });

      for (const svc of services) {
        if (svc.id) {
          await tx.propertyService.update({
            where: { id: svc.id },
            data: {
              titleEn: svc.titleEn,
              titleEs: svc.titleEs ?? null,
              titlePt: svc.titlePt ?? null,
              category: svc.category,
              amount: svc.amount ?? 0,
              vendorCost: svc.vendorCost ?? 0,
              chargeType: svc.chargeType ?? "flat_per_stay",
              isTaxable: svc.isTaxable ?? false,
              isDefaultForBooking: svc.isDefaultForBooking ?? false,
            },
          });
        } else {
          await tx.propertyService.create({
            data: {
              propertyId: id,
              titleEn: svc.titleEn,
              titleEs: svc.titleEs ?? null,
              titlePt: svc.titlePt ?? null,
              category: svc.category,
              amount: svc.amount ?? 0,
              vendorCost: svc.vendorCost ?? 0,
              chargeType: svc.chargeType ?? "flat_per_stay",
              isTaxable: svc.isTaxable ?? false,
              isDefaultForBooking: svc.isDefaultForBooking ?? false,
            },
          });
        }
      }
    });

    const updatedServices = await prisma.propertyService.findMany({
      where: { propertyId: id },
      orderBy: { category: "asc" },
    });

    return NextResponse.json({ success: true, data: updatedServices });
  } catch (error) {
    console.error("Update pricing error:", error);
    return NextResponse.json(
      { error: "Failed to update pricing" },
      { status: 500 }
    );
  }
}
