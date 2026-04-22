/**
 * Seed data for Bundl MVP.
 *
 * Creates users across all roles + groups in every state so every screen has
 * realistic data for demos. Behaviours are deterministic so rerunning produces
 * the same outcomes.
 *
 * Run: npm run db:seed  (after db:migrate:dev)
 */

import { PrismaClient, GroupStatus, JoinStatus, PaymentStatus } from '@prisma/client';
import { generatePickupCode } from '../src/services/pickupCode';

const prisma = new PrismaClient();

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const now = Date.now();
const img = (seed: string) => `https://picsum.photos/seed/${seed}/800/800`;

async function main() {
  console.log('🌱 Seeding Bundl…');

  // Clean in FK-safe order.
  await prisma.notification.deleteMany();
  await prisma.pickupCode.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.join.deleteMany();
  await prisma.groupStatusHistory.deleteMany();
  await prisma.group.deleteMany();
  await prisma.seller.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  // ---- Users ----
  const noam     = await prisma.user.create({ data: { email: 'noam@bundl.dev',     name: 'נעם',   role: 'BUYER',  paymentBehavior: 'ok' } });
  const rotem    = await prisma.user.create({ data: { email: 'rotem@bundl.dev',    name: 'רותם',  role: 'BUYER',  paymentBehavior: 'ok' } });
  const yael     = await prisma.user.create({ data: { email: 'yael@bundl.dev',     name: 'יעל',   role: 'BUYER',  paymentBehavior: 'flaky' } });
  const david    = await prisma.user.create({ data: { email: 'david@bundl.dev',    name: 'דויד',  role: 'BUYER',  paymentBehavior: 'fail' } });
  const maya     = await prisma.user.create({ data: { email: 'maya@bundl.dev',     name: 'מאיה',  role: 'BUYER',  paymentBehavior: 'ok' } });
  const lior     = await prisma.user.create({ data: { email: 'lior@bundl.dev',     name: 'ליאור', role: 'BUYER',  paymentBehavior: 'ok' } });

  const alexUser = await prisma.user.create({ data: { email: 'alex@electro.dev',   name: 'אלכס',  role: 'SELLER', paymentBehavior: 'ok' } });
  const shiraUser= await prisma.user.create({ data: { email: 'shira@techdeal.dev', name: 'שירה',  role: 'SELLER', paymentBehavior: 'ok' } });
  const admin    = await prisma.user.create({ data: { email: 'admin@bundl.dev',    name: 'אדמין', role: 'ADMIN',  paymentBehavior: 'ok' } });

  // ---- Sellers ----
  const elektroBait = await prisma.seller.create({
    data: {
      userId: alexUser.id, approved: true,
      name: 'אלקטרו בית', rating: 4.8, reviews: 312,
      pickupLocation: 'רחוב הברזל 12, תל אביב',
      pickupHours: 'א׳–ה׳ 09:00–18:00, ו׳ 09:00–13:00',
    },
  });
  const techDeal = await prisma.seller.create({
    data: {
      userId: shiraUser.id, approved: true,
      name: 'טק דיל', rating: 4.6, reviews: 178,
      pickupLocation: 'רחוב יגאל אלון 98, תל אביב',
      pickupHours: 'א׳–ה׳ 10:00–19:00',
    },
  });

  // ---- Master catalog (approved products; in real V1 admin-approved) ----
  const catalog = [
    { name: 'מכונת קפה אוטומטית DeLonghi Magnifica S', brand: 'DeLonghi', category: 'מכשירי חשמל', image: img('coffee-machine'), retailPrice: 2799,
      description: 'מכונת קפה אוטומטית עם מטחנה מובנית, 15 בר, מכין אספרסו, קפוצ׳ינו ולאטה בלחיצת כפתור.' },
    { name: 'אוזניות Sony WH-1000XM5', brand: 'Sony', category: 'אודיו', image: img('sony-headphones'), retailPrice: 1699,
      description: 'אוזניות אלחוטיות עם ביטול רעשים מוביל בשוק, סוללה ל־30 שעות, שמע היי־רז.' },
    { name: 'שואב אבק Dyson V15 Detect', brand: 'Dyson', category: 'מכשירי חשמל', image: img('dyson-vacuum'), retailPrice: 3299,
      description: 'שואב אבק אלחוטי עם גלאי לייזר לגילוי אבק, פילטר HEPA, סוללה ל־60 דקות.' },
    { name: 'טלוויזיה LG OLED 55"', brand: 'LG', category: 'טלוויזיה', image: img('lg-oled-tv'), retailPrice: 5990,
      description: 'טלוויזיה חכמה OLED 4K, 120Hz, Dolby Vision ו־Atmos, webOS.' },
    { name: 'iPad Air M2 128GB', brand: 'Apple', category: 'טאבלטים', image: img('ipad-air'), retailPrice: 3299,
      description: 'iPad Air דור חדש עם שבב M2, מסך Liquid Retina 11", תמיכה ב־Apple Pencil Pro.' },
    { name: 'רובוט שטיפה iRobot Braava Jet m6', brand: 'iRobot', category: 'מכשירי חשמל', image: img('irobot-braava'), retailPrice: 1799,
      description: 'רובוט שטיפה חכם המופעל באפליקציה, ריסוס מדויק, מיפוי חכם.' },
    { name: 'מערכת סאונד Sonos Arc', brand: 'Sonos', category: 'אודיו', image: img('sonos-arc'), retailPrice: 4499,
      description: 'סאונדבר פרימיום עם Dolby Atmos, 11 רמקולים מובנים, AirPlay 2.' },
    { name: 'טאבלט Samsung Galaxy Tab S9', brand: 'Samsung', category: 'טאבלטים', image: img('samsung-tab-s9'), retailPrice: 3499,
      description: 'טאבלט פרימיום עם מסך AMOLED 11", שבב Snapdragon 8 Gen 2, כולל עט S Pen.' },
    { name: 'מחבת אינדוקציה Le Creuset', brand: 'Le Creuset', category: 'כלי בית', image: img('le-creuset'), retailPrice: 599,
      description: 'מחבת יצוק איכותית, ציפוי אמייל, מתאים לכל סוגי הכיריים.' },
  ] as const;

  const products = await Promise.all(catalog.map(p => prisma.product.create({ data: p })));

  // ---- Helpers ----
  const snap = (p: (typeof catalog)[number]) => ({
    name: p.name, brand: p.brand, category: p.category, image: p.image, description: p.description,
  });

  const createGroup = async (cfg: {
    key: string; // shorthand key for logging
    product: (typeof catalog)[number]; sellerId: string;
    pricePerUnit: number; targetUnits: number; currentUnits: number;
    peopleCount: number; expiresInHours: number;
    status: GroupStatus; decisionInHours?: number;
  }) => {
    const g = await prisma.group.create({
      data: {
        sellerId: cfg.sellerId,
        productSnapshot: snap(cfg.product),
        pricePerUnit: cfg.pricePerUnit,
        retailPrice: cfg.product.retailPrice,
        targetUnits: cfg.targetUnits,
        currentUnits: cfg.currentUnits,
        peopleCount: cfg.peopleCount,
        status: cfg.status,
        expiresAt: new Date(now + cfg.expiresInHours * HOUR),
        decisionDeadline: cfg.decisionInHours != null ? new Date(now + cfg.decisionInHours * HOUR) : null,
        createdAt: new Date(now - (48 - cfg.expiresInHours) * HOUR),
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

  // ---- Groups covering every state ----
  // ACTIVE — headline group
  const g1 = await createGroup({
    key: 'g1-coffee', product: catalog[0], sellerId: elektroBait.id,
    pricePerUnit: 1899, targetUnits: 20, currentUnits: 14, peopleCount: 9,
    expiresInHours: 8, status: 'ACTIVE',
  });
  // ACTIVE, last-chance by time
  const g2 = await createGroup({
    key: 'g2-sony', product: catalog[1], sellerId: techDeal.id,
    pricePerUnit: 1199, targetUnits: 15, currentUnits: 13, peopleCount: 11,
    expiresInHours: 3, status: 'ACTIVE',
  });
  // ACTIVE, last-chance by spots
  const g3 = await createGroup({
    key: 'g3-dyson', product: catalog[2], sellerId: elektroBait.id,
    pricePerUnit: 2499, targetUnits: 10, currentUnits: 8, peopleCount: 8,
    expiresInHours: 30, status: 'ACTIVE',
  });
  // PROCESSING_PAYMENT
  const g4 = await createGroup({
    key: 'g4-oled', product: catalog[3], sellerId: elektroBait.id,
    pricePerUnit: 4499, targetUnits: 8, currentUnits: 8, peopleCount: 7,
    expiresInHours: 4, status: 'PROCESSING_PAYMENT',
  });
  // ACTIVE, normal
  const g5 = await createGroup({
    key: 'g5-ipad', product: catalog[4], sellerId: techDeal.id,
    pricePerUnit: 2799, targetUnits: 12, currentUnits: 6, peopleCount: 5,
    expiresInHours: 18, status: 'ACTIVE',
  });
  // ACTIVE, just created (today's group)
  const g6 = await createGroup({
    key: 'g6-braava', product: catalog[5], sellerId: elektroBait.id,
    pricePerUnit: 1349, targetUnits: 15, currentUnits: 4, peopleCount: 4,
    expiresInHours: 36, status: 'ACTIVE',
  });
  // SUCCESS — completed group with pickup codes
  const g7 = await createGroup({
    key: 'g7-sonos', product: catalog[6], sellerId: elektroBait.id,
    pricePerUnit: 3299, targetUnits: 6, currentUnits: 6, peopleCount: 6,
    expiresInHours: -2, status: 'SUCCESS',
  });
  // FAILED — expired short of target
  const g8 = await createGroup({
    key: 'g8-pan', product: catalog[8], sellerId: elektroBait.id,
    pricePerUnit: 399, targetUnits: 25, currentUnits: 14, peopleCount: 12,
    expiresInHours: -5, status: 'FAILED',
  });
  // PENDING_SELLER_DECISION — the star demo group
  const g9 = await createGroup({
    key: 'g9-tab',  product: catalog[7], sellerId: elektroBait.id,
    pricePerUnit: 2499, targetUnits: 10, currentUnits: 10, peopleCount: 9,
    expiresInHours: -1, status: 'PENDING_SELLER_DECISION', decisionInHours: 22,
  });

  // ---- Joins + payments for the active demo flows ----
  // noam (our "me" for the default login) joins g1 with qty=2
  await prisma.join.create({ data: { userId: noam.id, groupId: g1.id, quantity: 2, status: 'ACTIVE' } });
  await prisma.payment.create({ data: { userId: noam.id, groupId: g1.id, amount: 2 * 1899, quantity: 2, status: 'AUTHORIZED',
    idempotencyKey: `${noam.id}:${g1.id}`, attemptedAt: new Date() } });

  // rotem joins g5 (ipad) with qty=1
  await prisma.join.create({ data: { userId: rotem.id, groupId: g5.id, quantity: 1, status: 'ACTIVE' } });
  await prisma.payment.create({ data: { userId: rotem.id, groupId: g5.id, amount: 2799, quantity: 1, status: 'AUTHORIZED',
    idempotencyKey: `${rotem.id}:${g5.id}`, attemptedAt: new Date() } });

  // g4 is in PROCESSING_PAYMENT — simulate authorized payments spread across 3 users
  for (const [u, qty] of [[noam, 1], [rotem, 2], [lior, 5]] as const) {
    await prisma.join.create({ data: { userId: u.id, groupId: g4.id, quantity: qty, status: 'ACTIVE' } });
    await prisma.payment.create({ data: { userId: u.id, groupId: g4.id, amount: qty * 4499, quantity: qty, status: 'AUTHORIZED',
      idempotencyKey: `${u.id}:${g4.id}`, attemptedAt: new Date() } });
  }

  // g7 (SUCCESS) — past group with pickup codes for noam + rotem + maya + 3 others
  for (const u of [noam, rotem, maya]) {
    await prisma.join.create({ data: { userId: u.id, groupId: g7.id, quantity: 1, status: 'PAID' } });
    await prisma.payment.create({ data: { userId: u.id, groupId: g7.id, amount: 3299, quantity: 1, status: 'CAPTURED',
      idempotencyKey: `${u.id}:${g7.id}`, providerRef: 'mock-cap-seed', attemptedAt: new Date(now - 3 * HOUR), capturedAt: new Date(now - 3 * HOUR) } });
    await prisma.pickupCode.create({ data: { code: generatePickupCode(), userId: u.id, groupId: g7.id, quantity: 1 } });
    await prisma.notification.create({ data: { userId: u.id, groupId: g7.id, kind: 'success',
      title: 'הקבוצה הצליחה! 🎉', body: 'קוד האיסוף שלך זמין במסך "הקבוצות שלי"' } });
  }
  // 3 more paid buyers (no demo login)
  for (let i = 0; i < 3; i++) {
    const filler = await prisma.user.create({ data: { email: `filler-${i}@bundl.dev`, name: `רוכש ${i+1}`, role: 'BUYER', paymentBehavior: 'ok' } });
    await prisma.join.create({ data: { userId: filler.id, groupId: g7.id, quantity: 1, status: 'PAID' } });
    await prisma.payment.create({ data: { userId: filler.id, groupId: g7.id, amount: 3299, quantity: 1, status: 'CAPTURED',
      idempotencyKey: `${filler.id}:${g7.id}`, providerRef: 'mock-cap-seed', attemptedAt: new Date(), capturedAt: new Date() } });
    await prisma.pickupCode.create({ data: { code: generatePickupCode(), userId: filler.id, groupId: g7.id, quantity: 1 } });
  }

  // g8 (FAILED) — noam was a joiner, payments voided, no charge
  await prisma.join.create({ data: { userId: noam.id, groupId: g8.id, quantity: 2, status: 'LEFT' } });
  await prisma.payment.create({ data: { userId: noam.id, groupId: g8.id, amount: 2 * 399, quantity: 2, status: 'VOIDED',
    idempotencyKey: `${noam.id}:${g8.id}`, attemptedAt: new Date(now - 10 * HOUR) } });
  await prisma.notification.create({ data: { userId: noam.id, groupId: g8.id, kind: 'failed',
    title: 'הקבוצה נסגרה ללא הצלחה', body: 'הקבוצה לא הגיעה ליעד — לא חויבת בכלל.' } });

  // g9 (PENDING_SELLER_DECISION) — demo scenario: 8 captured, 2 failed (incl. noam)
  //   - 8 successful: rotem, maya, lior, and 5 fillers
  //   - 2 failed: noam (set his behavior to flaky via pivot? no — we'll set his join state as paid since PRD says atomic)
  //     For demo: make noam succeed, david fail, and one more failure.
  // Actually, we want noam to be able to see the "PENDING_SELLER_DECISION" experience — so noam will be PAID here.
  const g9Succeeded = [noam, rotem, maya, lior];
  const g9Failed = [david, yael];
  for (const u of g9Succeeded) {
    await prisma.join.create({ data: { userId: u.id, groupId: g9.id, quantity: 1, status: 'PAID' } });
    await prisma.payment.create({ data: { userId: u.id, groupId: g9.id, amount: 2499, quantity: 1, status: 'CAPTURED',
      idempotencyKey: `${u.id}:${g9.id}`, providerRef: 'mock-cap-seed', attemptedAt: new Date(), capturedAt: new Date() } });
    await prisma.notification.create({ data: { userId: u.id, groupId: g9.id, kind: 'decision',
      title: 'הקבוצה ממתינה להחלטת מוכר', body: 'התשלום שלך התקבל. המוכר יחליט בתוך 24 שעות.' } });
  }
  for (const u of g9Failed) {
    await prisma.join.create({ data: { userId: u.id, groupId: g9.id, quantity: 1, status: 'FAILED_PAYMENT' } });
    await prisma.payment.create({ data: { userId: u.id, groupId: g9.id, amount: 2499, quantity: 1, status: 'FAILED',
      idempotencyKey: `${u.id}:${g9.id}`, failedReason: 'insufficient_funds_mock', attemptedAt: new Date() } });
    await prisma.notification.create({ data: { userId: u.id, groupId: g9.id, kind: 'failed',
      title: 'התשלום שלך נכשל', body: 'המוכר יחליט אם לקבל קבוצה חלקית או לפתוח מחדש.' } });
  }
  // 4 more filler "paid" buyers (making 10 units total, but currentUnits on g9 is already 10 from spec)
  // Actually we need currentUnits = 10 and we already have 6 joined (4 paid + 2 failed). Add 4 more paid fillers.
  for (let i = 0; i < 4; i++) {
    const filler = await prisma.user.create({ data: { email: `g9-filler-${i}@bundl.dev`, name: `רוכש ${i+4}`, role: 'BUYER', paymentBehavior: 'ok' } });
    await prisma.join.create({ data: { userId: filler.id, groupId: g9.id, quantity: 1, status: 'PAID' } });
    await prisma.payment.create({ data: { userId: filler.id, groupId: g9.id, amount: 2499, quantity: 1, status: 'CAPTURED',
      idempotencyKey: `${filler.id}:${g9.id}`, providerRef: 'mock-cap-seed', attemptedAt: new Date(), capturedAt: new Date() } });
  }
  // Seller notification
  await prisma.notification.create({ data: { userId: alexUser.id, groupId: g9.id, kind: 'decision',
    title: 'נדרשת החלטה על קבוצה', body: '2 תשלומים נכשלו מתוך 10. יש לך 24 שעות להחליט.' } });

  console.log('✅ Seed complete:');
  console.log('   users:', await prisma.user.count());
  console.log('   sellers:', await prisma.seller.count());
  console.log('   products:', await prisma.product.count());
  console.log('   groups:', await prisma.group.count());
  console.log('   joins:', await prisma.join.count());
  console.log('   payments:', await prisma.payment.count());
  console.log('   pickupCodes:', await prisma.pickupCode.count());
  console.log('');
  console.log('🔐 Demo logins (no password, pick at /login):');
  console.log('   • noam@bundl.dev     — קונה ראשי · תשלום תקין');
  console.log('   • rotem@bundl.dev    — קונה · תשלום תקין');
  console.log('   • yael@bundl.dev     — קונה · תשלום מתנדנד (50%)');
  console.log('   • david@bundl.dev    — קונה · תשלום תמיד נכשל');
  console.log('   • alex@electro.dev   — מוכר (אלקטרו בית)');
  console.log('   • shira@techdeal.dev — מוכר (טק דיל)');
  console.log('   • admin@bundl.dev    — אדמין');
}

main()
  .then(async () => { await prisma.$disconnect(); })
  .catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
