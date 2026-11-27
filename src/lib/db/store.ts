import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import type { AppDatabase } from "@/types/domain";
import { createInitialSeedDatabase } from "@/lib/db/seedData";

function resolveDataDir(): string {
  if (process.env.WORKNOW_DATA_DIR) {
    return process.env.WORKNOW_DATA_DIR;
  }
  // Serverless platforms (Vercel, Netlify, AWS Lambda) have read-only project roots;
  // use os.tmpdir() so Demo Mode stays functional on HTTPS preview/staging deployments.
  if (process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), "worknow-data");
  }
  return path.join(process.cwd(), ".worknow-data");
}

const DATA_DIR = resolveDataDir();
const DB_FILE = path.join(DATA_DIR, "db.json");

// Simple in-process mutex queue to guarantee atomic read-modify-write transitions
// (prevents race conditions on booking confirmation / overbooking in local Demo Mode).
let writeQueue: Promise<unknown> = Promise.resolve();

function ensureDbFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = createInitialSeedDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), "utf8");
  }
}

export function readDbSync(): AppDatabase {
  ensureDbFile();
  const raw = fs.readFileSync(DB_FILE, "utf8");
  return JSON.parse(raw) as AppDatabase;
}

function writeDbSync(db: AppDatabase): void {
  ensureDbFile();
  const tmp = `${DB_FILE}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmp, DB_FILE);
}

export async function getDb(): Promise<AppDatabase> {
  // Wait for any pending write so reads always see latest committed state
  await writeQueue;
  return readDbSync();
}

export async function mutateDb<T>(
  mutator: (db: AppDatabase) => T | Promise<T>
): Promise<T> {
  const task = writeQueue.then(async () => {
    const db = readDbSync();
    const result = await mutator(db);
    writeDbSync(db);
    return result;
  });
  // Keep queue healthy even if one mutation rejects
  writeQueue = task.catch(() => undefined);
  return task;
}

export function resetDbForTesting(customSeed?: AppDatabase): void {
  ensureDbFile();
  writeDbSync(customSeed ?? createInitialSeedDatabase());
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
