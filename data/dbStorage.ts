import { Pool } from "pg";
import { CLINIC_INFO, DEPARTMENTS, type ClinicDepartment } from "./clinicData";

export interface BookingRecord {
  id: string;
  patientName: string;
  phone: string;
  departmentId: string;
  departmentName: string;
  day: string;
  timeSlot: string;
  notes?: string;
  status: "pending" | "confirmed" | "cancelled";
  createdAt: string;
}

export interface ClinicSettingsRecord {
  phoneDisplay: string;
  whatsappNumber: string;
  tagline: string;
  googleMapsUrl: string;
  updatedAt: string;
}

declare global {
  var __cleopatraPgPool: Pool | undefined;
  var __cleopatraDbInitialized: boolean | undefined;
}

function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }

  if (!globalThis.__cleopatraPgPool) {
    globalThis.__cleopatraPgPool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
    });
  }

  return globalThis.__cleopatraPgPool;
}

export async function ensureDatabaseInitialized(): Promise<void> {
  if (globalThis.__cleopatraDbInitialized) {
    return;
  }

  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      patient_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      department_id TEXT NOT NULL,
      department_name TEXT NOT NULL,
      day TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS doctors (
      id TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS clinic_settings (
      id TEXT PRIMARY KEY,
      phone_display TEXT NOT NULL,
      whatsapp_number TEXT NOT NULL,
      tagline TEXT NOT NULL,
      google_maps_url TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const doctorsCountRes = await pool.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM doctors"
  );
  if (Number(doctorsCountRes.rows[0]?.count ?? "0") === 0) {
    for (let i = 0; i < DEPARTMENTS.length; i += 1) {
      const dept = DEPARTMENTS[i];
      await pool.query(
        "INSERT INTO doctors (id, data, sort_order) VALUES ($1, $2::jsonb, $3) ON CONFLICT (id) DO NOTHING",
        [dept.id, JSON.stringify(dept), i]
      );
    }
  }

  const settingsCountRes = await pool.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM clinic_settings WHERE id = 'default'"
  );
  if (Number(settingsCountRes.rows[0]?.count ?? "0") === 0) {
    await pool.query(
      `INSERT INTO clinic_settings (id, phone_display, whatsapp_number, tagline, google_maps_url, updated_at)
       VALUES ('default', $1, $2, $3, $4, NOW())
       ON CONFLICT (id) DO NOTHING`,
      [
        CLINIC_INFO.phoneDisplay,
        CLINIC_INFO.whatsappNumber,
        CLINIC_INFO.tagline,
        CLINIC_INFO.googleMapsUrl,
      ]
    );
  }

  globalThis.__cleopatraDbInitialized = true;
}

export async function getBookingsFromDb(): Promise<BookingRecord[]> {
  await ensureDatabaseInitialized();
  const pool = getPool();
  const res = await pool.query<{
    id: string;
    patient_name: string;
    phone: string;
    department_id: string;
    department_name: string;
    day: string;
    time_slot: string;
    notes: string | null;
    status: "pending" | "confirmed" | "cancelled";
    created_at: Date | string;
  }>(
    `SELECT id, patient_name, phone, department_id, department_name, day, time_slot, notes, status, created_at
     FROM bookings
     ORDER BY created_at DESC`
  );

  return res.rows.map((row) => ({
    id: row.id,
    patientName: row.patient_name,
    phone: row.phone,
    departmentId: row.department_id,
    departmentName: row.department_name,
    day: row.day,
    timeSlot: row.time_slot,
    notes: row.notes ?? undefined,
    status: row.status,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  }));
}

export async function createBookingInDb(
  booking: BookingRecord
): Promise<BookingRecord> {
  await ensureDatabaseInitialized();
  const pool = getPool();
  await pool.query(
    `INSERT INTO bookings (id, patient_name, phone, department_id, department_name, day, time_slot, notes, status, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::timestamptz)`,
    [
      booking.id,
      booking.patientName,
      booking.phone,
      booking.departmentId,
      booking.departmentName,
      booking.day,
      booking.timeSlot,
      booking.notes ?? null,
      booking.status,
      booking.createdAt,
    ]
  );
  return booking;
}

