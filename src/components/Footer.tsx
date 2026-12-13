import {
  DEFAULT_STORE_PRICING,
  SALES_WHATSAPP_DISPLAY,
  buildWhatsAppDirectUrl,
  formatNaira,
  type StoreGp9Pricing,
} from '../utils/orderPricing';
import { trackWhatsAppLead } from '../utils/analytics';

interface FooterProps {
  onOrderClick: () => void;
  onShopMoreClick: () => void;
  storePricing?: StoreGp9Pricing;
}

export function Footer({
  onOrderClick,
  onShopMoreClick,
  storePricing = DEFAULT_STORE_PRICING,
}: FooterProps) {
  const offerFormatted = formatNaira(storePricing.offerPriceNgn);
  const regularFormatted = formatNaira(storePricing.regularPriceNgn);

  return (
    <>
      <footer className="border-t border-[#141416]/12 bg-[#F7F5F0] pb-20 md:pb-10 pt-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-display text-lg font-semibold text-[#141416]">HainoTeko GP-9</p>
            <p className="mt-1 text-xs text-[#5C5952]">
              Smart Watch GP-9 Valued Combo ·{' '}
              {storePricing.lagosIslandFee === 0
                ? 'Free Delivery'
                : `${formatNaira(storePricing.lagosIslandFee)} Delivery`}{' '}
              around Lagos Island (VI, Ikoyi, Lekki, Oniru &amp; Ajah)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#4E4C46]">
            <a href="#package" className="hover:text-[#141416] transition-colors">
              Package Contents
            </a>
            <a href="#watches" className="hover:text-[#141416] transition-colors">
              2 Smartwatches
            </a>
            <a href="#features" className="hover:text-[#141416] transition-colors">
              16 Smart Tools
            </a>
            <a
              href="/shop"
              onClick={(e) => {
                e.preventDefault();
                onShopMoreClick();
              }}
              className="hover:text-[#141416] transition-colors"
            >
              Shop More Watches
            </a>
            <a
              href={buildWhatsAppDirectUrl(undefined, storePricing.offerPriceNgn)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackWhatsAppLead({ source: 'footer' })}
              className="hover:text-[#141416] transition-colors"
            >
              WhatsApp: {SALES_WHATSAPP_DISPLAY}
            </a>
            <button
              type="button"
              onClick={onOrderClick}
              className="font-semibold text-[#8A6721] hover:text-[#141416] transition-colors cursor-pointer tabular-nums"
            >
              Order Combo — {offerFormatted}
            </button>
          </div>
        </div>
      </footer>

      {/* Slim Mobile Bottom Sticky Bar (< 15% aggregate mobile viewport height) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#141416]/15 bg-[#121215] px-4 py-2.5 text-[#F7F5F0] md:hidden">
        <div className="mx-auto flex max-w-md items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#F7F5F0] tabular-nums">
              {offerFormatted}{' '}
              <span className="font-normal text-[#9D988E] line-through ml-1">
                {regularFormatted}
              </span>
            </p>
            <p className="truncate text-[11px] text-[#D4AC56]">
              {storePricing.lagosIslandFee === 0
                ? 'Free Lagos Island Delivery'
                : `${formatNaira(storePricing.lagosIslandFee)} Lagos Island Delivery`}
            </p>
          </div>

          <button
            type="button"
            onClick={onOrderClick}
            className="rounded-lg bg-[#D4AC56] px-4 py-2.5 text-xs font-semibold text-[#121215] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Order Now
          </button>
        </div>
      </div>
    </>
  );
}
