import { NextResponse } from "next/server";
import { readJsonFile, writeJsonFile } from "@/data/dbStorage";
import { INITIAL_SETTINGS, type ClinicSettings } from "@/data/clinicStore";

const FILE_NAME = "settings.json";

export async function GET() {
  const settings = readJsonFile<ClinicSettings>(FILE_NAME, INITIAL_SETTINGS);
  return NextResponse.json({ settings });
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const current = readJsonFile<ClinicSettings>(FILE_NAME, INITIAL_SETTINGS);
    const updated: ClinicSettings = {
      phoneDisplay:
        typeof body?.phoneDisplay === "string" ? body.phoneDisplay.trim() : current.phoneDisplay,
      whatsappNumber:
        typeof body?.whatsappNumber === "string"
          ? body.whatsappNumber.trim()
          : current.whatsappNumber,
      googleMapsUrl:
        typeof body?.googleMapsUrl === "string" && body.googleMapsUrl.trim()
          ? body.googleMapsUrl.trim()
          : current.googleMapsUrl,
    };
    writeJsonFile(FILE_NAME, updated);
    return NextResponse.json({ settings: updated });
  } catch {
    return NextResponse.json({ error: "تعذر حفظ الإعدادات" }, { status: 500 });
  }
}
