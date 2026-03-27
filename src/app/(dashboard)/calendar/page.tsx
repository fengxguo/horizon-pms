import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/db";
import { CalendarView } from "@/components/calendar/calendar-view";

export default async function CalendarPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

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
        resort: { select: { name: true } },
      },
      orderBy: { code: "asc" },
    }),
    prisma.integrator.findMany({
      where: { companyId: user.companyId },
      select: {
        id: true,
        name: true,
        color: true,
        type: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Calendar</h1>
        <p className="text-muted-foreground">
          View and manage reservations across all properties.
        </p>
      </div>

      <CalendarView
        properties={properties}
        integrators={integrators}
      />
    </div>
  );
}
