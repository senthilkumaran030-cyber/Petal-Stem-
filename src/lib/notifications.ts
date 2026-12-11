import crypto from 'node:crypto';
import type { Order, OrderStatus } from './types';

export interface NotificationDispatchRecord {
  id: string;
  order_number: string | null;
  recipient: string;
  channel: 'email' | 'whatsapp';
  template_name: string;
  payload_json: string;
  status: 'sent' | 'sandbox_logged' | 'failed';
  error_message: string | null;
}

function isEmailLive(): boolean {
  return process.env.EMAIL_MODE === 'resend' && Boolean(process.env.RESEND_API_KEY);
}

function isWhatsAppLive(): boolean {
  return (
    process.env.WHATSAPP_MODE === 'cloud_api' &&
    Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID) &&
    Boolean(process.env.WHATSAPP_ACCESS_TOKEN)
  );
}

export async function dispatchOrderNotifications(params: {
  order: Order;
  event: 'order_confirmed' | 'status_updated';
  newStatus?: OrderStatus;
  logFn: (record: NotificationDispatchRecord) => Promise<void>;
}): Promise<void> {
  const { order, event } = params;
  const statusLabel = params.newStatus ?? order.status;

  const subject =
    event === 'order_confirmed'
      ? `Petal & Stem · Order Confirmed (${order.order_number})`
      : `Petal & Stem · Order ${order.order_number} is now ${statusLabel}`;

  const textBody = [
    `Hello ${order.customer_name},`,
    '',
    event === 'order_confirmed'
      ? `Thank you for ordering from Petal & Stem! Your order ${order.order_number} has been confirmed.`
      : `Your Petal & Stem order ${order.order_number} status has been updated to: ${statusLabel}.`,
    `Scheduled ${order.fulfillment_type === 'pickup' ? 'Shop Pickup' : 'Delivery'}: ${order.delivery_date} (${order.slot_label || order.slot_id})`,
    order.hide_price_on_receipt ? 'Gift receipt option: Prices hidden on receipt.' : `Total Paid: ₹${order.total_inr.toLocaleString('en-IN')}`,
    '',
    'Track your order anytime with your Order ID and phone/email on our Track Order page.',
    'Warmly, Meera & the Petal & Stem Studio Team',
  ].join('\n');

  // 1. Email via Resend (or honest sandbox log)
  const emailPayload = {
    from: process.env.RESEND_FROM_EMAIL || 'Petal & Stem <orders@petalandstem.example>',
    to: order.customer_email,
    subject,
    text: textBody,
  };

  if (isEmailLive()) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(emailPayload),
      });
      if (!res.ok) {
        const errText = await res.text();
        await params.logFn({
          id: `ntf_${crypto.randomUUID()}`,
          order_number: order.order_number,
          recipient: order.customer_email,
          channel: 'email',
          template_name: event,
          payload_json: JSON.stringify(emailPayload),
          status: 'failed',
          error_message: `Resend ${res.status}: ${errText}`,
        });
      } else {
        await params.logFn({
          id: `ntf_${crypto.randomUUID()}`,
          order_number: order.order_number,
          recipient: order.customer_email,
          channel: 'email',
          template_name: event,
          payload_json: JSON.stringify(emailPayload),
          status: 'sent',
          error_message: null,
        });
      }
    } catch (err) {
      await params.logFn({
        id: `ntf_${crypto.randomUUID()}`,
        order_number: order.order_number,
        recipient: order.customer_email,
        channel: 'email',
        template_name: event,
        payload_json: JSON.stringify(emailPayload),
        status: 'failed',
        error_message: err instanceof Error ? err.message : 'Network error',
      });
    }
  } else {
    await params.logFn({
      id: `ntf_${crypto.randomUUID()}`,
      order_number: order.order_number,
      recipient: order.customer_email,
      channel: 'email',
      template_name: event,
      payload_json: JSON.stringify({ ...emailPayload, mode: 'sandbox_not_dispatched' }),
      status: 'sandbox_logged',
      error_message: null,
    });
  }

  // 2. WhatsApp Business Cloud API template message (or honest sandbox log)
  const cleanPhone = order.customer_phone.replace(/\D/g, '');
  const waRecipient = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  const waTemplateName = event === 'order_confirmed' ? 'petal_order_confirmed' : 'petal_order_status_update';
  const waPayload = {
    messaging_product: 'whatsapp',
    to: waRecipient,
    type: 'template',
    template: {
      name: waTemplateName,
      language: { code: 'en' },
      components: [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: order.customer_name },
            { type: 'text', text: order.order_number },
            { type: 'text', text: statusLabel },
            { type: 'text', text: order.delivery_date },
          ],
        },
      ],
    },
  };

  if (isWhatsAppLive()) {
    try {
      const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
      const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(waPayload),
      });
      if (!res.ok) {
        const errText = await res.text();
        await params.logFn({
          id: `ntf_${crypto.randomUUID()}`,
          order_number: order.order_number,
          recipient: waRecipient,
          channel: 'whatsapp',
          template_name: waTemplateName,
          payload_json: JSON.stringify(waPayload),
          status: 'failed',
          error_message: `WhatsApp Cloud API ${res.status}: ${errText}`,
        });
      } else {
        await params.logFn({
          id: `ntf_${crypto.randomUUID()}`,
          order_number: order.order_number,
          recipient: waRecipient,
          channel: 'whatsapp',
          template_name: waTemplateName,
          payload_json: JSON.stringify(waPayload),
          status: 'sent',
          error_message: null,
        });
      }
    } catch (err) {
      await params.logFn({
        id: `ntf_${crypto.randomUUID()}`,
        order_number: order.order_number,
        recipient: waRecipient,
        channel: 'whatsapp',
        template_name: waTemplateName,
        payload_json: JSON.stringify(waPayload),
        status: 'failed',
        error_message: err instanceof Error ? err.message : 'Network error',
      });
    }
  } else {
    await params.logFn({
      id: `ntf_${crypto.randomUUID()}`,
      order_number: order.order_number,
      recipient: waRecipient,
      channel: 'whatsapp',
      template_name: waTemplateName,
      payload_json: JSON.stringify({ ...waPayload, mode: 'sandbox_not_dispatched' }),
      status: 'sandbox_logged',
      error_message: null,
    });
  }
}

