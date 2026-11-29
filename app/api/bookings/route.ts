import { NextResponse } from "next/server";
import {
  createBookingInDb,
  deleteBookingInDb,
  getBookingsFromDb,
  updateBookingStatusInDb,
} from "@/data/dbStorage";
import type { BookingRecord, BookingStatus } from "@/data/clinicStore";

export async function GET() {
  try {
    const bookings = await getBookingsFromDb();
    return NextResponse.json({ bookings });
  } catch (error) {
    console.error("GET /api/bookings error:", error);
    return NextResponse.json(
      { error: "تعذر تحميل الحجوزات من قاعدة البيانات" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const patientName = String(body.patientName ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const departmentId = String(body.departmentId ?? "").trim();
    const departmentName = String(body.departmentName ?? "").trim();
    const day = String(body.day ?? "").trim();
    const timeSlot = String(body.timeSlot ?? "").trim();
    const notes = body.notes ? String(body.notes).trim() : undefined;

    if (!patientName || !phone || !departmentId || !day || !timeSlot) {
      return NextResponse.json(
        { error: "يرجى استكمال جميع بيانات الحجز المطلوبة" },
        { status: 400 }
      );
    }

    const newBooking: BookingRecord = {
      id: `BK-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .slice(2, 6)
        .toUpperCase()}`,
      patientName,
      phone,
      departmentId,
      departmentName: departmentName || departmentId,
      day,
      timeSlot,
      notes,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    const created = await createBookingInDb(newBooking);
    return NextResponse.json({ booking: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/bookings error:", error);
    return NextResponse.json(
      { error: "تعذر حفظ الحجز في قاعدة البيانات" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const id = String(body.id ?? "").trim();
    const status = body.status as BookingStatus;

    if (!id || !["pending", "confirmed", "cancelled"].includes(status)) {
      return NextResponse.json(
        { error: "بيانات تحديث حالة الحجز غير صالحة" },
        { status: 400 }
      );
    }

    const updated = await updateBookingStatusInDb(id, status);
    if (!updated) {
      return NextResponse.json({ error: "الحجز غير موجود" }, { status: 404 });
    }

    return NextResponse.json({ booking: updated });
  } catch (error) {
    console.error("PATCH /api/bookings error:", error);
    return NextResponse.json(
      { error: "تعذر تحديث حالة الحجز" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = String(searchParams.get("id") ?? "").trim();

    if (!id) {
      return NextResponse.json({ error: "معرف الحجز مطلوب" }, { status: 400 });
    }

    const deleted = await deleteBookingInDb(id);
    if (!deleted) {
      return NextResponse.json({ error: "الحجز غير موجود" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/bookings error:", error);
    return NextResponse.json(
      { error: "تعذر حذف الحجز" },
      { status: 500 }
    );
  }
}
