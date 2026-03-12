// =============================================================
// Module 4 — types.ts
//
// verbatimModuleSyntax (tsconfig) requires that type-only
// imports use "import type". If you import a type with a plain
// "import", the compiler errors.
//
// Why does this matter?
//   Without the flag, the compiler emits ambiguous JS that
//   bundlers and the upcoming Go-based TS 7.0 compiler have to
//   re-parse to determine what is a type vs a value.
//   With the flag, type imports are guaranteed erased at the
//   syntax level — no runtime artifact, no ambiguity.
//
// The Go compiler (Project Corsa) relies on this guarantee to
// strip types in a single fast pass without full type resolution.
// =============================================================

export type WorkerStatus = "booting" | "idle" | "busy" | "maintenance";

export type WorkerEvent =
  | { type: "START" }
  | { type: "ASSIGN"; jobId: string }
  | { type: "COMPLETE"; jobId: string; durationMs: number }
  | { type: "FAIL"; jobId: string; reason: string }
  | { type: "SHUTDOWN" };

export type WorkerState =
  | { kind: "idle" }
  | { kind: "busy"; jobId: string; startedAt: string }
  | { kind: "error"; jobId: string; reason: string }
  | { kind: "offline" };
