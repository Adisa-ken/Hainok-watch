export const REGULAR_PRICE_NGN = 60000;
export const OFFER_PRICE_NGN = 45000;

export type DeliveryZoneId = 'lagos-island' | 'lagos-mainland' | 'outside-lagos';

export interface StoreGp9Pricing {
  regularPriceNgn: number;
  offerPriceNgn: number;
  lagosIslandFee: number;
  lagosMainlandFee: number;
  outsideLagosFee: number;
}

export const DEFAULT_STORE_PRICING: StoreGp9Pricing = {
  regularPriceNgn: REGULAR_PRICE_NGN,
  offerPriceNgn: OFFER_PRICE_NGN,
  lagosIslandFee: 0,
  lagosMainlandFee: 2500,
  outsideLagosFee: 4500,
};

export interface DeliveryZoneOption {
  id: DeliveryZoneId;
  label: string;
  areas: string;
  fee: number;
  eta: string;
}

export const DELIVERY_ZONES: DeliveryZoneOption[] = [
  {
    id: 'lagos-island',
    label: 'Lagos Island',
    areas: 'VI, Ikoyi, Lekki, Oniru, Ajah, Marina',
    fee: DEFAULT_STORE_PRICING.lagosIslandFee,
    eta: 'Same-day / Next-day dispatch',
  },
  {
    id: 'lagos-mainland',
    label: 'Lagos Mainland',
    areas: 'Ikeja, Surulere, Yaba, Gbagada, Festac',
    fee: DEFAULT_STORE_PRICING.lagosMainlandFee,
    eta: '24-hour rider dispatch',
  },
  {
    id: 'outside-lagos',
    label: 'Outside Lagos',
    areas: 'Abuja, Port Harcourt, Ibadan & Nationwide',
    fee: DEFAULT_STORE_PRICING.outsideLagosFee,
    eta: '2–4 business days express waybill',
  },
];

export interface OrderPricingSummary {
  quantity: number;
  unitRegularPrice: number;
  unitOfferPrice: number;
  subtotal: number;
  regularSubtotal: number;
  savings: number;
  deliveryFee: number;
  total: number;
  isFreeDelivery: boolean;
}

export interface CheckoutFormInput {
  fullName: string;
  phone: string;
  address: string;
  deliveryZone: DeliveryZoneId;
  quantity: number;
  paymentMethod: 'cash-on-delivery' | 'bank-transfer';
  note?: string;
}

export interface ValidationErrors {
  fullName?: string;
  phone?: string;
  address?: string;
  quantity?: string;
}

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export function getDeliveryZonesWithPricing(
  storePricing: StoreGp9Pricing = DEFAULT_STORE_PRICING,
): DeliveryZoneOption[] {
  return DELIVERY_ZONES.map((zone) => {
    if (zone.id === 'lagos-island') {
      return { ...zone, fee: storePricing.lagosIslandFee };
    }
    if (zone.id === 'lagos-mainland') {
      return { ...zone, fee: storePricing.lagosMainlandFee };
    }
    return { ...zone, fee: storePricing.outsideLagosFee };
  });
}

export function getDeliveryZone(
  zoneId: DeliveryZoneId,
  storePricing: StoreGp9Pricing = DEFAULT_STORE_PRICING,
): DeliveryZoneOption {
  const zones = getDeliveryZonesWithPricing(storePricing);
  return zones.find((zone) => zone.id === zoneId) ?? zones[0];
}

export function calculateOrderPricing(
  quantity: number,
  zoneId: DeliveryZoneId,
  storePricing: StoreGp9Pricing = DEFAULT_STORE_PRICING,
): OrderPricingSummary {
  const safeQuantity = Number.isFinite(quantity)
    ? Math.max(1, Math.min(10, Math.floor(quantity)))
    : 1;
  const zone = getDeliveryZone(zoneId, storePricing);
  const unitOfferPrice = storePricing.offerPriceNgn;
  const unitRegularPrice = storePricing.regularPriceNgn;
  const subtotal = safeQuantity * unitOfferPrice;
  const regularSubtotal = safeQuantity * unitRegularPrice;
  const savings = Math.max(0, regularSubtotal - subtotal);
  const deliveryFee = zone.fee;
  const total = subtotal + deliveryFee;

  return {
    quantity: safeQuantity,
    unitRegularPrice,
    unitOfferPrice,
    subtotal,
    regularSubtotal,
    savings,
    deliveryFee,
    total,
    isFreeDelivery: deliveryFee === 0,
  };
}

export function validateCheckoutForm(input: CheckoutFormInput): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!input.fullName || input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name for the delivery rider.';
  }

  const digitsOnly = (input.phone || '').replace(/\D/g, '');
  if (digitsOnly.length < 10 || digitsOnly.length > 14) {
    errors.phone = 'Enter a valid Nigerian phone or WhatsApp number (e.g. 0803 123 4567).';
  }

  if (!input.address || input.address.trim().length < 6) {
    errors.address = 'Enter your complete street address or closest landmark.';
  }

  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 10) {
    errors.quantity = 'Select between 1 and 10 combo boxes.';
  }

  return errors;
}

export const SALES_WHATSAPP_NUMBER = '2348051451887';
export const SALES_WHATSAPP_DISPLAY = '+234 805 145 1887';

export function generateOrderCode(seedNumber?: number): string {
  const randomSuffix =
    typeof seedNumber === 'number'
      ? String((Math.abs(Math.floor(seedNumber)) % 9000) + 1000)
      : String(Math.floor(1000 + Math.random() * 9000));
  return `GP9-${randomSuffix}`;
}

export interface WhatsAppOrderPayload {
  orderCode: string;
  customer: CheckoutFormInput;
  zoneLabel: string;
  deliveryFee: number;
  total: number;
}

export function buildWhatsAppDirectUrl(
  customMessage?: string,
  offerPriceNgn = OFFER_PRICE_NGN,
): string {
  const message =
    customMessage ??
    `Hello, I would like to ask about the HainoTeko GP-9 Smart Watch Valued Combo (${formatNaira(offerPriceNgn)}).`;
  return `https://wa.me/${SALES_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppOrderUrl(order: WhatsAppOrderPayload): string {
  const paymentLabel =
    order.customer.paymentMethod === 'cash-on-delivery'
      ? 'Pay on Delivery (Cash / Transfer)'
      : 'Pre-Dispatch Bank Transfer';

  const lines = [
    `Hello Sales Manager, I just placed an order for the HainoTeko GP-9 Valued Combo.`,
    `Order ID: #${order.orderCode}`,
    `Quantity: ${order.customer.quantity} box(es)`,
    `Name: ${order.customer.fullName}`,
    `Phone: ${order.customer.phone}`,
    `Delivery Area: ${order.zoneLabel}`,
    `Address: ${order.customer.address}`,
    `Payment Method: ${paymentLabel}`,
    `Delivery Fee: ${order.deliveryFee === 0 ? 'FREE (₦0)' : formatNaira(order.deliveryFee)}`,
    `Total Amount: ${formatNaira(order.total)}`,
  ];

  if (order.customer.note && order.customer.note.trim().length > 0) {
    lines.push(`Note: ${order.customer.note.trim()}`);
  }

  return `https://wa.me/${SALES_WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}
