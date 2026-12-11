import { NextResponse } from 'next/server';
import { db, getActiveDatabaseMode } from '@/lib/db';
import { isRazorpayLiveConfigured } from '@/lib/razorpay';

export async function GET() {
  const categories = db.listCategories();
  const products = db.listProducts();
  const settings = db.getSiteSettings();
  return NextResponse.json({
    ok: true,
    databaseMode: getActiveDatabaseMode(),
    paymentMode: isRazorpayLiveConfigured() ? 'razorpay' : 'sandbox',
    emailMode: process.env.EMAIL_MODE === 'resend' && Boolean(process.env.RESEND_API_KEY) ? 'resend' : 'sandbox',
    whatsappMode:
      process.env.WHATSAPP_MODE === 'cloud_api' && Boolean(process.env.WHATSAPP_ACCESS_TOKEN)
        ? 'cloud_api'
        : 'sandbox',
    counts: {
      categories: categories.length,
      products: products.length,
    },
    promoBanner: settings.promo_banner,
  });
}
