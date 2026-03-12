// =============================================================
// MODULE 4 — Stable Unions & verbatimModuleSyntax
//
// Two connected features:
//
//   A) verbatimModuleSyntax
//      Enforces that type-only imports use "import type".
//      The Go-based TS 7.0 compiler (Project Corsa) relies on
//      this to strip types in a single fast pass.
//      Enable now → zero migration cost when TS 7.0 ships.
//
//   B) Stable discriminated unions
//      Connects directly to Part 1 Module 2 (make illegal
//      states impossible). In TS 6.0, union member ordering
//      in error messages and autocomplete is deterministic
//      across OSes and runs — important for teams and CI.
//
// The combination makes TS 6.0 codebases ready for the
// parallel, multi-worker architecture of TS 7.0.
// =============================================================

// ✅ verbatimModuleSyntax: only type symbols → "import type"
// If you change this to a plain "import", tsc will error:
//   "This import is never used as a value and must use 'import type'"
import type { WorkerState, WorkerEvent } from './types.js';

console.log("--- Module 4: Stable Unions & verbatimModuleSyntax ---");

// ---------------------------------------------------------------
// A) verbatimModuleSyntax demo
// ---------------------------------------------------------------
// The import above is erased entirely at emit — no runtime cost.
// Compare with a bare "import": bundlers must inspect usage to
// decide what to keep. The Go compiler cannot do that cheaply.
//
// Rule of thumb: if you only use a symbol in type position
// (annotations, generics, casts), it must be "import type".

// ---------------------------------------------------------------
// B) Discriminated union state machine (recap from Part 1)
// ---------------------------------------------------------------

// Exhaustiveness helper — if a case is missed, this line
// causes a compile error (never is not assignable to never).
function assertNever(x: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(x)}`);
}

function reduce(state: WorkerState, event: WorkerEvent): WorkerState {
  switch (state.kind) {
    case "idle":
      if (event.type === "ASSIGN") {
        return { kind: "busy", jobId: event.jobId, startedAt: new Date().toISOString() };
      }
      if (event.type === "SHUTDOWN") {
        return { kind: "offline" };
      }
      return state;

    case "busy":
      if (event.type === "COMPLETE") {
        console.log(`  Job ${event.jobId} done in ${event.durationMs}ms`);
        return { kind: "idle" };
      }
      if (event.type === "FAIL") {
        return { kind: "error", jobId: state.jobId, reason: event.reason };
      }
      return state;

    case "error":
      if (event.type === "ASSIGN") {
        return { kind: "busy", jobId: event.jobId, startedAt: new Date().toISOString() };
      }
      if (event.type === "SHUTDOWN") {
        return { kind: "offline" };
      }
      return state;

    case "offline":
      return state;

    default:
      return assertNever(state);
      // ↑ Add a new union member to WorkerState without updating
      // this switch, and the compiler will point you here.
      // In TS 5.x, union error messages could reorder between
      // runs. In TS 6.0, the ordering is stable — CI diffs are
      // clean and parallel workers agree on the same output.
  }
}

// ---------------------------------------------------------------
// Drive the state machine through a lifecycle
// ---------------------------------------------------------------

let state: WorkerState = { kind: "idle" };
console.log("\n[Union] Initial state:", state.kind);

state = reduce(state, { type: "ASSIGN", jobId: "job_001" });
console.log("[Union] After ASSIGN:", state.kind, "kind" in state && state.kind === "busy" ? `(job: ${state.jobId})` : "");

state = reduce(state, { type: "COMPLETE", jobId: "job_001", durationMs: 142 });
console.log("[Union] After COMPLETE:", state.kind);

state = reduce(state, { type: "ASSIGN", jobId: "job_002" });
state = reduce(state, { type: "FAIL", jobId: "job_002", reason: "Out of memory" });
console.log("[Union] After FAIL:", state.kind, state.kind === "error" ? `(reason: ${state.reason})` : "");

state = reduce(state, { type: "SHUTDOWN" });
console.log("[Union] After SHUTDOWN:", state.kind);

console.log("\nKey takeaways:");
console.log("  1. 'import type' is required by verbatimModuleSyntax");
console.log("  2. Discriminated unions + assertNever catch missing cases at compile time");
console.log("  3. Stable union ordering in TS 6.0 keeps CI diffs clean");
console.log("  4. Pure reducer — state transitions are easy to test in isolation");
