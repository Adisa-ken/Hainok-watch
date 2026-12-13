import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Watch,
} from 'lucide-react';
import { CUSTOMER_REVIEWS } from '../data/gp9Catalog';
import { WATCH_COLLECTIONS, WRIST_WATCHES_CATALOG } from '../data/watchesCatalog';
import {
  DEFAULT_STORE_PRICING,
  SALES_WHATSAPP_DISPLAY,
  buildWhatsAppDirectUrl,
  formatNaira,
  type StoreGp9Pricing,
} from '../utils/orderPricing';
import { trackWhatsAppLead } from '../utils/analytics';
import {
  buildCustomWatchWhatsAppUrl,
  type CustomWatchRecord,
} from '../utils/customWatchCore';

interface OfferAndProofProps {
  onOrderClick: () => void;
  onShopMoreClick: () => void;
  customWatches?: CustomWatchRecord[];
  storePricing?: StoreGp9Pricing;
}

function CustomWatchImage({ watch }: { watch: CustomWatchRecord }) {
  const [failed, setFailed] = useState(false);

  if (failed || !watch.image) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#18181D] p-4 text-center text-[#D6D2C9]">
        <Watch className="h-7 w-7 text-[#D4AC56]" aria-hidden="true" />
        <p className="mt-2 text-xs font-semibold text-[#F7F5F0]">{watch.brandLabel}</p>
        <p className="mt-0.5 text-[11px] text-[#B8B3A8]">{watch.modelCode}</p>
      </div>
    );
  }

  return (
    <img
      src={watch.image}
      alt={`${watch.name} — ${watch.colorway}`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
    />
  );
}

