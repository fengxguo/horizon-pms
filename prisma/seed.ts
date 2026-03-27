import { PrismaClient, Role, PropertyStatus, ReservationType, ReservationStatus } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashSync } from "bcryptjs";

const connectionString = process.env.DIRECT_DATABASE_URL || "postgres://postgres:postgres@localhost:51214/template1?sslmode=disable";
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  // Company
  const company = await prisma.company.create({
    data: {
      name: "PMI Orlando",
      timezone: "America/New_York",
      defaultCurrency: "USD",
      salesTaxPct: 7.5,
      touristTaxPct: 6.0,
    },
  });

  // Users
  const admin = await prisma.user.create({
    data: {
      email: "admin@pmi.com",
      passwordHash: hashSync("admin123", 10),
      name: "Admin User",
      role: Role.ADMIN,
      companyId: company.id,
      phone: "+1 407-555-0001",
    },
  });

  const manager = await prisma.user.create({
    data: {
      email: "manager@pmi.com",
      passwordHash: hashSync("manager123", 10),
      name: "Sarah Manager",
      role: Role.MANAGER,
      companyId: company.id,
      phone: "+1 407-555-0002",
    },
  });

  const homeowner = await prisma.user.create({
    data: {
      email: "owner@pmi.com",
      passwordHash: hashSync("owner123", 10),
      name: "John Homeowner",
      role: Role.HOMEOWNER,
      companyId: company.id,
      phone: "+1 407-555-0003",
    },
  });

  const vendor = await prisma.user.create({
    data: {
      email: "cleaner@pmi.com",
      passwordHash: hashSync("cleaner123", 10),
      name: "Maria Cleaner",
      role: Role.VENDOR,
      companyId: company.id,
      phone: "+1 407-555-0004",
    },
  });

  // Resorts
  const bellaVida = await prisma.resort.create({
    data: { name: "Bella Vida Resort", city: "Kissimmee", state: "FL", companyId: company.id },
  });

  const championsGate = await prisma.resort.create({
    data: { name: "Champions Gate", city: "Davenport", state: "FL", companyId: company.id },
  });

  // Integrators
  const airbnb = await prisma.integrator.create({
    data: { name: "Airbnb", color: "#FF5A5F", type: "airbnb", companyId: company.id },
  });

  const vrbo = await prisma.integrator.create({
    data: { name: "VRBO", color: "#3B5998", type: "vrbo", companyId: company.id },
  });

  const ownerChannel = await prisma.integrator.create({
    data: { name: "Owner", color: "#10B981", type: "owner", isHomeownerStay: true, companyId: company.id },
  });

  const directChannel = await prisma.integrator.create({
    data: { name: "Direct", color: "#8B5CF6", type: "direct", companyId: company.id },
  });

  // Service Definitions
  const insuranceDef = await prisma.serviceDefinition.create({
    data: {
      companyId: company.id,
      titleEn: "Damage Protection Insurance",
      titleEs: "Seguro de Protección",
      titlePt: "Seguro de Proteção",
      category: "insurance",
      defaultAmount: 7500,
      chargeType: "flat_per_stay",
      isTaxable: false,
      isDefaultForBooking: true,
    },
  });

  const cleaningDef = await prisma.serviceDefinition.create({
    data: {
      companyId: company.id,
      titleEn: "Cleaning Fee",
      titleEs: "Tarifa de Limpieza",
      titlePt: "Taxa de Limpeza",
      category: "cleaning",
      defaultAmount: 49000,
      chargeType: "flat_per_stay",
      isTaxable: true,
      isDefaultForBooking: true,
      generatesWorkOrder: true,
    },
  });

  await prisma.serviceDefinition.create({
    data: {
      companyId: company.id,
      titleEn: "Pool Heat",
      titleEs: "Calentador de Piscina",
      titlePt: "Aquecimento de Piscina",
      category: "pool_heat",
      defaultAmount: 8000,
      chargeType: "per_night",
      isTaxable: true,
      isDefaultForBooking: false,
    },
  });

  await prisma.serviceDefinition.create({
    data: {
      companyId: company.id,
      titleEn: "BBQ Grill",
      titleEs: "Parrilla BBQ",
      titlePt: "Churrasqueira",
      category: "bbq",
      defaultAmount: 9500,
      chargeType: "flat_per_stay",
      isTaxable: true,
      isDefaultForBooking: false,
    },
  });

  await prisma.serviceDefinition.create({
    data: {
      companyId: company.id,
      titleEn: "Mid-Stay Laundry",
      titleEs: "Lavandería",
      titlePt: "Lavanderia",
      category: "laundry",
      defaultAmount: 0,
      variableAmount: true,
      chargeType: "flat_per_stay",
      isTaxable: true,
      isDefaultForBooking: false,
    },
  });

  // Property
  const property = await prisma.property.create({
    data: {
      code: "BV 4456 Monado",
      titleEn: "Bella Vida 4456 Monado Drive",
      titleEs: "Bella Vida 4456 Monado Drive",
      titlePt: "Bella Vida 4456 Monado Drive",
      address: "4456 Monado Drive",
      city: "Kissimmee",
      state: "FL",
      zip: "34746",
      county: "Osceola",
      country: "US",
      resortId: bellaVida.id,
      ownerId: homeowner.id,
      bedroomsCount: 10,
      bathroomsCount: 8,
      livingAreaSqft: 5200,
      amenities: ["pool", "hot_tub", "bbq", "game_room", "theater_room", "wifi"],
      status: PropertyStatus.ACTIVE,
    },
  });

  // Rooms
  const roomTypes = [
    { type: "bedroom", beds: [{ type: "king", count: 1 }], isMaster: true, isPrivate: true, hasTv: true, hasBalcony: true },
    { type: "bedroom", beds: [{ type: "king", count: 1 }], isMaster: false, isPrivate: true, hasTv: true },
    { type: "bedroom", beds: [{ type: "queen", count: 1 }], isMaster: false, isPrivate: true, hasTv: true },
    { type: "bedroom", beds: [{ type: "queen", count: 1 }], isMaster: false, isPrivate: true, hasTv: true },
    { type: "bedroom", beds: [{ type: "twin", count: 2 }], isMaster: false, isPrivate: true, hasTv: true },
    { type: "bedroom", beds: [{ type: "twin", count: 2 }], isMaster: false, isPrivate: true },
    { type: "bedroom", beds: [{ type: "bunk", count: 2 }], isMaster: false, isPrivate: false, hasTv: true },
    { type: "bedroom", beds: [{ type: "queen", count: 1 }], isMaster: false, isPrivate: true },
    { type: "loft", beds: [{ type: "twin", count: 2 }], isMaster: false, isPrivate: false },
    { type: "common", beds: [{ type: "queen", count: 1 }], isMaster: false, isPrivate: false, hasTv: true },
  ];

  for (const room of roomTypes) {
    await prisma.room.create({
      data: { propertyId: property.id, ...room },
    });
  }

  // Property Services (pricing for this property)
  await prisma.propertyService.create({
    data: {
      propertyId: property.id,
      titleEn: "Cleaning Fee",
      category: "cleaning",
      amount: 49000,
      vendorCost: 35000,
      chargeType: "flat_per_stay",
      isTaxable: true,
      isDefaultForBooking: true,
    },
  });

  await prisma.propertyService.create({
    data: {
      propertyId: property.id,
      titleEn: "Damage Protection Insurance",
      category: "insurance",
      amount: 7500,
      chargeType: "flat_per_stay",
      isTaxable: false,
      isDefaultForBooking: true,
    },
  });

  // Nightly Rates
  const today = new Date();
  const rates = [
    { start: new Date(today.getFullYear(), 0, 1), end: new Date(today.getFullYear(), 2, 31), rate: 28000, minNights: 3, displayText: "Jan-Mar" },
    { start: new Date(today.getFullYear(), 3, 1), end: new Date(today.getFullYear(), 5, 14), rate: 32000, minNights: 3, displayText: "Apr-Jun" },
    { start: new Date(today.getFullYear(), 5, 15), end: new Date(today.getFullYear(), 7, 15), rate: 45000, minNights: 5, displayText: "Summer Peak" },
    { start: new Date(today.getFullYear(), 7, 16), end: new Date(today.getFullYear(), 10, 30), rate: 26000, minNights: 3, displayText: "Aug-Nov" },
    { start: new Date(today.getFullYear(), 11, 1), end: new Date(today.getFullYear(), 11, 31), rate: 55000, minNights: 7, displayText: "Holiday Peak" },
  ];

  for (const r of rates) {
    await prisma.nightlyRateRange.create({
      data: { propertyId: property.id, startDate: r.start, endDate: r.end, rate: r.rate, minNights: r.minNights, displayText: r.displayText },
    });
  }

  // Guests
  const guests = await Promise.all([
    prisma.guest.create({ data: { name: "Michael Johnson", email: "michael.j@email.com", phone: "+1 305-555-0010", sourceChannel: "airbnb" } }),
    prisma.guest.create({ data: { name: "Emily Davis", email: "emily.d@email.com", phone: "+1 212-555-0020", sourceChannel: "vrbo" } }),
    prisma.guest.create({ data: { name: "Carlos Silva", email: "carlos.s@email.com", phone: "+55 11-99999-0030", sourceChannel: "direct", language: "pt" } }),
    prisma.guest.create({ data: { name: "Ana Rodriguez", email: "ana.r@email.com", phone: "+1 786-555-0040", sourceChannel: "airbnb", language: "es" } }),
    prisma.guest.create({ data: { name: "James Wilson", email: "james.w@email.com", phone: "+1 404-555-0050", sourceChannel: "vrbo" } }),
  ]);

  // Sample Reservations
  const reservationData = [
    {
      guestId: guests[0].id,
      integratorId: airbnb.id,
      checkin: new Date(today.getFullYear(), today.getMonth(), 5),
      checkout: new Date(today.getFullYear(), today.getMonth(), 12),
      nights: 7,
      status: ReservationStatus.COMPLETED,
      accommodationBase: 224000,
      dailyRate: 32000,
    },
    {
      guestId: guests[1].id,
      integratorId: vrbo.id,
      checkin: new Date(today.getFullYear(), today.getMonth(), 15),
      checkout: new Date(today.getFullYear(), today.getMonth(), 20),
      nights: 5,
      status: ReservationStatus.ACTIVE,
      accommodationBase: 160000,
      dailyRate: 32000,
    },
    {
      guestId: guests[2].id,
      integratorId: directChannel.id,
      checkin: new Date(today.getFullYear(), today.getMonth(), 22),
      checkout: new Date(today.getFullYear(), today.getMonth(), 28),
      nights: 6,
      status: ReservationStatus.ACTIVE,
      accommodationBase: 192000,
      dailyRate: 32000,
    },
    {
      guestId: guests[3].id,
      integratorId: airbnb.id,
      checkin: new Date(today.getFullYear(), today.getMonth() + 1, 3),
      checkout: new Date(today.getFullYear(), today.getMonth() + 1, 10),
      nights: 7,
      status: ReservationStatus.TENTATIVE,
      accommodationBase: 224000,
      dailyRate: 32000,
      tentativeExpiryDate: new Date(today.getFullYear(), today.getMonth() + 1, 1),
    },
    {
      guestId: guests[4].id,
      integratorId: vrbo.id,
      checkin: new Date(today.getFullYear(), today.getMonth() + 1, 15),
      checkout: new Date(today.getFullYear(), today.getMonth() + 1, 22),
      nights: 7,
      status: ReservationStatus.ACTIVE,
      accommodationBase: 224000,
      dailyRate: 32000,
    },
  ];

  for (const rd of reservationData) {
    const salesTax = Math.round(rd.accommodationBase * 0.075);
    const touristTax = Math.round(rd.accommodationBase * 0.06);
    const houseTotal = rd.accommodationBase + salesTax + touristTax;
    const servicesTotal = 49000 + 7500; // cleaning + insurance
    const cleaningTax = Math.round(49000 * 0.075) + Math.round(49000 * 0.06);
    const reservationTotal = houseTotal + servicesTotal + cleaningTax;
    const commission = Math.round(rd.accommodationBase * 0.25);

    // Build daily rates
    const dailyRates: Record<string, number> = {};
    for (let i = 0; i < rd.nights; i++) {
      const d = new Date(rd.checkin);
      d.setDate(d.getDate() + i);
      dailyRates[d.toISOString().split("T")[0]] = rd.dailyRate;
    }

    const reservation = await prisma.reservation.create({
      data: {
        propertyId: property.id,
        guestId: rd.guestId,
        integratorId: rd.integratorId,
        createdByUserId: admin.id,
        checkin: rd.checkin,
        checkout: rd.checkout,
        nights: rd.nights,
        type: ReservationType.GUEST,
        status: rd.status,
        tentativeExpiryDate: rd.tentativeExpiryDate,
        accommodationBase: rd.accommodationBase,
        accommodationTotal: rd.accommodationBase,
        salesTaxOnAccommodation: salesTax,
        touristTaxOnAccommodation: touristTax,
        houseTotal,
        reservationTotal,
        salesTaxRate: 7.5,
        touristTaxRate: 6.0,
        commissionType: "percentage",
        commissionOwnerPct: 75,
        commissionCompanyPct: 25,
        baseCommissionAmount: commission,
        dailyRates,
        paymentStatus: rd.status === ReservationStatus.COMPLETED ? "paid" : "pending",
        accountingStatus: rd.status === ReservationStatus.COMPLETED ? "closed" : "open",
      },
    });

    // Add default services
    await prisma.reservationService.create({
      data: {
        reservationId: reservation.id,
        title: "Damage Protection Insurance",
        category: "insurance",
        amount: 7500,
        finalAmount: 7500,
        chargeType: "flat_per_stay",
        isTaxable: false,
        isDefaultForBooking: true,
        status: "active",
      },
    });

    await prisma.reservationService.create({
      data: {
        reservationId: reservation.id,
        title: "Cleaning Fee",
        category: "cleaning",
        amount: 49000,
        cost: 35000,
        finalAmount: 49000,
        salesTax: Math.round(49000 * 0.075),
        touristTax: Math.round(49000 * 0.06),
        chargeType: "flat_per_stay",
        isTaxable: true,
        isDefaultForBooking: true,
        vendorId: vendor.id,
        status: "active",
        cleaningDate: rd.checkout,
      },
    });

    // Add payment for completed reservation
    if (rd.status === ReservationStatus.COMPLETED) {
      await prisma.payment.create({
        data: {
          reservationId: reservation.id,
          propertyId: property.id,
          amount: reservationTotal,
          method: "credit_card",
          type: "payment",
          whoPays: "guest",
          description: "Full payment",
          status: "completed",
        },
      });
    }
  }

  // Owner Statement for current month
  const monthStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const statement = await prisma.ownerStatement.create({
    data: {
      propertyId: property.id,
      month: monthStr,
      status: "open",
      previousBalance: 125000,
      currentBalance: 0,
      totalBalance: 0,
      minimumBalance: 50000,
    },
  });

  // Statement line items
  let runningBalance = 125000;

  // Previous balance carry-forward
  await prisma.statementLineItem.create({
    data: {
      statementId: statement.id,
      date: new Date(today.getFullYear(), today.getMonth(), 1),
      category: "balance",
      description: "Previous Month Balance",
      credit: 125000,
      runningBalance,
    },
  });

  // Reservation revenue (first completed reservation)
  runningBalance += 224000 * 0.75; // owner's 75% share
  await prisma.statementLineItem.create({
    data: {
      statementId: statement.id,
      date: new Date(today.getFullYear(), today.getMonth(), 12),
      category: "accommodation",
      description: "Michael Johnson - Airbnb (7 nights)",
      credit: 224000 * 0.75,
      runningBalance: Math.round(runningBalance),
    },
  });

  // Commission deduction
  runningBalance -= 224000 * 0.25;
  await prisma.statementLineItem.create({
    data: {
      statementId: statement.id,
      date: new Date(today.getFullYear(), today.getMonth(), 12),
      category: "commission",
      description: "PMI Commission (25%)",
      debit: 224000 * 0.25,
      runningBalance: Math.round(runningBalance),
    },
  });

  // Cleaning fee revenue
  runningBalance += 49000;
  await prisma.statementLineItem.create({
    data: {
      statementId: statement.id,
      date: new Date(today.getFullYear(), today.getMonth(), 12),
      category: "service",
      description: "Cleaning Fee",
      credit: 49000,
      runningBalance: Math.round(runningBalance),
    },
  });

  // Cleaning cost deduction
  runningBalance -= 35000;
  await prisma.statementLineItem.create({
    data: {
      statementId: statement.id,
      date: new Date(today.getFullYear(), today.getMonth(), 12),
      category: "expense",
      description: "Cleaning Cost - Maria Cleaner",
      debit: 35000,
      runningBalance: Math.round(runningBalance),
    },
  });

  // Update statement totals
  const currentBalance = Math.round(runningBalance - 125000);
  await prisma.ownerStatement.update({
    where: { id: statement.id },
    data: {
      currentBalance,
      totalBalance: Math.round(runningBalance),
      availableWithdrawal: Math.round(runningBalance - 50000),
    },
  });

  // Work Order
  await prisma.workOrder.create({
    data: {
      propertyId: property.id,
      createdByUserId: manager.id,
      assignedToUserId: vendor.id,
      status: "scheduled",
      description: "Pool pump making unusual noise. Needs inspection and possible replacement.",
      scheduledDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 3),
    },
  });

  // Notifications
  await prisma.notification.create({
    data: {
      userId: admin.id,
      type: "new_reservation",
      title: "New Reservation",
      body: "Emily Davis booked BV 4456 Monado for 5 nights via VRBO",
      linkUrl: "/reservations",
    },
  });

  await prisma.notification.create({
    data: {
      userId: manager.id,
      type: "cleaning_scheduled",
      title: "Cleaning Scheduled",
      body: "Cleaning for BV 4456 Monado scheduled for checkout day",
      linkUrl: "/work-orders",
    },
  });

  // Holiday
  await prisma.holiday.create({
    data: {
      companyId: company.id,
      name: "Independence Day",
      startDate: new Date(today.getFullYear(), 6, 4),
      endDate: new Date(today.getFullYear(), 6, 4),
    },
  });

  console.log("Seed completed successfully!");
  console.log("\nLogin credentials:");
  console.log("  Admin:    admin@pmi.com / admin123");
  console.log("  Manager:  manager@pmi.com / manager123");
  console.log("  Owner:    owner@pmi.com / owner123");
  console.log("  Vendor:   cleaner@pmi.com / cleaner123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
