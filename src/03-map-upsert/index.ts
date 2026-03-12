// =============================================================
// MODULE 3 — ES2025 Map Upsert + noUncheckedIndexedAccess
//
// Two independent ES2025+ features that TS 6.0 fully supports:
//
//   A) Map.getOrInsert / getOrInsertComputed
//      Eliminates the "check then set" boilerplate that was
//      error-prone (race-condition-like bugs in sync code too).
//
//   B) noUncheckedIndexedAccess (tsconfig flag)
//      Array and object index access returns T | undefined
//      instead of T. The compiler forces you to handle the
//      case where the element doesn't exist — catching a whole
//      class of runtime crashes at compile time.
//
// Runtime note: Map.getOrInsert is native in Node 24+ and
// Chrome 131+. The polyfill below covers Node 20.
//
// Road to TS 7.0:
// The parallel type-checker in TS 7.0 (Project Corsa) benefits
// from noUncheckedIndexedAccess because it can guarantee safe
// array access across parallel workers without sharing mutable
// state. Enable it now — your types become stricter and the
// upgrade is free.
// =============================================================

// ---------------------------------------------------------------
// Polyfill for Node < 24 (Map.getOrInsert is native in Node 24+)
// ---------------------------------------------------------------
if (!(Map.prototype as unknown as Record<string, unknown>)['getOrInsert']) {
  Object.defineProperty(Map.prototype, 'getOrInsert', {
    value: function <K, V>(this: Map<K, V>, key: K, defaultValue: V): V {
      if (!this.has(key)) this.set(key, defaultValue);
      return this.get(key) as V;
    },
    writable: true,
    configurable: true,
  });
  Object.defineProperty(Map.prototype, 'getOrInsertComputed', {
    value: function <K, V>(this: Map<K, V>, key: K, compute: (k: K) => V): V {
      if (!this.has(key)) this.set(key, compute(key));
      return this.get(key) as V;
    },
    writable: true,
    configurable: true,
  });
}

console.log("--- Module 3: ES2025 Map Upsert + noUncheckedIndexedAccess ---");

// ---------------------------------------------------------------
// A) Map.getOrInsert
// ---------------------------------------------------------------

// BEFORE: manual "check then set" — easy to forget one branch
const cacheBefore = new Map<string, number>();
function hitCountBefore(key: string): number {
  if (!cacheBefore.has(key)) {
    cacheBefore.set(key, 0);
  }
  return cacheBefore.get(key)!; // ❌ non-null assertion to silence compiler
}

// AFTER: getOrInsert — atomic, expressive, no assertion needed
const cacheAfter = new Map<string, number>();
function hitCountAfter(key: string): number {
  return cacheAfter.getOrInsert(key, 0); // ✅ returns T, not T | undefined
}

hitCountBefore("api/users");
hitCountAfter("api/users");
console.log("\n[Map] Before — cache has key:", cacheBefore.has("api/users"));
console.log("[Map] After  — cache has key:", cacheAfter.has("api/users"));

// getOrInsertComputed — lazy factory, only called when key is missing
const registry = new Map<string, string[]>();
const list = registry.getOrInsertComputed("tasks", (_key: string) => []);
list.push("render");
list.push("compress");
console.log("[Map] getOrInsertComputed result:", registry.get("tasks"));

// ---------------------------------------------------------------
// B) noUncheckedIndexedAccess
//
// With "noUncheckedIndexedAccess": true in tsconfig.json,
// arr[n] returns T | undefined instead of T.
// This forces you to handle the missing case.
// ---------------------------------------------------------------

const jobs = ["render", "compress", "upload"];

// ✅ Correct: handle the undefined case the compiler now requires
const firstJob: string | undefined = jobs[0];
if (firstJob !== undefined) {
  console.log("\n[noUnchecked] First job:", firstJob.toUpperCase());
} else {
  console.log("\n[noUnchecked] No jobs in queue");
}

// ✅ Works with find() too — return type is already T | undefined
const found = jobs.find(j => j.startsWith("c"));
console.log("[noUnchecked] Found job starting with 'c':", found ?? "none");

// ✅ Record index access also becomes T | undefined
const statusMap: Record<string, string> = { render: "done", compress: "pending" };
const renderStatus: string | undefined = statusMap["render"];
console.log("[noUnchecked] Render status:", renderStatus ?? "unknown");

// Without noUncheckedIndexedAccess, all three above would be
// typed as string (not string | undefined) — hiding real bugs.

console.log("\nKey takeaways:");
console.log("  1. getOrInsert replaces has()+set()+get() boilerplate");
console.log("  2. getOrInsertComputed lazily creates values on first access");
console.log("  3. noUncheckedIndexedAccess makes index access honest");
console.log("  4. Enable it now — TS 7.0 assumes your codebase is safe");
