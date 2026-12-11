import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { computeServerOrderTotals } from '@/lib/pricing';

const validateSchema = z.object({
  items: z
    .array(
      z.object({
        product_id: z.string().min(1),
        size_label: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
        gift_note: z.string().max(240).optional(),
      })
    )
    .min(1),
  fulfillmentType: z.enum(['delivery', 'pickup']).default('delivery'),
  pincode: z.string().optional().nullable(),
  discountCode: z.string().optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = validateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid cart payload', details: parsed.error.flatten() }, { status: 400 });
    }

    const products = db.listProducts();
    const productsById = new Map(products.map((p) => [p.id, p]));
    const pincodeRule = parsed.data.pincode ? db.getPincode(parsed.data.pincode.trim()) : null;
    const discount = parsed.data.discountCode ? db.getDiscountCode(parsed.data.discountCode) : null;

    const totals = computeServerOrderTotals({
      items: parsed.data.items,
      productsById,
      fulfillmentType: parsed.data.fulfillmentType,
      pincodeRule,
      discount,
      discountCodeRequested: parsed.data.discountCode,
    });

    return NextResponse.json({
      ok: true,
      ...totals,
      pincodeRule,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to calculate cart totals' },
      { status: 400 }
    );
  }
}
