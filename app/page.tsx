"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CLINIC_INFO, DEPARTMENTS, ClinicDepartment } from "@/data/clinicData";
import {
  ClinicSettings,
  DoctorProfile,
  INITIAL_DOCTORS,
  INITIAL_SETTINGS,
  buildWhatsappUrl,
} from "@/data/clinicStore";

const THEME_STORAGE_KEY = "cleopatra_kom_hamada_theme_v1";

const FAQ_ITEMS = [
  {
    q: "كيف يتم تأكيد الحجز بعد إرسال الطلب من الموقع؟",
    a: "بعد تسجيل طلب الحجز يظهر لك زر الإرسال المباشر عبر واتساب لتأكيد الموعد مع إدارة المجمع في كوم حمادة، كما يظهر الحجز في لوحة الإدارة لتأكيده.",
  },
  {
    q: "هل تتوفر خدمات التحاليل وأشعة 4D داخل نفس المجمع؟",
    a: "نعم، يضم مجمع عيادات كليوباترا قسماً مخصصاً لمعمل التحاليل ووحدة لأشعة 4D لتسهيل الفحوصات والتشخيص في نفس المكان.",
  },
  {
    q: "هل يمكن اختيار الطبيب واليوم والفترة الزمنية قبل الحجز؟",
    a: "نعم، يمكنك اختيار القسم ثم الطبيب أو الفريق المتاح، وسيتم عرض الأيام والمواعيد المحددة له تلقائياً.",
  },
  {
    q: "أين يقع المجمع وكيف أصل إليه؟",
    a: "يقع المجمع في كوم حمادة بمحافظة البحيرة، ويمكنك فتح الموقع مباشرة على خرائط جوجل عبر زر الخريطة للحصول على الاتجاهات.",
  },
];

