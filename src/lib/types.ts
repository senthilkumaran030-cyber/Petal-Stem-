export type OrderStatus =
  | 'Order Received'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type FulfillmentType = 'delivery' | 'pickup';

export type StaffRole = 'Owner' | 'Manager' | 'Staff';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  size_label: string;
  price_inr: number;
  stem_count: number | null;
  sort_order: number;
}

export interface ProductImage {
  slug?: string; // maps to /images/catalog/<slug>-640.webp & -1200.webp
  url?: string;  // for admin-uploaded images
  alt: string;
  width: number;
  height: number;
}

export interface Product {
  id: string;
  category_id: string;
  category_name?: string;
  category_slug?: string;
  name: string;
  slug: string;
  description: string;
  flower_type: string;
  occasions: string[];
  images: ProductImage[];
  has_placeholder_image: boolean;
  placeholder_label: string | null;
  stock_count: number;
  is_available: boolean;
  is_bestseller: boolean;
  is_seasonal: boolean;
  is_demo: boolean;
  popularity_score: number;
  created_at: string;
  variants: ProductVariant[];
}

export interface PincodeRule {
  code: string;
  area_name: string;
  serviceable: boolean;
  delivery_charge_inr: number;
  same_day_eligible: boolean;
}

export interface DeliverySlot {
  id: string;
  label: string;
  start_hour_ist: number;
  end_hour_ist: number;
  max_capacity: number;
  active: boolean;
  sort_order: number;
}

export interface ShopHoliday {
  id: string;
  date_iso: string;
  reason: string;
  is_closed: boolean;
  daily_order_cap_override: number | null;
}

export interface DiscountCode {
  code: string;
  discount_type: 'percent' | 'flat';
  value: number;
  min_order_inr: number;
  max_uses: number;
  used_count: number;
  expires_at: string | null;
  active: boolean;
  description: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  size_label: string;
  unit_price_inr: number;
  quantity: number;
  gift_note: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  fulfillment_type: FulfillmentType;
  address_line: string;
  pincode: string | null;
  delivery_date: string;
  slot_id: string;
  slot_label?: string;
  gift_message: string;
  hide_price_on_receipt: boolean;
  special_instructions: string;
  discount_code: string | null;
  subtotal_inr: number;
  discount_inr: number;
  delivery_charge_inr: number;
  total_inr: number;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_provider: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  idempotency_key: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface CustomEnquiry {
  id: string;
  enquiry_type: string;
  name: string;
  email: string;
  phone: string;
  occasion: string;
  preferred_flowers: string;
  color_palette: string;
  budget_range: string;
  required_date: string;
  instructions: string;
  reference_photos: string[];
  status: 'New' | 'Quoted' | 'Confirmed' | 'Completed' | 'Archived';
  created_at: string;
}

export interface SubscriptionRecord {
  id: string;
  plan_name: string;
  frequency: 'weekly' | 'monthly';
  space_type: 'home' | 'office';
  price_inr: number;
  flower_preferences: string;
  start_date: string;
  next_delivery_date: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  address_line: string;
  pincode: string;
  status: 'active' | 'paused' | 'cancelled';
  skip_next: boolean;
  razorpay_subscription_id: string | null;
  created_at: string;
}

export interface Review {
  id: string;
  product_id: string | null;
  author_name: string;
  occasion: string;
  rating: number;
  comment: string;
  is_featured: boolean;
  approved: boolean;
  created_at: string;
}

export interface NotificationLog {
  id: string;
  order_number: string | null;
  recipient: string;
  channel: 'email' | 'whatsapp';
  template_name: string;
  payload_json: string;
  status: 'sent' | 'sandbox_logged' | 'failed';
  error_message: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  staff_id: string | null;
  staff_email: string;
  staff_role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details_json: string;
  created_at: string;
}

export interface PromoBannerSetting {
  enabled: boolean;
  text: string;
  code: string;
  href: string;
}

export interface SiteSettings {
  daily_order_cap: number;
  promo_banner: PromoBannerSetting;
}
