"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CLINIC_INFO } from "@/data/clinicData";
import {
  buildWhatsappUrl,
  INITIAL_DOCTORS,
  INITIAL_SETTINGS,
  type BookingRecord,
  type ClinicSettings,
  type DoctorProfile,
  type GalleryPhoto,
} from "@/data/clinicStore";

const THEME_STORAGE_KEY = "cleopatra_kom_hamada_theme_v1";

const FAQ_ITEMS = [
  {
    q: "كيف يتم تأكيد الحجز بعد إرسال الطلب من الموقع؟",
    a: "بعد تسجيل طلب الحجز والرد على الرسالة أو التواصل عبر واتساب، يتم تأكيد الموعد مع إدارة المجمع في كوم حمادة كما يظهر الحجز في لوحة الإدارة.",
  },
  {
    q: "هل تتوفر خدمات التحاليل وأشعة 4D داخل نفس المجمع؟",
    a: "نعم، يضم مجمع عيادات كليوباترا قسماً مخصصاً لمعمل التحاليل الطبية ووحدة لأشعة 4D لتسهيل الفحوصات والتشخيص في نفس المكان.",
  },
  {
    q: "هل يمكن اختيار الطبيب واليوم والفترة الزمنية قبل الحجز؟",
    a: "نعم، يمكنك اختيار القسم ثم الطبيب أو الفريق والأيام المتاحة والفترات الزمنية المحددة له مباشرة قبل إرسال طلب الحجز.",
  },
  {
    q: "أين يقع المجمع وكيف أصل إليه؟",
    a: "يقع المجمع في كوم حمادة بمحافظة البحيرة، ويمكنك فتح الموقع مباشرة على خرائط جوجل عبر زر الموقع للوصول بسهولة.",
  },
];

const STATUS_LABELS: Record<string, string> = {
  pending: "قيد الانتظار",
  confirmed: "مؤكد",
  cancelled: "ملغي",
};

