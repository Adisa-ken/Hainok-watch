import { useEffect, useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Copy, MessageCircle, Minus, Plus, X } from 'lucide-react';
import { createCustomerOrder } from '../services/ordersService';
import {
  DEFAULT_STORE_PRICING,
  SALES_WHATSAPP_DISPLAY,
  buildWhatsAppOrderUrl,
  calculateOrderPricing,
  formatNaira,
  generateOrderCode,
  getDeliveryZone,
  getDeliveryZonesWithPricing,
  validateCheckoutForm,
  type CheckoutFormInput,
  type DeliveryZoneId,
  type StoreGp9Pricing,
  type ValidationErrors,
} from '../utils/orderPricing';
import { trackPurchaseOrder, trackWhatsAppLead } from '../utils/analytics';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  storePricing?: StoreGp9Pricing;
}

interface ConfirmedOrder {
  orderCode: string;
  customer: CheckoutFormInput;
  total: number;
  savings: number;
  deliveryFee: number;
  zoneLabel: string;
  eta: string;
}

const INITIAL_FORM: CheckoutFormInput = {
  fullName: '',
  phone: '',
  address: '',
  deliveryZone: 'lagos-island',
  quantity: 1,
  paymentMethod: 'cash-on-delivery',
  note: '',
};

export function CheckoutModal({
  isOpen,
  onClose,
  storePricing = DEFAULT_STORE_PRICING,
}: CheckoutModalProps) {
  const [form, setForm] = useState<CheckoutFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fallbackWhatsAppUrl, setFallbackWhatsAppUrl] = useState<string | null>(null);

  const deliveryZones = getDeliveryZonesWithPricing(storePricing);
  const pricing = calculateOrderPricing(form.quantity, form.deliveryZone, storePricing);
  const selectedZone = getDeliveryZone(form.deliveryZone, storePricing);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const updateField = <K extends keyof CheckoutFormInput>(
    field: K,
    value: CheckoutFormInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field in errors) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    setSubmitError(null);
    setFallbackWhatsAppUrl(null);

    const validationErrors = validateCheckoutForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const cleanedCustomer: CheckoutFormInput = {
      ...form,
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      note: form.note?.trim() ?? '',
    };
    const orderCode = generateOrderCode();

    setIsSubmitting(true);
    try {
      await createCustomerOrder({
        orderCode,
        customer: cleanedCustomer,
        zoneLabel: selectedZone.label,
        unitOfferPrice: pricing.unitOfferPrice,
        deliveryFee: pricing.deliveryFee,
        total: pricing.total,
      });

      setConfirmedOrder({
        orderCode,
        customer: cleanedCustomer,
        total: pricing.total,
        savings: pricing.savings,
        deliveryFee: pricing.deliveryFee,
        zoneLabel: selectedZone.label,
        eta: selectedZone.eta,
      });
      trackPurchaseOrder({
        orderCode,
        quantity: cleanedCustomer.quantity,
        total: pricing.total,
        deliveryFee: pricing.deliveryFee,
        paymentMethod: cleanedCustomer.paymentMethod,
        zoneLabel: selectedZone.label,
      });
      setErrors({});
    } catch {
      setFallbackWhatsAppUrl(
        buildWhatsAppOrderUrl({
          orderCode,
          customer: cleanedCustomer,
          zoneLabel: selectedZone.label,
          deliveryFee: pricing.deliveryFee,
          total: pricing.total,
        }),
      );
      setSubmitError(
        'Your network blocked or timed out connecting to our order database. Tap below to send your order directly on WhatsApp or try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopySummary = async () => {
    if (!confirmedOrder) return;
    const summaryText = [
      `Order ${confirmedOrder.orderCode} — HainoTeko GP-9 Valued Combo`,
      `Qty: ${confirmedOrder.customer.quantity} box(es)`,
      `Name: ${confirmedOrder.customer.fullName}`,
      `Phone: ${confirmedOrder.customer.phone}`,
      `Address: ${confirmedOrder.customer.address} (${confirmedOrder.zoneLabel})`,
      `Total: ${formatNaira(confirmedOrder.total)} (${confirmedOrder.deliveryFee === 0 ? 'Free Delivery' : `Includes ${formatNaira(confirmedOrder.deliveryFee)} delivery`})`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      setCopiedSummary(false);
    }
  };

  const handleResetAndNewOrder = () => {
    setConfirmedOrder(null);
    setForm(INITIAL_FORM);
    setErrors({});
    setCopiedSummary(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-modal-title"
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#141416]/15 bg-[#FAF9F6] text-[#141416] shadow-2xl"
      >
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#141416]/10 bg-[#FAF9F6] px-5 py-4 sm:px-7">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[#8A6721] uppercase">
              HainoTeko Germany · GP-9 Valued Combo
            </p>
            <h2 id="checkout-modal-title" className="font-display text-xl font-semibold text-[#141416]">
              {confirmedOrder ? `Order #${confirmedOrder.orderCode} Confirmed` : 'Complete Your Order'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order form"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#141416]/15 bg-white text-[#141416] transition-colors hover:bg-[#EDEAE2] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A6721]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Confirmed Order State */}
        {confirmedOrder ? (
          <div className="p-5 sm:p-7">
            <div className="rounded-xl border border-[#8A6721]/30 bg-white p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#8A6721]" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#141416]">
                    Order #{confirmedOrder.orderCode} Confirmed
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#3F3D38]">
                    Our sales manager will confirm your order on{' '}
                    <span className="font-semibold text-[#141416]">
                      {confirmedOrder.customer.phone}
                    </span>{' '}
                    ({confirmedOrder.eta}), and you can also reach out to us directly through
                    WhatsApp at{' '}
                    <span className="font-semibold text-[#141416]">{SALES_WHATSAPP_DISPLAY}</span>.
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-3 border-t border-[#141416]/10 pt-5 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-[#5C5952]">Package</span>
                  <span className="font-medium text-[#141416] text-right">
                    GP-9 Valued Combo × {confirmedOrder.customer.quantity}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#5C5952]">Recipient</span>
                  <span className="font-medium text-[#141416] text-right">
                    {confirmedOrder.customer.fullName}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#5C5952]">Delivery Area</span>
                  <span className="font-medium text-[#141416] text-right">
                    {confirmedOrder.zoneLabel}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#5C5952]">Address</span>
                  <span className="font-medium text-[#141416] text-right max-w-xs">
                    {confirmedOrder.customer.address}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#5C5952]">Delivery Fee</span>
                  <span className="font-semibold text-[#141416] tabular-nums">
                    {confirmedOrder.deliveryFee === 0
                      ? 'FREE (₦0)'
                      : formatNaira(confirmedOrder.deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between gap-4 border-t border-[#141416]/10 pt-3 text-base">
                  <span className="font-semibold text-[#141416]">Total Due</span>
                  <span className="font-bold text-[#141416] tabular-nums">
                    {formatNaira(confirmedOrder.total)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3">
              <a
                href={buildWhatsAppOrderUrl(confirmedOrder)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackWhatsAppLead({
                    source: 'checkout_confirmed',
                    orderCode: confirmedOrder.orderCode,
                    value: confirmedOrder.total,
                  })
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#14532D] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#166534] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Send Order on WhatsApp ({SALES_WHATSAPP_DISPLAY})</span>
              </a>

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#141416]/20 bg-white px-4 py-3 text-sm font-semibold text-[#141416] transition-colors hover:bg-[#EDEAE2] cursor-pointer"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="h-4 w-4 text-[#8A6721]" aria-hidden="true" />
                      <span>Order Summary Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Copy Order Summary</span>
                    </>
                  )}
                </button>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleResetAndNewOrder}
                    className="flex-1 rounded-lg border border-[#141416]/20 bg-white px-4 py-3 text-sm font-medium text-[#141416] hover:bg-[#EDEAE2] cursor-pointer sm:flex-none"
                  >
                    New Order
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 rounded-lg bg-[#141416] px-6 py-3 text-sm font-semibold text-[#F7F5F0] hover:bg-[#27272B] cursor-pointer sm:flex-none"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Order Form */
          <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-7">
            {/* Selected Package & Quantity Card */}
            <div className="rounded-xl border border-[#141416]/12 bg-white p-4 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                  <img
                    src="/assets/aistudio/PHOTO-2026-12-05-13-08-01_fa58b0d1.jpg"
                    alt="HainoTeko GP-9 Valued Combo Box"
                    referrerPolicy="no-referrer"
                    className="h-16 w-20 rounded-lg border border-[#141416]/10 object-cover shrink-0"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#141416]">
                      GP-9 Valued Combo (5-Piece Box)
                    </p>
                    <p className="mt-0.5 text-xs text-[#5C5952]">
                      2 Smartwatches + Straps · Pen · Wallet · Belt
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-sm font-bold text-[#141416] tabular-nums">
                        {formatNaira(pricing.unitOfferPrice)}
                      </span>
                      <span className="text-xs text-[#7D786E] line-through tabular-nums">
                        {formatNaira(pricing.unitRegularPrice)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quantity Stepper */}
                <div className="flex items-center gap-2 self-start sm:self-center">
                  <span className="text-xs font-medium text-[#5C5952] mr-1">Qty:</span>
                  <button
                    type="button"
                    onClick={() => updateField('quantity', Math.max(1, form.quantity - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#141416]/15 bg-[#FAF9F6] text-[#141416] hover:bg-[#EDEAE2] cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span
                    data-testid="checkout-quantity"
                    className="w-8 text-center text-sm font-semibold text-[#141416] tabular-nums"
                  >
                    {form.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateField('quantity', Math.min(10, form.quantity + 1))}
                    aria-label="Increase quantity"
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#141416]/15 bg-[#FAF9F6] text-[#141416] hover:bg-[#EDEAE2] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Delivery Zone */}
            <fieldset className="mt-5">
              <legend className="text-sm font-semibold text-[#141416]">
                Select Delivery Area
              </legend>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {deliveryZones.map((zone) => {
                  const isSelected = form.deliveryZone === zone.id;
                  return (
                    <label
                      key={zone.id}
                      className={`flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 transition-colors ${
                        isSelected
                          ? 'border-[#8A6721] bg-white ring-1 ring-[#8A6721]'
                          : 'border-[#141416]/12 bg-white hover:border-[#141416]/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#141416]">{zone.label}</span>
                        <input
                          type="radio"
                          name="deliveryZone"
                          value={zone.id}
                          checked={isSelected}
                          onChange={() => updateField('deliveryZone', zone.id as DeliveryZoneId)}
                          className="accent-[#8A6721]"
                        />
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#5C5952]">{zone.areas}</p>
                      <p className="mt-2 text-xs font-bold text-[#8A6721] tabular-nums">
                        {zone.fee === 0 ? 'FREE (₦0)' : formatNaira(zone.fee)}
                      </p>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Customer Details */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="checkout-fullname" className="block text-sm font-medium text-[#141416]">
                  Full Name
                </label>
                <input
                  id="checkout-fullname"
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  placeholder="e.g. Tunde Adeyemi"
                  aria-invalid={Boolean(errors.fullName)}
                  className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#141416] placeholder:text-[#8E897F] focus:outline-2 focus:outline-[#8A6721] ${
                    errors.fullName ? 'border-red-600' : 'border-[#141416]/20'
                  }`}
                />
                {errors.fullName && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="checkout-phone" className="block text-sm font-medium text-[#141416]">
                  Phone / WhatsApp Number
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="e.g. 0803 123 4567"
                  aria-invalid={Boolean(errors.phone)}
                  className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#141416] placeholder:text-[#8E897F] focus:outline-2 focus:outline-[#8A6721] ${
                    errors.phone ? 'border-red-600' : 'border-[#141416]/20'
                  }`}
                />
                {errors.phone && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                    {errors.phone}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="checkout-address" className="block text-sm font-medium text-[#141416]">
                Full Delivery Address &amp; Closest Landmark
              </label>
              <input
                id="checkout-address"
                type="text"
                required
                value={form.address}
                onChange={(e) => updateField('address', e.target.value)}
                placeholder="e.g. 14 Admiralty Way, Lekki Phase 1 (Near Zenith Bank)"
                aria-invalid={Boolean(errors.address)}
                className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#141416] placeholder:text-[#8E897F] focus:outline-2 focus:outline-[#8A6721] ${
                  errors.address ? 'border-red-600' : 'border-[#141416]/20'
                }`}
              />
              {errors.address && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                  {errors.address}
                </p>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="checkout-payment"
                  className="block text-sm font-medium text-[#141416]"
                >
                  Payment Preference
                </label>
                <select
                  id="checkout-payment"
                  value={form.paymentMethod}
                  onChange={(e) =>
                    updateField(
                      'paymentMethod',
                      e.target.value as CheckoutFormInput['paymentMethod'],
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#141416]/20 bg-white px-3.5 py-2.5 text-sm text-[#141416] focus:outline-2 focus:outline-[#8A6721]"
                >
                  <option value="cash-on-delivery">Pay on Delivery (Cash / Transfer)</option>
                  <option value="bank-transfer">Pre-Dispatch Bank Transfer</option>
                </select>
              </div>

              <div>
                <label htmlFor="checkout-note" className="block text-sm font-medium text-[#141416]">
                  Delivery Note (Optional)
                </label>
                <input
                  id="checkout-note"
                  type="text"
                  value={form.note}
                  onChange={(e) => updateField('note', e.target.value)}
                  placeholder="Preferred time or gate instruction"
                  className="mt-1.5 w-full rounded-lg border border-[#141416]/20 bg-white px-3.5 py-2.5 text-sm text-[#141416] placeholder:text-[#8E897F] focus:outline-2 focus:outline-[#8A6721]"
                />
              </div>
            </div>

            {/* Order Totals Bar */}
            <div className="mt-6 rounded-xl border border-[#141416]/12 bg-white p-4">
              <div className="flex items-center justify-between text-xs text-[#5C5952]">
                <span>
                  Subtotal ({pricing.quantity} × {formatNaira(pricing.unitOfferPrice)})
                </span>
                <span className="tabular-nums">{formatNaira(pricing.subtotal)}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs text-[#8A6721]">
                <span>Your Discount Savings</span>
                <span className="font-medium tabular-nums">-{formatNaira(pricing.savings)}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs text-[#5C5952]">
                <span>Delivery ({selectedZone.label})</span>
                <span className="font-semibold text-[#141416] tabular-nums">
                  {pricing.isFreeDelivery ? 'FREE (₦0)' : formatNaira(pricing.deliveryFee)}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#141416]/10 pt-3">
                <span className="text-sm font-semibold text-[#141416]">Total Payable</span>
                <span
                  data-testid="checkout-total"
                  className="font-display text-2xl font-bold text-[#141416] tabular-nums"
                >
                  {formatNaira(pricing.total)}
                </span>
              </div>
            </div>

            {submitError && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700"
              >
                <p>{submitError}</p>
                {fallbackWhatsAppUrl && (
                  <a
                    href={fallbackWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackWhatsAppLead({
                        source: 'checkout_fallback',
                        value: pricing.total,
                      })
                    }
                    className="mt-2.5 inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Send Order on WhatsApp ({SALES_WHATSAPP_DISPLAY})</span>
                  </a>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-5 w-full rounded-lg bg-[#141416] px-6 py-4 text-sm font-semibold text-[#F7F5F0] transition-colors hover:bg-[#27272B] disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A6721]"
            >
              {isSubmitting
                ? 'Saving Order...'
                : `Confirm Order — ${formatNaira(pricing.total)}`}
            </button>
            <p className="mt-2.5 text-center text-xs text-[#5C5952]">
              After submitting, our sales manager will confirm your order and you can connect
              directly on WhatsApp ({SALES_WHATSAPP_DISPLAY}).
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
