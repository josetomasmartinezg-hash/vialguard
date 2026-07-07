import { NextRequest, NextResponse } from "next/server";
import { getPlateTrack } from "@/lib/tracking";
import { getVehicleTracks } from "@/lib/anpr";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const plate = searchParams.get("plate");

  if (plate) {
    const hours = Number(searchParams.get("hours") ?? 24);
    const track = await getPlateTrack(plate, { hours });
    if (!track) {
      return NextResponse.json(
        { error: "Sin lecturas para esta placa en el período indicado" },
        { status: 404 }
      );
    }
    return NextResponse.json({ track });
  }

  const tracks = await getVehicleTracks(100);
  return NextResponse.json({ tracks });
}
