import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const group = await prisma.group.findUnique({
    where: { id },
    select: { currentUnits: true, targetUnits: true, peopleCount: true, status: true },
  });
  if (!group) return NextResponse.json({ error: 'not found' }, { status: 404 });
  return NextResponse.json(group);
}
