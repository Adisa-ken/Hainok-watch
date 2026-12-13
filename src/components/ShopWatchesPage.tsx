import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Expand,
  MessageCircle,
  Play,
  Search,
  Sparkles,
  Watch,
  X,
} from 'lucide-react';
import {
  WATCH_COLLECTIONS,
  WRIST_WATCHES_CATALOG,
  buildWatchInquiryWhatsAppUrl,
  filterWatches,
  type WatchBrandId,
  type WristWatchItem,
} from '../data/watchesCatalog';
import {
  buildCustomWatchWhatsAppUrl,
  type CustomWatchRecord,
} from '../utils/customWatchCore';
import {
  DEFAULT_STORE_PRICING,
  SALES_WHATSAPP_DISPLAY,
  SALES_WHATSAPP_NUMBER,
  buildWhatsAppDirectUrl,
  formatNaira,
  type StoreGp9Pricing,
} from '../utils/orderPricing';
import type { CatalogWatchPriceRecord } from '../utils/productPricingCore';
import {
  trackCollectionFilter,
  trackWatchQuickView,
  trackWhatsAppLead,
} from '../utils/analytics';

interface ShopWatchesPageProps {
  onBackToSales: () => void;
  onOrderGp9Click: () => void;
  customWatches?: CustomWatchRecord[];
  storePricing?: StoreGp9Pricing;
  catalogWatchPrices?: Record<string, CatalogWatchPriceRecord>;
}

function CustomWatchThumb({ watch }: { watch: CustomWatchRecord }) {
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
      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
    />
  );
}

type QuickViewWatchItem = WristWatchItem & {
  priceLabel?: string;
  priceNgn?: number;
  regularPriceNgn?: number;
};

