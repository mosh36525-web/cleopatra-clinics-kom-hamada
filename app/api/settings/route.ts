import { NextResponse } from "next/server";
import { getSettingsFromDb, saveSettingsToDb } from "@/data/dbStorage";
import { INITIAL_SETTINGS, type ClinicSettings } from "@/data/clinicStore";

export async function GET() {
  try {
    const settings = await getSettingsFromDb();
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("GET /api/settings error:", error);
    return NextResponse.json(
      { error: "تعذر تحميل إعدادات العيادة" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const current = await getSettingsFromDb();

    const updated: ClinicSettings = {
      phoneDisplay: String(
        body.phoneDisplay ?? current.phoneDisplay ?? INITIAL_SETTINGS.phoneDisplay
      ).trim(),
      whatsappNumber: String(
        body.whatsappNumber ??
          current.whatsappNumber ??
          INITIAL_SETTINGS.whatsappNumber
      ).trim(),
      tagline: String(
        body.tagline ?? current.tagline ?? INITIAL_SETTINGS.tagline
      ).trim(),
      googleMapsUrl: String(
        body.googleMapsUrl ??
          current.googleMapsUrl ??
          INITIAL_SETTINGS.googleMapsUrl
      ).trim(),
    };

    const saved = await saveSettingsToDb(updated);
    return NextResponse.json({ settings: saved });
  } catch (error) {
    console.error("PUT /api/settings error:", error);
    return NextResponse.json(
      { error: "تعذر حفظ إعدادات العيادة" },
      { status: 500 }
    );
  }
}
