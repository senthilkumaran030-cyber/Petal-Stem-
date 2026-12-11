import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';

const productSchema = z.object({
  id: z.string().optional(),
  category_id: z.string().min(1),
  name: z.string().trim().min(2).max(140),
  slug: z.string().trim().min(2).max(140),
  description: z.string().trim().min(5).max(1200),
  flower_type: z.string().trim().min(2).max(80),
  occasions: z.array(z.string()).default([]),
  imageUrl: z.string().optional().nullable(),
  imageSlug: z.string().optional().nullable(),
  has_placeholder_image: z.boolean().default(false),
  placeholder_label: z.string().nullable().default(null),
  stock_count: z.number().int().min(0).max(9999),
  is_available: z.boolean().default(true),
  is_bestseller: z.boolean().default(false),
  is_seasonal: z.boolean().default(false),
  is_demo: z.boolean().default(false),
  variants: z
    .array(
      z.object({
        size_label: z.string().min(1),
        price_inr: z.number().int().min(1),
        stem_count: z.number().int().nullable().default(null),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  try {
    const staff = await requireStaff(['Owner', 'Manager', 'Staff']);
    const contentType = req.headers.get('content-type') || '';

    // Handle multi-image upload
    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData();
      const files = form.getAll('images').filter((f): f is File => f instanceof File && f.size > 0);
      if (files.length === 0) {
        return NextResponse.json({ error: 'No image file provided' }, { status: 400 });
      }
      const dir = path.resolve(process.cwd(), 'public', 'uploads', 'products');
      await fs.mkdir(dir, { recursive: true });
      const urls: string[] = [];
      for (const file of files.slice(0, 6)) {
        if (file.size > 5 * 1024 * 1024) {
          return NextResponse.json({ error: 'Image must be under 5 MB' }, { status: 400 });
        }
        const buf = Buffer.from(await file.arrayBuffer());
        const isJpg = buf[0] === 0xff && buf[1] === 0xd8;
        const isPng = buf[0] === 0x89 && buf[1] === 0x50;
        const isWebp = buf.subarray(0, 4).toString('ascii') === 'RIFF';
        if (!isJpg && !isPng && !isWebp) {
          return NextResponse.json({ error: 'Only JPG, PNG, and WebP images are supported' }, { status: 400 });
        }
        const ext = isJpg ? 'jpg' : isPng ? 'png' : 'webp';
        const fname = `prod-${crypto.randomUUID()}.${ext}`;
        await fs.writeFile(path.join(dir, fname), buf);
        urls.push(`/uploads/products/${fname}`);
      }
      return NextResponse.json({ ok: true, urls });
    }

    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid product fields', details: parsed.error.flatten() }, { status: 400 });
    }

    const d = parsed.data;
    const images = d.imageUrl
      ? [{ url: d.imageUrl, alt: d.name, width: 1200, height: 1500 }]
      : d.imageSlug
        ? [{ slug: d.imageSlug, alt: d.name, width: 1200, height: 1500 }]
        : [];

    const saved = db.upsertProduct({
      id: d.id,
      category_id: d.category_id,
      name: d.name,
      slug: d.slug,
      description: d.description,
      flower_type: d.flower_type,
      occasions: d.occasions,
      images,
      has_placeholder_image: images.length === 0 ? true : d.has_placeholder_image,
      placeholder_label: images.length === 0 ? d.placeholder_label || `Photo Pending · ${d.name}` : null,
      stock_count: d.stock_count,
      is_available: d.is_available,
      is_bestseller: d.is_bestseller,
      is_seasonal: d.is_seasonal,
      is_demo: d.is_demo,
      variants: d.variants,
    });

    db.addAuditLog({
      staffId: staff.id,
      staffEmail: staff.email,
      staffRole: staff.role,
      action: d.id ? 'UPDATE_PRODUCT' : 'CREATE_PRODUCT',
      entityType: 'products',
      entityId: saved.id,
      details: { name: saved.name, stock_count: saved.stock_count },
    });

    return NextResponse.json({ ok: true, product: saved });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to save product';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (msg === 'FORBIDDEN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const staff = await requireStaff(['Owner', 'Manager', 'Staff']);
    const body = (await req.json()) as { id: string; is_available: boolean };
    db.toggleProductAvailability(body.id, body.is_available);
    db.addAuditLog({
      staffId: staff.id,
      staffEmail: staff.email,
      staffRole: staff.role,
      action: 'TOGGLE_PRODUCT_STOCK',
      entityType: 'products',
      entityId: body.id,
      details: { is_available: body.is_available },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const staff = await requireStaff(['Owner', 'Manager']);
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing product id' }, { status: 400 });

    db.deleteProduct(id);
    db.addAuditLog({
      staffId: staff.id,
      staffEmail: staff.email,
      staffRole: staff.role,
      action: 'DELETE_PRODUCT',
      entityType: 'products',
      entityId: id,
      details: {},
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ error: 'Only Owner or Manager can delete products.' }, { status: 403 });
  }
}
