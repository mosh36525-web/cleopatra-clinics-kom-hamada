"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CLINIC_INFO } from "@/data/clinicData";
import {
  buildWhatsappUrl,
  INITIAL_DOCTORS,
  INITIAL_SETTINGS,
  type BookingRecord,
  type ClinicSettings,
  type DoctorProfile,
} from "@/data/clinicStore";

const THEME_STORAGE_KEY = "cleopatra_kom_hamada_theme_v1";

const CLINIC_GALLERY = [
  {
    src: "/clinic/interior-1.jpg",
    title: "الاستقبال ومنطقة الانتظار",
    caption: "تنظيم مريح لاستقبال المراجعين في كوم حمادة",
  },
  {
    src: "/clinic/interior-2.jpg",
    title: "غرف الكشف والتخصصات",
    caption: "تجهيز طبي مناسب للعيادات التخصصية",
  },
  {
    src: "/clinic/interior-3.jpg",
    title: "التجهيزات والخدمات الطبية",
    caption: "بيئة نظيفة ومجهزة لدعم الرعاية والمتابعة",
  },
];

export default function HomePage() {
  const [darkMode, setDarkMode] = useState(false);
  const [doctors, setDoctors] = useState<DoctorProfile[]>(INITIAL_DOCTORS);
  const [settings, setSettings] = useState<ClinicSettings>(INITIAL_SETTINGS);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>(
    INITIAL_DOCTORS[0]?.id ?? "ob-gyn"
  );
  const [selectedDay, setSelectedDay] = useState<string>(
    INITIAL_DOCTORS[0]?.availableDays[0] ?? "السبت"
  );
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>(
    INITIAL_DOCTORS[0]?.timeSlots[0] ?? "12:00 ظهراً"
  );
  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
    booking?: BookingRecord;
  } | null>(null);

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "dark") {
        setDarkMode(true);
      }
    } catch {
      // ignore storage access issues
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    try {
      window.localStorage.setItem(
        THEME_STORAGE_KEY,
        darkMode ? "dark" : "light"
      );
    } catch {
      // ignore storage access issues
    }
  }, [darkMode]);

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const [docRes, setRes] = await Promise.all([
          fetch("/api/doctors", { cache: "no-store" }),
          fetch("/api/settings", { cache: "no-store" }),
        ]);

        if (docRes.ok) {
          const docData = await docRes.json();
          if (active && Array.isArray(docData.doctors) && docData.doctors.length > 0) {
            setDoctors(docData.doctors);
          }
        }

        if (setRes.ok) {
          const setData = await setRes.json();
          if (active && setData.settings) {
            setSettings((prev) => ({ ...prev, ...setData.settings }));
          }
        }
      } catch {
        // fallback to initial static values
      }
    }

    loadInitialData();
    return () => {
      active = false;
    };
  }, []);

  const activeDepartments = useMemo(
    () => doctors.filter((dept) => dept.active !== false),
    [doctors]
  );

  const clinicsList = useMemo(
    () => activeDepartments.filter((dept) => dept.category === "clinic"),
    [activeDepartments]
  );

  const diagnosticsList = useMemo(
    () => activeDepartments.filter((dept) => dept.category === "diagnostic"),
    [activeDepartments]
  );

  const currentDepartment = useMemo(
    () =>
      activeDepartments.find((d) => d.id === selectedDepartmentId) ??
      activeDepartments[0] ??
      INITIAL_DOCTORS[0],
    [activeDepartments, selectedDepartmentId]
  );

  useEffect(() => {
    if (!currentDepartment) return;
    if (!currentDepartment.availableDays.includes(selectedDay)) {
      setSelectedDay(currentDepartment.availableDays[0] ?? "السبت");
    }
    if (!currentDepartment.timeSlots.includes(selectedTimeSlot)) {
      setSelectedTimeSlot(currentDepartment.timeSlots[0] ?? "12:00 ظهراً");
    }
  }, [currentDepartment, selectedDay, selectedTimeSlot]);

  function handleSelectDepartmentForBooking(dept: DoctorProfile) {
    setSelectedDepartmentId(dept.id);
    setSelectedDay(dept.availableDays[0] ?? "السبت");
    setSelectedTimeSlot(dept.timeSlots[0] ?? "12:00 ظهراً");
    setFeedback(null);
    const formEl = document.getElementById("booking-section");
    formEl?.scrollIntoView({ behavior: "smooth" });
  }

  async function handleBookingSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!currentDepartment) return;

    const cleanName = patientName.trim();
    const cleanPhone = phone.trim();

    if (!cleanName || !cleanPhone) {
      setFeedback({
        type: "error",
        text: "يرجى إدخال الاسم الكامل ورقم الهاتف لتأكيد طلب الحجز.",
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: cleanName,
          phone: cleanPhone,
          departmentId: currentDepartment.id,
          departmentName: currentDepartment.name,
          doctorId: currentDepartment.id,
          doctorName: currentDepartment.doctorOrLead,
          day: selectedDay,
          timeSlot: selectedTimeSlot,
          notes: notes.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "تعذر إرسال طلب الحجز، يرجى المحاولة مرة أخرى.",
        });
      } else {
        setFeedback({
          type: "success",
          text: "تم تسجيل طلب حجزك بنجاح وسيتم التواصل معك لتأكيد الموعد.",
          booking: data.booking,
        });
        setPatientName("");
        setPhone("");
        setNotes("");
      }
    } catch {
      setFeedback({
        type: "error",
        text: "حدث خطأ في الاتصال بالخادم، يرجى المحاولة مرة أخرى.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const mapsHref = settings.googleMapsUrl || CLINIC_INFO.googleMapsUrl;
  const whatsappHref = buildWhatsappUrl(
    settings.whatsappNumber || CLINIC_INFO.whatsappNumber,
    `مرحباً عيادات كليوباترا (${CLINIC_INFO.cityAr})، أود الاستفسار عن الحجز والمواعيد.`
  );

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100"
    >
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5">
          <Link href="/" className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt={CLINIC_INFO.nameAr}
              className="h-10 w-10 rounded-xl object-contain ring-1 ring-slate-200 dark:ring-slate-700"
            />
            <div>
              <div className="text-base font-bold text-slate-900 dark:text-white">
                {CLINIC_INFO.nameAr}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {CLINIC_INFO.cityAr} — {CLINIC_INFO.governorateAr}
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <a href="#clinics" className="hover:text-teal-600 dark:hover:text-teal-400">
              العيادات التخصصية
            </a>
            <a href="#diagnostics" className="hover:text-teal-600 dark:hover:text-teal-400">
              المعمل والأشعة 4D
            </a>
            <a href="#gallery" className="hover:text-teal-600 dark:hover:text-teal-400">
              من داخل العيادة
            </a>
            <a href="#booking-section" className="hover:text-teal-600 dark:hover:text-teal-400">
              احجز موعدك
            </a>
            <Link href="/admin" className="hover:text-teal-600 dark:hover:text-teal-400">
              لوحة الإدارة
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {darkMode ? "الوضع النهاري" : "الوضع الليلي"}
            </button>
            <a
              href="#booking-section"
              className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
            >
              حجز موعد
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-14 px-4 py-10">
        <section className="grid items-center gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:grid-cols-12 md:p-10">
          <div className="space-y-5 md:col-span-7">
            <span className="inline-flex items-center rounded-full bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              {settings.tagline || CLINIC_INFO.tagline}
            </span>
            <h1 className="text-3xl font-extrabold leading-tight text-slate-900 dark:text-white sm:text-4xl">
              عيادات متخصصة، معمل تحاليل، وأشعة 4D في مكان واحد
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              نوفر في مجمع عيادات كليوباترا بكوم حمادة رعاية طبية متكاملة تضم تخصصات النساء والتوليد، الأسنان، الباطنة، الغدد والسكر، الكلى، والأطفال إلى جانب معمل التحاليل وأشعة 4D لتسهيل التشخيص والمتابعة.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="#booking-section"
                className="rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700"
              >
                ابدأ الحجز الآن
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-emerald-600 px-5 py-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
              >
                تواصل عبر واتساب
              </a>
              <a
                href={mapsHref}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                موقعنا على الخريطة
              </a>
            </div>
          </div>

          <div className="grid gap-4 rounded-2xl bg-slate-900 p-6 text-white dark:bg-slate-950 md:col-span-5">
            <div className="rounded-2xl bg-white/10 p-4">
              <div className="text-xs text-teal-300">المركز الطبي</div>
              <div className="mt-1 text-lg font-bold">{CLINIC_INFO.nameAr}</div>
              <div className="mt-1 text-xs text-slate-300">
                {CLINIC_INFO.cityAr}، {CLINIC_INFO.governorateAr}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white/10 p-4">
                <div className="text-2xl font-extrabold text-teal-300">
                  {clinicsList.length}
                </div>
                <div className="mt-1 text-xs text-slate-300">عيادات تخصصية</div>
              </div>
              <div className="rounded-2xl bg-white/10 p-4">
                <div className="text-2xl font-extrabold text-teal-300">
                  {diagnosticsList.length}
                </div>
                <div className="mt-1 text-xs text-slate-300">معمل + أشعة 4D</div>
              </div>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 text-xs text-slate-200">
              هاتف الاستعلام والحجز:{" "}
              <span className="font-bold text-white" dir="ltr">
                {settings.phoneDisplay || CLINIC_INFO.phoneDisplay}
              </span>
            </div>
          </div>
        </section>

        <section id="clinics" className="space-y-5">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              العيادات التخصصية
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              اختر العيادة المناسبة لاستعراض المواعيد المتاحة أو الانتقال مباشرة إلى نموذج الحجز.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {clinicsList.map((dept) => (
              <div
                key={dept.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-500/60 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {dept.name}
                    </h3>
                    <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                      عيادة
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {dept.doctorOrLead}
                  </p>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {dept.shortDescription}
                  </p>
                  <ul className="space-y-1 pt-1 text-xs text-slate-600 dark:text-slate-400">
                    {dept.highlights.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                    الأيام: {dept.availableDays.join("، ")}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectDepartmentForBooking(dept)}
                    className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-600 dark:bg-teal-600 dark:hover:bg-teal-500"
                  >
                    حجز في {dept.name}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="diagnostics" className="space-y-5">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              معمل التحاليل وأشعة 4D
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              خدمات تشخيصية متكاملة لدعم التشخيص الدقيق والمتابعة الطبية.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {diagnosticsList.map((dept) => (
              <div
                key={dept.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                      {dept.name}
                    </h3>
                    <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                      وحدة تشخيصية
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {dept.doctorOrLead}
                  </p>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {dept.shortDescription}
                  </p>
                  <ul className="space-y-1 pt-1 text-xs text-slate-600 dark:text-slate-400">
                    {dept.highlights.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                    المواعيد: {dept.availableDays.join("، ")} ({dept.timeSlots.join(" - ")})
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectDepartmentForBooking(dept)}
                    className="w-full rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    حجز موعد في {dept.name}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="gallery" className="space-y-5">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              من داخل العيادة
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              نظرة على تجهيزات العيادات ومساحات الاستقبال والكشف في مجمع عيادات كليوباترا.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CLINIC_GALLERY.map((item) => (
              <figure
                key={item.src}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <img
                  src={item.src}
                  alt={item.title}
                  className="h-56 w-full object-cover"
                />
                <figcaption className="p-4">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {item.caption}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section
          id="booking-section"
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-8"
        >
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              حجز موعد جديد
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              اختر القسم أو العيادة واليوم والفترة الزمنية المناسبة، وسجل بياناتك لتأكيد الحجز.
            </p>
          </div>

          <form onSubmit={handleBookingSubmit} className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                الاسم الكامل للمراجع
              </label>
              <input
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="مثال: أحمد محمود السيد"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                رقم الهاتف
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01xxxxxxxxx"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                العيادة / القسم التشخيصي
              </label>
              <select
                value={currentDepartment?.id ?? ""}
                onChange={(e) => {
                  const nextDept = activeDepartments.find(
                    (d) => d.id === e.target.value
                  );
                  if (nextDept) {
                    setSelectedDepartmentId(nextDept.id);
                    setSelectedDay(nextDept.availableDays[0] ?? "السبت");
                    setSelectedTimeSlot(nextDept.timeSlots[0] ?? "12:00 ظهراً");
                  }
                }}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {activeDepartments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name} — {dept.doctorOrLead}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                اليوم المتاح
              </label>
              <select
                value={selectedDay}
                onChange={(e) => setSelectedDay(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {(currentDepartment?.availableDays ?? []).map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                الفترة الزمنية
              </label>
              <select
                value={selectedTimeSlot}
                onChange={(e) => setSelectedTimeSlot(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {(currentDepartment?.timeSlots ?? []).map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                ملاحظات إضافية (اختياري)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: استشارة أو تحاليل أو متابعة..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                {submitting ? "جاري تسجيل الحجز..." : "تأكيد طلب الحجز"}
              </button>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-emerald-600 px-5 py-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
              >
                حجز أو استفسار عبر واتساب
              </a>
            </div>
          </form>

          {feedback && (
            <div
              className={`mt-5 rounded-2xl border p-4 text-sm ${
                feedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
                  : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
              }`}
            >
              <div className="font-semibold">{feedback.text}</div>
              {feedback.booking && (
                <div className="mt-2 text-xs">
                  رقم الحجز: <span className="font-bold">{feedback.booking.id}</span> —{" "}
                  {feedback.booking.departmentName} ({feedback.booking.day} -{" "}
                  {feedback.booking.timeSlot})
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row">
          <div>
            {CLINIC_INFO.nameAr} ({CLINIC_INFO.nameEn}) — {CLINIC_INFO.cityAr}،{" "}
            {CLINIC_INFO.governorateAr}
          </div>
          <div className="flex items-center gap-4">
            <a href={mapsHref} target="_blank" rel="noreferrer" className="hover:text-teal-600">
              خرائط جوجل
            </a>
            <Link href="/admin" className="hover:text-teal-600">
              لوحة الإدارة
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
