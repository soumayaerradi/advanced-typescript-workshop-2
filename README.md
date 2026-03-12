# ts-6-modernization-lab

**Part 2 of the Advanced TypeScript Workshop**
*Modern TypeScript & The Road to TS 7.0 (90 min)*

This repo is the direct sequel to **Part 1: Safer Code Step by Step**.
Where Part 1 focused on type safety patterns (unknown, Result, discriminated unions, brands, Zod), Part 2 focuses on what TypeScript 6.0 specifically unlocks — and why every feature is a deliberate stepping stone toward the Go-based TS 7.0 compiler (Project Corsa).

---

## Prerequisites

- Completed Part 1 (or familiar with: `unknown`, `Result<T,E>`, discriminated unions, branded types)
- Node 20+ installed
- `npm install` run in this directory

```bash
npm install
```

---

## Running the workshop

Each module is a standalone, runnable file. Run one at a time during the workshop:

```bash
npm run step:0   # The messy "before" baseline — spot the problems
npm run step:1   # ESM boundary & subpath imports
npm run step:2   # Temporal API — replace Date
npm run step:3   # ES2025 Map upsert + noUncheckedIndexedAccess
npm run step:4   # Stable unions + verbatimModuleSyntax
npm run step:5   # Branded types + satisfies (bridge from Part 1)
```

Or run everything sequentially:

```bash
npm run all
```

---

## Structure

```
src/
  00-start/             Module 0 — The messy baseline
  01-esm-boundary/      Module 1 — Subpath imports (#internal/*)
    internal/db.ts
  02-temporal/          Module 2 — Temporal API
  03-map-upsert/        Module 3 — ES2025 Map + noUncheckedIndexedAccess
  04-unions/            Module 4 — Stable unions + verbatimModuleSyntax
    types.ts
  05-brands-config/     Module 5 — Branded types + satisfies
```

---

## Workshop outline (90 min)

### 00–05 min — Kickoff

"In Part 1 we made types safer. In Part 2 we make the project future-proof. Every feature we cover today is a deliberate choice that the TypeScript team made to prepare codebases for TS 7.0."

---

### 05–20 min — Module 0: The Baseline

**File:** `src/00-start/index.ts`

Run `npm run step:0` and look at the output. Then look at the code.

Problems to spot together:
- `Date` for timestamps — timezone bugs, manual ms arithmetic, mutable
- `any` types — no compiler help
- Magic string status values — typos pass silently
- Relative imports — fragile, no boundary enforcement
- `arr[0]` without checking undefined — runtime crash waiting to happen
- Plain `number` for EUR/USD — wrong values compile fine

This is the "before" state. Every subsequent module fixes one category.

---

### 20–35 min — Module 1: ESM Boundary & Subpath Imports

**File:** `src/01-esm-boundary/index.ts`

**Key concept:** Node's `"imports"` field in `package.json` creates a package-local alias.

```json
"imports": {
  "#internal/*": "./src/01-esm-boundary/internal/*.js"
}
```

```ts
// Before (fragile):
import { connection } from '../../utils/db';

// After (clean):
import { connection } from '#internal/db.js';
```

**Why `.js` for a `.ts` file?**
NodeNext ESM requires extension-explicit imports. TypeScript resolves the `.ts` at compile time; Node loads the `.js` at runtime. This is enforced by `"moduleResolution": "NodeNext"` in tsconfig.

**Why it matters for TS 7.0:**
The Go-based compiler resolves module graphs in parallel. Deterministic aliased paths — no `../../` traversal — make graph resolution significantly faster. Adopt subpath imports now for a free speedup when you upgrade.

**Exercise (5 min):** Add a second internal module (e.g., `src/01-esm-boundary/internal/logger.ts`) and import it via `#internal/logger.js`.

---

### 35–50 min — Module 2: Temporal API

**File:** `src/02-temporal/index.ts`

**Key concept:** `Temporal` is the TC39 Stage 3 replacement for `Date`. Already native in Chrome 130+ and Node 24+.

| Problem with Date | Temporal solution |
|---|---|
| Months are 0-indexed | 1-indexed — January is 1 |
| Duration math in milliseconds | `.until()`, `.add()`, `.subtract()` |
| `new Date()` is mutable | All Temporal types are immutable |
| Timezone handling is painful | `ZonedDateTime` is first-class |

```ts
// Before:
const days = Math.floor((end.getTime() - start.getTime()) / 86_400_000);

// After:
const duration = start.until(end); // { days: 73 }
```

We use `@js-temporal/polyfill` here for Node 20. When you upgrade to Node 24+, remove the polyfill and switch the import to `import { Temporal } from 'temporal';` — no other changes needed.

**Exercise (5 min):** Calculate how many days until the next New Year's Day using `Temporal.PlainDate`.

---

### 50–65 min — Module 3: ES2025 Map Upsert + noUncheckedIndexedAccess

**File:** `src/03-map-upsert/index.ts`

**Part A — Map.getOrInsert:**

```ts
// Before: three lines, easy to get wrong
if (!cache.has(key)) cache.set(key, 0);
return cache.get(key)!; // non-null assertion hides the issue

// After: one line, returns T (not T | undefined)
return cache.getOrInsert(key, 0);
```

