# Petal & Stem — Staff Training Guide & 1-Month Post-Launch Support Checklist

## Part A: Quick Staff Training Guide (15-Minute Walkthrough)

1. **Opening the Hidden Studio Dashboard**
   - Bookmark `/admin/login` (it is intentionally hidden from customers and search engines).
   - Sign in with your staff email and password. Owner (`Meera`) sees everything; `Manager` handles orders, products, promos, and schedules; `Staff` updates orders and stock availability.

2. **Daily Morning Routine**
   - Open **Overview** to check *Today's Orders* and *Pending*.
   - Open **Orders** and filter by `Order Received`.
   - Check each order's **Gift Receipt: Hide Prices** tag before printing packing slips, and handwrite the customer's gift card message.

3. **Updating Order Status (Triggers Customer Messages)**
   - As bouquets are prepared and dispatched, change the order dropdown:
     `Order Received → Preparing → Out for Delivery → Delivered`.
   - Every change automatically logs and dispatches the customer's Email and WhatsApp status update.

4. **Marking Items Out of Stock / Adding Bouquets**
   - Open **Products**, click **In Stock** on any sold-out item to toggle it **Out of Stock** immediately on the storefront.
   - Click **+ Add Product** to add new seasonal arrangements, upload photos, and set Small / Medium / Large ₹ prices.
   - Items tagged **Demo** are initial seed examples — edit or delete them as real stock is photographed.

5. **Managing Peak Days (Valentine's Day, Mother's Day, Diwali)**
   - Open **Schedule & Pincodes** to reduce per-slot capacities (e.g. cap `9 AM – 12 PM` at 10 orders), adjust the global daily cap, or block a fully booked date.
   - Open **Promos & Banner** to update the top-of-site promotional ribbon or launch seasonal codes (`VALENTINE15`).

---

## Part B: 1-Month Post-Launch Support Checklist

- **Week 1 (Launch Hypercare):**
  - Verify live ₹1 Razorpay test transaction + webhook capture + refund.
  - Confirm Resend SPF/DKIM domain delivery and WhatsApp Cloud API template approvals.
  - Monitor GA4 `view_item`, `add_to_cart`, `begin_checkout`, and `purchase` events.
- **Week 2 (Content & Photography Swap):**
  - Assist Meera in replacing placeholder add-on photos and remaining `Demo` products.
  - Review first week's pincode delivery times and refine zone charges if needed.
- **Week 3 (Peak-Load & Notification Audit):**
  - Check **Notifications & Audit** tab for any failed Email/WhatsApp deliveries.
  - Export weekly CSV sales ledger and verify automated Supabase daily backups.
- **Week 4 (Handover Review):**
  - 30-minute refresher training for any new shop staff.
  - Verify SSL renewal, error logs, and mobile Lighthouse performance scores.
