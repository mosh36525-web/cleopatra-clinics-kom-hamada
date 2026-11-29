"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CLINIC_INFO } from "@/data/clinicData";
import {
  buildWhatsappUrl,
  INITIAL_DOCTORS,
  INITIAL_SETTINGS,
  type BookingRecord,
  type BookingStatus,
  type ClinicSettings,
  type DoctorProfile,
} from "@/data/clinicStore";

const ALL_DAYS = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"];
const DEFAULT_SLOTS_TEXT = "11:00 صباحاً, 01:00 عصراً, 03:00 عصراً";

export default function AdminPage() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [doctors, setDoctors] = useState<DoctorProfile[]>(INITIAL_DOCTORS);
  const [settings, setSettings] = useState<ClinicSettings>(INITIAL_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newDoctorLead, setNewDoctorLead] = useState("");
  const [newCategory, setNewCategory] = useState<"clinic" | "diagnostic">("clinic");
  const [newDescription, setNewDescription] = useState("");
  const [newDays, setNewDays] = useState<string[]>(["السبت", "الإثنين", "الأربعاء"]);
  const [newSlotsText, setNewSlotsText] = useState(DEFAULT_SLOTS_TEXT);

  async function loadAll() {
    setLoading(true);
    try {
      const [bRes, dRes, sRes] = await Promise.all([
        fetch("/api/bookings", { cache: "no-store" }),
        fetch("/api/doctors", { cache: "no-store" }),
        fetch("/api/settings", { cache: "no-store" }),
      ]);

      if (bRes.ok) {
        const bData = await bRes.json();
        if (Array.isArray(bData.bookings)) setBookings(bData.bookings);
      }
      if (dRes.ok) {
        const dData = await dRes.json();
        if (Array.isArray(dData.doctors) && dData.doctors.length > 0) {
          setDoctors(dData.doctors);
        }
      }
      if (sRes.ok) {
        const sData = await sRes.json();
        if (sData.settings) {
          setSettings((prev) => ({ ...prev, ...sData.settings }));
        }
      }
    } catch {
      setStatusMessage("تعذر تحميل بعض البيانات من قاعدة البيانات.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleBookingStatus(id: string, status: BookingStatus) {
    try {
      const res = await fetch("/api/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setBookings((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status } : item))
        );
        setStatusMessage("تم تحديث حالة الحجز بنجاح.");
      }
    } catch {
      setStatusMessage("تعذر تحديث حالة الحجز.");
    }
  }

  async function handleDeleteBooking(id: string) {
    try {
      const res = await fetch(`/api/bookings?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setBookings((prev) => prev.filter((item) => item.id !== id));
        setStatusMessage("تم حذف الحجز.");
      }
    } catch {
      setStatusMessage("تعذر حذف الحجز.");
    }
  }

  async function persistDoctors(nextList: DoctorProfile[], msg: string) {
    setDoctors(nextList);
    try {
      const res = await fetch("/api/doctors", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doctors: nextList }),
      });
      if (res.ok) {
        setStatusMessage(msg);
      } else {
        setStatusMessage("تعذر حفظ تغييرات الأقسام.");
      }
    } catch {
      setStatusMessage("حدث خطأ أثناء حفظ الأقسام.");
    }
  }

  async function handleAddDepartment() {
    const cleanName = newName.trim();
    if (!cleanName) {
      setStatusMessage("يرجى إدخال اسم العيادة أو القسم أولاً.");
      return;
    }

    const id = `${cleanName
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
      .replace(/^-|-$/g, "")}-${Date.now().toString(36)}`;

    const slots = newSlotsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const createdDept: DoctorProfile = {
      id,
      departmentId: id,
      name: cleanName,
      category: newCategory,
      doctorOrLead: newDoctorLead.trim() || `فريق ${cleanName}`,
      shortDescription:
        newDescription.trim() || `رعاية وخدمات طبية متخصصة في قسم ${cleanName}.`,
      highlights: ["حجز مسبق", "متابعة منظمة"],
      availableDays: newDays.length > 0 ? newDays : ["السبت"],
      timeSlots: slots.length > 0 ? slots : ["12:00 ظهراً", "02:00 عصراً"],
      active: true,
    };

    const nextDoctors = [...doctors, createdDept];
    setNewName("");
    setNewDoctorLead("");
    setNewDescription("");
    await persistDoctors(nextDoctors, "تمت إضافة القسم الجديد وحفظه في قاعدة البيانات.");
  }

  async function handleToggleDepartmentActive(deptId: string) {
    const nextDoctors = doctors.map((d) =>
      d.id === deptId ? { ...d, active: d.active === false ? true : false } : d
    );
    await persistDoctors(nextDoctors, "تم تحديث حالة تفعيل القسم.");
  }

  async function handleSaveSettings() {
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.settings) setSettings(data.settings);
        setStatusMessage("تم حفظ إعدادات العيادة بنجاح.");
      } else {
        setStatusMessage("تعذر حفظ إعدادات العيادة.");
      }
    } catch {
      setStatusMessage("حدث خطأ أثناء حفظ الإعدادات.");
    }
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100"
    >
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              لوحة إدارة {CLINIC_INFO.nameAr}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              إدارة الحجوزات، العيادات والخدمات، وإعدادات التواصل
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={loadAll}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              تحديث البيانات
            </button>
            <Link
              href="/"
              className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
            >
              العودة للموقع
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        {statusMessage && (
          <div className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-800 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
            {statusMessage}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">الحجوزات المسجلة ({bookings.length})</h2>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">جاري تحميل الحجوزات...</p>
          ) : bookings.length === 0 ? (
            <p className="text-sm text-slate-500">لا توجد حجوزات مسجلة حالياً.</p>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => {
                const slot = b.timeSlot || b.time || "";
                const waUrl = buildWhatsappUrl(
                  settings.whatsappNumber || CLINIC_INFO.whatsappNumber,
                  `مرحباً ${b.patientName}، نؤكد طلب حجزكم في ${CLINIC_INFO.nameAr} بقسم (${b.departmentName}) يوم ${b.day} الساعة ${slot}.`
                );

                return (
                  <div
                    key={b.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800 md:flex-row md:items-center"
                  >
                    <div className="space-y-1 text-xs sm:text-sm">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {b.patientName}{" "}
                        <span className="font-normal text-slate-500">({b.phone})</span>
                      </div>
                      <div className="text-slate-600 dark:text-slate-300">
                        القسم: <span className="font-semibold">{b.departmentName}</span>
                        {b.doctorName ? ` — ${b.doctorName}` : ""} | اليوم: {b.day} | الموعد:{" "}
                        {slot}
                      </div>
                      <div className="text-xs text-slate-500">
                        رقم الحجز: {b.id} • الحالة:{" "}
                        <span className="font-semibold">{b.status}</span>
                        {b.notes ? ` • ملاحظات: ${b.notes}` : ""}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => handleBookingStatus(b.id, "confirmed")}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                      >
                        تأكيد
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBookingStatus(b.id, "cancelled")}
                        className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700"
                      >
                        إلغاء
                      </button>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg border border-emerald-600 px-3 py-1.5 font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400"
                      >
                        واتساب
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteBooking(b.id)}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-lg font-bold">إدارة العيادات والأقسام التشخيصية</h2>

          <div className="mb-6 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950 md:grid-cols-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="اسم القسم الجديد (مثال: عيادة العظام)"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="text"
              value={newDoctorLead}
              onChange={(e) => setNewDoctorLead(e.target.value)}
              placeholder="اسم الطبيب أو الفريق المسؤول"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <select
              value={newCategory}
              onChange={(e) =>
                setNewCategory(e.target.value as "clinic" | "diagnostic")
              }
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="clinic">عيادة تخصصية</option>
              <option value="diagnostic">معمل / أشعة تشخيصية</option>
            </select>
            <input
              type="text"
              value={newSlotsText}
              onChange={(e) => setNewSlotsText(e.target.value)}
              placeholder="الفترات مفصولة بفاصلة"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="text"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="وصف مختصر للقسم"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 md:col-span-2"
            />

            <div className="flex flex-wrap gap-2 md:col-span-2">
              {ALL_DAYS.map((day) => {
                const checked = newDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() =>
                      setNewDays((prev) =>
                        prev.includes(day)
                          ? prev.filter((d) => d !== day)
                          : [...prev, day]
                      )
                    }
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      checked
                        ? "bg-teal-600 text-white"
                        : "border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="md:col-span-2">
              <button
                type="button"
                onClick={handleAddDepartment}
                className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-700"
              >
                إضافة القسم وحفظه
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {doctors.map((dept) => {
              const isActive = dept.active !== false;
              return (
                <div
                  key={dept.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {dept.name}{" "}
                      <span className="text-xs font-normal text-slate-500">
                        ({dept.doctorOrLead})
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      الأيام: {dept.availableDays.join("، ")} | الفترات:{" "}
                      {dept.timeSlots.join(" - ")}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleDepartmentActive(dept.id)}
                    className={`rounded-xl px-4 py-2 text-xs font-semibold ${
                      isActive
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {isActive ? "مفعل" : "متوقف"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-lg font-bold">إعدادات العيادة والتواصل</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">رقم الهاتف الظاهر</label>
              <input
                type="text"
                value={settings.phoneDisplay}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, phoneDisplay: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                رقم واتساب (بالكود الدولي بدون +)
              </label>
              <input
                type="text"
                value={settings.whatsappNumber}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, whatsappNumber: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold">الشعار النصي</label>
              <input
                type="text"
                value={settings.tagline}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, tagline: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold">رابط خرائط جوجل</label>
              <input
                type="text"
                value={settings.googleMapsUrl}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, googleMapsUrl: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={handleSaveSettings}
                className="rounded-xl bg-teal-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-teal-700"
              >
                حفظ الإعدادات
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
