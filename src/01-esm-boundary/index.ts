// =============================================================
// MODULE 1 — ESM Boundary & Subpath Imports
//
// Problem: relative paths like '../../utils/db' are fragile.
// Move files and every import breaks. Deep nesting becomes a
// maze. There is no enforced boundary between public and private
// code.
//
// Solution: Node's "imports" field in package.json creates a
// package-local alias that works like an internal npm package.
//
// In package.json:
//   "imports": {
//     "#internal/*": "./src/internal/*.js"
//   }
//
// Note the .js extension even though the source file is .ts.
// This is the NodeNext ESM contract: TypeScript resolves the
// .ts file at compile time, Node loads the .js at runtime.
// TS 6.0 enforces this via "moduleResolution": "NodeNext".
//
// Road to TS 7.0:
// The Go-based compiler (Project Corsa) resolves module graphs
// in parallel. Deterministic, aliased paths — no relative
// traversal — make that 10x faster than crawling ../../ chains.
// =============================================================

// ✅ Clean alias import — no relative path fragility
import { connection, dbVersion } from '#internal/db';

// ---------------------------------------------------------------
// BEFORE (messy):
//   import { connection } from '../../utils/db';
//   import { connection } from '../../../lib/internal/db';
//
// AFTER (clean):
//   import { connection } from '#internal/db';
//
// The alias is defined once in package.json. Move files freely.
// ---------------------------------------------------------------

console.log("--- Module 1: ESM Boundary & Subpath Imports ---");
console.log(`DB: ${connection}`);
console.log(`Version: ${dbVersion}`);

// The #internal/* prefix also acts as a visibility boundary.
// External packages cannot import '#internal/*' — Node rejects
// it. This replaces ad-hoc "_private" naming conventions with
// an enforced runtime contract.
console.log("\nKey takeaways:");
console.log("  1. Use '#internal/*' aliases instead of relative paths");
console.log("  2. Use .js extension in imports even for .ts source files");
console.log("  3. The alias is a runtime boundary — external callers blocked");
