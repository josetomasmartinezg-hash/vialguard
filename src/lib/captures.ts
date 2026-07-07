import { mkdir, writeFile } from "fs/promises";
import path from "path";
import type { MilesightNativeLpr } from "./milesight";

export async function persistMilesightImages(
  raw: MilesightNativeLpr,
  eventId: string
): Promise<string | null> {
  const image = raw.plate_image || raw.full_image;
  if (!image || image.length < 100) return null;

  try {
    const base64 = image.includes(",") ? image.split(",")[1] : image;
    const buffer = Buffer.from(base64, "base64");
    const dir = path.join(process.cwd(), "public", "captures");
    await mkdir(dir, { recursive: true });
    const filename = `${eventId}.jpg`;
    await writeFile(path.join(dir, filename), buffer);
    return `/captures/${filename}`;
  } catch {
    return null;
  }
}