export default function HomePage() {
  const clinics = DEPARTMENTS.filter((d) => d.category === "clinic");
  const diagnostics = DEPARTMENTS.filter((d) => d.category === "diagnostic");

  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [themeLoaded, setThemeLoaded] = useState<boolean>(false);

  const [doctors, setDoctors] = useState<DoctorProfile[]>(INITIAL_DOCTORS);
  const [settings, setSettings] = useState<ClinicSettings>(INITIAL_SETTINGS);

  const [selectedDeptId, setSelectedDeptId] = useState<string>(DEPARTMENTS[0].id);
  const selectedDept: ClinicDepartment =
    DEPARTMENTS.find((d) => d.id === selectedDeptId) || DEPARTMENTS[0];

  const activeDeptDoctors = doctors.filter(
    (doc) => doc.departmentId === selectedDeptId && doc.active
  );

  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(
    activeDeptDoctors[0]?.id || ""
  );

  const currentDoctor =
    activeDeptDoctors.find((d) => d.id === selectedDoctorId) || activeDeptDoctors[0];

  const availableDays = currentDoctor?.availableDays.length
    ? currentDoctor.availableDays
    : selectedDept.availableDays;

  const availableSlots = currentDoctor?.timeSlots.length
    ? currentDoctor.timeSlots
    : selectedDept.timeSlots;

  const [day, setDay] = useState<string>(availableDays[0]);
  const [time, setTime] = useState<string>(availableSlots[0]);
  const [patientName, setPatientName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [lastWhatsappLink, setLastWhatsappLink] = useState<string>("");

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "dark") {
        setDarkMode(true);
      }
    } catch {
      // تجاهل أخطاء التخزين المحلي
    } finally {
      setThemeLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!themeLoaded) return;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, darkMode ? "dark" : "light");
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  }, [darkMode, themeLoaded]);

  useEffect(() => {
    async function loadPublicData() {
      try {
        const [docsRes, settingsRes] = await Promise.all([
          fetch("/api/doctors", { cache: "no-store" }),
          fetch("/api/settings", { cache: "no-store" }),
        ]);
        if (docsRes.ok) {
          const docsData = await docsRes.json();
          if (Array.isArray(docsData.doctors) && docsData.doctors.length > 0) {
            setDoctors(docsData.doctors);
          }
        }
        if (settingsRes.ok) {
          const settingsData = await settingsRes.json();
          if (settingsData.settings) {
            setSettings({ ...INITIAL_SETTINGS, ...settingsData.settings });
          }
        }
      } catch {
        // تجاهل أخطاء الشبكة المؤقتة
      }
    }
    loadPublicData();
  }, []);

  const syncDayAndTime = (deptId: string, docId?: string) => {
    const dept = DEPARTMENTS.find((d) => d.id === deptId) || DEPARTMENTS[0];
    const deptDocs = doctors.filter((d) => d.departmentId === deptId && d.active);
    const doc = deptDocs.find((d) => d.id === docId) || deptDocs[0];

    const days = doc?.availableDays.length ? doc.availableDays : dept.availableDays;
    const slots = doc?.timeSlots.length ? doc.timeSlots : dept.timeSlots;

    setSelectedDoctorId(doc?.id || "");
    setDay(days[0]);
    setTime(slots[0]);
  };

  const handleDepartmentChange = (newId: string) => {
    setSelectedDeptId(newId);
    syncDayAndTime(newId);
    setFeedback(null);
    setLastWhatsappLink("");
  };

  const handleDoctorChange = (newDocId: string) => {
    syncDayAndTime(selectedDeptId, newDocId);
    setFeedback(null);
    setLastWhatsappLink("");
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim() || !phone.trim() || submitting) return;

    setSubmitting(true);
    setFeedback(null);

    const payload = {
      patientName: patientName.trim(),
      phone: phone.trim(),
      departmentId: selectedDept.id,
      departmentName: selectedDept.name,
      doctorId: currentDoctor?.id,
      doctorName: currentDoctor?.name,
      day,
      time,
    };

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setLastWhatsappLink(buildWhatsappUrl(settings.whatsappNumber, payload));
        setFeedback({
          type: "success",
          text: `تم تسجيل طلب حجز لـ (${payload.patientName}) في قسم (${payload.departmentName})${
            payload.doctorName ? ` مع (${payload.doctorName})` : ""
          } يوم ${payload.day} الساعة ${payload.time}.`,
        });
        setPatientName("");
        setPhone("");
      } else {
        setLastWhatsappLink("");
        setFeedback({
          type: "error",
          text: data?.error || "تعذر حفظ طلب الحجز، برجاء المحاولة مرة أخرى.",
        });
      }
    } catch {
      setLastWhatsappLink("");
      setFeedback({
        type: "error",
        text: "حدث خطأ في الاتصال بالسيرفر.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const pageBg = darkMode ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900";
  const surfaceBg = darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200";
  const mutedSurfaceBg = darkMode
    ? "bg-slate-950/80 border-slate-800"
    : "bg-slate-50 border-slate-200";
  const headingColor = darkMode ? "text-white" : "text-slate-900";
  const bodyColor = darkMode ? "text-slate-300" : "text-slate-600";
  const listColor = darkMode ? "text-slate-200" : "text-slate-700";
  const inputStyle = darkMode
    ? "w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
    : "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900";

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-200 ${pageBg}`}>
      {/* Header */}
      <header className={`border-b sticky top-0 z-20 transition-colors ${surfaceBg}`}>
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt={CLINIC_INFO.nameAr}
              className="w-12 h-12 rounded-xl object-contain border border-slate-200 bg-white p-1 shrink-0"
            />
            <div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-500 border border-rose-500/30">
                {CLINIC_INFO.cityAr} • {CLINIC_INFO.governorateAr}
              </span>
              <h1 className={`text-lg sm:text-xl font-extrabold mt-0.5 ${headingColor}`}>
                {CLINIC_INFO.nameAr}{" "}
                <span className={`text-xs sm:text-sm font-medium ${bodyColor}`}>
                  ({CLINIC_INFO.nameEn})
                </span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* زر تبديل الوضع الليلي / النهاري */}
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? "تفعيل الوضع النهاري" : "تفعيل الوضع الليلي"}
              title={darkMode ? "الوضع النهاري" : "الوضع الليلي"}
              className={`px-3 py-2 rounded-lg border text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                darkMode
                  ? "bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700"
                  : "bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200"
              }`}
            >
              <span>{darkMode ? "☀️" : "🌙"}</span>
              <span className="hidden md:inline">{darkMode ? "نهاري" : "ليلي"}</span>
            </button>

            <Link
              href="/admin"
              className={`text-xs sm:text-sm font-semibold px-3 py-2 rounded-lg border transition ${
                darkMode
                  ? "border-slate-700 text-slate-200 hover:bg-slate-800"
                  : "border-slate-300 text-slate-700 hover:bg-slate-100"
              }`}
            >
              الإدارة
            </Link>
            <a
              href="#location"
              className={`hidden sm:inline-block text-sm font-semibold px-3 py-2 rounded-lg border transition ${
                darkMode
                  ? "border-slate-700 text-slate-200 hover:bg-slate-800"
                  : "border-slate-300 text-slate-700 hover:bg-slate-100"
              }`}
            >
              الموقع
            </a>
            <a
              href="#booking"
              className={`text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-lg font-bold transition ${
                darkMode
                  ? "bg-rose-600 text-white hover:bg-rose-500"
                  : "bg-slate-900 text-white hover:bg-slate-800"
              }`}
            >
              احجز موعدك
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className={`border-b transition-colors ${surfaceBg}`}>
        <div className="max-w-6xl mx-auto px-4 py-12 grid md:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <p className="text-sm font-bold text-rose-500">{CLINIC_INFO.tagline}</p>
            <h2 className={`text-3xl sm:text-4xl font-extrabold leading-tight ${headingColor}`}>
              عيادات متخصصة، معمل تحاليل، وأشعة 4D في مكان واحد
            </h2>
            <p className={`leading-relaxed ${bodyColor}`}>
              نوفر في مجمع {CLINIC_INFO.nameAr} بـ{CLINIC_INFO.cityAr} رعاية طبية منظمة تضم
              تخصصات النساء، الأسنان، الباطنة، الغدد والسكر، الكلى، والأطفال، إلى جانب
              معمل التحاليل وأشعة 4D لتسهيل التشخيص والمتابعة.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <a
                href="#booking"
                className="px-5 py-3 rounded-xl bg-rose-700 text-white font-bold text-sm hover:bg-rose-800 transition"
              >
                ابدأ الحجز الآن
              </a>
              <a
                href="#departments"
                className={`px-5 py-3 rounded-xl font-bold text-sm transition ${
                  darkMode
                    ? "bg-slate-800 text-slate-100 hover:bg-slate-700"
                    : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                }`}
              >
                استعرض الأقسام
              </a>
            </div>
          </div>

          <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm border border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-700 pb-4">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt={CLINIC_INFO.nameAr}
                  className="w-11 h-11 rounded-lg object-contain bg-white p-1"
                />
                <div>
                  <p className="text-xs text-slate-400">المجمع الطبي</p>
                  <p className="text-lg font-bold">{CLINIC_INFO.nameAr}</p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs bg-rose-600/20 text-rose-300 border border-rose-500/40">
                {CLINIC_INFO.cityAr}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="bg-slate-800/80 p-3.5 rounded-xl">
                <p className="text-slate-400 text-xs">العيادات الطبية</p>
                <p className="text-xl font-extrabold mt-1">{clinics.length} تخصصات</p>
              </div>
              <div className="bg-slate-800/80 p-3.5 rounded-xl">
                <p className="text-slate-400 text-xs">التشخيص والتحاليل</p>
                <p className="text-xl font-extrabold mt-1">معمل + أشعة 4D</p>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed" dir="ltr">
              Phone: {settings.phoneDisplay}
            </p>
          </div>
        </div>
      </section>

      {/* Departments & Diagnostics */}
      <section id="departments" className="max-w-6xl w-full mx-auto px-4 py-12 space-y-10">
        <div>
          <h3 className={`text-2xl font-extrabold ${headingColor}`}>العيادات التخصصية</h3>
          <p className={`text-sm mt-1 ${bodyColor}`}>
            اختر التخصص المناسب أو انتقل مباشرة إلى نموذج الحجز
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
            {clinics.map((dept) => {
              const deptDocs = doctors.filter((d) => d.departmentId === dept.id && d.active);
              return (
                <div
                  key={dept.id}
                  className={`border rounded-2xl p-5 flex flex-col justify-between transition ${surfaceBg}`}
                >
                  <div>
                    <h4 className={`text-lg font-bold ${headingColor}`}>{dept.name}</h4>
                    <p className="text-xs font-semibold text-rose-500 mt-0.5">
                      {deptDocs.length > 0
                        ? deptDocs.map((d) => d.name).join(" • ")
                        : dept.doctorOrLead}
                    </p>
                    <p className={`text-sm mt-2 leading-relaxed ${bodyColor}`}>
                      {dept.shortDescription}
                    </p>
                    <ul className={`mt-4 space-y-1.5 text-xs ${listColor}`}>
                      {dept.highlights.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      handleDepartmentChange(dept.id);
                      document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className={`mt-5 w-full py-2.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                      darkMode
                        ? "bg-slate-800 hover:bg-slate-700 text-white"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-900"
                    }`}
                  >
                    حجز في {dept.name}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className={`text-2xl font-extrabold ${headingColor}`}>
            معمل التحاليل وأشعة 4D
          </h3>
          <p className={`text-sm mt-1 ${bodyColor}`}>
            خدمات تشخيصية متكاملة لخدمة مراجعي العيادات والمحولين من الخارج
          </p>
          <div className="grid md:grid-cols-2 gap-5 mt-6">
            {diagnostics.map((diag) => (
              <div
                key={diag.id}
                className={`border rounded-2xl p-6 flex flex-col justify-between transition ${surfaceBg}`}
              >
                <div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                    خدمة تشخيصية
                  </span>
                  <h4 className={`text-xl font-bold mt-3 ${headingColor}`}>{diag.name}</h4>
                  <p className="text-xs font-semibold text-emerald-500 mt-0.5">
                    {diag.doctorOrLead}
                  </p>
                  <p className={`text-sm mt-2 leading-relaxed ${bodyColor}`}>
                    {diag.shortDescription}
                  </p>
                  <ul className={`mt-4 space-y-1.5 text-xs ${listColor}`}>
                    {diag.highlights.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleDepartmentChange(diag.id);
                    document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="mt-5 w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition cursor-pointer"
                >
                  حجز موعد {diag.name}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Booking Form */}
      <section id="booking" className={`border-t py-12 transition-colors ${surfaceBg}`}>
        <div className="max-w-4xl mx-auto px-4">
          <div className={`border rounded-2xl p-6 sm:p-8 ${mutedSurfaceBg}`}>
            <h3 className={`text-2xl font-extrabold ${headingColor}`}>حجز موعد في المجمع</h3>
            <p className={`text-sm mt-1 ${bodyColor}`}>
              اختر القسم والطبيب واليوم والوقت المناسب
            </p>

            <form onSubmit={handleBookingSubmit} className="mt-6 grid sm:grid-cols-2 gap-4">
              <div>
                <label className={`block text-xs font-bold mb-1.5 ${listColor}`}>
                  القسم / الخدمة
                </label>
                <select
                  value={selectedDeptId}
                  onChange={(e) => handleDepartmentChange(e.target.value)}
                  className={inputStyle}
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name} ({dept.category === "clinic" ? "عيادة" : "تشخيص"})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1.5 ${listColor}`}>
                  الطبيب / الفريق
                </label>
                <select
                  value={currentDoctor?.id || ""}
                  onChange={(e) => handleDoctorChange(e.target.value)}
                  className={inputStyle}
                >
                  {activeDeptDoctors.length > 0 ? (
                    activeDeptDoctors.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.name}
                      </option>
                    ))
                  ) : (
                    <option value="">{selectedDept.doctorOrLead}</option>
                  )}
                </select>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1.5 ${listColor}`}>
                  اليوم المتاح
                </label>
                <select
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                  className={inputStyle}
                >
                  {availableDays.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1.5 ${listColor}`}>
                  الفترة الزمنية
                </label>
                <select
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className={inputStyle}
                >
                  {availableSlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1.5 ${listColor}`}>
                  اسم المريض
                </label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="مثال: أحمد محمود"
                  className={inputStyle}
                />
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1.5 ${listColor}`}>
                  رقم الموبايل / واتساب
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className={inputStyle}
                />
              </div>

              <div className="sm:col-span-2 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white font-bold text-sm transition cursor-pointer"
                >
                  {submitting ? "جاري تسجيل الحجز..." : "تأكيد طلب الحجز"}
                </button>
              </div>
            </form>

            {feedback && (
              <div
                className={`mt-4 p-4 rounded-xl border text-sm font-medium flex flex-wrap items-center justify-between gap-3 ${
                  feedback.type === "success"
                    ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-500"
                    : "bg-rose-500/15 border-rose-500/30 text-rose-500"
                }`}
              >
                <span>{feedback.text}</span>
                {feedback.type === "success" && lastWhatsappLink && (
                  <a
                    href={lastWhatsappLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition"
                  >
                    إرسال عبر واتساب
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Location & FAQ */}
      <section id="location" className="max-w-6xl w-full mx-auto px-4 py-12 grid lg:grid-cols-12 gap-8">
        <div className={`lg:col-span-5 border rounded-2xl p-6 space-y-4 transition ${surfaceBg}`}>
          <h3 className={`text-xl font-extrabold ${headingColor}`}>الموقع والتواصل</h3>
          <p className={`text-sm leading-relaxed ${bodyColor}`}>
            مجمع {CLINIC_INFO.nameAr} ({CLINIC_INFO.nameEn}) يخدم المراجعين في{" "}
            {CLINIC_INFO.cityAr}، {CLINIC_INFO.governorateAr}.
          </p>
          <div className={`text-xs space-y-1.5 border rounded-xl p-4 ${mutedSurfaceBg} ${listColor}`}>
            <p>
              <strong>المنطقة:</strong> {CLINIC_INFO.cityAr} — {CLINIC_INFO.governorateAr}
            </p>
            <p dir="ltr">
              <strong>Phone:</strong> {settings.phoneDisplay}
            </p>
          </div>
          <a
            href={settings.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block w-full text-center py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold transition"
          >
            فتح الموقع على خرائط جوجل
          </a>
        </div>

        <div className={`lg:col-span-7 border rounded-2xl p-6 space-y-4 transition ${surfaceBg}`}>
          <h3 className={`text-xl font-extrabold ${headingColor}`}>الأسئلة الشائعة</h3>
          <div className="space-y-3">
            {FAQ_ITEMS.map((item) => (
              <div
                key={item.q}
                className={`border rounded-xl p-4 space-y-1 ${mutedSurfaceBg}`}
              >
                <p className={`font-bold text-sm ${headingColor}`}>{item.q}</p>
                <p className={`text-xs leading-relaxed ${bodyColor}`}>{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-slate-900 text-slate-300 py-6 text-xs border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt={CLINIC_INFO.nameAr}
              className="w-7 h-7 rounded object-contain bg-white p-0.5"
            />
            <p>
              {CLINIC_INFO.nameAr} ({CLINIC_INFO.nameEn}) — {CLINIC_INFO.cityAr}،{" "}
              {CLINIC_INFO.governorateAr}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/admin" className="underline hover:text-white">
              لوحة الإدارة
            </Link>
            <a
              href={settings.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-white"
            >
              فتح الموقع في خرائط جوجل
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