`getOrInsertComputed` takes a factory — useful for expensive default values.

**Part B — noUncheckedIndexedAccess:**

With `"noUncheckedIndexedAccess": true` in tsconfig, `arr[n]` returns `T | undefined` instead of `T`. The compiler forces you to handle the missing case.

```ts
const first: string | undefined = jobs[0]; // ✅ honest type
if (first !== undefined) {
  console.log(first.toUpperCase()); // ✅ safe
}
```

**Why it matters for TS 7.0:**
The parallel type-checker needs to reason about array access safely across workers. Enable this flag now — your codebase becomes safe by construction, not by convention.

**Exercise (5 min):** Refactor a `Record<string, number>` counter that uses `has()`/`set()`/`get()` to use `getOrInsert` instead.

---

### 65–80 min — Module 4: Stable Unions & verbatimModuleSyntax

**File:** `src/04-unions/index.ts`, `src/04-unions/types.ts`

**Part A — verbatimModuleSyntax:**

This tsconfig flag requires that type-only imports use `import type`:

```ts
// Required with verbatimModuleSyntax:
import type { WorkerState, WorkerEvent } from './types.js';

// Plain import of type-only symbol → compile error
import { WorkerState } from './types.js'; // ❌
```

Why? Without it, bundlers and the Go compiler must inspect every import to decide what survives to the output. With it, type erasure is guaranteed at the syntax level — one fast pass, no ambiguity.

**Part B — Stable discriminated unions (recap from Part 1):**

TS 6.0 stabilizes union member ordering in error messages and autocomplete output. In TS 5.x, this could vary between OSes and runs, making CI diffs noisy. In TS 6.0, it's deterministic — important for parallelized type-checking.

The `assertNever` exhaustiveness pattern from Part 1 still applies:

```ts
default: return assertNever(state); // add a union member → compile error here
```

**Exercise (5 min):** Add a `"draining"` state to `WorkerState` and watch the compiler tell you exactly where to update.

---

### 80–90 min — Module 5: Branded Types & satisfies (Bridge Step)

**File:** `src/05-brands-config/index.ts`

This module connects Part 1's branded types to the TS 6.0 tooling.

**Brands (recap):**
```ts
type EUR = Brand<number, 'EUR'>;
type USD = Brand<number, 'USD'>;
// addEUR(eur(10), usd(5)) → ❌ compile error
```

**satisfies — validate without widening:**
```ts
const config = {
  featureName: 'FastCheckout',
  rollout: 'percentage', // type stays 'percentage', not string
  percent: 20,
} satisfies FeatureConfig;
```

**as const satisfies — the strongest combo:**
```ts
const routes = [
  { path: '/api/orders', method: 'GET', auth: true },
] as const satisfies RouteConfig[];
// method is typed 'GET', not string — narrow AND validated
```

**Why satisfies matters for TS 7.0:**
`satisfies` performs constraint checking without full inference. The Go compiler handles it in a single pass — cheaper than inferred generics or explicit casts. Prefer `satisfies` over `as Type` wherever possible.

---

## tsconfig explained

```json
{
  "compilerOptions": {
    "target": "ES2025",           // modern output — no unnecessary downleveling
    "module": "NodeNext",         // native ESM — .js extensions enforced
    "moduleResolution": "NodeNext",
    "strict": true,               // all strict checks enabled
    "verbatimModuleSyntax": true, // 'import type' required for type-only imports
    "noUncheckedIndexedAccess": true, // arr[n] returns T | undefined
    "exactOptionalPropertyTypes": true // optional props can't be set to undefined explicitly
  }
}
```

---

## The Road to TS 7.0 (Project Corsa)

TypeScript 7.0 rewrites the compiler in Go. The goal: sub-10ms type-checking for large codebases through true parallelism. Every TS 6.0 feature in this workshop is a deliberate preparation:

| Feature | Why TS 7.0 benefits |
|---|---|
| `verbatimModuleSyntax` | Type erasure in one fast syntactic pass — no re-parsing |
| Subpath imports (`#internal/*`) | Deterministic module graph — easy to parallelize |
| `noUncheckedIndexedAccess` | Safe parallel array reasoning — no shared mutable state |
| Stable union ordering | Deterministic output across parallel workers — clean CI |
| `satisfies` over casts | Constraint checking without full inference — cheaper |
| Temporal over Date | Eliminates a class of runtime bugs before they reach type-check |

Enabling these features now means your codebase is ready for TS 7.0 the day it ships.

---

## Take-home checklist

- Use `"imports"` in `package.json` for internal aliases (`#internal/*`)
- Use `.js` extensions in imports even for `.ts` source files
- Replace `new Date()` with `Temporal` — start with `@js-temporal/polyfill`
- Use `Map.getOrInsert` / `getOrInsertComputed` instead of has/set/get triples
- Enable `"noUncheckedIndexedAccess": true` — handle `T | undefined` from index access
- Use `import type` for all type-only imports (`verbatimModuleSyntax`)
- Use `satisfies` instead of `as Type` for config objects and domain values
- Use `as const satisfies` to keep literals narrow AND validated
- Combine with Part 1: `unknown` at boundaries, `Result<T,E>`, discriminated unions, brands, Zod
