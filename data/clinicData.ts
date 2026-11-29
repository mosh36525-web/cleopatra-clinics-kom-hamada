export interface ClinicDepartment {
  id: string;
  name: string;
  category: "clinic" | "diagnostic";
  doctorOrLead: string;
  shortDescription: string;
  highlights: string[];
  availableDays: string[];
  timeSlots: string[];
}

export const CLINIC_INFO = {
  nameAr: "عيادات كليوباترا",
  nameEn: "Cleopatra Clinics",
  cityAr: "كوم حمادة",
  governorateAr: "محافظة البحيرة",
  tagline: "رعاية طبية شاملة ومتكاملة في قلب كوم حمادة",
  phoneDisplay: "01000000000",
  whatsappNumber: "201000000000",
  googleMapsUrl:
    "https://www.google.com/maps/search/?api=1&query=%D8%B9%D9%8A%D8%A7%D8%AF%D8%A7%D8%AA+%D9%83%D9%84%D9%8A%D9%88%D8%A8%D8%A7%D8%AA%D8%B1%D8%A7+%D9%83%D9%88%D9%85+%D8%AD%D9%85%D8%A7%D8%AF%D8%A9",
};

export const DEPARTMENTS: ClinicDepartment[] = [
  {
    id: "ob-gyn",
    name: "النساء والتوليد",
    category: "clinic",
    doctorOrLead: "فريق عيادة النساء والتوليد",
    shortDescription: "متابعة الحمل، الفحوصات النسائية، والاستشارات الطبية المتخصصة.",
    highlights: ["متابعة حمل دورية", "استشارات نسائية", "تنسيق مع أشعة 4D"],
    availableDays: ["السبت", "الإثنين", "الأربعاء"],
    timeSlots: ["12:00 ظهراً", "01:30 عصراً", "03:00 عصراً"],
  },
  {
    id: "dental",
    name: "الأسنان",
    category: "clinic",
    doctorOrLead: "فريق عيادة الأسنان",
    shortDescription: "علاج وتجميل الأسنان، الحشوات، التنظيف، والرعاية الوقائية.",
    highlights: ["علاج تحفظي وتجميلي", "تنظيف وجير", "رعاية أسنان الأطفال والكبار"],
    availableDays: ["السبت", "الأحد", "الثلاثاء", "الخميس"],
    timeSlots: ["01:00 عصراً", "02:30 عصراً", "04:00 عصراً"],
  },
  {
    id: "internal-medicine",
    name: "الباطنة",
    category: "clinic",
    doctorOrLead: "فريق عيادة الباطنة",
    shortDescription: "تشخيص وعلاج أمراض الجهاز الهضمي، الضغط، والحالات الباطنية العامة.",
    highlights: ["متابعة الأمراض المزمنة", "تشخيص شامل", "تنسيق التحاليل المعملية"],
    availableDays: ["الأحد", "الثلاثاء", "الخميس"],
    timeSlots: ["12:30 ظهراً", "02:00 عصراً", "03:30 عصراً"],
  },
  {
    id: "endocrine-diabetes",
    name: "الغدد والسكر",
    category: "clinic",
    doctorOrLead: "فريق عيادة الغدد والسكر",
    shortDescription: "متابعة مرض السكري واضطرابات الغدة الدرقية والهرمونات بدقة.",
    highlights: ["ضبط معدلات السكر", "أمراض الغدة الدرقية", "خطط متابعة دورية"],
    availableDays: ["الإثنين", "الأربعاء"],
    timeSlots: ["01:00 عصراً", "02:30 عصراً", "04:00 عصراً"],
  },
  {
    id: "nephrology",
    name: "الكلى",
    category: "clinic",
    doctorOrLead: "فريق عيادة الكلى",
    shortDescription: "تقييم وظائف الكلى ومتابعة الحالات المرتبطة بالكلى والمسالك البولية.",
    highlights: ["فحص وظائف الكلى", "متابعة الضغط والكلى", "قراءة دقيقة للتحاليل"],
    availableDays: ["الثلاثاء", "الخميس"],
    timeSlots: ["01:30 عصراً", "03:00 عصراً", "04:30 عصراً"],
  },
  {
    id: "pediatrics",
    name: "الأطفال",
    category: "clinic",
    doctorOrLead: "فريق عيادة الأطفال",
    shortDescription: "رعاية صحية للأطفال والرضع، متابعة النمو، وعلاج الأمراض الشائعة.",
    highlights: ["متابعة النمو والتغذية", "علاج نزلات البرد والعدوى", "إرشاد للأمهات"],
    availableDays: ["السبت", "الأحد", "الإثنين", "الأربعاء"],
    timeSlots: ["12:00 ظهراً", "02:00 عصراً", "03:30 عصراً"],
  },
  {
    id: "lab",
    name: "معمل التحاليل",
    category: "diagnostic",
    doctorOrLead: "طاقم معمل التحاليل الطبية",
    shortDescription: "تحاليل طبية شاملة ودقيقة لدعم التشخيص السريع والمتابعة العلاجية.",
    highlights: ["تحاليل شاملة وسكر وتراكمي", "وظائف كلى وكبد وغدة", "نتائج منظمة وسريعة"],
    availableDays: ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"],
    timeSlots: ["10:00 صباحاً", "12:00 ظهراً", "02:00 عصراً"],
  },
  {
    id: "ultrasound-4d",
    name: "أشعة 4D",
    category: "diagnostic",
    doctorOrLead: "وحدة الأشعة والسونار 4D",
    shortDescription: "تصوير بالموجات فوق الصوتية رباعية الأبعاد (4D) وفحوصات السونار المتقدمة.",
    highlights: ["سونار وأشعة 4D عالية الوضوح", "متابعة الجنين والحالات الطبية", "حجز مسبق لتقليل الانتظار"],
    availableDays: ["السبت", "الإثنين", "الأربعاء", "الخميس"],
    timeSlots: ["11:00 صباحاً", "01:00 عصراً", "03:00 عصراً"],
  },
];
