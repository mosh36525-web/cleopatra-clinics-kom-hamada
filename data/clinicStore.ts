import { CLINIC_INFO, DEPARTMENTS, type ClinicDepartment } from "./clinicData";

export type BookingStatus = "pending" | "confirmed" | "cancelled";

export interface DoctorProfile extends ClinicDepartment {
  active?: boolean;
  departmentId?: string;
  phone?: string;
}

export interface BookingRecord {
  id: string;
  patientName: string;
  phone: string;
  departmentId: string;
  departmentName: string;
  doctorId?: string;
  doctorName?: string;
  day: string;
  timeSlot: string;
  time?: string;
  notes?: string;
  status: BookingStatus;
  createdAt: string;
}

export interface ClinicSettings {
  phoneDisplay: string;
  whatsappNumber: string;
  tagline: string;
  googleMapsUrl: string;
  updatedAt?: string;
}

export interface GalleryPhoto {
  id: string;
  src: string;
  title: string;
  caption?: string;
  createdAt: string;
}

export type ClinicSettingsRecord = ClinicSettings;

export const INITIAL_DOCTORS: DoctorProfile[] = DEPARTMENTS.map((dept) => ({
  ...dept,
  active: true,
  departmentId: dept.id,
}));

export const INITIAL_SETTINGS: ClinicSettings = {
  phoneDisplay: CLINIC_INFO.phoneDisplay,
  whatsappNumber: CLINIC_INFO.whatsappNumber,
  tagline: CLINIC_INFO.tagline,
  googleMapsUrl: CLINIC_INFO.googleMapsUrl,
};

export function getDepartmentById(
  id: string,
  doctors: DoctorProfile[] = INITIAL_DOCTORS
): DoctorProfile | undefined {
  return doctors.find((d) => d.id === id);
}

export function buildWhatsappUrl(
  whatsappNumberOrPayload:
    | string
    | {
        patientName: string;
        phone: string;
        departmentName: string;
        doctorName?: string;
        day: string;
        timeSlot?: string;
        time?: string;
        notes?: string;
      },
  message?: string
): string {
  if (typeof whatsappNumberOrPayload === "string") {
    const cleanPhone =
      whatsappNumberOrPayload.replace(/[^\d]/g, "") || CLINIC_INFO.whatsappNumber;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message ?? "")}`;
  }

  const slot = whatsappNumberOrPayload.timeSlot || whatsappNumberOrPayload.time || "";
  const doctorLine = whatsappNumberOrPayload.doctorName
    ? `\nالطبيب / الفريق: ${whatsappNumberOrPayload.doctorName}`
    : "";
  const notesLine = whatsappNumberOrPayload.notes
    ? `\nملاحظات: ${whatsappNumberOrPayload.notes}`
    : "";

  const text =
    `مرحباً عيادات كليوباترا (كوم حمادة)، أرغب في حجز موعد:\n` +
    `الاسم: ${whatsappNumberOrPayload.patientName}\n` +
    `رقم الهاتف: ${whatsappNumberOrPayload.phone}\n` +
    `القسم: ${whatsappNumberOrPayload.departmentName}${doctorLine}\n` +
    `اليوم: ${whatsappNumberOrPayload.day}\n` +
    `الموعد: ${slot}${notesLine}`;

  return `https://wa.me/${CLINIC_INFO.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
