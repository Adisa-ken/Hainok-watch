import { useRef, useState } from 'react';
import { ArrowRight, Play, ShieldCheck, Truck, Watch } from 'lucide-react';
import { PRODUCT_MEDIA, type MediaAsset } from '../data/gp9Catalog';
import { WRIST_WATCHES_CATALOG } from '../data/watchesCatalog';
import {
  DEFAULT_STORE_PRICING,
  formatNaira,
  type StoreGp9Pricing,
} from '../utils/orderPricing';

interface HeroShowcaseProps {
  onOrderClick: () => void;
  onShopMoreClick: () => void;
  storePricing?: StoreGp9Pricing;
  customWatchesCount?: number;
}

export function HeroShowcase({
  onOrderClick,
  onShopMoreClick,
  storePricing = DEFAULT_STORE_PRICING,
  customWatchesCount = 0,
}: HeroShowcaseProps) {
  const offerFormatted = formatNaira(storePricing.offerPriceNgn);
  const regularFormatted = formatNaira(storePricing.regularPriceNgn);
  const savingsFormatted = formatNaira(
    Math.max(0, storePricing.regularPriceNgn - storePricing.offerPriceNgn),
  );
  const [selectedMedia, setSelectedMedia] = useState<MediaAsset>(PRODUCT_MEDIA[0]);
  const [failedAssets, setFailedAssets] = useState<Record<string, boolean>>({});
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const handleWatchUnboxing = () => {
    const unboxingVideo = PRODUCT_MEDIA.find((item) => item.id === 'video-unboxing');
    if (unboxingVideo) {
      setSelectedMedia(unboxingVideo);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.play().catch(() => {
            // Autoplay fallback handled by native video controls
          });
        }
      });
    }
  };

  const markAssetFailed = (id: string) => {
    setFailedAssets((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <section id="top" className="bg-[#121215] text-[#F7F5F0]">
      <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-12">
          {/* Left Column: Value Proposition & Primary Offer */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-xs font-medium tracking-wider text-[#D4AC56] uppercase">
                HainoTeko Germany · Smart Watch GP-9 Valued Combo
              </p>

              <h1 className="mt-3 font-display text-3xl leading-[1.12] font-semibold tracking-tight text-[#F7F5F0] text-balance sm:text-5xl">
                Two Upgraded Smartwatches. Five Luxury Essentials.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#D6D2C9]">
                Unbox both the Series square smartwatch and the Round stainless-steel smartwatch—each
                paired with its own dedicated strap—plus an executive pen, pebbled leather wallet,
                and gold-buckle designer belt in one presentation box.
              </p>

              <div className="mt-7 border-y border-white/12 py-5">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span className="font-display text-4xl font-bold text-[#F7F5F0] tabular-nums sm:text-5xl">
                    {offerFormatted}
                  </span>
                  <span className="text-lg text-[#9D988E] line-through tabular-nums">
                    {regularFormatted}
                  </span>
                  <span className="text-sm font-medium text-[#D4AC56]">
                    Save {savingsFormatted} today
                  </span>
                </div>
                <p className="mt-2 text-sm text-[#D6D2C9]">
                  {storePricing.lagosIslandFee === 0
                    ? 'Free delivery'
                    : `${formatNaira(storePricing.lagosIslandFee)} delivery`}{' '}
                  around Lagos Island (VI, Ikoyi, Lekki, Oniru &amp; Ajah) · Pay on delivery
                  available
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onOrderClick}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4AC56] px-6 py-3.5 text-sm font-semibold text-[#121215] transition-colors hover:bg-[#E0BC6C] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F5F0]"
              >
                <span>Order GP-9 Combo — {offerFormatted}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleWatchUnboxing}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-5 py-3.5 text-sm font-medium text-[#F7F5F0] transition-colors hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AC56]"
              >
                <Play className="h-4 w-4 text-[#D4AC56]" aria-hidden="true" />
                <span>Watch Unboxing Video</span>
              </button>
            </div>

            <div className="mt-4">
              <a
                href="/shop"
                onClick={(e) => {
                  e.preventDefault();
                  onShopMoreClick();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AC56] hover:text-[#F7F5F0] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AC56]"
              >
                <span>
                  Or browse {WRIST_WATCHES_CATALOG.length + customWatchesCount} wristwatches &amp;
                  smart combos (Rolex, Omega, AP, Ultra Combos &amp; more)
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right Column: Real Product Gallery (Photos + Videos) */}
          <div className="flex flex-col gap-3 lg:col-span-6">
            <div className="relative overflow-hidden rounded-xl border border-white/12 bg-[#1B1B20] aspect-[4/3] lg:flex-1 lg:min-h-[380px]">
              {selectedMedia.type === 'image' ? (
                failedAssets[selectedMedia.id] ? (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-[#1B1B20] p-6 text-center">
                    <Watch className="h-10 w-10 text-[#D4AC56]" aria-hidden="true" />
                    <p className="mt-3 text-sm font-medium text-[#F7F5F0]">{selectedMedia.label}</p>
                    <p className="mt-1 text-xs text-[#9D988E]">{selectedMedia.caption}</p>
                  </div>
                ) : (
                  <img
                    src={selectedMedia.src}
                    alt={selectedMedia.caption}
                    referrerPolicy="no-referrer"
                    onError={() => markAssetFailed(selectedMedia.id)}
                    className="h-full w-full object-cover"
                  />
                )
              ) : (
                <video
                  ref={videoRef}
                  key={selectedMedia.src}
                  src={selectedMedia.src}
                  poster={selectedMedia.poster}
                  controls
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover bg-black"
                >
                  Your browser does not support video playback.
                </video>
              )}
            </div>

            <div className="flex items-center justify-between gap-4 px-1">
              <p className="text-xs text-[#B8B3A8] leading-snug">{selectedMedia.caption}</p>
            </div>

            <div className="grid grid-cols-4 gap-2.5" role="tablist" aria-label="Product media views">
              {PRODUCT_MEDIA.map((media) => {
                const isActive = media.id === selectedMedia.id;
                return (
                  <button
                    key={media.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedMedia(media)}
                    className={`group relative overflow-hidden rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AC56] ${
                      isActive
                        ? 'border-[#D4AC56] bg-[#1F1F26]'
                        : 'border-white/12 bg-[#18181D] hover:border-white/30'
                    }`}
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#121215]">
                      {media.type === 'image' ? (
                        <img
                          src={media.src}
                          alt={media.label}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover opacity-90 group-hover:opacity-100"
                        />
                      ) : (
                        <div className="relative h-full w-full">
                          <img
                            src={media.poster}
                            alt={media.label}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover opacity-75 group-hover:opacity-95"
                          />
                          <span className="absolute inset-0 flex items-center justify-center bg-black/35">
                            <Play className="h-4 w-4 text-[#F7F5F0]" aria-hidden="true" />
                          </span>
                        </div>
                      )}
                    </div>
                    <span className="block truncate px-2 py-1.5 text-[11px] font-medium text-[#E8E4DB]">
                      {media.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Summary Strip Below Hero Split */}
        <div className="mt-10 grid grid-cols-1 gap-4 border-t border-white/12 pt-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-3">
            <Watch className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AC56]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#F7F5F0]">2 Upgraded Smartwatches</p>
              <p className="mt-0.5 text-xs text-[#B8B3A8]">
                Series &amp; Round models with 1 dedicated strap each
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AC56]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#F7F5F0]">5-Piece Luxury Box</p>
              <p className="mt-0.5 text-xs text-[#B8B3A8]">
                Includes executive pen, leather wallet &amp; designer belt
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Truck className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AC56]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#F7F5F0]">
                {storePricing.lagosIslandFee === 0
                  ? 'Free Lagos Island Delivery'
                  : 'Lagos Island Express Delivery'}
              </p>
              <p className="mt-0.5 text-xs text-[#B8B3A8]">
                {formatNaira(storePricing.lagosIslandFee)} shipping across VI, Ikoyi, Lekki, Oniru
                &amp; Ajah
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <ArrowRight className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AC56]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#F7F5F0] tabular-nums">
                {offerFormatted} Offer Price
              </p>
              <p className="mt-0.5 text-xs text-[#B8B3A8] tabular-nums">
                Down from {regularFormatted} retail value — save {savingsFormatted}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
