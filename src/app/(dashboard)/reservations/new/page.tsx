import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/db";
import { ReservationForm } from "@/components/reservations/reservation-form";

export default async function NewReservationPage({
  searchParams,
}: {
  searchParams: Promise<{ propertyId?: string; checkin?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { propertyId, checkin } = await searchParams;

  const [properties, integrators] = await Promise.all([
    prisma.property.findMany({
      where: {
        resort: { companyId: user.companyId },
        status: "ACTIVE",
      },
      select: {
        id: true,
        code: true,
        titleEn: true,
      },
      orderBy: { code: "asc" },
    }),
    prisma.integrator.findMany({
      where: { companyId: user.companyId },
      select: {
        id: true,
        name: true,
        color: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          New Reservation
        </h1>
        <p className="text-muted-foreground">
          Create a new reservation step by step.
        </p>
      </div>

      <ReservationForm
        properties={properties}
        integrators={integrators}
        defaultPropertyId={propertyId}
        defaultCheckin={checkin}
      />
    </div>
  );
}
