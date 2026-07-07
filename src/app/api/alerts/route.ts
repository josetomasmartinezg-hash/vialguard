import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const severity = searchParams.get("severity");
  const limit = Number(searchParams.get("limit") ?? 100);

  const alerts = await prisma.alert.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(severity ? { severity } : {}),
    },
    include: { camera: true, event: true },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return NextResponse.json({ alerts });
}
