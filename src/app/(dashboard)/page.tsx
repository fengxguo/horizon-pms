import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  LogIn,
  LogOut,
  Home,
  Wrench,
  DollarSign,
  Calendar,
  BarChart3,
  Sparkles,
  ArrowRight,
  BookOpen,
  FileText,
  Users,
} from "lucide-react";
import { formatCents } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  description?: string;
}

function StatCard({ title, value, icon, description }: StatCardProps) {
  return (
    <Card className="border-l-4 border-l-primary shadow-sm hover:shadow-md transition-shadow duration-200">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <div className="text-primary/60">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && (
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

interface QuickLinkProps {
  href: string;
  icon: React.ReactNode;
  label: string;
  description: string;
}

function QuickLink({ href, icon, label, description }: QuickLinkProps) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-xl border bg-card p-4 shadow-sm transition-all duration-200 hover:shadow-md hover:border-primary/20"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1" />
    </Link>
  );
}

async function getAdminDashboardData(companyId: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

  const [
    checkInsToday,
    checkOutsToday,
    totalProperties,
    activeReservations,
    openWorkOrders,
    pendingCleanings,
    monthPayments,
  ] = await Promise.all([
    // Today's check-ins
    prisma.reservation.count({
      where: {
        property: { owner: { companyId } },
        checkin: { gte: today, lt: tomorrow },
        status: "ACTIVE",
      },
    }),
    // Today's check-outs
    prisma.reservation.count({
      where: {
        property: { owner: { companyId } },
        checkout: { gte: today, lt: tomorrow },
        status: { in: ["ACTIVE", "COMPLETED"] },
      },
    }),
    // Total active properties
    prisma.property.count({
      where: {
        owner: { companyId },
        status: "ACTIVE",
      },
    }),
    // Currently occupied properties (active reservations spanning today)
    prisma.reservation.count({
      where: {
        property: { owner: { companyId } },
        checkin: { lte: today },
        checkout: { gt: today },
        status: "ACTIVE",
      },
    }),
    // Open work orders
    prisma.workOrder.count({
      where: {
        property: { owner: { companyId } },
        status: { in: ["created", "in_progress", "scheduled"] },
      },
    }),
    // Pending cleanings (reservation services with cleaning category, pending status)
    prisma.reservationService.count({
      where: {
        reservation: {
          property: { owner: { companyId } },
          checkout: { gte: today, lte: tomorrow },
        },
        category: "cleaning",
        status: "active",
        checklistStatus: { not: "completed" },
      },
    }),
    // This month's payments
    prisma.payment.aggregate({
      where: {
        reservation: {
          property: { owner: { companyId } },
        },
        status: "completed",
        createdAt: { gte: monthStart, lte: monthEnd },
      },
      _sum: { amount: true },
    }),
  ]);

  const occupancyRate =
    totalProperties > 0
      ? Math.round((activeReservations / totalProperties) * 100)
      : 0;

  const monthRevenue = monthPayments._sum.amount ?? 0;

  return {
    checkInsToday,
    checkOutsToday,
    occupancyRate,
    pendingCleanings,
    openWorkOrders,
    monthRevenue,
    totalProperties,
    activeReservations,
  };
}

async function getHomeownerDashboardData(userId: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

  const [nextReservation, monthRevenue, totalProperties, activeReservations] =
    await Promise.all([
      // Next upcoming reservation
      prisma.reservation.findFirst({
        where: {
          property: { ownerId: userId },
          checkin: { gte: today },
          status: "ACTIVE",
        },
        orderBy: { checkin: "asc" },
        include: {
          property: { select: { titleEn: true, code: true } },
          guest: { select: { name: true } },
        },
      }),
      // This month's payments for homeowner properties
      prisma.payment.aggregate({
        where: {
          reservation: {
            property: { ownerId: userId },
          },
          status: "completed",
          createdAt: { gte: monthStart, lte: monthEnd },
        },
        _sum: { amount: true },
      }),
      // Total active properties
      prisma.property.count({
        where: { ownerId: userId, status: "ACTIVE" },
      }),
      // Currently occupied
      prisma.reservation.count({
        where: {
          property: { ownerId: userId },
          checkin: { lte: today },
          checkout: { gt: today },
          status: "ACTIVE",
        },
      }),
    ]);

  const occupancyRate =
    totalProperties > 0
      ? Math.round((activeReservations / totalProperties) * 100)
      : 0;

  return {
    nextReservation,
    monthRevenue: monthRevenue._sum.amount ?? 0,
    occupancyRate,
    totalProperties,
    activeReservations,
  };
}

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const user = await getSession(cookieStore);

  if (!user) {
    redirect("/login");
  }

  const isAdminOrManager =
    user.role === "ADMIN" || user.role === "MANAGER";
  const isHomeowner = user.role === "HOMEOWNER";

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <div className="rounded-xl bg-gradient-to-r from-primary/5 via-primary/3 to-transparent border border-primary/10 p-6">
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome back, {user.name.split(" ")[0]}
        </h1>
        <p className="mt-1 text-muted-foreground">
          Here is an overview of your property management activity.
        </p>
      </div>

      {/* Admin / Manager Dashboard */}
      {isAdminOrManager && <AdminDashboard companyId={user.companyId} />}

      {/* Homeowner Dashboard */}
      {isHomeowner && <HomeownerDashboard userId={user.id} />}

      {/* Quick Links */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">Quick Actions</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <QuickLink
            href="/reservations/new"
            icon={<BookOpen className="h-5 w-5" />}
            label="New Reservation"
            description="Create a new booking"
          />
          <QuickLink
            href="/calendar"
            icon={<Calendar className="h-5 w-5" />}
            label="View Calendar"
            description="See property availability"
          />
          {isAdminOrManager && (
            <>
              <QuickLink
                href="/work-orders/new"
                icon={<Wrench className="h-5 w-5" />}
                label="Create Work Order"
                description="Schedule maintenance tasks"
              />
              <QuickLink
                href="/statements"
                icon={<FileText className="h-5 w-5" />}
                label="Owner Statements"
                description="Review monthly statements"
              />
              <QuickLink
                href="/guests"
                icon={<Users className="h-5 w-5" />}
                label="Guest Directory"
                description="Manage guest information"
              />
              <QuickLink
                href="/reports"
                icon={<BarChart3 className="h-5 w-5" />}
                label="Reports"
                description="View analytics and reports"
              />
            </>
          )}
          {isHomeowner && (
            <QuickLink
              href="/statements"
              icon={<FileText className="h-5 w-5" />}
              label="My Statements"
              description="View your owner statements"
            />
          )}
        </div>
      </div>
    </div>
  );
}

