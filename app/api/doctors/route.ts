import { NextResponse } from "next/server";
import { getDoctorsFromDb, saveDoctorsToDb } from "@/data/dbStorage";
import type { DoctorProfile } from "@/data/clinicStore";

export async function GET() {
  try {
    const doctors = await getDoctorsFromDb();
    return NextResponse.json({ doctors });
  } catch (error) {
    console.error("GET /api/doctors error:", error);
    return NextResponse.json(
      { error: "تعذر تحميل بيانات العيادات والأطباء" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const doctors = body.doctors as DoctorProfile[] | undefined;

    if (!Array.isArray(doctors)) {
      return NextResponse.json(
        { error: "قائمة العيادات والأطباء غير صالحة" },
        { status: 400 }
      );
    }

    const saved = await saveDoctorsToDb(doctors);
    return NextResponse.json({ doctors: saved });
  } catch (error) {
    console.error("PUT /api/doctors error:", error);
    return NextResponse.json(
      { error: "تعذر حفظ بيانات العيادات والأطباء" },
      { status: 500 }
    );
  }
}
