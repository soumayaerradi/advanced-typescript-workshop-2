// =============================================================
// MODULE 2 — Temporal API: Replacing the Date Dark Ages
//
// The JS Date object is infamous for:
//   - Months are 0-indexed (January = 0)
//   - No timezone-aware arithmetic
//   - Duration math done by hand in milliseconds
//   - Mutability — methods like setMonth() change in place
//   - toString() output varies across environments
//
// Temporal is the TC39 Stage 3 replacement. It is:
//   - Immutable
//   - Timezone-aware by default
//   - Expressive for calendar arithmetic
//   - Already shipping natively in Chrome 130+ and Node 24+
//
// We use @js-temporal/polyfill here for Node 20 compatibility.
// Drop the polyfill when your runtime ships Temporal natively.
//
// Road to TS 7.0:
// TS 7.0's Go compiler includes built-in lib types for Temporal.
// Adopting the API now means zero migration cost when it ships.
// =============================================================

import { Temporal } from '@js-temporal/polyfill';

console.log("--- Module 2: Temporal API ---");

// ---------------------------------------------------------------
// BEFORE: New Date() + manual ms arithmetic
// ---------------------------------------------------------------

// ❌ Month is 0-indexed — classic off-by-one bug
const legacyDate = new Date(2026, 0, 15); // January, not month 0
console.log("\n[Date] January 15:", legacyDate.toDateString());

// ❌ Duration math: subtract dates, divide by ms/day — error-prone
const legacyStart = new Date("2026-01-01").getTime();
const legacyEnd = new Date("2026-03-15").getTime();
const legacyDays = Math.floor((legacyEnd - legacyStart) / 1000 / 60 / 60 / 24);
console.log("[Date] Days from Jan 1 to Mar 15:", legacyDays, "(manual ms math)");

// ---------------------------------------------------------------
// AFTER: Temporal — readable, correct, immutable
// ---------------------------------------------------------------

// ✅ Plain dates — month is 1-indexed, as humans expect
const jan15 = Temporal.PlainDate.from({ year: 2026, month: 1, day: 15 });
console.log("\n[Temporal] January 15:", jan15.toString());

// ✅ Duration arithmetic — no ms conversion, no off-by-one
const start = Temporal.PlainDate.from("2026-01-01");
const end = Temporal.PlainDate.from("2026-03-15");
const duration = start.until(end);
console.log("[Temporal] Days from Jan 1 to Mar 15:", duration.days, "(direct arithmetic)");

// ✅ Add a duration — immutable, returns a new value
const deadline = jan15.add({ months: 2, days: 10 });
console.log("[Temporal] Jan 15 + 2 months + 10 days:", deadline.toString());

// ✅ Timezone-aware instant — the right tool for "right now"
const now = Temporal.Now.instant();
const nowInBerlin = now.toZonedDateTimeISO("Europe/Berlin");
const nowInTokyo = now.toZonedDateTimeISO("Asia/Tokyo");
console.log("\n[Temporal] Now (Berlin):", nowInBerlin.toString());
console.log("[Temporal] Now (Tokyo): ", nowInTokyo.toString());

// ✅ Compare instants safely
const eventA = Temporal.Instant.from("2026-06-01T10:00:00Z");
const eventB = Temporal.Instant.from("2026-06-01T11:00:00Z");
const order = Temporal.Instant.compare(eventA, eventB);
console.log("\n[Temporal] eventA before eventB?", order === -1);

console.log("\nKey takeaways:");
console.log("  1. Temporal months are 1-indexed — no surprises");
console.log("  2. .until() / .add() for arithmetic — no ms conversion");
console.log("  3. ZonedDateTime for timezone-aware work");
console.log("  4. Immutable — no accidental mutation");
