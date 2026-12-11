import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const reviewSchema = z.object({
  product_id: z.string().nullable().optional(),
  author_name: z.string().trim().min(2).max(80),
  occasion: z.string().trim().min(2).max(60).default('Everyday Blooms'),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(8).max(600),
});

export async function GET(req: NextRequest) {
  const productId = req.nextUrl.searchParams.get('productId') || undefined;
  return NextResponse.json({ reviews: db.listReviews(productId) });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`rev:${ip}`, 8, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: 'Too many review submissions' }, { status: 429 });

  try {
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please provide your name, rating, and a brief review.' }, { status: 400 });
    }
    const review = db.addReview({
      product_id: parsed.data.product_id ?? null,
      author_name: parsed.data.author_name,
      occasion: parsed.data.occasion,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    });
    return NextResponse.json({ ok: true, review });
  } catch {
    return NextResponse.json({ error: 'Unable to save review' }, { status: 500 });
  }
}
