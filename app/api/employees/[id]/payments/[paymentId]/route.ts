import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { isValidAmount } from "@/lib/validation";

type Context = { params: Promise<{ id: string; paymentId: string }> };

async function getScopedPayment(employeeId: string, paymentId: string, organizationId: string) {
  return prisma.payment.findFirst({ where: { id: paymentId, employeeId, organizationId } });
}

export async function PUT(req: NextRequest, context: Context) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!user.organizationId) return NextResponse.json({ error: "Organization not found" }, { status: 403 });
  const { id, paymentId } = await context.params;
  const current = await getScopedPayment(id, paymentId, user.organizationId);
  if (!current) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  let body: { amount?: unknown; note?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request body" }, { status: 400 }); }
  if (!isValidAmount(body.amount, false) || (body.note !== undefined && body.note !== null && typeof body.note !== "string")) {
    return NextResponse.json({ error: "Enter a valid payment amount and note" }, { status: 400 });
  }
  const amount = Number(body.amount);
  const updated = await prisma.payment.update({ where: { id: paymentId }, data: { amount, balance: current.totalEarning - current.donation - amount, note: typeof body.note === "string" ? body.note.trim() || null : current.note } });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, context: Context) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!user.organizationId) return NextResponse.json({ error: "Organization not found" }, { status: 403 });
  const { id, paymentId } = await context.params;
  const current = await getScopedPayment(id, paymentId, user.organizationId);
  if (!current) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  await prisma.payment.delete({ where: { id: paymentId } });
  return NextResponse.json({ success: true });
}