export default function HomePage() {
  const router = useRouter();
  const [darkMode, setDarkMode] = useState(false);
  const [doctors, setDoctors] = useState<DoctorProfile[]>(INITIAL_DOCTORS);
  const [settings, setSettings] = useState<ClinicSettings>(INITIAL_SETTINGS);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [logoClicks, setLogoClicks] = useState(0);

  const [deptSearch, setDeptSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState<"all" | "clinic" | "diagnostic">("all");

  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResults, setLookupResults] = useState<BookingRecord[] | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>(
    INITIAL_DOCTORS[0]?.id ?? "ob-gyn"
  );
  const [selectedDoctorLead, setSelectedDoctorLead] = useState<string>(
    INITIAL_DOCTORS[0]?.doctorOrLead ?? ""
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
      // ignore storage issues
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      window.localStorage.setItem(
        THEME_STORAGE_KEY,
        darkMode ? "dark" : "light"
      );
    } catch {
      // ignore storage issues
    }
  }, [darkMode]);

  useEffect(() => {
    let active = true;
    async function loadInitialData() {
      try {
        const [docRes, setRes, galRes] = await Promise.all([
          fetch("/api/doctors", { cache: "no-store" }),
          fetch("/api/settings", { cache: "no-store" }),
          fetch("/api/gallery", { cache: "no-store" }),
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
        if (galRes.ok) {
          const galData = await galRes.json();
          if (active && Array.isArray(galData.photos)) {
            setPhotos(galData.photos);
          }
        }
      } catch {
        // fallback to defaults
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

  const filteredDepartments = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    return activeDepartments.filter((dept) => {
      const matchesCategory = deptFilter === "all" || dept.category === deptFilter;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        dept.name.toLowerCase().includes(q) ||
        dept.doctorOrLead.toLowerCase().includes(q) ||
        dept.shortDescription.toLowerCase().includes(q) ||
        dept.highlights.some((h) => h.toLowerCase().includes(q))
      );
    });
  }, [activeDepartments, deptFilter, deptSearch]);

  const clinicsList = useMemo(
    () => filteredDepartments.filter((dept) => dept.category === "clinic"),
    [filteredDepartments]
  );

  const diagnosticsList = useMemo(
    () => filteredDepartments.filter((dept) => dept.category === "diagnostic"),
    [filteredDepartments]
  );

  const totalClinicsCount = useMemo(
    () => activeDepartments.filter((dept) => dept.category === "clinic").length,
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
    setSelectedDoctorLead(currentDepartment.doctorOrLead);
    if (!currentDepartment.availableDays.includes(selectedDay)) {
      setSelectedDay(currentDepartment.availableDays[0] ?? "السبت");
    }
    if (!currentDepartment.timeSlots.includes(selectedTimeSlot)) {
      setSelectedTimeSlot(currentDepartment.timeSlots[0] ?? "12:00 ظهراً");
    }
  }, [currentDepartment]);

  function handleSecretLogoClick() {
    const next = logoClicks + 1;
    if (next >= 5) {
      setLogoClicks(0);
      router.push("/admin");
    } else {
      setLogoClicks(next);
    }
  }

  function handleSelectDepartmentForBooking(dept: DoctorProfile) {
    setSelectedDepartmentId(dept.id);
    setSelectedDoctorLead(dept.doctorOrLead);
    setSelectedDay(dept.availableDays[0] ?? "السبت");
    setSelectedTimeSlot(dept.timeSlots[0] ?? "12:00 ظهراً");
    setFeedback(null);
    document.getElementById("booking-section")?.scrollIntoView({ behavior: "smooth" });
  }

  async function handleLookupBooking(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = lookupQuery.trim();
    if (!q) {
      setLookupError("أدخل رقم الحجز (مثل BK-...) أو رقم الموبايل للاستعلام.");
      return;
    }

    setLookupLoading(true);
    setLookupError(null);
    try {
      const res = await fetch("/api/bookings", { cache: "no-store" });
      if (!res.ok) {
        setLookupError("تعذر الاستعلام حالياً، حاول مرة أخرى.");
        return;
      }
      const data = await res.json();
      const all: BookingRecord[] = Array.isArray(data.bookings) ? data.bookings : [];
      const cleanQ = q.toLowerCase();
      const matched = all.filter(
        (b) =>
          b.id.toLowerCase() === cleanQ ||
          b.phone.replace(/\s+/g, "").includes(q.replace(/\s+/g, ""))
      );
      setLookupResults(matched);
      if (matched.length === 0) {
        setLookupError("لم يتم العثور على حجز مطابق لرقم الحجز أو الموبايل المدخل.");
      }
    } catch {
      setLookupError("حدث خطأ أثناء الاتصال بالخادم.");
    } finally {
      setLookupLoading(false);
    }
  }

  async function handleBookingSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!currentDepartment) return;

    const cleanName = patientName.trim();
    const cleanPhone = phone.trim();

    if (!cleanName || !cleanPhone) {
      setFeedback({
        type: "error",
        text: "يرجى إدخال الاسم ورقم الموبايل أو الواتساب لتأكيد الحجز.",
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
          doctorName: selectedDoctorLead || currentDepartment.doctorOrLead,
          day: selectedDay,
          timeSlot: selectedTimeSlot,
          notes: notes.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "تعذر إرسال طلب الحجز، حاول مرة أخرى.",
        });
      } else {
        setFeedback({
          type: "success",
          text: "تم تسجيل طلب الحجز بنجاح، يمكنك متابعته أو تأكيده عبر واتساب.",
          booking: data.booking,
        });
        setPatientName("");
        setPhone("");
        setNotes("");
      }
    } catch {
      setFeedback({
        type: "error",
        text: "حدث خطأ في الاتصال بالخادم، حاول مرة أخرى.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const mapsHref = settings.googleMapsUrl || CLINIC_INFO.googleMapsUrl;
  const whatsappNumber = settings.whatsappNumber || CLINIC_INFO.whatsappNumber;
  const quickWhatsappHref = buildWhatsappUrl(
    whatsappNumber,
    `مرحباً ${CLINIC_INFO.nameAr} (${CLINIC_INFO.cityAr})، أرغب في حجز موعد.`
  );

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#f4f6f9] text-slate-900 transition-colors duration-200 dark:bg-[#090d16] dark:text-slate-100"
    >
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-[#0d1320]/95">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={handleSecretLogoClick}
            className="flex items-center gap-3 text-right focus:outline-none"
          >
            <img
              src="/logo.png"
              alt={CLINIC_INFO.nameAr}
              className="h-10 w-10 rounded-xl object-contain ring-1 ring-slate-200 dark:ring-slate-700"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold text-slate-900 dark:text-white">
                  {CLINIC_INFO.nameAr}
                </span>
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                  {CLINIC_INFO.cityAr}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {CLINIC_INFO.cityAr} • {CLINIC_INFO.governorateAr}
              </div>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {darkMode ? "☀ نهاري" : "🌙 ليلي"}
            </button>
            <a
              href="#clinics"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              العيادات
            </a>
            <a
              href="#location-section"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              الموقع
            </a>
            <a
              href="#booking-section"
              className="rounded-xl bg-[#b91c1c] px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#991b1b]"
            >
              احجز موعدك
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-8">
        <section className="grid items-center gap-6 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827] md:grid-cols-12 md:p-8">
          <div className="space-y-4 md:col-span-7">
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              {settings.tagline || CLINIC_INFO.tagline}
            </span>
            <h1 className="text-3xl font-black leading-snug text-slate-900 dark:text-white sm:text-4xl">
              عيادات متخصصة، معمل تحاليل، وأشعة 4D في مكان واحد
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              نوفر في مجمع عيادات كليوباترا بكوم حمادة رعاية طبية متكاملة تضم تخصصات النساء والتوليد، الأسنان، الباطنة، الغدد والسكر، الكلى، والأطفال إلى جانب معمل التحاليل وأشعة 4D لتسهيل التشخيص والمتابعة.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="#booking-section"
                className="rounded-xl bg-[#b91c1c] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#991b1b]"
              >
                ابدأ الحجز الآن
              </a>
              <a
                href="#clinics"
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                استعرض الأقسام
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 text-white md:col-span-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="text-[11px] text-slate-400">المجمع الطبي</div>
                <div className="text-base font-extrabold text-white">
                  {CLINIC_INFO.nameAr}
                </div>
              </div>
              <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300">
                {CLINIC_INFO.cityAr}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5">
                <div className="text-[11px] text-slate-400">العيادات الطبية</div>
                <div className="mt-1 text-base font-extrabold text-emerald-400">
                  {totalClinicsCount} تخصصات
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5">
                <div className="text-[11px] text-slate-400">التشخيص والتحاليل</div>
                <div className="mt-1 text-base font-extrabold text-emerald-400">
                  معمل + أشعة 4D
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 text-xs text-slate-300">
              Phone:{" "}
              <span className="font-bold text-white" dir="ltr">
                {settings.phoneDisplay || CLINIC_INFO.phoneDisplay}
              </span>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDeptFilter("all")}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                  deptFilter === "all"
                    ? "bg-[#0b1120] text-white dark:bg-emerald-600"
                    : "border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                كل الأقسام ({activeDepartments.length})
              </button>
              <button
                type="button"
                onClick={() => setDeptFilter("clinic")}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                  deptFilter === "clinic"
                    ? "bg-[#0b1120] text-white dark:bg-emerald-600"
                    : "border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                العيادات التخصصية
              </button>
              <button
                type="button"
                onClick={() => setDeptFilter("diagnostic")}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                  deptFilter === "diagnostic"
                    ? "bg-[#047857] text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                المعمل وأشعة 4D
              </button>
            </div>

            <div className="sm:w-72">
              <input
                type="text"
                value={deptSearch}
                onChange={(e) => setDeptSearch(e.target.value)}
                placeholder="ابحث عن تخصص أو تحليل أو طبيب..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>
        </section>

        {clinicsList.length > 0 && (
          <section id="clinics" className="space-y-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                العيادات التخصصية
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                اختر التخصص المناسب أو انتقل مباشرة إلى نموذج الحجز
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {clinicsList.map((dept) => (
                <div
                  key={dept.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:border-emerald-500/60 dark:border-slate-800 dark:bg-[#111827]"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {dept.name}
                      </h3>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {dept.shortDescription}
                    </p>
                    <ul className="space-y-1 pt-1 text-xs text-slate-500 dark:text-slate-400">
                      {dept.highlights.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 pt-2">
                    <button
                      type="button"
                      onClick={() => handleSelectDepartmentForBooking(dept)}
                      className="w-full rounded-xl bg-[#0b1120] px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700"
                    >
                      حجز في {dept.name}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {diagnosticsList.length > 0 && (
          <section id="diagnostics" className="space-y-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                معمل التحاليل وأشعة 4D
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                خدمات تشخيصية متكاملة لدعم مراجعي العيادات والمحولين من الخارج
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {diagnosticsList.map((dept) => (
                <div
                  key={dept.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827]"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                        {dept.name}
                      </h3>
                      <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        خدمة تشخيصية
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {dept.shortDescription}
                    </p>
                    <ul className="space-y-1 pt-1 text-xs text-slate-500 dark:text-slate-400">
                      {dept.highlights.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 pt-2">
                    <button
                      type="button"
                      onClick={() => handleSelectDepartmentForBooking(dept)}
                      className="w-full rounded-xl bg-[#047857] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#065f46]"
                    >
                      حجز موعد {dept.name}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {clinicsList.length === 0 && diagnosticsList.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-400">
            لا توجد أقسام مطابقة للبحث الحالي.
          </div>
        )}

        {photos.length > 0 && (
          <section id="gallery" className="space-y-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                من داخل العيادة
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                صور من تجهيزات ومساحات المجمع
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((photo) => (
                <figure
                  key={photo.id}
                  className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111827]"
                >
                  <img
                    src={photo.src}
                    alt={photo.title}
                    className="h-52 w-full object-cover"
                  />
                  <figcaption className="p-4">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {photo.title}
                    </div>
                    {photo.caption && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {photo.caption}
                      </p>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section
          id="booking-section"
          className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827] md:p-8"
        >
          <div className="mb-6">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              حجز موعد في المجمع
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              اختر القسم والطبيب واليوم والوقت المناسب
            </p>
          </div>

          <form onSubmit={handleBookingSubmit} className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                القسم / الخدمة
              </label>
              <select
                value={currentDepartment?.id ?? ""}
                onChange={(e) => {
                  const nextDept = activeDepartments.find(
                    (d) => d.id === e.target.value
                  );
                  if (nextDept) {
                    setSelectedDepartmentId(nextDept.id);
                    setSelectedDoctorLead(nextDept.doctorOrLead);
                    setSelectedDay(nextDept.availableDays[0] ?? "السبت");
                    setSelectedTimeSlot(nextDept.timeSlots[0] ?? "12:00 ظهراً");
                  }
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {activeDepartments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name} ({dept.category === "clinic" ? "عيادة" : "تشخيص"})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                الطبيب / الفريق
              </label>
              <select
                value={selectedDoctorLead}
                onChange={(e) => setSelectedDoctorLead(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value={currentDepartment?.doctorOrLead ?? ""}>
                  {currentDepartment?.doctorOrLead}
                </option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                اليوم المتاح
              </label>
              <select
                value={selectedDay}
                onChange={(e) => setSelectedDay(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {(currentDepartment?.availableDays ?? []).map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                الفترة الزمنية
              </label>
              <select
                value={selectedTimeSlot}
                onChange={(e) => setSelectedTimeSlot(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {(currentDepartment?.timeSlots ?? []).map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                اسم المريض
              </label>
              <input
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="مثال: أحمد محمود"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                رقم الموبايل أو الواتساب
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01xxxxxxxxx"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                ملاحظات إضافية (اختياري)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="استشارة، متابعة، أو تحاليل مطلوبة..."
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div className="pt-2 md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#b91c1c] px-6 py-3 text-sm font-bold text-white hover:bg-[#991b1b] disabled:opacity-60"
              >
                {submitting ? "جاري تسجيل الحجز..." : "تأكيد طلب الحجز"}
              </button>
            </div>
          </form>

          {feedback && (
            <div
              className={`mt-4 rounded-2xl border p-4 text-xs sm:text-sm ${
                feedback.type === "success"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                  : "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
              }`}
            >
              <div className="font-bold">{feedback.text}</div>
              {feedback.booking && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span>
                    رقم الحجز: <strong>{feedback.booking.id}</strong> —{" "}
                    {feedback.booking.departmentName} ({feedback.booking.day} -{" "}
                    {feedback.booking.timeSlot})
                  </span>
                  <a
                    href={buildWhatsappUrl(
                      whatsappNumber,
                      `مرحباً ${CLINIC_INFO.nameAr} (${CLINIC_INFO.cityAr})، أرغب في تأكيد حجز موعد:\n` +
                        `رقم الحجز: ${feedback.booking.id}\n` +
                        `الاسم: ${feedback.booking.patientName}\n` +
                        `رقم الهاتف: ${feedback.booking.phone}\n` +
                        `القسم: ${feedback.booking.departmentName}` +
                        (feedback.booking.doctorName ? `\nالطبيب / الفريق: ${feedback.booking.doctorName}` : "") +
                        `\nاليوم: ${feedback.booking.day}\n` +
                        `الفترة: ${feedback.booking.timeSlot}` +
                        (feedback.booking.notes ? `\nملاحظات: ${feedback.booking.notes}` : "")
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white hover:bg-emerald-700"
                  >
                    إرسال على واتساب
                  </a>
                </div>
              )}
            </div>
          )}

          <div className="mt-6 border-t border-slate-200/80 pt-5 dark:border-slate-800">
            <div className="mb-2 text-xs font-extrabold text-slate-800 dark:text-slate-200">
              متابعة حالة حجز سابق
            </div>
            <form onSubmit={handleLookupBooking} className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                placeholder="أدخل رقم الحجز (مثال: BK-...) أو رقم الموبايل"
                className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="rounded-xl bg-[#0b1120] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                {lookupLoading ? "جاري البحث..." : "استعلام عن الحجز"}
              </button>
            </form>

            {lookupError && (
              <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
                {lookupError}
              </p>
            )}

            {lookupResults && lookupResults.length > 0 && (
              <div className="mt-3 space-y-2">
                {lookupResults.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/70"
                  >
                    <div>
                      <strong>{b.id}</strong> — {b.departmentName} ({b.day} -{" "}
                      {b.timeSlot || b.time})
                    </div>
                    <span className="rounded-md bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      {STATUS_LABELS[b.status] ?? b.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-12">
          <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827] md:col-span-7">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              الأسئلة الشائعة
            </h2>
            <div className="space-y-3">
              {FAQ_ITEMS.map((item) => (
                <div
                  key={item.q}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white sm:text-sm">
                    {item.q}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.a}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div
            id="location-section"
            className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827] md:col-span-5"
          >
            <div className="space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                الموقع والتواصل
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                مجمع عيادات كليوباترا (Cleopatra Clinics) يخدم المراجعين في كوم حمادة بمحافظة البحيرة.
              </p>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/60">
                <strong>المنطقة:</strong> {CLINIC_INFO.cityAr} — {CLINIC_INFO.governorateAr}
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/60">
                <strong>Phone:</strong>{" "}
                <span dir="ltr">
                  {settings.phoneDisplay || CLINIC_INFO.phoneDisplay}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <a
                href={mapsHref}
                target="_blank"
                rel="noreferrer"
                className="block w-full rounded-xl bg-[#047857] px-4 py-2.5 text-center text-xs font-bold text-white hover:bg-[#065f46]"
              >
                فتح الموقع على خرائط جوجل
              </a>
              <a
                href={quickWhatsappHref}
                target="_blank"
                rel="noreferrer"
                className="block w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                تواصل عبر واتساب
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0d1320] dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row">
          <div>
            عيادات كليوباترا (Cleopatra Clinics) — كوم حمادة محافظة البحيرة
          </div>
          <div className="flex items-center gap-4">
            <a href="#booking-section" className="hover:text-slate-800 dark:hover:text-slate-200">
              حجز موعد
            </a>
            <a href={mapsHref} target="_blank" rel="noreferrer" className="hover:text-slate-800 dark:hover:text-slate-200">
              فتح الموقع على خرائط جوجل
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
