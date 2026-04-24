/**
 * Seed data for Bundl MVP.
 * Products are fetched from dummyjson.com (smartphones category).
 * Demo groups cover every state for testing all screens.
 *
 * Run: npm run db:seed  (after db:migrate:dev)
 */

import { PrismaClient, GroupStatus } from '@prisma/client';
import { generatePickupCode } from '../src/services/pickupCode';

const prisma = new PrismaClient();
const HOUR = 3600 * 1000;
const now  = Date.now();

// ── Fetch phones from dummyjson ──────────────────────────────────────────────

interface DummyProduct {
  id: number; title: string; description: string; price: number;
  brand: string; category: string; thumbnail: string;
}

async function fetchPhones(): Promise<DummyProduct[]> {
  const res  = await fetch('https://dummyjson.com/products/category/smartphones?limit=100');
  const data = (await res.json()) as { products: DummyProduct[] };
  return data.products;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

async function main() {
  console.log('🌱 Seeding Bundl…');

  // Clean in FK-safe order.
  await prisma.productRequest.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.pickupCode.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.join.deleteMany();
  await prisma.groupStatusHistory.deleteMany();
  await prisma.group.deleteMany();
  await prisma.seller.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  // ── Users ────────────────────────────────────────────────────────────────
  const noam      = await prisma.user.create({ data: { email: 'noam@bundl.dev',     name: 'נעם',   role: 'BUYER',  paymentBehavior: 'ok' } });
  const rotem     = await prisma.user.create({ data: { email: 'rotem@bundl.dev',    name: 'רותם',  role: 'BUYER',  paymentBehavior: 'ok' } });
  const yael      = await prisma.user.create({ data: { email: 'yael@bundl.dev',     name: 'יעל',   role: 'BUYER',  paymentBehavior: 'flaky' } });
  const david     = await prisma.user.create({ data: { email: 'david@bundl.dev',    name: 'דויד',  role: 'BUYER',  paymentBehavior: 'fail' } });
  const maya      = await prisma.user.create({ data: { email: 'maya@bundl.dev',     name: 'מאיה',  role: 'BUYER',  paymentBehavior: 'ok' } });
  const lior      = await prisma.user.create({ data: { email: 'lior@bundl.dev',     name: 'ליאור', role: 'BUYER',  paymentBehavior: 'ok' } });
  const alexUser  = await prisma.user.create({ data: { email: 'alex@electro.dev',   name: 'אלכס',  role: 'SELLER', paymentBehavior: 'ok' } });
  const shiraUser = await prisma.user.create({ data: { email: 'shira@techdeal.dev', name: 'שירה',  role: 'SELLER', paymentBehavior: 'ok' } });
  const admin     = await prisma.user.create({ data: { email: 'admin@bundl.dev',    name: 'אדמין', role: 'ADMIN',  paymentBehavior: 'ok' } });

  // ── Sellers ───────────────────────────────────────────────────────────────
  const elektroBait = await prisma.seller.create({
    data: { userId: alexUser.id, approved: true, name: 'אלקטרו בית', rating: 4.8, reviews: 312,
      pickupLocation: 'רחוב הברזל 12, תל אביב', pickupHours: 'א׳–ה׳ 09:00–18:00, ו׳ 09:00–13:00' },
  });
  const techDeal = await prisma.seller.create({
    data: { userId: shiraUser.id, approved: true, name: 'טק דיל', rating: 4.6, reviews: 178,
      pickupLocation: 'רחוב יגאל אלון 98, תל אביב', pickupHours: 'א׳–ה׳ 10:00–19:00' },
  });

  // ── Product catalog from dummyjson ────────────────────────────────────────
  console.log('📱 Fetching phones from dummyjson…');
  const phones = await fetchPhones();

  const products = await prisma.product.createManyAndReturn({
    data: phones.map(p => ({
      name:        p.title,
      brand:       p.brand ?? 'Unknown',
      category:    'סמארטפונים',
      image:       p.thumbnail,
      description: p.description,
      retailPrice: Math.round(p.price * 3.7), // USD → ILS
      approved:    true,
    })),
  });

  const byName = new Map(products.map(p => [p.name, p]));
  const pick   = (title: string) => {
    const p = byName.get(title) ?? products[0];
    return { product: p, snap: { name: p.name, brand: p.brand, category: p.category, image: p.image, description: p.description } };
  };

  // ── Group factory ─────────────────────────────────────────────────────────
  const createGroup = async (cfg: {
    productName: string; sellerId: string;
    pricePerUnit: number; targetUnits: number; currentUnits: number;
    peopleCount: number; expiresInHours: number;
    status: GroupStatus; decisionInHours?: number;
  }) => {
    const { product, snap } = pick(cfg.productName);
    const g = await prisma.group.create({
      data: {
        sellerId:        cfg.sellerId,
        productId:       product.id,
        productSnapshot: snap,
        pricePerUnit:    cfg.pricePerUnit,
        retailPrice:     product.retailPrice,
        targetUnits:     cfg.targetUnits,
        currentUnits:    cfg.currentUnits,
        peopleCount:     cfg.peopleCount,
        status:          cfg.status,
        expiresAt:       new Date(now + cfg.expiresInHours * HOUR),
        decisionDeadline: cfg.decisionInHours != null ? new Date(now + cfg.decisionInHours * HOUR) : null,
        createdAt:       new Date(now - (48 - cfg.expiresInHours) * HOUR),
      },
    });
    await prisma.groupStatusHistory.create({
      data: { groupId: g.id, fromStatus: null, toStatus: 'ACTIVE', reason: 'created' },
    });
    if (cfg.status !== 'ACTIVE') {
      await prisma.groupStatusHistory.create({
        data: { groupId: g.id, fromStatus: 'ACTIVE', toStatus: cfg.status, reason: 'seed' },
      });
    }
    return g;
  };

  // Use the first several phones as demo group products
  const p0 = products[0].name;
  const p1 = products[1]?.name ?? p0;
  const p2 = products[2]?.name ?? p0;
  const p3 = products[3]?.name ?? p0;
  const p4 = products[4]?.name ?? p0;
  const p5 = products[5]?.name ?? p0;
  const p6 = products[6]?.name ?? p0;
  const p7 = products[7]?.name ?? p0;

  // ── Groups covering every state ───────────────────────────────────────────
  const g1 = await createGroup({ productName: p0, sellerId: elektroBait.id, pricePerUnit: Math.round(products[0].retailPrice * 0.68), targetUnits: 20, currentUnits: 14, peopleCount: 9,  expiresInHours: 8,  status: 'ACTIVE' });
  const g2 = await createGroup({ productName: p1, sellerId: techDeal.id,    pricePerUnit: Math.round(products[1]?.retailPrice ?? 999 * 0.70), targetUnits: 15, currentUnits: 13, peopleCount: 11, expiresInHours: 3,  status: 'ACTIVE' });
  const g3 = await createGroup({ productName: p2, sellerId: elektroBait.id, pricePerUnit: Math.round(products[2]?.retailPrice ?? 999 * 0.75), targetUnits: 10, currentUnits: 8,  peopleCount: 8,  expiresInHours: 30, status: 'ACTIVE' });
  const g4 = await createGroup({ productName: p3, sellerId: elektroBait.id, pricePerUnit: Math.round(products[3]?.retailPrice ?? 999 * 0.72), targetUnits: 8,  currentUnits: 8,  peopleCount: 7,  expiresInHours: 4,  status: 'PROCESSING_PAYMENT' });
  const g5 = await createGroup({ productName: p4, sellerId: techDeal.id,    pricePerUnit: Math.round(products[4]?.retailPrice ?? 999 * 0.78), targetUnits: 12, currentUnits: 6,  peopleCount: 5,  expiresInHours: 18, status: 'ACTIVE' });
  const g6 = await createGroup({ productName: p5, sellerId: elektroBait.id, pricePerUnit: Math.round(products[5]?.retailPrice ?? 999 * 0.65), targetUnits: 15, currentUnits: 4,  peopleCount: 4,  expiresInHours: 36, status: 'ACTIVE' });
  const g7 = await createGroup({ productName: p6, sellerId: elektroBait.id, pricePerUnit: Math.round(products[6]?.retailPrice ?? 999 * 0.70), targetUnits: 6,  currentUnits: 6,  peopleCount: 6,  expiresInHours: -2, status: 'SUCCESS' });
  const g8 = await createGroup({ productName: p7, sellerId: elektroBait.id, pricePerUnit: Math.round(products[7]?.retailPrice ?? 999 * 0.80), targetUnits: 25, currentUnits: 14, peopleCount: 12, expiresInHours: -5, status: 'FAILED' });
  const g9 = await createGroup({ productName: p0, sellerId: elektroBait.id, pricePerUnit: Math.round(products[0].retailPrice * 0.65),         targetUnits: 10, currentUnits: 10, peopleCount: 9,  expiresInHours: -1, status: 'PENDING_SELLER_DECISION', decisionInHours: 22 });

  // ── Joins + payments ──────────────────────────────────────────────────────
  await prisma.join.create({ data: { userId: noam.id, groupId: g1.id, quantity: 2, status: 'ACTIVE' } });
  await prisma.payment.create({ data: { userId: noam.id, groupId: g1.id, amount: 2 * g1.pricePerUnit, quantity: 2, status: 'AUTHORIZED',
    idempotencyKey: `${noam.id}:${g1.id}`, attemptedAt: new Date() } });

  await prisma.join.create({ data: { userId: rotem.id, groupId: g5.id, quantity: 1, status: 'ACTIVE' } });
  await prisma.payment.create({ data: { userId: rotem.id, groupId: g5.id, amount: g5.pricePerUnit, quantity: 1, status: 'AUTHORIZED',
    idempotencyKey: `${rotem.id}:${g5.id}`, attemptedAt: new Date() } });

  for (const [u, qty] of [[noam, 1], [rotem, 2], [lior, 5]] as const) {
    await prisma.join.create({ data: { userId: u.id, groupId: g4.id, quantity: qty, status: 'ACTIVE' } });
    await prisma.payment.create({ data: { userId: u.id, groupId: g4.id, amount: qty * g4.pricePerUnit, quantity: qty, status: 'AUTHORIZED',
      idempotencyKey: `${u.id}:${g4.id}`, attemptedAt: new Date() } });
  }

  for (const u of [noam, rotem, maya]) {
    await prisma.join.create({ data: { userId: u.id, groupId: g7.id, quantity: 1, status: 'PAID' } });
    await prisma.payment.create({ data: { userId: u.id, groupId: g7.id, amount: g7.pricePerUnit, quantity: 1, status: 'CAPTURED',
      idempotencyKey: `${u.id}:${g7.id}`, providerRef: 'mock-cap-seed', attemptedAt: new Date(now - 3 * HOUR), capturedAt: new Date(now - 3 * HOUR) } });
    await prisma.pickupCode.create({ data: { code: generatePickupCode(), userId: u.id, groupId: g7.id, quantity: 1 } });
    await prisma.notification.create({ data: { userId: u.id, groupId: g7.id, kind: 'success',
      title: 'הקבוצה הצליחה! 🎉', body: 'קוד האיסוף שלך זמין במסך "הקבוצות שלי"' } });
  }
  for (let i = 0; i < 3; i++) {
    const filler = await prisma.user.create({ data: { email: `filler-${i}@bundl.dev`, name: `רוכש ${i+1}`, role: 'BUYER', paymentBehavior: 'ok' } });
    await prisma.join.create({ data: { userId: filler.id, groupId: g7.id, quantity: 1, status: 'PAID' } });
    await prisma.payment.create({ data: { userId: filler.id, groupId: g7.id, amount: g7.pricePerUnit, quantity: 1, status: 'CAPTURED',
      idempotencyKey: `${filler.id}:${g7.id}`, providerRef: 'mock-cap-seed', attemptedAt: new Date(), capturedAt: new Date() } });
    await prisma.pickupCode.create({ data: { code: generatePickupCode(), userId: filler.id, groupId: g7.id, quantity: 1 } });
  }

  await prisma.join.create({ data: { userId: noam.id, groupId: g8.id, quantity: 2, status: 'LEFT' } });
  await prisma.payment.create({ data: { userId: noam.id, groupId: g8.id, amount: 2 * g8.pricePerUnit, quantity: 2, status: 'VOIDED',
    idempotencyKey: `${noam.id}:${g8.id}`, attemptedAt: new Date(now - 10 * HOUR) } });
  await prisma.notification.create({ data: { userId: noam.id, groupId: g8.id, kind: 'failed',
    title: 'הקבוצה נסגרה ללא הצלחה', body: 'הקבוצה לא הגיעה ליעד — לא חויבת בכלל.' } });

  const g9Succeeded = [noam, rotem, maya, lior];
  const g9Failed    = [david, yael];
  for (const u of g9Succeeded) {
    await prisma.join.create({ data: { userId: u.id, groupId: g9.id, quantity: 1, status: 'PAID' } });
    await prisma.payment.create({ data: { userId: u.id, groupId: g9.id, amount: g9.pricePerUnit, quantity: 1, status: 'CAPTURED',
      idempotencyKey: `${u.id}:${g9.id}`, providerRef: 'mock-cap-seed', attemptedAt: new Date(), capturedAt: new Date() } });
    await prisma.notification.create({ data: { userId: u.id, groupId: g9.id, kind: 'decision',
      title: 'הקבוצה ממתינה להחלטת מוכר', body: 'התשלום שלך התקבל. המוכר יחליט בתוך 24 שעות.' } });
  }
  for (const u of g9Failed) {
    await prisma.join.create({ data: { userId: u.id, groupId: g9.id, quantity: 1, status: 'FAILED_PAYMENT' } });
    await prisma.payment.create({ data: { userId: u.id, groupId: g9.id, amount: g9.pricePerUnit, quantity: 1, status: 'FAILED',
      idempotencyKey: `${u.id}:${g9.id}`, failedReason: 'insufficient_funds_mock', attemptedAt: new Date() } });
    await prisma.notification.create({ data: { userId: u.id, groupId: g9.id, kind: 'failed',
      title: 'התשלום שלך נכשל', body: 'המוכר יחליט אם לקבל קבוצה חלקית או לפתוח מחדש.' } });
  }
  for (let i = 0; i < 4; i++) {
    const filler = await prisma.user.create({ data: { email: `g9-filler-${i}@bundl.dev`, name: `רוכש ${i+4}`, role: 'BUYER', paymentBehavior: 'ok' } });
    await prisma.join.create({ data: { userId: filler.id, groupId: g9.id, quantity: 1, status: 'PAID' } });
    await prisma.payment.create({ data: { userId: filler.id, groupId: g9.id, amount: g9.pricePerUnit, quantity: 1, status: 'CAPTURED',
      idempotencyKey: `${filler.id}:${g9.id}`, providerRef: 'mock-cap-seed', attemptedAt: new Date(), capturedAt: new Date() } });
  }
  await prisma.notification.create({ data: { userId: alexUser.id, groupId: g9.id, kind: 'decision',
    title: 'נדרשת החלטה על קבוצה', body: '2 תשלומים נכשלו מתוך 10. יש לך 24 שעות להחליט.' } });

  console.log('✅ Seed complete:');
  console.log('   products:', await prisma.product.count());
  console.log('   users:',    await prisma.user.count());
  console.log('   groups:',   await prisma.group.count());
  console.log('');
  console.log('🔐 Demo logins:');
  console.log('   noam@bundl.dev     — קונה · תשלום תקין');
  console.log('   rotem@bundl.dev    — קונה · תשלום תקין');
  console.log('   yael@bundl.dev     — קונה · תשלום מתנדנד');
  console.log('   david@bundl.dev    — קונה · תשלום נכשל');
  console.log('   alex@electro.dev   — מוכר (אלקטרו בית)');
  console.log('   shira@techdeal.dev — מוכר (טק דיל)');
  console.log('   admin@bundl.dev    — אדמין');
}

main()
  .then(async () => { await prisma.$disconnect(); })
  .catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
