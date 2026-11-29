"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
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
  type GalleryPhoto,
} from "@/data/clinicStore";

const ALL_DAYS = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"];
const DEFAULT_SLOTS_TEXT = "11:00 صباحاً, 01:00 عصراً, 03:00 عصراً";
const ADMIN_AUTH_KEY = "cleopatra_admin_unlocked_v1";
const EXPECTED_PASS =
  process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "cleopatra2026";

function compressImageToDataUrl(file: File, maxWidth = 1100): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = reject;
      img.src = String(reader.result || "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function AdminPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [doctors, setDoctors] = useState<DoctorProfile[]>(INITIAL_DOCTORS);
  const [settings, setSettings] = useState<ClinicSettings>(INITIAL_SETTINGS);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [photoTitle, setPhotoTitle] = useState("");
  const [photoCaption, setPhotoCaption] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [newName, setNewName] = useState("");
  const [newDoctorLead, setNewDoctorLead] = useState("");
  const [newCategory, setNewCategory] = useState<"clinic" | "diagnostic">("clinic");
  const [newDescription, setNewDescription] = useState("");
  const [newDays, setNewDays] = useState<string[]>(["السبت", "الإثنين", "الأربعاء"]);
  const [newSlotsText, setNewSlotsText] = useState(DEFAULT_SLOTS_TEXT);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(ADMIN_AUTH_KEY) === "1") {
        setUnlocked(true);
      }
    } catch {
      // ignore storage issues
    }
  }, []);

  async function loadAll() {
    setLoading(true);
    try {
      const [bRes, dRes, sRes, gRes] = await Promise.all([
        fetch("/api/bookings", { cache: "no-store" }),
        fetch("/api/doctors", { cache: "no-store" }),
        fetch("/api/settings", { cache: "no-store" }),
        fetch("/api/gallery", { cache: "no-store" }),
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
      if (gRes.ok) {
        const gData = await gRes.json();
        if (Array.isArray(gData.photos)) setPhotos(gData.photos);
      }
    } catch {
      setStatusMessage("تعذر تحميل بعض البيانات من قاعدة البيانات.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (unlocked) {
      loadAll();
    }
  }, [unlocked]);

  function handleUnlockSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (passwordInput.trim() === EXPECTED_PASS) {
      setUnlocked(true);
      setAuthError(null);
      try {
        window.sessionStorage.setItem(ADMIN_AUTH_KEY, "1");
      } catch {
        // ignore storage issues
      }
    } else {
      setAuthError("كلمة المرور غير صحيحة.");
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoDataUrl(compressed);
      if (!photoTitle.trim()) {
        setPhotoTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
    } catch {
      setStatusMessage("تعذر قراءة الصورة المختارة.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleAddGalleryPhoto(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!photoDataUrl) {
      setStatusMessage("اختر صورة من جهازك أولاً.");
      return;
    }

    setUploadingPhoto(true);
    try {
      const res = await fetch("/api/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          src: photoDataUrl,
          title: photoTitle.trim() || "من داخل العيادة",
          caption: photoCaption.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage(data.error || "تعذر إضافة الصورة.");
      } else {
        setPhotos((prev) => [data.photo, ...prev]);
        setPhotoTitle("");
        setPhotoCaption("");
        setPhotoDataUrl("");
        setStatusMessage("تمت إضافة الصورة إلى الجاليري بنجاح.");
      }
    } catch {
      setStatusMessage("حدث خطأ أثناء حفظ الصورة.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleDeletePhoto(id: string) {
    try {
      const res = await fetch(`/api/gallery?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setPhotos((prev) => prev.filter((p) => p.id !== id));
        setStatusMessage("تم حذف الصورة من الجاليري.");
      }
    } catch {
      setStatusMessage("تعذر حذف الصورة.");
    }
  }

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

  if (!unlocked) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[#faf6ee] px-4 text-stone-900 dark:bg-[#0b0f17] dark:text-slate-100"
      >
        <form
          onSubmit={handleUnlockSubmit}
          className="w-full max-w-sm space-y-4 rounded-3xl border border-amber-800/20 bg-[#fffdf9] p-6 shadow-sm dark:border-amber-400/20 dark:bg-[#111827]"
        >
          <div className="text-center">
            <h1 className="text-lg font-extrabold text-amber-950 dark:text-amber-300">
              دخول الإدارة
            </h1>
            <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
              أدخل كلمة المرور للوصول إلى لوحة التحكم
            </p>
          </div>
          <input
            type="password"
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            placeholder="كلمة المرور"
            className="w-full rounded-xl border border-amber-900/20 bg-[#faf6ee] px-4 py-2.5 text-sm outline-none focus:border-amber-600 dark:border-slate-700 dark:bg-slate-800"
          />
          {authError && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {authError}
            </p>
          )}
          <button
            type="submit"
            className="w-full rounded-xl bg-gradient-to-l from-amber-600 to-amber-500 py-2.5 text-sm font-bold text-white hover:from-amber-700 hover:to-amber-600"
          >
            دخول
          </button>
          <div className="text-center">
            <Link href="/" className="text-xs text-stone-500 hover:underline">
              العودة للصفحة الرئيسية
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#faf6ee] text-stone-900 dark:bg-[#0b0f17] dark:text-slate-100"
    >
      <header className="border-b border-amber-900/15 bg-[#fffdf9] dark:border-amber-400/15 dark:bg-[#0f1623]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <div>
            <h1 className="text-lg font-extrabold text-amber-950 dark:text-amber-300">
              لوحة إدارة {CLINIC_INFO.nameAr}
            </h1>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              إدارة الحجوزات، صور الجاليري، الأقسام، والإعدادات
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={loadAll}
              className="rounded-xl border border-amber-800/25 px-3.5 py-2 text-xs font-bold hover:bg-amber-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              تحديث
            </button>
            <Link
              href="/"
              className="rounded-xl bg-gradient-to-l from-amber-600 to-amber-500 px-4 py-2 text-xs font-bold text-white"
            >
              العودة للموقع
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        {statusMessage && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-950 dark:border-amber-400/30 dark:bg-amber-950/50 dark:text-amber-200">
            {statusMessage}
          </div>
        )}

        <section className="rounded-2xl border border-amber-800/15 bg-[#fffdf9] p-6 shadow-sm dark:border-amber-400/15 dark:bg-[#111827]">
          <h2 className="mb-4 text-lg font-extrabold">صور الجاليري (من داخل العيادة)</h2>

          <form
            onSubmit={handleAddGalleryPhoto}
            className="mb-6 grid gap-4 rounded-2xl border border-amber-900/15 bg-[#faf6ee] p-4 dark:border-slate-800 dark:bg-slate-950 md:grid-cols-2"
          >
            <div>
              <label className="mb-1 block text-xs font-bold">اختر صورة من جهازك</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="w-full rounded-xl border border-amber-900/20 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">عنوان الصورة</label>
              <input
                type="text"
                value={photoTitle}
                onChange={(e) => setPhotoTitle(e.target.value)}
                placeholder="مثال: الاستقبال أو غرفة الكشف أو أشعة 4D"
                className="w-full rounded-xl border border-amber-900/20 bg-white px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-bold">وصف مختصر (اختياري)</label>
              <input
                type="text"
                value={photoCaption}
                onChange={(e) => setPhotoCaption(e.target.value)}
                placeholder="وصف قصير يظهر أسفل الصورة"
                className="w-full rounded-xl border border-amber-900/20 bg-white px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            {photoDataUrl && (
              <div className="md:col-span-2">
                <img
                  src={photoDataUrl}
                  alt="معاينة الصورة"
                  className="h-44 rounded-xl object-cover ring-1 ring-amber-500/30"
                />
              </div>
            )}
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={uploadingPhoto || !photoDataUrl}
                className="rounded-xl bg-gradient-to-l from-amber-600 to-amber-500 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                {uploadingPhoto ? "جاري الحفظ..." : "إضافة الصورة للجاليري"}
              </button>
            </div>
          </form>

          {photos.length === 0 ? (
            <p className="text-sm text-stone-500 dark:text-slate-400">
              لم يتم إضافة صور للجاليري بعد. ارفع أول صورة من النموذج بالأعلى لتظهر في الموقع.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="overflow-hidden rounded-2xl border border-amber-900/15 bg-[#faf6ee] dark:border-slate-800 dark:bg-slate-950"
                >
                  <img
                    src={photo.src}
                    alt={photo.title}
                    className="h-44 w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-2 p-3">
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold">{photo.title}</div>
                      {photo.caption && (
                        <div className="truncate text-[11px] text-stone-500">
                          {photo.caption}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(photo.id)}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-amber-800/15 bg-[#fffdf9] p-6 shadow-sm dark:border-amber-400/15 dark:bg-[#111827]">
          <h2 className="mb-4 text-lg font-extrabold">الحجوزات المسجلة ({bookings.length})</h2>
          {loading ? (
            <p className="text-sm text-stone-500">جاري التحميل...</p>
          ) : bookings.length === 0 ? (
            <p className="text-sm text-stone-500">لا توجد حجوزات مسجلة حالياً.</p>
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
                    className="flex flex-col justify-between gap-4 rounded-xl border border-amber-900/15 p-4 dark:border-slate-800 md:flex-row md:items-center"
                  >
                    <div className="space-y-1 text-xs sm:text-sm">
                      <div className="font-bold">
                        {b.patientName}{" "}
                        <span className="font-normal text-stone-500">({b.phone})</span>
                      </div>
                      <div className="text-stone-600 dark:text-slate-300">
                        القسم: <span className="font-semibold">{b.departmentName}</span> | اليوم:{" "}
                        {b.day} | الموعد: {slot}
                      </div>
                      <div className="text-xs text-stone-500">
                        رقم الحجز: {b.id} • الحالة: <span className="font-semibold">{b.status}</span>
                        {b.notes ? ` • ملاحظات: ${b.notes}` : ""}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => handleBookingStatus(b.id, "confirmed")}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white"
                      >
                        تأكيد
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBookingStatus(b.id, "cancelled")}
                        className="rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white"
                      >
                        إلغاء
                      </button>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg border border-emerald-600 px-3 py-1.5 font-bold text-emerald-700 dark:text-emerald-400"
                      >
                        واتساب
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteBooking(b.id)}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white"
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

        <section className="rounded-2xl border border-amber-800/15 bg-[#fffdf9] p-6 shadow-sm dark:border-amber-400/15 dark:bg-[#111827]">
          <h2 className="mb-4 text-lg font-extrabold">إدارة العيادات والأقسام</h2>

          <div className="mb-6 grid gap-3 rounded-xl border border-amber-900/15 bg-[#faf6ee] p-4 dark:border-slate-800 dark:bg-slate-950 md:grid-cols-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="اسم القسم الجديد"
              className="rounded-xl border border-amber-900/20 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="text"
              value={newDoctorLead}
              onChange={(e) => setNewDoctorLead(e.target.value)}
              placeholder="الطبيب أو الفريق المسؤول"
              className="rounded-xl border border-amber-900/20 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <select
              value={newCategory}
              onChange={(e) =>
                setNewCategory(e.target.value as "clinic" | "diagnostic")
              }
              className="rounded-xl border border-amber-900/20 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="clinic">عيادة تخصصية</option>
              <option value="diagnostic">معمل / أشعة تشخيصية</option>
            </select>
            <input
              type="text"
              value={newSlotsText}
              onChange={(e) => setNewSlotsText(e.target.value)}
              placeholder="الفترات مفصولة بفاصلة"
              className="rounded-xl border border-amber-900/20 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="text"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="وصف مختصر للقسم"
              className="rounded-xl border border-amber-900/20 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 md:col-span-2"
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
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      checked
                        ? "bg-amber-600 text-white"
                        : "border border-amber-900/20 bg-white text-stone-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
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
                className="rounded-xl bg-gradient-to-l from-amber-600 to-amber-500 px-5 py-2.5 text-xs font-bold text-white"
              >
                إضافة القسم
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {doctors.map((dept) => {
              const isActive = dept.active !== false;
              return (
                <div
                  key={dept.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-amber-900/15 p-4 dark:border-slate-800 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="font-bold">
                      {dept.name}{" "}
                      <span className="text-xs font-normal text-stone-500">
                        ({dept.doctorOrLead})
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-stone-500">
                      الأيام: {dept.availableDays.join("، ")} | الفترات:{" "}
                      {dept.timeSlots.join(" - ")}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleDepartmentActive(dept.id)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold ${
                      isActive
                        ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-stone-200 text-stone-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {isActive ? "مفعل" : "متوقف"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-amber-800/15 bg-[#fffdf9] p-6 shadow-sm dark:border-amber-400/15 dark:bg-[#111827]">
          <h2 className="mb-4 text-lg font-extrabold">إعدادات العيادة والتواصل</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold">رقم الهاتف الظاهر</label>
              <input
                type="text"
                value={settings.phoneDisplay}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, phoneDisplay: e.target.value }))
                }
                className="w-full rounded-xl border border-amber-900/20 bg-[#faf6ee] px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                رقم واتساب (بالكود الدولي بدون +)
              </label>
              <input
                type="text"
                value={settings.whatsappNumber}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, whatsappNumber: e.target.value }))
                }
                className="w-full rounded-xl border border-amber-900/20 bg-[#faf6ee] px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-bold">الشعار النصي</label>
              <input
                type="text"
                value={settings.tagline}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, tagline: e.target.value }))
                }
                className="w-full rounded-xl border border-amber-900/20 bg-[#faf6ee] px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-bold">رابط خرائط جوجل</label>
              <input
                type="text"
                value={settings.googleMapsUrl}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, googleMapsUrl: e.target.value }))
                }
                className="w-full rounded-xl border border-amber-900/20 bg-[#faf6ee] px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={handleSaveSettings}
                className="rounded-xl bg-gradient-to-l from-amber-600 to-amber-500 px-6 py-2.5 text-xs font-bold text-white"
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
