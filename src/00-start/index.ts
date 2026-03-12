// =============================================================
// MODULE 0 — The "Before" Baseline
// This is the kind of code we had before TS 6.0 best practices.
// Spot the problems — we will fix them one module at a time.
// =============================================================

// ❌ Relative path spelunking instead of clean imports
// import { connection } from '../../utils/db';

// ❌ Using the legacy Date API for time
const startTime: any = new Date();
const startMs: any = Date.now();

// ❌ Magic strings as status values — nothing stops a typo
const workerStatus: any = "idel"; // typo — no compiler error

// ❌ Loose object — any shape is accepted
function logEvent(event: any) {
  console.log("[event]", event.type, "at", event.ts);
}

// ❌ Array index access — could be undefined, no warning
// Typed as any[] to match the loose typing theme of this file.
// In Module 3 we'll see what noUncheckedIndexedAccess catches on a proper typed array.
const jobs: any[] = ["render", "compress", "upload"];
const firstJob = jobs[0];
console.log("First job:", firstJob.toUpperCase()); // could throw at runtime

// ❌ Hacky duration math with Date
function daysUntilDeadline(deadline: string): number {
  const now = Date.now();
  const end = new Date(deadline).getTime();
  return Math.floor((end - now) / 1000 / 60 / 60 / 24);
}

// ❌ No branded types — EUR and USD are just numbers, easy to mix
const price: number = 42;
const tax: number = 3;
const total: number = price + tax; // could accidentally add EUR + USD

logEvent({ type: "order.created", ts: startTime.toISOString() });
console.log("Worker status:", workerStatus);
console.log("Days until deadline:", daysUntilDeadline("2026-12-31"));
console.log("Total:", total);
console.log("Startup ms:", startMs);

// ---------------------------------------------------------------
// What we will improve in this workshop:
//   Module 1 → clean module boundaries (subpath imports)
//   Module 2 → Temporal API instead of Date
//   Module 3 → ES2025 Map upsert + noUncheckedIndexedAccess
//   Module 4 → stable discriminated unions + verbatimModuleSyntax
//   Module 5 → branded types + satisfies (bridge from Part 1)
// ---------------------------------------------------------------