export function OfferAndProof({
  onOrderClick,
  onShopMoreClick,
  customWatches = [],
  storePricing = DEFAULT_STORE_PRICING,
}: OfferAndProofProps) {
  const offerFormatted = formatNaira(storePricing.offerPriceNgn);
  const regularFormatted = formatNaira(storePricing.regularPriceNgn);
  return (
    <section id="delivery" className="bg-[#F7F5F0] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Verified Buyer Proof */}
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#8A6721] uppercase">
            Lagos Buyer Reviews
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#141416] text-balance sm:text-4xl">
            Trusted Across Lagos Island
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {CUSTOMER_REVIEWS.map((review) => (
              <article
                key={review.id}
                className="flex flex-col justify-between rounded-xl border border-[#141416]/12 bg-white p-6"
              >
                <p className="text-sm leading-relaxed text-[#2C2B28]">&ldquo;{review.quote}&rdquo;</p>
                <div className="mt-6 border-t border-[#141416]/10 pt-4">
                  <p className="text-sm font-semibold text-[#141416]">{review.name}</p>
                  <p className="mt-0.5 text-xs text-[#5C5952]">
                    {review.location} · {review.purchaseNote}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* High-Contrast Conversion Offer Box */}
        <div className="mt-12 rounded-2xl bg-[#121215] p-8 text-[#F7F5F0] sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold tracking-wider text-[#D4AC56] uppercase">
                Limited Batch Offer ·{' '}
                {storePricing.lagosIslandFee === 0
                  ? 'Free Lagos Island Shipping'
                  : `${formatNaira(storePricing.lagosIslandFee)} Lagos Island Shipping`}
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#F7F5F0] text-balance sm:text-4xl">
                Claim the {regularFormatted} GP-9 Combo for {offerFormatted} Today
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#D6D2C9]">
                Inspect your package upon arrival before settling payment on Lagos Island. Every box
                is factory-sealed with both smartwatches, both dedicated straps, pen, wallet, belt,
                and dual chargers.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-start gap-2.5 text-sm text-[#E8E4DB]">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AC56]" aria-hidden="true" />
                  <span>
                    {storePricing.lagosIslandFee === 0
                      ? 'Free rider delivery'
                      : `${formatNaira(storePricing.lagosIslandFee)} rider delivery`}{' '}
                    in VI, Ikoyi, Lekki, Oniru &amp; Ajah
                  </span>
                </div>
                <div className="flex items-start gap-2.5 text-sm text-[#E8E4DB]">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AC56]"
                    aria-hidden="true"
                  />
                  <span>Cash on delivery or instant transfer on arrival</span>
                </div>
                <div className="flex items-start gap-2.5 text-sm text-[#E8E4DB]">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AC56]"
                    aria-hidden="true"
                  />
                  <span>Series &amp; Round watches + 1 dedicated strap each</span>
                </div>
                <div className="flex items-start gap-2.5 text-sm text-[#E8E4DB]">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AC56]"
                    aria-hidden="true"
                  />
                  <span>Includes executive pen, wallet &amp; designer belt</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/12 bg-[#1A1A1F] p-6 lg:col-span-5">
              <div className="flex items-baseline justify-between border-b border-white/10 pb-4">
                <span className="text-sm text-[#B8B3A8]">Regular Package Value</span>
                <span className="text-base text-[#9D988E] line-through tabular-nums">
                  {regularFormatted}
                </span>
              </div>

              <div className="flex items-baseline justify-between border-b border-white/10 py-4">
                <span className="text-sm font-medium text-[#F7F5F0]">Today&apos;s Offer Price</span>
                <span className="font-display text-3xl font-bold text-[#D4AC56] tabular-nums">
                  {offerFormatted}
                </span>
              </div>

              <div className="flex items-baseline justify-between py-4 text-sm">
                <span className="text-[#D6D2C9]">Lagos Island Delivery</span>
                <span className="font-semibold text-[#F7F5F0] tabular-nums">
                  {storePricing.lagosIslandFee === 0
                    ? 'FREE (₦0)'
                    : formatNaira(storePricing.lagosIslandFee)}
                </span>
              </div>

              <button
                type="button"
                onClick={onOrderClick}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AC56] px-6 py-4 text-sm font-semibold text-[#121215] transition-colors hover:bg-[#E0BC6C] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F5F0] tabular-nums"
              >
                <span>Open Order Form — {offerFormatted}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <a
                href={buildWhatsAppDirectUrl(undefined, storePricing.offerPriceNgn)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackWhatsAppLead({ source: 'offer_box', value: storePricing.offerPriceNgn })
                }
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 py-3 text-xs font-medium text-[#E8E4DB] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AC56]"
              >
                <MessageCircle className="h-4 w-4 text-[#D4AC56] shrink-0" aria-hidden="true" />
                <span>Chat Directly on WhatsApp ({SALES_WHATSAPP_DISPLAY})</span>
              </a>
            </div>
          </div>
        </div>

        {/* Shop More Luxury Wristwatches Showcase Banner */}
        <div className="mt-10 rounded-2xl border border-[#141416]/12 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <p className="text-xs font-semibold tracking-wider text-[#8A6721] uppercase">
                More From Our Watch Vault
              </p>
              <h3 className="mt-1.5 font-display text-2xl font-semibold text-[#141416] sm:text-3xl">
                Shop More Luxury Wristwatches
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4E4C46]">
                Explore {WRIST_WATCHES_CATALOG.length + customWatches.length} wristwatches &amp;
                smart combos across Ultra Smart Watch Combos, Rolex 904L, Omega Constellation,
                Audemars Piguet Frosted, Franck Muller Yachting, Reward VIP, Poedagar Sport, Scottie
                Ladies Boutique, Naviforce, G-Shock, Hublot, Bestwin, Iced Crown, and Curren—with
                direct asking prices on WhatsApp.
              </p>
            </div>

            <a
              href="/shop"
              onClick={(e) => {
                e.preventDefault();
                onShopMoreClick();
              }}
              className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-[#141416] px-6 py-3.5 text-sm font-semibold text-[#F7F5F0] transition-colors hover:bg-[#27272B] whitespace-nowrap shrink-0 lg:self-center"
            >
              <span>Shop More Watches</span>
              <ArrowRight className="h-4 w-4 text-[#D4AC56]" aria-hidden="true" />
            </a>
          </div>

          {customWatches.length > 0 && (
            <div className="mt-8 border-t border-[#141416]/10 pt-6">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-[#8A6721] uppercase">
                    Latest Store Additions
                  </p>
                  <h4 className="mt-1 font-display text-xl font-semibold text-[#141416]">
                    Newly Added Wristwatches
                  </h4>
                </div>
                <span className="text-xs text-[#5C5952] tabular-nums">
                  {customWatches.length} {customWatches.length === 1 ? 'model' : 'models'}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {customWatches.map((watch) => (
                  <article
                    key={watch.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#141416]/12 bg-[#FAF9F6] transition-colors hover:border-[#8A6721]"
                  >
                    <div>
                      <div className="aspect-[4/5] w-full overflow-hidden bg-[#141416]/5">
                        <CustomWatchImage watch={watch} />
                      </div>
                      <div className="p-4 pb-0">
                        <p className="text-[11px] font-semibold tracking-wider text-[#8A6721] uppercase">
                          {watch.brandLabel} · {watch.modelCode}
                          {!watch.inStock ? ' · Reserved' : ''}
                        </p>
                        <h5 className="mt-1 font-display text-lg font-semibold leading-snug text-[#141416]">
                          {watch.name}
                        </h5>
                        <p className="mt-1 text-xs leading-relaxed text-[#4E4C46]">
                          {watch.colorway} · {watch.strapType}
                        </p>
                        <ul className="mt-2.5 space-y-1 border-t border-[#141416]/10 pt-2.5 text-xs text-[#5C5952]">
                          {watch.highlights.slice(0, 2).map((item) => (
                            <li key={item}>· {item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="p-4 pt-3">
                      <div className="mb-2.5 flex items-baseline justify-between">
                        <span className="text-[11px] font-medium tracking-wide text-[#6B675E] uppercase">
                          Price
                        </span>
                        <span className="text-xs font-semibold text-[#141416] tabular-nums">
                          {watch.priceLabel || 'Inquire on WhatsApp'}
                        </span>
                      </div>

                      <a
                        href={buildCustomWatchWhatsAppUrl(watch)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackWhatsAppLead({
                            source: 'landing_added_watch',
                            watch: {
                              id: watch.id,
                              modelCode: watch.modelCode,
                              collectionLabel: watch.brandLabel,
                              name: watch.name,
                              colorway: watch.colorway,
                            },
                          })
                        }
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
                      >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Ask Price on WhatsApp</span>
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {WATCH_COLLECTIONS.map((col) => (
              <a
                key={col.id}
                href="/shop"
                onClick={(e) => {
                  e.preventDefault();
                  onShopMoreClick();
                }}
                className="group flex items-center gap-3.5 rounded-xl border border-[#141416]/12 bg-[#FAF9F6] p-3 transition-colors hover:border-[#8A6721]"
              >
                <div className="h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-[#141416]/5">
                  <img
                    src={col.coverImage}
                    alt={col.label}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-snug text-[#141416]">{col.label}</p>
                  <p className="mt-0.5 text-xs leading-snug text-[#5C5952]">{col.tagline}</p>
                  <p className="mt-1 text-[11px] font-medium text-[#8A6721]">
                    Ask Price on WhatsApp →
                  </p>
                </div>
              </a>
            ))}

            <a
              href="/shop"
              onClick={(e) => {
                e.preventDefault();
                onShopMoreClick();
              }}
              className="group flex flex-col justify-between gap-3 rounded-xl border border-dashed border-[#8A6721]/45 bg-[#FAF9F6] p-4 transition-colors hover:border-[#8A6721] sm:col-span-2 sm:flex-row sm:items-center lg:col-span-1 lg:flex-col lg:items-start"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-wider text-[#8A6721] uppercase">
                  New Arrivals Weekly
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#141416]">
                  View All {WRIST_WATCHES_CATALOG.length + customWatches.length} Wristwatches &amp;
                  Custom Sourcing
                </p>
                <p className="mt-0.5 text-xs text-[#5C5952]">
                  Filter by brand, inspect close-up views, and get instant asking prices on WhatsApp.
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#141416] px-4 py-2.5 text-xs font-semibold text-[#F7F5F0] transition-colors group-hover:bg-[#27272B]">
                <span>Explore Vault</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#D4AC56]" aria-hidden="true" />
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
