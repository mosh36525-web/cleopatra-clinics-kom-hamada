import { NextResponse } from "next/server";
import { readJsonFile, writeJsonFile } from "@/data/dbStorage";
import { INITIAL_DOCTORS, type DoctorProfile } from "@/data/clinicStore";

const FILE_NAME = "doctors.json";

export async function GET() {
  const doctors = readJsonFile<DoctorProfile[]>(FILE_NAME, INITIAL_DOCTORS);
  return NextResponse.json({ doctors });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body?.name || !body?.departmentId) {
      return NextResponse.json({ error: "اسم الطبيب والتخصص مطلوبان" }, { status: 400 });
    }

    const doctors = readJsonFile<DoctorProfile[]>(FILE_NAME, INITIAL_DOCTORS);
    const newDoctor: DoctorProfile = {
      id: `doc-${Date.now()}`,
      name: String(body.name).trim(),
      departmentId: String(body.departmentId).trim(),
      phone: String(body.phone || "").trim(),
      availableDays: Array.isArray(body.availableDays) && body.availableDays.length > 0
        ? body.availableDays.map(String)
        : ["السبت"],
      timeSlots: Array.isArray(body.timeSlots) && body.timeSlots.length > 0
        ? body.timeSlots.map(String)
        : ["12:00 م", "02:00 م"],
      active: true,
    };

    const updated = [newDoctor, ...doctors];
    writeJsonFile(FILE_NAME, updated);
    return NextResponse.json({ doctor: newDoctor, doctors: updated }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر إضافة الطبيب" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const id = String(body?.id || "");
    if (!id) {
      return NextResponse.json({ error: "معرف الطبيب مطلوب" }, { status: 400 });
    }

    const doctors = readJsonFile<DoctorProfile[]>(FILE_NAME, INITIAL_DOCTORS);
    const updated = doctors.map((doc) =>
      doc.id === id
        ? {
            ...doc,
            active: typeof body.active === "boolean" ? body.active : doc.active,
            name: typeof body.name === "string" && body.name.trim() ? body.name.trim() : doc.name,
            phone: typeof body.phone === "string" ? body.phone.trim() : doc.phone,
          }
        : doc
    );
    writeJsonFile(FILE_NAME, updated);
    return NextResponse.json({ doctors: updated });
  } catch {
    return NextResponse.json({ error: "تعذر تحديث بيانات الطبيب" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "معرف الطبيب مطلوب" }, { status: 400 });
    }

    const doctors = readJsonFile<DoctorProfile[]>(FILE_NAME, INITIAL_DOCTORS);
    const updated = doctors.filter((doc) => doc.id !== id);
    writeJsonFile(FILE_NAME, updated);
    return NextResponse.json({ doctors: updated });
  } catch {
    return NextResponse.json({ error: "تعذر حذف الطبيب" }, { status: 500 });
  }
}
