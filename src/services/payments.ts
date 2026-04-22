/**
 * PaymentAdapter — thin abstraction around a payment provider.
 *
 * V1 ships a deterministic mock. When the real Tranzila adapter is added, it
 * lives in this file behind the same interface; the rest of the app is unchanged.
 *
 * Outcomes are controlled by the caller-supplied `behaviorHint`, which we derive
 * from the user's `paymentBehavior` column (demo-only field):
 *   - "ok"     → always succeeds
 *   - "fail"   → always fails
 *   - "flaky"  → deterministic 50% based on idempotency key hash
 */

export type Behavior = 'ok' | 'fail' | 'flaky';

export interface ChargeInput {
  idempotencyKey: string;
  amount: number;
  userId: string;
  behaviorHint?: Behavior;
}

export interface PaymentResult {
  ok: boolean;
  providerRef?: string;
  reason?: string;
}

export interface PaymentAdapter {
  /** Tokenize / $0 or $1 hold on join. */
  authorize(input: ChargeInput): Promise<PaymentResult>;
  /** Capture the funds on target-reached. Must be idempotent. */
  charge(input: ChargeInput): Promise<PaymentResult>;
  /** Release a previously-authorized hold (group expired, etc). */
  void(input: Pick<ChargeInput, 'idempotencyKey'>): Promise<PaymentResult>;
}

// Tiny deterministic hash → 0..1 for "flaky" users (no randomness so tests reproduce).
const hash01 = (s: string) => {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h % 1000) / 1000;
};

class MockPaymentAdapter implements PaymentAdapter {
  async authorize(input: ChargeInput): Promise<PaymentResult> {
    // Authorization is always cheap-succeeds in the mock (token validation).
    return { ok: true, providerRef: 'mock-auth-' + input.idempotencyKey };
  }

  async charge(input: ChargeInput): Promise<PaymentResult> {
    const b: Behavior = input.behaviorHint ?? 'ok';
    if (b === 'fail') {
      return { ok: false, reason: 'insufficient_funds_mock' };
    }
    if (b === 'flaky') {
      const ok = hash01(input.idempotencyKey) > 0.5;
      return ok
        ? { ok: true, providerRef: 'mock-cap-' + input.idempotencyKey }
        : { ok: false, reason: 'flaky_declined_mock' };
    }
    return { ok: true, providerRef: 'mock-cap-' + input.idempotencyKey };
  }

  async void(input: { idempotencyKey: string }): Promise<PaymentResult> {
    return { ok: true, providerRef: 'mock-void-' + input.idempotencyKey };
  }
}

// Swap here when wiring Tranzila.
export const paymentAdapter: PaymentAdapter = new MockPaymentAdapter();
