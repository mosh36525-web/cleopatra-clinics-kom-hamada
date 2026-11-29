"use client";

import { CLINIC_INFO, DEPARTMENTS, ClinicDepartment } from "@/data/clinicData";

export type BookingStatus = "قيد الانتظار" | "مؤكد" | "ملغي";

export interface DoctorProfile {
  id: string;
  name: string;
  departmentId: string;
  phone: string;
  availableDays: string[];
  timeSlots: string[];
  active: boolean;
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
  time: string;
  status: BookingStatus;
}

export interface ClinicSettings {
  phoneDisplay: string;
  whatsappNumber: string;
  googleMapsUrl: string;
}

export const STORAGE_KEYS = {
  bookings: "cleopatra_kom_hamada_bookings_v2",
  doctors: "cleopatra_kom_hamada_doctors_v1",
  settings: "cleopatra_kom_hamada_settings_v1",
};

export const INITIAL_SETTINGS: ClinicSettings = {
  phoneDisplay: CLINIC_INFO.phoneDisplay,
  whatsappNumber: CLINIC_INFO.whatsappNumber,
  googleMapsUrl: CLINIC_INFO.googleMapsUrl,
};

export const INITIAL_DOCTORS: DoctorProfile[] = DEPARTMENTS.map((dept, index) => ({
  id: `doc-${dept.id}-${index + 1}`,
  name: dept.doctorOrLead,
  departmentId: dept.id,
  phone: CLINIC_INFO.phoneDisplay,
  availableDays: dept.availableDays,
  timeSlots: dept.timeSlots,
  active: true,
}));

export function getDepartmentById(deptId: string): ClinicDepartment {
  return DEPARTMENTS.find((d) => d.id === deptId) || DEPARTMENTS[0];
}

export function buildWhatsappUrl(
  whatsappNumber: string,
  booking: Pick<BookingRecord, "patientName" | "phone" | "departmentName" | "doctorName" | "day" | "time">
) {
  const doctorLine = booking.doctorName ? `%0Aالطبيب/القسم: ${encodeURIComponent(booking.doctorName)}` : "";
  const message =
    `مرحباً بعيادات كليوباترا (كوم حمادة)%0Aطلب حجز:%0A` +
    `الاسم: ${encodeURIComponent(booking.patientName)}%0A` +
    `الموبايل: ${encodeURIComponent(booking.phone)}%0A` +
    `القسم: ${encodeURIComponent(booking.departmentName)}` +
    `${doctorLine}%0A` +
    `اليوم: ${encodeURIComponent(booking.day)}%0A` +
    `الوقت: ${encodeURIComponent(booking.time)}`;

  const cleanNumber = whatsappNumber.replace(/[^\d]/g, "") || CLINIC_INFO.whatsappNumber;
  return `https://wa.me/${cleanNumber}?text=${message}`;
}
