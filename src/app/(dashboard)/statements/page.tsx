import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/db";
import { StatementView } from "@/components/statements/statement-view";

export default async function StatementsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  // Load properties the user has access to
  const whereClause =
    user.role === "HOMEOWNER"
      ? { ownerId: user.id, status: "ACTIVE" as const }
      : { status: "ACTIVE" as const };

  const properties = await prisma.property.findMany({
    where: whereClause,
    select: {
      id: true,
      code: true,
      titleEn: true,
    },
    orderBy: { code: "asc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Owner Statements</h1>
        <p className="text-muted-foreground">
          View and manage monthly owner statements for each property.
        </p>
      </div>
      <StatementView
        properties={properties}
        userRole={user.role}
        userId={user.id}
      />
    </div>
  );
}
