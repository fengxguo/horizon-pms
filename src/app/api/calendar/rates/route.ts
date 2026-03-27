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
  const start = searchParams.get("start");
  const end = searchParams.get("end");

  if (!propertyId || !start || !end) {
    return NextResponse.json(
      { error: "propertyId, start, and end are required" },
      { status: 400 }
    );
  }

  const startDate = new Date(start);
  const endDate = new Date(end);

  // Find all rate ranges that overlap with the requested period
  const rateRanges = await prisma.nightlyRateRange.findMany({
    where: {
      propertyId,
      startDate: { lte: endDate },
      endDate: { gte: startDate },
    },
    orderBy: { startDate: "asc" },
  });

  // Expand rate ranges into individual dates
  const rates: { date: string; rate: number; minNights: number }[] = [];
  const current = new Date(startDate);

  while (current < endDate) {
    const dateStr = current.toISOString().split("T")[0];
    let rate = 0;
    let minNights = 1;

    // Find the applicable rate range for this date (last matching wins)
    for (const range of rateRanges) {
      const rangeStart = new Date(range.startDate);
      const rangeEnd = new Date(range.endDate);
      if (current >= rangeStart && current <= rangeEnd) {
        rate = range.rate;
        minNights = range.minNights;
      }
    }

    rates.push({ date: dateStr, rate, minNights });
    current.setDate(current.getDate() + 1);
  }

  return NextResponse.json({ success: true, data: rates });
}
