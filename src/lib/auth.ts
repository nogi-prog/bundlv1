import { cookies } from 'next/headers';
import { cache } from 'react';
import { prisma } from './db';
import type { User } from '@prisma/client';

const COOKIE = 'bundl_session';

/**
 * Dev-only session: a plain cookie carrying the userId.
 *
 * Per PRD §11, V1 has "soft enforcement: one account per email/phone" and
 * "no advanced fraud detection" — so a passwordless dev session is adequate
 * for this MVP. Swap in NextAuth / Tranzila verify when productionising.
 */

export const setSession = async (userId: string) => {
  const jar = await cookies();
  jar.set(COOKIE, userId, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
};

export const clearSession = async () => {
  const jar = await cookies();
  jar.delete(COOKIE);
};

/** Resolve the current user for the active request. Cached per render. */
export const currentUser = cache(async (): Promise<User | null> => {
  const jar = await cookies();
  const userId = jar.get(COOKIE)?.value;
  if (!userId) return null;
  return prisma.user.findUnique({ where: { id: userId } });
});

/** Throws if no session. Use in server actions and protected pages. */
export const requireUser = async () => {
  const u = await currentUser();
  if (!u) throw new Error('UNAUTHENTICATED');
  return u;
};

export const requireSeller = async () => {
  const u = await requireUser();
  if (u.role !== 'SELLER' && u.role !== 'ADMIN') throw new Error('FORBIDDEN');
  const seller = await prisma.seller.findUnique({ where: { userId: u.id } });
  if (!seller) throw new Error('FORBIDDEN');
  return { user: u, seller };
};
