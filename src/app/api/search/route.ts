import { NextRequest, NextResponse } from "next/server";
import { searchEvents, searchPlateHistory } from "@/lib/search";
import { getVehicleTracks } from "@/lib/anpr";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const plate = searchParams.get("plate");
  const mode = searchParams.get("mode");

  if (plate) {
    const result = await searchPlateHistory(plate);
    return NextResponse.json(result);
  }

  if (mode === "tracks") {
    const tracks = await getVehicleTracks(100);
    return NextResponse.json({ tracks });
  }

  const events = await searchEvents({
    plate: searchParams.get("q") ?? undefined,
    cameraId: searchParams.get("cameraId") ?? undefined,
    zone: searchParams.get("zone") ?? undefined,
    from: searchParams.get("from") ?? undefined,
    to: searchParams.get("to") ?? undefined,
    limit: Number(searchParams.get("limit") ?? 100),
  });

  return NextResponse.json({ events });
}
