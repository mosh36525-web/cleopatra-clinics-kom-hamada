import { NextResponse } from "next/server";
import { readJsonFile, writeJsonFile } from "@/data/dbStorage";
import type { BookingRecord, BookingStatus } from "@/data/clinicStore";

const FILE_NAME = "bookings.json";

function normalizeSlot(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export async function GET() {
  const bookings = readJsonFile<BookingRecord[]>(FILE_NAME, []);
  return NextResponse.json({ bookings });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body?.patientName || !body?.phone || !body?.departmentName || !body?.day || !body?.time) {
      return NextResponse.json(
        { error: "برجاء استكمال بيانات الحجز المطلوبة" },
        { status: 400 }
      );
    }

    const bookings = readJsonFile<BookingRecord[]>(FILE_NAME, []);
    const deptId = String(body.departmentId || "").trim();
    const doctorId = body.doctorId ? String(body.doctorId).trim() : "";
    const day = normalizeSlot(String(body.day));
    const time = normalizeSlot(String(body.time));

    const hasConflict = bookings.some((b) => {
      if (b.status === "ملغي") return false;
      const sameDayAndTime = normalizeSlot(b.day) === day && normalizeSlot(b.time) === time;
      if (!sameDayAndTime) return false;
      if (doctorId && b.doctorId) {
        return b.doctorId === doctorId;
      }
      return b.departmentId === deptId;
    });

    if (hasConflict) {
      return NextResponse.json(
        { error: "هذا الموعد محجوز بالفعل، برجاء اختيار يوم أو فترة زمنية أخرى." },
        { status: 409 }
      );
    }

    const newBooking: BookingRecord = {
      id: `${Date.now()}`,
      patientName: String(body.patientName).trim(),
      phone: String(body.phone).trim(),
      departmentId: deptId,
      departmentName: String(body.departmentName).trim(),
      doctorId: doctorId || undefined,
      doctorName: body.doctorName ? String(body.doctorName).trim() : undefined,
      day,
      time,
      status: "قيد الانتظار",
    };

    const updated = [newBooking, ...bookings];
    writeJsonFile(FILE_NAME, updated);
    return NextResponse.json({ booking: newBooking, bookings: updated }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر حفظ الحجز" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const id = String(body?.id || "");
    const status = body?.status as BookingStatus;

    if (!id || !["قيد الانتظار", "مؤكد", "ملغي"].includes(status)) {
      return NextResponse.json({ error: "بيانات التحديث غير صحيحة" }, { status: 400 });
    }

    const bookings = readJsonFile<BookingRecord[]>(FILE_NAME, []);
    const updated = bookings.map((b) => (b.id === id ? { ...b, status } : b));
    writeJsonFile(FILE_NAME, updated);
    return NextResponse.json({ bookings: updated });
  } catch {
    return NextResponse.json({ error: "تعذر تحديث حالة الحجز" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "معرف الحجز مطلوب" }, { status: 400 });
    }

    const bookings = readJsonFile<BookingRecord[]>(FILE_NAME, []);
    const updated = bookings.filter((b) => b.id !== id);
    writeJsonFile(FILE_NAME, updated);
    return NextResponse.json({ bookings: updated });
  } catch {
    return NextResponse.json({ error: "تعذر حذف الحجز" }, { status: 500 });
  }
}
