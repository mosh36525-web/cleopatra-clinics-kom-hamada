import fs from "fs";
import path from "path";

const DB_DIR = path.join(process.cwd(), "data", "db");

export function readJsonFile<T>(fileName: string, fallback: T): T {
  try {
    const filePath = path.join(DB_DIR, fileName);
    if (!fs.existsSync(filePath)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
      fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), "utf8");
      return fallback;
    }
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJsonFile<T>(fileName: string, data: T): void {
  fs.mkdirSync(DB_DIR, { recursive: true });
  const filePath = path.join(DB_DIR, fileName);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}
