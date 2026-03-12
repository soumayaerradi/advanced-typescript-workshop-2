// =============================================================
// MODULE 5 — Branded Types & satisfies: The Bridge Step
//
// This module deliberately bridges Part 1 (safer types) with
// the TS 6.0 tooling we have been building toward in Part 2.
//
// Branded types from Part 1 work identically in TS 6.0 — but
// pairing them with "satisfies" and "as const" makes configs
// and domain values safer with zero runtime overhead.
//
//   A) Branded types — compile-time "units" (EUR, USD, OrderId)
//      Prevents accidentally mixing incompatible values that
//      share the same primitive type.
//
//   B) satisfies — validates an object against a type without
//      widening it. You get the full literal type AND the
//      shape contract. Wrong keys fail at compile time.
//
//   C) as const satisfies — the strongest combo: literals stay
//      narrow AND the shape is validated. Perfect for configs.
//
// Road to TS 7.0:
// satisfies is one of the features the Go compiler is optimized
// to handle efficiently — it does not require full type
// inference, only constraint checking. The more your codebase
// uses satisfies over explicit widening casts, the cheaper
// type-checking becomes in TS 7.0.
// =============================================================

console.log("--- Module 5: Branded Types & satisfies ---");

// ---------------------------------------------------------------
// A) Branded types (from Part 1, still essential in TS 6.0)
// ---------------------------------------------------------------

type Brand<T, B extends string> = T & { readonly __brand: B };

type EUR = Brand<number, 'EUR'>;
type USD = Brand<number, 'USD'>;
type OrderId = Brand<string, 'OrderId'>;

const eur = (n: number): EUR => n as EUR;
const usd = (n: number): USD => n as USD;
const orderId = (s: string): OrderId => s as OrderId;

function addEUR(a: EUR, b: EUR): EUR {
  return eur((a as number) + (b as number));
}

const price = eur(42.00);
const tax   = eur(3.36);
const total = addEUR(price, tax);

console.log("\n[Brand] EUR price:", price as number);
console.log("[Brand] EUR tax:  ", tax as number);
console.log("[Brand] EUR total:", total as number);

// addEUR(eur(10), usd(5));
// ❌ Argument of type 'USD' is not assignable to parameter of type 'EUR'
// ↑ Uncomment to see the compile error.

const id = orderId("ord_2026_001");
console.log("[Brand] Order ID:", id);

// ---------------------------------------------------------------
// B) satisfies — shape contract without widening
// ---------------------------------------------------------------

type FeatureConfig = {
  featureName: string;
  rollout: 'off' | 'percentage' | 'on';
  percent?: number;
};

// ✅ satisfies: checked against FeatureConfig but keeps literal types
const checkoutConfig = {
  featureName: 'FastCheckout',
  rollout: 'percentage',
  percent: 20,
} satisfies FeatureConfig;

// The type of checkoutConfig.rollout is 'percentage', not the
// widened string — because satisfies doesn't cast, it validates.
console.log("\n[satisfies] rollout:", checkoutConfig.rollout); // 'percentage'
console.log("[satisfies] percent:", checkoutConfig.percent);  // 20

// ✅ Wrong keys are caught at compile time:
// const badConfig = {
//   featureName: 'X',
//   rollout: 'maybe',  // ❌ not assignable to 'off' | 'percentage' | 'on'
// } satisfies FeatureConfig;

// ---------------------------------------------------------------
// C) as const satisfies — the strongest form
// ---------------------------------------------------------------

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

type RouteConfig = {
  path: string;
  method: HttpMethod;
  auth: boolean;
};

// ✅ Literals stay narrow (readonly), shape is validated
const routes = [
  { path: '/api/orders',      method: 'GET',    auth: true  },
  { path: '/api/orders',      method: 'POST',   auth: true  },
  { path: '/api/health',      method: 'GET',    auth: false },
] as const satisfies RouteConfig[];

console.log("\n[as const satisfies] Routes:");
for (const route of routes) {
  console.log(`  ${route.method.padEnd(6)} ${route.path}  (auth: ${route.auth})`);
}

// routes[0].method is typed as 'GET', not string — because as const.
// Adding { method: 'CONNECT' } would fail — not in HttpMethod.

// ---------------------------------------------------------------
// Putting it all together: a branded, validated order
// ---------------------------------------------------------------

type OrderCurrency = 'EUR' | 'USD';

type OrderPayload = {
  id: OrderId;
  amount: EUR | USD;
  currency: OrderCurrency;
  createdAt: string;
};

function createOrder(rawId: string, rawAmount: number, currency: OrderCurrency): OrderPayload {
  const amount = currency === 'EUR' ? eur(rawAmount) : usd(rawAmount);
  return {
    id: orderId(rawId),
    amount,
    currency,
    createdAt: new Date().toISOString(),
  } satisfies OrderPayload; // ✅ validated without widening
}

const order = createOrder("ord_001", 99.99, "EUR");
console.log("\n[Full example] Order:", {
  id: order.id,
  amount: order.amount as number,
  currency: order.currency,
});

console.log("\nKey takeaways:");
console.log("  1. Branded types prevent mixing domain values at compile time");
console.log("  2. satisfies validates shape without widening literals");
console.log("  3. as const satisfies is the strongest: narrow + validated");
console.log("  4. satisfies is cheaper for TS 7.0 than explicit casts");
