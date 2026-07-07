import { NextResponse } from "next/server";
import { getDashboardStats, getVehicleTracks } from "@/lib/anpr";

export async function GET() {
  const [stats, tracks] = await Promise.all([
    getDashboardStats(),
    getVehicleTracks(20),
  ]);
  return NextResponse.json({ stats, tracks });
}
