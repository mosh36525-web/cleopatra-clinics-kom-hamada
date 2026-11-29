"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CLINIC_INFO, DEPARTMENTS } from "@/data/clinicData";
import {
  BookingRecord,
  BookingStatus,
  ClinicSettings,
  DoctorProfile,
  INITIAL_DOCTORS,
  INITIAL_SETTINGS,
  buildWhatsappUrl,
  getDepartmentById,
} from "@/data/clinicStore";

const ALL_DAYS = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"];
const DEFAULT_SLOTS_TEXT = "11:00 ص, 01:00 م, 03:00 م";

export default function AdminPage() {
  const [doctors, setDoctors] = useState<DoctorProfile[]>(INITIAL_DOCTORS);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [settings, setSettings] = useState<ClinicSettings>(INITIAL_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState("");

  // نموذج إضافة طبيب جديد
  const [docName, setDocName] = useState("");
  const [docDeptId, setDocDeptId] = useState(DEPARTMENTS[0].id);
  const [docPhone, setDocPhone] = useState("");
  const [docDays, setDocDays] = useState<string[]>(["السبت", "الإثنين", "الأربعاء"]);
  const [docSlotsText, setDocSlotsText] = useState(DEFAULT_SLOTS_TEXT);
  const [docFeedback, setDocFeedback] = useState("");

  // فلاتر الحجوزات
  const [filterDeptId, setFilterDeptId] = useState("all");
  const [filterStatus, setFilterStatus] = useState<"all" | BookingStatus>("all");

  useEffect(() => {
    async function loadAll() {
      try {
        const [docsRes, bookingsRes, settingsRes] = await Promise.all([
          fetch("/api/doctors", { cache: "no-store" }),
          fetch("/api/bookings", { cache: "no-store" }),
          fetch("/api/settings", { cache: "no-store" }),
        ]);

        if (docsRes.ok) {
          const docsData = await docsRes.json();
          if (Array.isArray(docsData.doctors)) setDoctors(docsData.doctors);
        }
        if (bookingsRes.ok) {
          const bookingsData = await bookingsRes.json();
          if (Array.isArray(bookingsData.bookings)) setBookings(bookingsData.bookings);
        }
        if (settingsRes.ok) {
          const settingsData = await settingsRes.json();
          if (settingsData.settings) {
            setSettings({ ...INITIAL_SETTINGS, ...settingsData.settings });
          }
        }
      } catch {
        // تجاهل أخطاء الشبكة المؤقتة
      } finally {
        setLoading(false);
      }
    }
    loadAll();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSavedMsg("");
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      const data = await res.json();
      setSettings(data.settings);
      setSettingsSavedMsg("تم حفظ أرقام التواصل على السيرفر بنجاح.");
    }
  };

  const toggleDay = (day: string) => {
    setDocDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleAddDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) return;

    const slots = docSlotsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch("/api/doctors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: docName.trim(),
        departmentId: docDeptId,
        phone: docPhone.trim() || settings.phoneDisplay,
        availableDays: docDays.length > 0 ? docDays : ["السبت"],
        timeSlots: slots.length > 0 ? slots : ["12:00 م", "02:00 م"],
      }),
    });

    if (res.ok) {
      const data = await res.json();
      setDoctors(data.doctors);
      setDocFeedback(
        `تمت إضافة (${data.doctor.name}) في قسم (${getDepartmentById(data.doctor.departmentId).name}) وحفظه على السيرفر.`
      );
      setDocName("");
      setDocPhone("");
    }
  };

  const handleToggleDoctorActive = async (doc: DoctorProfile) => {
    const res = await fetch("/api/doctors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: doc.id, active: !doc.active }),
    });
    if (res.ok) {
      const data = await res.json();
      setDoctors(data.doctors);
    }
  };

  const handleDeleteDoctor = async (id: string) => {
    const res = await fetch(`/api/doctors?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      setDoctors(data.doctors);
    }
  };

  const handleBookingStatusChange = async (id: string, nextStatus: BookingStatus) => {
    const res = await fetch("/api/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: nextStatus }),
    });
    if (res.ok) {
      const data = await res.json();
      setBookings(data.bookings);
    }
  };

  const handleDeleteBooking = async (id: string) => {
    const res = await fetch(`/api/bookings?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      setBookings(data.bookings);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    const matchDept = filterDeptId === "all" || b.departmentId === filterDeptId;
    const matchStatus = filterStatus === "all" || b.status === filterStatus;
    return matchDept && matchStatus;
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt={CLINIC_INFO.nameAr}
              className="w-11 h-11 rounded-xl object-contain border border-slate-200 bg-white p-1"
            />
            <div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-900 text-white">
                لوحة الإدارة والسكرتارية
              </span>
              <h1 className="text-lg font-extrabold text-slate-900 mt-0.5">
                {CLINIC_INFO.nameAr} — {CLINIC_INFO.cityAr}
              </h1>
            </div>
          </div>

          <Link
            href="/"
            className="text-xs sm:text-sm font-bold px-4 py-2 rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-100 transition"
          >
            العودة لصفحة المريض
          </Link>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 py-8 space-y-8">
        {loading && (
          <p className="text-xs font-semibold text-slate-500">جاري تحميل البيانات من السيرفر...</p>
        )}

        {/* إعدادات أرقام التواصل */}
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              أرقام التواصل والواتساب للمجمع
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              يتم حفظ الأرقام في ملفات البيانات على السيرفر وتظهر في الموقع وروابط واتساب
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                رقم الهاتف الظاهر
              </label>
              <input
                type="text"
                dir="ltr"
                value={settings.phoneDisplay}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, phoneDisplay: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                رقم واتساب (مع كود الدولة مثل 2010xxxxxxxx)
              </label>
              <input
                type="text"
                dir="ltr"
                value={settings.whatsappNumber}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, whatsappNumber: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
            >
              حفظ الأرقام
            </button>
            {settingsSavedMsg && (
              <span className="text-xs font-semibold text-emerald-700">{settingsSavedMsg}</span>
            )}
          </div>
        </form>

        {/* إضافة وإدارة الأطباء */}
        <section className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddDoctor}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-xl font-extrabold text-slate-900">إضافة طبيب / مسؤول قسم</h2>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                اسم الطبيب أو الفريق
              </label>
              <input
                type="text"
                required
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                placeholder="مثال: د. أحمد حسن"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                التخصص / القسم
              </label>
              <select
                value={docDeptId}
                onChange={(e) => setDocDeptId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                رقم هاتف / واتساب الطبيب (اختياري)
              </label>
              <input
                type="tel"
                dir="ltr"
                value={docPhone}
                onChange={(e) => setDocPhone(e.target.value)}
                placeholder="01xxxxxxxxx"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                أيام العمل
              </label>
              <div className="flex flex-wrap gap-2">
                {ALL_DAYS.map((day) => {
                  const active = docDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        active
                          ? "bg-rose-700 text-white border-rose-700"
                          : "bg-slate-50 text-slate-700 border-slate-300"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                المواعيد (افصل بينها بفاصلة)
              </label>
              <input
                type="text"
                value={docSlotsText}
                onChange={(e) => setDocSlotsText(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition cursor-pointer"
            >
              إضافة الطبيب للتخصص
            </button>

            {docFeedback && (
              <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                {docFeedback}
              </p>
            )}
          </form>

          {/* قائمة الأطباء الحاليين */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900">
              الأطباء والفرق المسجلة ({doctors.length})
            </h2>

            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {doctors.map((doc) => {
                const dept = getDepartmentById(doc.departmentId);
                return (
                  <div
                    key={doc.id}
                    className="border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900 text-sm">{doc.name}</p>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            doc.active
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {doc.active ? "متاح" : "متوقف"}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-rose-700">{dept.name}</p>
                      <p className="text-xs text-slate-600">
                        الأيام: {doc.availableDays.join("، ")} | المواعيد:{" "}
                        {doc.timeSlots.join("، ")}
                      </p>
                      <p className="text-xs text-slate-500" dir="ltr">
                        {doc.phone}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleDoctorActive(doc)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-800 transition cursor-pointer"
                      >
                        {doc.active ? "إيقاف" : "تفعيل"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDoctor(doc.id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 text-xs font-bold transition cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* إدارة الحجوزات */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-slate-900">
              سجل الحجوزات ({filteredBookings.length})
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterDeptId}
                onChange={(e) => setFilterDeptId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800"
              >
                <option value="all">كل الأقسام</option>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as "all" | BookingStatus)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800"
              >
                <option value="all">كل الحالات</option>
                <option value="قيد الانتظار">قيد الانتظار</option>
                <option value="مؤكد">مؤكد</option>
                <option value="ملغي">ملغي</option>
              </select>
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">لا توجد حجوزات مطابقة حالياً.</p>
          ) : (
            <div className="space-y-2.5">
              {filteredBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 rounded-xl px-4 py-3 bg-slate-50/70 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-bold text-slate-900 text-sm">{b.patientName}</p>
                    <p className="text-slate-700">
                      {b.departmentName}
                      {b.doctorName ? ` — ${b.doctorName}` : ""} | {b.day} ({b.time})
                    </p>
                    <p className="text-slate-500" dir="ltr">
                      {b.phone}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={buildWhatsappUrl(settings.whatsappNumber, b)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold transition"
                    >
                      واتساب
                    </a>
                    <select
                      value={b.status}
                      onChange={(e) =>
                        handleBookingStatusChange(b.id, e.target.value as BookingStatus)
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-800"
                    >
                      <option value="قيد الانتظار">قيد الانتظار</option>
                      <option value="مؤكد">مؤكد</option>
                      <option value="ملغي">ملغي</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteBooking(b.id)}
                      className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 font-bold transition cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