async function AdminDashboard({ companyId }: { companyId: string }) {
  const data = await getAdminDashboardData(companyId);

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        title="Check-ins Today"
        value={data.checkInsToday}
        icon={<LogIn className="h-5 w-5" />}
        description="Guests arriving today"
      />
      <StatCard
        title="Check-outs Today"
        value={data.checkOutsToday}
        icon={<LogOut className="h-5 w-5" />}
        description="Guests departing today"
      />
      <StatCard
        title="Occupancy Rate"
        value={`${data.occupancyRate}%`}
        icon={<Home className="h-5 w-5" />}
        description={`${data.activeReservations} of ${data.totalProperties} properties occupied`}
      />
      <StatCard
        title="Pending Cleanings"
        value={data.pendingCleanings}
        icon={<Sparkles className="h-5 w-5" />}
        description="Cleanings to complete"
      />
      <StatCard
        title="Open Work Orders"
        value={data.openWorkOrders}
        icon={<Wrench className="h-5 w-5" />}
        description="Awaiting completion"
      />
      <StatCard
        title="Month Revenue"
        value={formatCents(data.monthRevenue)}
        icon={<DollarSign className="h-5 w-5" />}
        description="Payments received this month"
      />
    </div>
  );
}

async function HomeownerDashboard({ userId }: { userId: string }) {
  const data = await getHomeownerDashboardData(userId);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Occupancy Rate"
          value={`${data.occupancyRate}%`}
          icon={<Home className="h-5 w-5" />}
          description={`${data.activeReservations} of ${data.totalProperties} properties occupied`}
        />
        <StatCard
          title="Month Revenue"
          value={formatCents(data.monthRevenue)}
          icon={<DollarSign className="h-5 w-5" />}
          description="Revenue this month"
        />
        <StatCard
          title="My Properties"
          value={data.totalProperties}
          icon={<Home className="h-5 w-5" />}
          description="Active properties"
        />
      </div>

      {/* Next reservation card */}
      {data.nextReservation && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Next Reservation</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">
                  {data.nextReservation.property.titleEn}
                </p>
                <p className="text-sm text-muted-foreground">
                  {data.nextReservation.guest?.name ?? "No guest assigned"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {new Date(data.nextReservation.checkin).toLocaleDateString(
                    "en-US",
                    { month: "short", day: "numeric" }
                  )}{" "}
                  -{" "}
                  {new Date(data.nextReservation.checkout).toLocaleDateString(
                    "en-US",
                    { month: "short", day: "numeric", year: "numeric" }
                  )}
                </p>
              </div>
              <Link
                href={`/reservations/${data.nextReservation.id}`}
                className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                View
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