export async function updateBookingStatusInDb(
  id: string,
  status: "pending" | "confirmed" | "cancelled"
): Promise<BookingRecord | null> {
  await ensureDatabaseInitialized();
  const pool = getPool();
  const res = await pool.query<{
    id: string;
    patient_name: string;
    phone: string;
    department_id: string;
    department_name: string;
    day: string;
    time_slot: string;
    notes: string | null;
    status: "pending" | "confirmed" | "cancelled";
    created_at: Date | string;
  }>(
    `UPDATE bookings
     SET status = $2
     WHERE id = $1
     RETURNING id, patient_name, phone, department_id, department_name, day, time_slot, notes, status, created_at`,
    [id, status]
  );

  const row = res.rows[0];
  if (!row) return null;

  return {
    id: row.id,
    patientName: row.patient_name,
    phone: row.phone,
    departmentId: row.department_id,
    departmentName: row.department_name,
    day: row.day,
    timeSlot: row.time_slot,
    notes: row.notes ?? undefined,
    status: row.status,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function deleteBookingInDb(id: string): Promise<boolean> {
  await ensureDatabaseInitialized();
  const pool = getPool();
  const res = await pool.query("DELETE FROM bookings WHERE id = $1", [id]);
  return (res.rowCount ?? 0) > 0;
}

export async function getDoctorsFromDb(): Promise<ClinicDepartment[]> {
  await ensureDatabaseInitialized();
  const pool = getPool();
  const res = await pool.query<{ data: ClinicDepartment }>(
    "SELECT data FROM doctors ORDER BY sort_order ASC"
  );
  return res.rows.map((r) => r.data);
}

export async function saveDoctorsToDb(
  doctors: ClinicDepartment[]
): Promise<ClinicDepartment[]> {
  await ensureDatabaseInitialized();
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM doctors");
    for (let i = 0; i < doctors.length; i += 1) {
      const dept = doctors[i];
      await client.query(
        "INSERT INTO doctors (id, data, sort_order) VALUES ($1, $2::jsonb, $3)",
        [dept.id, JSON.stringify(dept), i]
      );
    }
    await client.query("COMMIT");
    return doctors;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function getSettingsFromDb(): Promise<ClinicSettingsRecord> {
  await ensureDatabaseInitialized();
  const pool = getPool();
  const res = await pool.query<{
    phone_display: string;
    whatsapp_number: string;
    tagline: string;
    google_maps_url: string;
    updated_at: Date | string;
  }>(
    `SELECT phone_display, whatsapp_number, tagline, google_maps_url, updated_at
     FROM clinic_settings
     WHERE id = 'default'`
  );

  const row = res.rows[0];
  if (!row) {
    return {
      phoneDisplay: CLINIC_INFO.phoneDisplay,
      whatsappNumber: CLINIC_INFO.whatsappNumber,
      tagline: CLINIC_INFO.tagline,
      googleMapsUrl: CLINIC_INFO.googleMapsUrl,
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    phoneDisplay: row.phone_display,
    whatsappNumber: row.whatsapp_number,
    tagline: row.tagline,
    googleMapsUrl: row.google_maps_url,
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
  };
}

export async function saveSettingsToDb(
  input: Omit<ClinicSettingsRecord, "updatedAt">
): Promise<ClinicSettingsRecord> {
  await ensureDatabaseInitialized();
  const pool = getPool();
  const updatedAt = new Date().toISOString();

  await pool.query(
    `INSERT INTO clinic_settings (id, phone_display, whatsapp_number, tagline, google_maps_url, updated_at)
     VALUES ('default', $1, $2, $3, $4, $5::timestamptz)
     ON CONFLICT (id) DO UPDATE SET
       phone_display = EXCLUDED.phone_display,
       whatsapp_number = EXCLUDED.whatsapp_number,
       tagline = EXCLUDED.tagline,
       google_maps_url = EXCLUDED.google_maps_url,
       updated_at = EXCLUDED.updated_at`,
    [
      input.phoneDisplay,
      input.whatsappNumber,
      input.tagline,
      input.googleMapsUrl,
      updatedAt,
    ]
  );

  return {
    ...input,
    updatedAt,
  };
}
