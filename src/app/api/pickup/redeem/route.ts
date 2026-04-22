/**
 * Seller endpoint — mark a pickup code as redeemed. Single-use per PRD §5.2.
 *
 * POST /api/pickup/redeem   { "code": "BNDL-XXXX-XXXX" }
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireSeller } from '@/lib/auth';
import { redeemPickupCode } from '@/services/pickup';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const { user } = await requireSeller();
  const body = await req.json().catch(() => ({}));
  const code = String(body?.code ?? '').trim().toUpperCase();
  if (!code) return NextResponse.json({ error: 'code required' }, { status: 400 });

  try {
    const { pickup } = await redeemPickupCode({ code, sellerUserId: user.id });
    return NextResponse.json({
      ok: true,
      code: pickup.code,
      quantity: pickup.quantity,
      redeemedAt: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