export async function dispatchCustomEnquiryNotification(params: {
  enquiryId: string;
  customerName: string;
  customerEmail: string;
  enquiryType: string;
  requiredDate: string;
  logFn: (record: NotificationDispatchRecord) => Promise<void>;
}): Promise<void> {
  const shopEmail = process.env.NEXT_PUBLIC_SHOP_EMAIL || 'hello@petalandstem.example';
  const payload = {
    from: process.env.RESEND_FROM_EMAIL || 'Petal & Stem <orders@petalandstem.example>',
    to: shopEmail,
    subject: `New ${params.enquiryType} Enquiry (${params.enquiryId}) — ${params.customerName}`,
    text: `Customer: ${params.customerName} (${params.customerEmail})\nType: ${params.enquiryType}\nRequired Date: ${params.requiredDate}`,
  };

  if (isEmailLive()) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      await params.logFn({
        id: `ntf_${crypto.randomUUID()}`,
        order_number: params.enquiryId,
        recipient: shopEmail,
        channel: 'email',
        template_name: 'custom_enquiry_shop_alert',
        payload_json: JSON.stringify(payload),
        status: res.ok ? 'sent' : 'failed',
        error_message: res.ok ? null : `Resend ${res.status}`,
      });
      return;
    } catch (err) {
      await params.logFn({
        id: `ntf_${crypto.randomUUID()}`,
        order_number: params.enquiryId,
        recipient: shopEmail,
        channel: 'email',
        template_name: 'custom_enquiry_shop_alert',
        payload_json: JSON.stringify(payload),
        status: 'failed',
        error_message: err instanceof Error ? err.message : 'Network error',
      });
      return;
    }
  }

  await params.logFn({
    id: `ntf_${crypto.randomUUID()}`,
    order_number: params.enquiryId,
    recipient: shopEmail,
    channel: 'email',
    template_name: 'custom_enquiry_shop_alert',
    payload_json: JSON.stringify({ ...payload, mode: 'sandbox_not_dispatched' }),
    status: 'sandbox_logged',
    error_message: null,
  });
}
