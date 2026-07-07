import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    where: { organizationId: user.organizationId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      active: true,
      lastLoginAt: true,
      createdAt: true,
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ users });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const body = await request.json();
  const { email, name, role, password } = body as {
    email?: string;
    name?: string;
    role?: string;
    password?: string;
  };

  if (!email || !name || !role || !password) {
    return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
  }

  const created = await prisma.user.create({
    data: {
      email: email.toLowerCase().trim(),
      name,
      role,
      passwordHash: await hashPassword(password),
      organizationId: user.organizationId,
    },
    select: { id: true, email: true, name: true, role: true, active: true },
  });

  await logAudit({
    userId: user.id,
    action: "create",
    entity: "user",
    entityId: created.id,
    details: { email: created.email, role: created.role },
  });

  return NextResponse.json({ user: created });
}
