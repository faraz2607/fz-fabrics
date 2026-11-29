import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const start = searchParams.get("start");
  const end = searchParams.get("end");

  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!user.organizationId) return NextResponse.json({ error: "Organization not found" }, { status: 403 });

    const where: { organizationId: string; createdAt?: { gte: Date; lte: Date } } = {
      organizationId: user.organizationId,
    };
    const startDate = start ? new Date(start) : null;
    const endDate = end ? new Date(end) : null;
    if (startDate && endDate) {
      if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || startDate > endDate) {
        return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
      }
      where.createdAt = { gte: startDate, lte: endDate };
    }

    const fabrics = await prisma.fabric.findMany({
      where,
      select: { createdAt: true, count: true },
      orderBy: { createdAt: "asc" },
    });
    const weeklyCounts = new Map<string, number>();
    for (const fabric of fabrics) {
      const week = new Date(fabric.createdAt);
      week.setUTCHours(0, 0, 0, 0);
      week.setUTCDate(week.getUTCDate() - ((week.getUTCDay() + 6) % 7));
      const key = week.toISOString().slice(0, 10);
      weeklyCounts.set(key, (weeklyCounts.get(key) ?? 0) + fabric.count);
    }
    if (startDate && endDate) {
      const week = new Date(startDate);
      week.setUTCHours(0, 0, 0, 0);
      week.setUTCDate(week.getUTCDate() - ((week.getUTCDay() + 6) % 7));
      const lastWeek = new Date(endDate);
      lastWeek.setUTCHours(0, 0, 0, 0);
      lastWeek.setUTCDate(lastWeek.getUTCDate() - ((lastWeek.getUTCDay() + 6) % 7));
      const result: { week: string; count: number }[] = [];
      while (week <= lastWeek) {
        const key = week.toISOString().slice(0, 10);
        result.push({ week: key, count: weeklyCounts.get(key) ?? 0 });
        week.setUTCDate(week.getUTCDate() + 7);
      }
      return NextResponse.json(result);
    }
    return NextResponse.json(Array.from(weeklyCounts, ([week, count]) => ({ week, count })));
  } catch (error) {
    console.error("Weekly fabric counts error:", error);
    return NextResponse.json({ error: "Failed to fetch weekly fabric counts" }, { status: 500 });
  }
}
