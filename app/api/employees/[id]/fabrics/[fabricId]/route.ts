import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { isValidAmount, isValidPositiveInteger } from "@/lib/validation";

type Context = { params: Promise<{ id: string; fabricId: string }> };

async function getScopedFabric(employeeId: string, fabricId: string, organizationId: string) {
  return prisma.fabric.findFirst({ where: { id: fabricId, employeeId, organizationId } });
}

export async function PUT(req: NextRequest, context: Context) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!user.organizationId) return NextResponse.json({ error: "Organization not found" }, { status: 403 });
  const { id, fabricId } = await context.params;
  const current = await getScopedFabric(id, fabricId, user.organizationId);
  if (!current) return NextResponse.json({ error: "Fabric record not found" }, { status: 404 });
  let body: { cost?: unknown; count?: unknown; createdAt?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request body" }, { status: 400 }); }
  if (!isValidAmount(body.cost, false) || !isValidPositiveInteger(body.count)) {
    return NextResponse.json({ error: "Cost and count must be positive values" }, { status: 400 });
  }
  const createdAt = body.createdAt ? new Date(String(body.createdAt)) : current.createdAt;
  if (Number.isNaN(createdAt.getTime())) return NextResponse.json({ error: "Invalid fabric date" }, { status: 400 });
  const cost = Number(body.cost);
  const count = Number(body.count);
  const updated = await prisma.fabric.update({ where: { id: fabricId }, data: { cost, count, earning: cost * count, createdAt } });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, context: Context) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!user.organizationId) return NextResponse.json({ error: "Organization not found" }, { status: 403 });
  const { id, fabricId } = await context.params;
  const current = await getScopedFabric(id, fabricId, user.organizationId);
  if (!current) return NextResponse.json({ error: "Fabric record not found" }, { status: 404 });
  await prisma.fabric.delete({ where: { id: fabricId } });
  return NextResponse.json({ success: true });
}