function buildPricedWatchInquiryUrl(watch: QuickViewWatchItem): string {
  const effectivePrice =
    watch.priceNgn && watch.priceNgn > 0
      ? formatNaira(watch.priceNgn)
      : watch.priceLabel?.trim() || '';

  if (!effectivePrice) {
    return buildWatchInquiryWhatsAppUrl(watch);
  }

  const message = [
    `Hello Sales Manager, I would like to order / inquire about this wristwatch:`,
    `Watch: ${watch.name}`,
    `Collection: ${watch.collectionLabel}`,
    `Finish: ${watch.colorway}`,
    `Model Ref: ${watch.modelCode}`,
    `Listed Price: ${effectivePrice}`,
    `Please confirm availability and delivery details.`,
  ].join('\n');

  return `https://wa.me/${SALES_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function ShopWatchesPage({
  onBackToSales,
  onOrderGp9Click,
  customWatches = [],
  storePricing = DEFAULT_STORE_PRICING,
  catalogWatchPrices = {},
}: ShopWatchesPageProps) {
  const [brandFilter, setBrandFilter] = useState<'all' | WatchBrandId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWatch, setSelectedWatch] = useState<QuickViewWatchItem | null>(null);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);

  const collectionCounts = useMemo(() => {
    const counts = WATCH_COLLECTIONS.reduce(
      (acc, col) => {
        acc[col.id] = 0;
        return acc;
      },
      {} as Record<WatchBrandId, number>,
    );
    for (const watch of WRIST_WATCHES_CATALOG) {
      counts[watch.brandId] += 1;
    }
    return counts;
  }, []);

  const visibleWatches = useMemo(
    () => filterWatches(WRIST_WATCHES_CATALOG, brandFilter, searchQuery),
    [brandFilter, searchQuery],
  );

  useEffect(() => {
    if (!selectedWatch) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedWatch(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedWatch]);

  const handleBrandFilterChange = (nextBrand: 'all' | WatchBrandId) => {
    setBrandFilter(nextBrand);
    const matchedCollection = WATCH_COLLECTIONS.find((col) => col.id === nextBrand);
    trackCollectionFilter(
      nextBrand,
      matchedCollection ? matchedCollection.label : 'All Watches',
    );
  };

  const openQuickView = (watch: QuickViewWatchItem) => {
    setSelectedWatch(watch);
    setActiveMediaIndex(0);
    trackWatchQuickView(watch);
  };

  const selectCollection = (brandId: WatchBrandId) => {
    handleBrandFilterChange(brandId);
    const el = document.getElementById('catalog-grid');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const modalMedia = useMemo(() => {
    if (!selectedWatch) return [];
    const photos =
      selectedWatch.gallery && selectedWatch.gallery.length > 0
        ? selectedWatch.gallery
        : [selectedWatch.image];
    const items: Array<{ type: 'image' | 'video'; src: string; poster?: string; label: string }> =
      photos.map((src, index) => ({
        type: 'image',
        src,
        label: `${selectedWatch.name} angle ${index + 1}`,
      }));
    if (selectedWatch.video) {
      items.push({
        type: 'video',
        src: selectedWatch.video,
        poster: selectedWatch.image,
        label: `${selectedWatch.name} unboxing video`,
      });
    }
    return items;
  }, [selectedWatch]);

  const activeMedia = modalMedia[activeMediaIndex] ?? modalMedia[0];

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#141416]">
      {/* Strict 3-Zone Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#121215]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onBackToSales}
            className="inline-flex items-center gap-2 font-display text-base sm:text-lg font-semibold tracking-tight text-[#F7F5F0] hover:text-[#D4AC56] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 text-[#D4AC56]" aria-hidden="true" />
            <span>HainoTeko GP-9</span>
          </button>

          <nav
            aria-label="Watch Catalog Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#D6D2C9]"
          >
            <a
              href="#collections"
              className="hover:text-[#F7F5F0] transition-colors whitespace-nowrap shrink-0"
            >
              Collections
            </a>
            <a
              href="#catalog-grid"
              className="hover:text-[#F7F5F0] transition-colors whitespace-nowrap shrink-0"
            >
              All Watches ({WRIST_WATCHES_CATALOG.length + customWatches.length})
            </a>
            <button
              type="button"
              onClick={onBackToSales}
              className="hover:text-[#F7F5F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              GP-9 Combo Page
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOrderGp9Click}
              className="rounded-lg bg-[#D4AC56] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#121215] transition-colors hover:bg-[#E0BC6C] whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
            >
              Order GP-9 {formatNaira(storePricing.offerPriceNgn)}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Editorial Catalog Hero */}
        <section className="bg-[#121215] text-[#F7F5F0] py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <p className="text-xs font-medium tracking-wider text-[#D4AC56] uppercase">
                  Tichora Store · Luxury Wristwatch Catalog
                </p>
                <h1 className="mt-3 font-display text-3xl leading-[1.12] font-semibold tracking-tight text-[#F7F5F0] text-balance sm:text-5xl">
                  Signature Wristwatches. Instant WhatsApp Pricing.
                </h1>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#D6D2C9]">
                  Explore our curated wristwatches &amp; gift sets—Ultra Smart Watch Combos, Rolex
                  904L iced rainbow &amp; baguette editions, Omega Constellation, Audemars Piguet
                  Frosted, Franck Muller Yachting, Reward VIP, Poedagar Sport, Scottie ladies&apos;
                  boutique, Naviforce, G-Shock, Hublot, Bestwin, and Curren. Select any watch to
                  request its asking price on WhatsApp.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:justify-end">
                <a
                  href="#catalog-grid"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4AC56] px-5 py-3.5 text-sm font-semibold text-[#121215] transition-colors hover:bg-[#E0BC6C] whitespace-nowrap shrink-0"
                >
                  <span>Browse Watches ({WRIST_WATCHES_CATALOG.length + customWatches.length})</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={buildWhatsAppDirectUrl(
                    'Hello Sales Manager, I am browsing Tichora Store watches and would like pricing details.',
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackWhatsAppLead({ source: 'shop_hero' })}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-4 py-3.5 text-sm font-medium text-[#F7F5F0] transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="h-4 w-4 text-[#D4AC56]" aria-hidden="true" />
                  <span>WhatsApp Sales</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Curated Collections Strip */}
        <section id="collections" className="border-b border-[#141416]/10 bg-[#FAF9F6] py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#8A6721] uppercase">
                  Curated Collections
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#141416] sm:text-3xl">
                  Shop by Watch Line
                </h2>
              </div>
              <p className="text-xs text-[#5C5952]">
                New wristwatches are added regularly — tap a line to filter below.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {WATCH_COLLECTIONS.map((col) => {
                const isSelected = brandFilter === col.id;
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => selectCollection(col.id)}
                    className={`group flex items-center gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#8A6721] bg-white'
                        : 'border-[#141416]/12 bg-white hover:border-[#141416]/30'
                    }`}
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-[#141416]/5">
                      <img
                        src={col.coverImage}
                        alt={col.label}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold leading-snug text-[#141416]">{col.label}</p>
                      <p className="mt-0.5 text-xs leading-snug text-[#5C5952]">{col.tagline}</p>
                      <p className="mt-1 text-[11px] font-semibold text-[#8A6721] tabular-nums">
                        {collectionCounts[col.id]} {collectionCounts[col.id] === 1 ? 'style' : 'styles'}
                      </p>
                    </div>
                  </button>
                );
              })}

              <a
                href={buildWhatsAppDirectUrl(
                  'Hello Sales Manager, I am looking for a specific wristwatch brand or color on Tichora Store.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackWhatsAppLead({ source: 'shop_collections_banner' })}
                className="group flex flex-col justify-between gap-3 rounded-xl border border-dashed border-[#8A6721]/45 bg-white p-4 text-left transition-colors hover:border-[#8A6721] sm:col-span-2 sm:flex-row sm:items-center lg:col-span-1 lg:flex-col lg:items-start"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold tracking-wider text-[#8A6721] uppercase">
                    More Stock Arriving Weekly
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#141416]">
                    Looking for another model, gift pairing, or couple set?
                  </p>
                  <p className="mt-0.5 text-xs text-[#5C5952]">
                    Chat directly with sales on WhatsApp ({SALES_WHATSAPP_DISPLAY}) for live vault requests.
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#14532D] px-3.5 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-[#166534]">
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ask on WhatsApp</span>
                </span>
              </a>
            </div>
          </div>
        </section>

        {/* Admin-Added Newly Featured Wristwatches */}
        {customWatches.length > 0 && (
          <section className="border-b border-[#141416]/10 bg-white py-10">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-[#8A6721] uppercase">
                    Latest Arrivals
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-[#141416]">
                    Freshly Added Timepieces
                  </h2>
                </div>
                <p className="text-xs text-[#5C5952] tabular-nums">
                  {customWatches.length} newly listed {customWatches.length === 1 ? 'watch' : 'watches'}
                </p>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {customWatches.map((watch) => (
                  <article
                    key={watch.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#141416]/12 bg-[#FAF9F6] transition-colors hover:border-[#8A6721]/60"
                  >
                    <div>
                      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#141416]/5">
                        <CustomWatchThumb watch={watch} />
                        <button
                          type="button"
                          onClick={() =>
                            openQuickView({
                              id: watch.id,
                              modelCode: watch.modelCode,
                              brandId: 'rolex',
                              collectionLabel: watch.brandLabel,
                              name: watch.name,
                              colorway: watch.colorway,
                              strapType: watch.strapType,
                              highlights: watch.highlights,
                              image: watch.image,
                              inStock: watch.inStock,
                              priceLabel: watch.priceLabel,
                            })
                          }
                          aria-label={`Inspect ${watch.name}`}
                          className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg bg-[#121215]/85 px-3 py-1.5 text-[11px] font-medium text-[#F7F5F0] backdrop-blur-xs transition-colors hover:bg-[#121215] cursor-pointer"
                        >
                          <Expand className="h-3 w-3 text-[#D4AC56]" aria-hidden="true" />
                          <span>Inspect</span>
                        </button>
                      </div>

                      <div className="p-5 pb-0">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-wider uppercase">
                          <span className="text-[#8A6721]">{watch.brandLabel}</span>
                          <span className="text-[#6B675E] tabular-nums">{watch.modelCode}</span>
                        </div>
                        <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-[#141416]">
                          {watch.name}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#4E4C46]">
                          {watch.colorway} · {watch.strapType}
                        </p>
                        <ul className="mt-3 space-y-1 border-t border-[#141416]/10 pt-3 text-xs text-[#5C5952]">
                          {watch.highlights.slice(0, 2).map((item) => (
                            <li key={item}>· {item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="p-5 pt-4">
                      <div className="mb-3 flex items-baseline justify-between">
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
                            source: 'shop_added_watch',
                            watch: {
                              id: watch.id,
                              modelCode: watch.modelCode,
                              collectionLabel: watch.brandLabel,
                              name: watch.name,
                              colorway: watch.colorway,
                            },
                          })
                        }
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#14532D] px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
                      >
                        <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Ask Price on WhatsApp</span>
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Main Filterable Wristwatch Grid */}
        <section id="catalog-grid" className="py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="tablist"
                aria-label="Filter wristwatches by brand"
                className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EDEAE2] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={brandFilter === 'all'}
                  onClick={() => handleBrandFilterChange('all')}
                  className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    brandFilter === 'all'
                      ? 'bg-[#141416] text-[#F7F5F0]'
                      : 'text-[#4E4C46] hover:text-[#141416]'
                  }`}
                >
                  All Watches ({WRIST_WATCHES_CATALOG.length})
                </button>
                {WATCH_COLLECTIONS.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    role="tab"
                    aria-selected={brandFilter === col.id}
                    onClick={() => handleBrandFilterChange(col.id)}
                    className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      brandFilter === col.id
                        ? 'bg-[#141416] text-[#F7F5F0]'
                        : 'text-[#4E4C46] hover:text-[#141416]'
                    }`}
                  >
                    {col.shortLabel} ({collectionCounts[col.id]})
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-72">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D786E]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search color, brand, or code (e.g. GS-01)..."
                  aria-label="Search wristwatches"
                  className="w-full rounded-lg border border-[#141416]/15 bg-white py-2.5 pl-9 pr-3 text-xs text-[#141416] placeholder:text-[#7D786E] focus:outline-2 focus:outline-[#8A6721]"
                />
              </div>
            </div>

            {visibleWatches.length === 0 ? (
              <div className="mt-10 rounded-2xl border border-[#141416]/12 bg-white p-12 text-center">
                <p className="font-display text-xl font-semibold text-[#141416]">
                  No watches match &ldquo;{searchQuery}&rdquo;
                </p>
                <p className="mt-2 text-sm text-[#5C5952]">
                  Clear your search filter or ask our sales manager on WhatsApp for custom watch
                  requests.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBrandFilter('all');
                    setSearchQuery('');
                  }}
                  className="mt-5 rounded-lg bg-[#141416] px-5 py-2.5 text-xs font-semibold text-[#F7F5F0] cursor-pointer"
                >
                  Show All {WRIST_WATCHES_CATALOG.length} Watches
                </button>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {visibleWatches.map((watch) => {
                  const livePrice = catalogWatchPrices[watch.id];
                  const modalWatch: QuickViewWatchItem = {
                    ...watch,
                    priceNgn: livePrice?.priceNgn,
                    regularPriceNgn: livePrice?.regularPriceNgn,
                  };

                  return (
                    <article
                      key={watch.id}
                      className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#141416]/12 bg-white transition-colors hover:border-[#8A6721]/60"
                    >
                      <div>
                        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#141416]/5">
                          <img
                            src={watch.image}
                            alt={`${watch.name} — ${watch.colorway}`}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                          <button
                            type="button"
                            onClick={() => openQuickView(modalWatch)}
                            aria-label={`Inspect ${watch.name}`}
                            className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg bg-[#121215]/85 px-3 py-1.5 text-[11px] font-medium text-[#F7F5F0] backdrop-blur-xs transition-colors hover:bg-[#121215] cursor-pointer"
                          >
                            {watch.video ? (
                              <Play className="h-3 w-3 text-[#D4AC56]" aria-hidden="true" />
                            ) : (
                              <Expand className="h-3 w-3 text-[#D4AC56]" aria-hidden="true" />
                            )}
                            <span>
                              {watch.video
                                ? 'Photo + Video'
                                : watch.gallery && watch.gallery.length > 1
                                  ? `${watch.gallery.length} Views`
                                  : 'Inspect'}
                            </span>
                          </button>
                        </div>

                        <div className="p-5 pb-0">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-wider uppercase">
                            <span className="text-[#8A6721]">{watch.collectionLabel}</span>
                            <span className="text-[#6B675E] tabular-nums">{watch.modelCode}</span>
                          </div>

                          <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-[#141416]">
                            {watch.name}
                          </h3>

                          <p className="mt-1 text-xs leading-relaxed text-[#4E4C46]">
                            {watch.colorway}
                          </p>

                          <ul className="mt-3 space-y-1 border-t border-[#141416]/10 pt-3 text-xs text-[#5C5952]">
                            {watch.highlights.slice(0, 2).map((item) => (
                              <li key={item}>· {item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="p-5 pt-4">
                        <div className="mb-3 flex items-baseline justify-between gap-2">
                          <span className="text-[11px] font-medium text-[#6B675E] uppercase tracking-wide">
                            {livePrice ? 'Price' : 'Asking Price'}
                          </span>
                          <div className="flex items-baseline gap-2 text-right tabular-nums">
                            {livePrice ? (
                              <>
                                {livePrice.regularPriceNgn > livePrice.priceNgn && (
                                  <span className="text-[11px] text-[#7D786E] line-through">
                                    {formatNaira(livePrice.regularPriceNgn)}
                                  </span>
                                )}
                                <span className="text-sm font-bold text-[#141416]">
                                  {formatNaira(livePrice.priceNgn)}
                                </span>
                              </>
                            ) : (
                              <span className="text-xs font-semibold text-[#141416]">
                                Inquire on WhatsApp
                              </span>
                            )}
                          </div>
                        </div>

                        <a
                          href={buildPricedWatchInquiryUrl(modalWatch)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackWhatsAppLead({ source: 'watch_card', watch })}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#14532D] px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
                        >
                          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{livePrice ? 'Order / Ask on WhatsApp' : 'Ask Price on WhatsApp'}</span>
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Expansion & GP-9 Combo Cross-Sell Banner */}
            <div className="mt-14 rounded-2xl border border-[#141416]/12 bg-[#121215] p-7 text-[#F7F5F0] sm:p-10">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#D4AC56] uppercase">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>New Arrivals Weekly</span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-semibold text-[#F7F5F0] sm:text-3xl">
                    More Wristwatches Coming Soon — Or Grab the GP-9 Dual Combo
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#D6D2C9]">
                    Looking for a specific watch model, gift box pairing, or bulk order? Chat with
                    our sales manager directly on WhatsApp ({SALES_WHATSAPP_DISPLAY}), or return to
                    our bestselling 5-piece HainoTeko GP-9 Valued Combo at{' '}
                    {formatNaira(storePricing.offerPriceNgn)}.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row shrink-0">
                  <a
                    href={buildWhatsAppDirectUrl(
                      'Hello Sales Manager, I would like to ask about available wristwatches and upcoming stock.',
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackWhatsAppLead({ source: 'shop_footer_banner' })}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#14532D] px-5 py-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Message Sales ({SALES_WHATSAPP_DISPLAY})</span>
                  </a>

                  <button
                    type="button"
                    onClick={onBackToSales}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4AC56] px-5 py-3.5 text-xs font-semibold text-[#121215] transition-colors hover:bg-[#E0BC6C] whitespace-nowrap cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Back to GP-9 Combo</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Lightbox Quick-View Modal */}
      {selectedWatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedWatch(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="watch-modal-title"
            className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#141416]/15 bg-[#FAF9F6] text-[#141416] shadow-2xl"
          >
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="bg-[#121215] md:col-span-6">
                <div className="aspect-[4/5] w-full overflow-hidden bg-black">
                  {activeMedia?.type === 'video' ? (
                    <video
                      key={activeMedia.src}
                      src={activeMedia.src}
                      poster={activeMedia.poster}
                      controls
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    >
                      Your browser does not support video playback.
                    </video>
                  ) : (
                    <img
                      src={activeMedia?.src ?? selectedWatch.image}
                      alt={selectedWatch.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                {modalMedia.length > 1 && (
                  <div className="flex flex-wrap gap-2 bg-[#18181D] p-3">
                    {modalMedia.map((media, index) => (
                      <button
                        key={media.src}
                        type="button"
                        onClick={() => setActiveMediaIndex(index)}
                        aria-label={media.label}
                        className={`relative h-14 overflow-hidden rounded-md border cursor-pointer ${
                          media.type === 'video' ? 'w-20' : 'w-14'
                        } ${
                          index === activeMediaIndex
                            ? 'border-[#D4AC56]'
                            : 'border-white/20 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={media.type === 'video' ? (media.poster ?? selectedWatch.image) : media.src}
                          alt={media.label}
                          className="h-full w-full object-cover"
                        />
                        {media.type === 'video' && (
                          <span className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-[10px] font-semibold text-[#F7F5F0]">
                            <Play className="h-3.5 w-3.5 text-[#D4AC56]" aria-hidden="true" />
                            <span>Video</span>
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between p-6 md:col-span-6">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wider text-[#8A6721] uppercase">
                        {selectedWatch.collectionLabel} · {selectedWatch.modelCode}
                      </p>
                      <h2
                        id="watch-modal-title"
                        className="mt-1 font-display text-2xl font-semibold text-[#141416]"
                      >
                        {selectedWatch.name}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedWatch(null)}
                      aria-label="Close watch details"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#141416]/15 bg-white text-[#141416] hover:bg-[#EDEAE2] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <p className="mt-3 text-sm text-[#4E4C46]">{selectedWatch.colorway}</p>
                  <p className="mt-1 text-xs font-medium text-[#5C5952]">
                    Strap: {selectedWatch.strapType}
                  </p>

                  <div className="mt-5 border-t border-[#141416]/10 pt-4">
                    <p className="text-xs font-semibold text-[#141416] uppercase tracking-wide">
                      Key Details
                    </p>
                    <ul className="mt-2 space-y-1.5 text-sm text-[#3F3D38]">
                      {selectedWatch.highlights.map((item) => (
                        <li key={item}>· {item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-6 border-t border-[#141416]/10 pt-5">
                  <div className="mb-3 flex items-baseline justify-between gap-2 text-xs">
                    <span className="text-[#5C5952]">Asking Price</span>
                    <div className="flex items-baseline gap-2 font-semibold text-[#141416] tabular-nums">
                      {selectedWatch.priceNgn && selectedWatch.priceNgn > 0 ? (
                        <>
                          {selectedWatch.regularPriceNgn &&
                            selectedWatch.regularPriceNgn > selectedWatch.priceNgn && (
                              <span className="text-[11px] font-normal text-[#7D786E] line-through">
                                {formatNaira(selectedWatch.regularPriceNgn)}
                              </span>
                            )}
                          <span className="text-base font-bold text-[#141416]">
                            {formatNaira(selectedWatch.priceNgn)}
                          </span>
                        </>
                      ) : (
                        <span>
                          {selectedWatch.priceLabel ||
                            `Direct WhatsApp Quote (${SALES_WHATSAPP_DISPLAY})`}
                        </span>
                      )}
                    </div>
                  </div>

                  <a
                    href={buildPricedWatchInquiryUrl(selectedWatch)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackWhatsAppLead({ source: 'watch_modal', watch: selectedWatch })
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#14532D] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#166534]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {selectedWatch.priceNgn || selectedWatch.priceLabel
                        ? 'Order / Ask on WhatsApp'
                        : 'Ask Price on WhatsApp'}
                    </span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
