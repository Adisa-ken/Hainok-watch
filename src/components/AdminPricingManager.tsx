import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, RotateCcw, Search, Tag } from 'lucide-react';
import { WATCH_COLLECTIONS, WRIST_WATCHES_CATALOG, type WatchBrandId } from '../data/watchesCatalog';
import {
  batchSaveCatalogWatchPrices,
  clearCatalogWatchPrice,
  saveCatalogWatchPrice,
  saveStoreGp9Pricing,
  subscribeToAdminGp9Pricing,
  subscribeToAdminWatchPrices,
} from '../services/pricingService';
import {
  subscribeToAdminWatches,
  updateCustomWatchPriceLabel,
} from '../services/watchesService';
import type { CustomWatchRecord } from '../utils/customWatchCore';
import { DEFAULT_STORE_PRICING, formatNaira, type StoreGp9Pricing } from '../utils/orderPricing';
import {
  normalizeCustomWatchPriceLabel,
  validateCatalogWatchPriceInput,
  validateGp9PricingInput,
  type CatalogWatchPriceRecord,
} from '../utils/productPricingCore';

interface AdminPricingManagerProps {
  authReady: boolean;
  adminAuthorized: boolean;
}

type PriceFilterMode = 'all' | 'priced' | 'unpriced';

interface RowDraft {
  priceRaw: string;
  regularPriceRaw: string;
}

export function AdminPricingManager({ authReady, adminAuthorized }: AdminPricingManagerProps) {
  const [gp9Pricing, setGp9Pricing] = useState<StoreGp9Pricing>(DEFAULT_STORE_PRICING);
  const [gp9Form, setGp9Form] = useState({
    regularPriceRaw: String(DEFAULT_STORE_PRICING.regularPriceNgn),
    offerPriceRaw: String(DEFAULT_STORE_PRICING.offerPriceNgn),
    lagosIslandFeeRaw: String(DEFAULT_STORE_PRICING.lagosIslandFee),
    lagosMainlandFeeRaw: String(DEFAULT_STORE_PRICING.lagosMainlandFee),
    outsideLagosFeeRaw: String(DEFAULT_STORE_PRICING.outsideLagosFee),
  });
  const [gp9Busy, setGp9Busy] = useState(false);

  const [catalogPrices, setCatalogPrices] = useState<Record<string, CatalogWatchPriceRecord>>({});
  const [rowDrafts, setRowDrafts] = useState<Record<string, RowDraft>>({});
  const [customWatches, setCustomWatches] = useState<CustomWatchRecord[]>([]);
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});

  const [collectionFilter, setCollectionFilter] = useState<'all' | 'custom' | WatchBrandId>('all');
  const [priceFilterMode, setPriceFilterMode] = useState<PriceFilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [bulkPriceRaw, setBulkPriceRaw] = useState('');
  const [bulkRegularRaw, setBulkRegularRaw] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  const [busyWatchId, setBusyWatchId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !adminAuthorized) {
      setCatalogPrices({});
      setCustomWatches([]);
      return;
    }

    const unsubGp9 = subscribeToAdminGp9Pricing(
      (next) => {
        setGp9Pricing(next);
        setGp9Form({
          regularPriceRaw: String(next.regularPriceNgn),
          offerPriceRaw: String(next.offerPriceNgn),
          lagosIslandFeeRaw: String(next.lagosIslandFee),
          lagosMainlandFeeRaw: String(next.lagosMainlandFee),
          outsideLagosFeeRaw: String(next.outsideLagosFee),
        });
      },
      (err) => setErrorMsg(err.message),
    );

    const unsubPrices = subscribeToAdminWatchPrices(
      (next) => {
        setCatalogPrices(next);
      },
      (err) => setErrorMsg(err.message),
    );

    const unsubWatches = subscribeToAdminWatches(
      (next) => {
        setCustomWatches(next);
      },
      (err) => setErrorMsg(err.message),
    );

    return () => {
      unsubGp9();
      unsubPrices();
      unsubWatches();
    };
  }, [authReady, adminAuthorized]);

  const handleSaveGp9Pricing = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    const validation = validateGp9PricingInput(gp9Form);
    if (!validation.ok) {
      setErrorMsg(validation.error);
      return;
    }

    setGp9Busy(true);
    try {
      await saveStoreGp9Pricing(validation.payload);
      setStatusMsg(
        `Saved GP-9 Combo price at ${formatNaira(validation.payload.offerPriceNgn)} (regular ${formatNaira(validation.payload.regularPriceNgn)}) and updated delivery zone fees.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save GP-9 pricing.');
    } finally {
      setGp9Busy(false);
    }
  };

  const handleResetGp9Defaults = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    setGp9Busy(true);
    try {
      await saveStoreGp9Pricing(DEFAULT_STORE_PRICING);
      setStatusMsg('Restored default GP-9 Combo price (₦45,000) and default Lagos delivery fees.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reset GP-9 pricing.');
    } finally {
      setGp9Busy(false);
    }
  };

  const getRowDraft = (watchId: string): RowDraft => {
    if (rowDrafts[watchId]) return rowDrafts[watchId];
    const saved = catalogPrices[watchId];
    return {
      priceRaw: saved ? String(saved.priceNgn) : '',
      regularPriceRaw: saved && saved.regularPriceNgn > 0 ? String(saved.regularPriceNgn) : '',
    };
  };

  const updateRowDraft = (watchId: string, patch: Partial<RowDraft>) => {
    const current = getRowDraft(watchId);
    setRowDrafts((prev) => ({
      ...prev,
      [watchId]: { ...current, ...patch },
    }));
  };

  const handleSaveCatalogWatchPrice = async (watchId: string, modelCode: string, watchName: string) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const draft = getRowDraft(watchId);

    if (!draft.priceRaw.trim()) {
      setBusyWatchId(watchId);
      try {
        await clearCatalogWatchPrice(watchId);
        setRowDrafts((prev) => {
          const next = { ...prev };
          delete next[watchId];
          return next;
        });
        setStatusMsg(`Cleared price for "${watchName}" — now displays "Inquire on WhatsApp".`);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to clear watch price.');
      } finally {
        setBusyWatchId(null);
      }
      return;
    }

    const validation = validateCatalogWatchPriceInput({
      watchId,
      modelCode,
      priceRaw: draft.priceRaw,
      regularPriceRaw: draft.regularPriceRaw,
    });

    if (!validation.ok) {
      setErrorMsg(validation.error);
      return;
    }

    setBusyWatchId(watchId);
    try {
      await saveCatalogWatchPrice(validation.payload);
      setRowDrafts((prev) => {
        const next = { ...prev };
        delete next[watchId];
        return next;
      });
      setStatusMsg(`Updated "${watchName}" (${modelCode}) to ${formatNaira(validation.payload.priceNgn)}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save watch price.');
    } finally {
      setBusyWatchId(null);
    }
  };

  const handleClearCatalogWatchPrice = async (watchId: string, watchName: string) => {
    setErrorMsg(null);
    setStatusMsg(null);
    setBusyWatchId(watchId);
    try {
      await clearCatalogWatchPrice(watchId);
      setRowDrafts((prev) => {
        const next = { ...prev };
        delete next[watchId];
        return next;
      });
      setStatusMsg(`Reset "${watchName}" back to WhatsApp quote.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to clear watch price.');
    } finally {
      setBusyWatchId(null);
    }
  };

  const handleSaveCustomWatchPrice = async (watch: CustomWatchRecord) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const raw = customDrafts[watch.id] ?? watch.priceLabel;
    const normalized = normalizeCustomWatchPriceLabel(raw);

    setBusyWatchId(watch.id);
    try {
      await updateCustomWatchPriceLabel(watch.id, normalized);
      setCustomDrafts((prev) => {
        const next = { ...prev };
        delete next[watch.id];
        return next;
      });
      setStatusMsg(
        normalized
          ? `Updated "${watch.name}" price to ${normalized}.`
          : `Cleared price for "${watch.name}" — now displays "Inquire on WhatsApp".`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update custom watch price.');
    } finally {
      setBusyWatchId(null);
    }
  };

  const filteredCatalogWatches = useMemo(() => {
    if (collectionFilter === 'custom') return [];
    const q = searchQuery.trim().toLowerCase();

    return WRIST_WATCHES_CATALOG.filter((watch) => {
      if (collectionFilter !== 'all' && watch.brandId !== collectionFilter) return false;
      const hasPrice = Boolean(catalogPrices[watch.id]?.priceNgn);
      if (priceFilterMode === 'priced' && !hasPrice) return false;
      if (priceFilterMode === 'unpriced' && hasPrice) return false;
      if (!q) return true;
      return (
        watch.name.toLowerCase().includes(q) ||
        watch.modelCode.toLowerCase().includes(q) ||
        watch.collectionLabel.toLowerCase().includes(q) ||
        watch.colorway.toLowerCase().includes(q)
      );
    });
  }, [collectionFilter, priceFilterMode, searchQuery, catalogPrices]);

  const filteredCustomWatches = useMemo(() => {
    if (collectionFilter !== 'all' && collectionFilter !== 'custom') return [];
    const q = searchQuery.trim().toLowerCase();

    return customWatches.filter((watch) => {
      const hasPrice = Boolean(watch.priceLabel.trim());
      if (priceFilterMode === 'priced' && !hasPrice) return false;
      if (priceFilterMode === 'unpriced' && hasPrice) return false;
      if (!q) return true;
      return (
        watch.name.toLowerCase().includes(q) ||
        watch.modelCode.toLowerCase().includes(q) ||
        watch.brandLabel.toLowerCase().includes(q) ||
        watch.colorway.toLowerCase().includes(q)
      );
    });
  }, [collectionFilter, priceFilterMode, searchQuery, customWatches]);

  const activeCollectionMeta = useMemo(
    () => WATCH_COLLECTIONS.find((col) => col.id === collectionFilter) ?? null,
    [collectionFilter],
  );

  const handleBulkApplyCollectionPrice = async () => {
    if (!activeCollectionMeta || filteredCatalogWatches.length === 0) return;
    setErrorMsg(null);
    setStatusMsg(null);

    const sampleValidation = validateCatalogWatchPriceInput({
      watchId: filteredCatalogWatches[0].id,
      modelCode: filteredCatalogWatches[0].modelCode,
      priceRaw: bulkPriceRaw,
      regularPriceRaw: bulkRegularRaw,
    });

    if (!sampleValidation.ok) {
      setErrorMsg(sampleValidation.error);
      return;
    }

    const records: CatalogWatchPriceRecord[] = filteredCatalogWatches.map((w) => ({
      watchId: w.id,
      modelCode: w.modelCode,
      priceNgn: sampleValidation.payload.priceNgn,
      regularPriceNgn: sampleValidation.payload.regularPriceNgn,
    }));

    setBulkBusy(true);
    try {
      await batchSaveCatalogWatchPrices(records);
      setRowDrafts({});
      setBulkPriceRaw('');
      setBulkRegularRaw('');
      setStatusMsg(
        `Applied ${formatNaira(sampleValidation.payload.priceNgn)} across ${records.length} watches in ${activeCollectionMeta.label}.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to apply collection price.');
    } finally {
      setBulkBusy(false);
    }
  };

  const pricedCatalogCount = Object.keys(catalogPrices).length;
  const pricedCustomCount = customWatches.filter((w) => w.priceLabel.trim().length > 0).length;

  const gp9SavingsPreview = Math.max(
    0,
    (Number.parseInt(gp9Form.regularPriceRaw.replace(/[₦,\s]/g, ''), 10) || 0) -
      (Number.parseInt(gp9Form.offerPriceRaw.replace(/[₦,\s]/g, ''), 10) || 0),
  );

  return (
    <section
      id="product-pricing"
      className="rounded-xl border border-[#141416]/12 bg-white p-6"
    >
      <div className="flex flex-col gap-3 border-b border-[#141416]/10 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Tag className="mt-0.5 h-5 w-5 shrink-0 text-[#8A6721]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl font-semibold text-[#141416]">
              Maintain All Product Prices
            </h2>
            <p className="mt-1 text-sm text-[#4E4C46]">
              Update the flagship GP-9 Combo price, Lagos delivery zone fees, and individual or
              collection prices across all {WRIST_WATCHES_CATALOG.length + customWatches.length}{' '}
              storefront watches.
            </p>
          </div>
        </div>

        <p className="text-xs font-medium text-[#5C5952] tabular-nums whitespace-nowrap">
          {pricedCatalogCount + pricedCustomCount} watches priced · GP-9 at{' '}
          {formatNaira(gp9Pricing.offerPriceNgn)}
        </p>
      </div>

      {statusMsg && (
        <p
          role="status"
          className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMsg}</span>
        </p>
      )}

      {errorMsg && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
        >
          {errorMsg}
        </p>
      )}

      {/* 1. Flagship GP-9 Combo & Delivery Fees */}
      <form
        onSubmit={handleSaveGp9Pricing}
        className="mt-6 rounded-xl border border-[#141416]/12 bg-[#FAF9F6] p-5"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#141416]">
              HainoTeko GP-9 Valued Combo &amp; Delivery Fees
            </h3>
            <p className="mt-0.5 text-xs text-[#5C5952]">
              Changes sync live to the landing page offer box, checkout modal, and order validation.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#8A6721] tabular-nums">
            Customer Discount Savings: {formatNaira(gp9SavingsPreview)}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="gp9-offer-price" className="block text-xs font-semibold text-[#141416]">
              Offer Selling Price (₦)
            </label>
            <input
              id="gp9-offer-price"
              type="text"
              inputMode="numeric"
              required
              value={gp9Form.offerPriceRaw}
              onChange={(e) => setGp9Form((prev) => ({ ...prev, offerPriceRaw: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-[#141416]/20 bg-white px-3 py-2 text-xs font-semibold text-[#141416] tabular-nums focus:outline-2 focus:outline-[#8A6721]"
            />
          </div>

          <div>
            <label htmlFor="gp9-regular-price" className="block text-xs font-semibold text-[#141416]">
              Compare-At Regular (₦)
            </label>
            <input
              id="gp9-regular-price"
              type="text"
              inputMode="numeric"
              required
              value={gp9Form.regularPriceRaw}
              onChange={(e) => setGp9Form((prev) => ({ ...prev, regularPriceRaw: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-[#141416]/20 bg-white px-3 py-2 text-xs text-[#141416] tabular-nums focus:outline-2 focus:outline-[#8A6721]"
            />
          </div>

          <div>
            <label htmlFor="fee-island" className="block text-xs font-semibold text-[#141416]">
              Lagos Island Fee (₦)
            </label>
            <input
              id="fee-island"
              type="text"
              inputMode="numeric"
              required
              value={gp9Form.lagosIslandFeeRaw}
              onChange={(e) =>
                setGp9Form((prev) => ({ ...prev, lagosIslandFeeRaw: e.target.value }))
              }
              className="mt-1.5 w-full rounded-lg border border-[#141416]/20 bg-white px-3 py-2 text-xs text-[#141416] tabular-nums focus:outline-2 focus:outline-[#8A6721]"
            />
          </div>

          <div>
            <label htmlFor="fee-mainland" className="block text-xs font-semibold text-[#141416]">
              Lagos Mainland Fee (₦)
            </label>
            <input
              id="fee-mainland"
              type="text"
              inputMode="numeric"
              required
              value={gp9Form.lagosMainlandFeeRaw}
              onChange={(e) =>
                setGp9Form((prev) => ({ ...prev, lagosMainlandFeeRaw: e.target.value }))
              }
              className="mt-1.5 w-full rounded-lg border border-[#141416]/20 bg-white px-3 py-2 text-xs text-[#141416] tabular-nums focus:outline-2 focus:outline-[#8A6721]"
            />
          </div>

          <div>
            <label htmlFor="fee-outside" className="block text-xs font-semibold text-[#141416]">
              Outside Lagos Fee (₦)
            </label>
            <input
              id="fee-outside"
              type="text"
              inputMode="numeric"
              required
              value={gp9Form.outsideLagosFeeRaw}
              onChange={(e) =>
                setGp9Form((prev) => ({ ...prev, outsideLagosFeeRaw: e.target.value }))
              }
              className="mt-1.5 w-full rounded-lg border border-[#141416]/20 bg-white px-3 py-2 text-xs text-[#141416] tabular-nums focus:outline-2 focus:outline-[#8A6721]"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={gp9Busy}
            onClick={handleResetGp9Defaults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#141416]/20 bg-white px-4 py-2 text-xs font-semibold text-[#141416] hover:bg-[#EDEAE2] disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="submit"
            disabled={gp9Busy}
            className="inline-flex items-center gap-2 rounded-lg bg-[#141416] px-5 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#27272B] disabled:opacity-60 cursor-pointer"
          >
            <span>{gp9Busy ? 'Saving...' : 'Save GP-9 & Delivery Prices'}</span>
          </button>
        </div>
      </form>

      {/* 2. Catalog & Added Wristwatches Price Table */}
      <div className="mt-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#141416]">
              All Wristwatches &amp; Store Catalog Prices
            </h3>
            <p className="mt-0.5 text-xs text-[#5C5952]">
              Set a selling price in Naira (leave blank for &ldquo;Inquire on WhatsApp&rdquo;).
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label htmlFor="pricing-collection-filter" className="sr-only">
              Filter watches by collection
            </label>
            <select
              id="pricing-collection-filter"
              value={collectionFilter}
              onChange={(e) =>
                setCollectionFilter(e.target.value as 'all' | 'custom' | WatchBrandId)
              }
              className="rounded-lg border border-[#141416]/20 bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#141416] focus:outline-2 focus:outline-[#8A6721]"
            >
              <option value="all">
                All Collections ({WRIST_WATCHES_CATALOG.length + customWatches.length})
              </option>
              {customWatches.length > 0 && (
                <option value="custom">Admin-Added Watches ({customWatches.length})</option>
              )}
              {WATCH_COLLECTIONS.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.label}
                </option>
              ))}
            </select>

            <label htmlFor="pricing-status-filter" className="sr-only">
              Filter by price status
            </label>
            <select
              id="pricing-status-filter"
              value={priceFilterMode}
              onChange={(e) => setPriceFilterMode(e.target.value as PriceFilterMode)}
              className="rounded-lg border border-[#141416]/20 bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#141416] focus:outline-2 focus:outline-[#8A6721]"
            >
              <option value="all">All Price States</option>
              <option value="priced">Priced Only</option>
              <option value="unpriced">WhatsApp Quote Only</option>
            </select>

            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7D786E]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search model, name..."
                aria-label="Search watches to price"
                className="w-full rounded-lg border border-[#141416]/20 bg-[#FAF9F6] py-2 pl-9 pr-3 text-xs text-[#141416] placeholder:text-[#7D786E] focus:outline-2 focus:outline-[#8A6721]"
              />
            </div>
          </div>
        </div>

        {/* Optional Bulk Brand Collection Pricing Toolbar */}
        {activeCollectionMeta && filteredCatalogWatches.length > 0 && (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[#8A6721]/30 bg-[#FAF9F6] p-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-[#8A6721]">
                Bulk Update: {activeCollectionMeta.label}
              </p>
              <p className="mt-0.5 text-[11px] text-[#5C5952]">
                Apply the same selling price to all {filteredCatalogWatches.length} visible watches
                in this collection.
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <div>
                <label htmlFor="bulk-price-input" className="block text-[11px] font-semibold text-[#141416]">
                  Selling Price (₦)
                </label>
                <input
                  id="bulk-price-input"
                  type="text"
                  inputMode="numeric"
                  value={bulkPriceRaw}
                  onChange={(e) => setBulkPriceRaw(e.target.value)}
                  placeholder="e.g. 85000"
                  className="mt-1 w-28 rounded-lg border border-[#141416]/20 bg-white px-2.5 py-1.5 text-xs text-[#141416] tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="bulk-regular-input" className="block text-[11px] font-semibold text-[#141416]">
                  Compare-At (Optional)
                </label>
                <input
                  id="bulk-regular-input"
                  type="text"
                  inputMode="numeric"
                  value={bulkRegularRaw}
                  onChange={(e) => setBulkRegularRaw(e.target.value)}
                  placeholder="e.g. 105000"
                  className="mt-1 w-28 rounded-lg border border-[#141416]/20 bg-white px-2.5 py-1.5 text-xs text-[#141416] tabular-nums"
                />
              </div>

              <button
                type="button"
                disabled={bulkBusy || !bulkPriceRaw.trim()}
                onClick={handleBulkApplyCollectionPrice}
                className="rounded-lg bg-[#141416] px-3.5 py-1.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#27272B] disabled:opacity-50 cursor-pointer"
              >
                {bulkBusy
                  ? 'Applying...'
                  : `Apply to ${filteredCatalogWatches.length} Watches`}
              </button>
            </div>
          </div>
        )}

        {/* Watch Price Rows */}
        <div className="mt-5 max-h-[540px] divide-y divide-[#141416]/10 overflow-y-auto rounded-xl border border-[#141416]/12">
          {filteredCustomWatches.length === 0 && filteredCatalogWatches.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#5C5952]">
              No wristwatches match the selected filter.
            </div>
          ) : (
            <>
              {filteredCustomWatches.map((watch) => {
                const draftValue = customDrafts[watch.id] ?? watch.priceLabel;
                return (
                  <div
                    key={`custom-${watch.id}`}
                    className="flex flex-col gap-3 bg-[#FAF9F6] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={watch.image}
                        alt={watch.name}
                        referrerPolicy="no-referrer"
                        className="h-12 w-10 shrink-0 rounded-md border border-[#141416]/10 object-cover"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-[#8A6721]">
                          {watch.brandLabel} · {watch.modelCode} · Added Watch
                        </p>
                        <p className="truncate text-xs font-semibold text-[#141416]">{watch.name}</p>
                        <p className="truncate text-[11px] text-[#5C5952]">{watch.colorway}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <label htmlFor={`custom-price-${watch.id}`} className="sr-only">
                        Price for {watch.name}
                      </label>
                      <input
                        id={`custom-price-${watch.id}`}
                        type="text"
                        maxLength={40}
                        value={draftValue}
                        onChange={(e) =>
                          setCustomDrafts((prev) => ({ ...prev, [watch.id]: e.target.value }))
                        }
                        placeholder="e.g. ₦65,000"
                        className="w-36 rounded-lg border border-[#141416]/20 bg-white px-3 py-1.5 text-xs text-[#141416] tabular-nums focus:outline-2 focus:outline-[#8A6721]"
                      />
                      <button
                        type="button"
                        disabled={busyWatchId === watch.id}
                        onClick={() => handleSaveCustomWatchPrice(watch)}
                        className="rounded-lg bg-[#141416] px-3 py-1.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#27272B] disabled:opacity-50 cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredCatalogWatches.map((watch) => {
                const draft = getRowDraft(watch.id);
                const saved = catalogPrices[watch.id];
                return (
                  <div
                    key={watch.id}
                    className="flex flex-col gap-3 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={watch.image}
                        alt={watch.name}
                        loading="lazy"
                        className="h-12 w-10 shrink-0 rounded-md border border-[#141416]/10 object-cover"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-[#8A6721]">
                          {watch.collectionLabel} · {watch.modelCode}
                          {saved ? ` · Live: ${formatNaira(saved.priceNgn)}` : ' · WhatsApp Quote'}
                        </p>
                        <p className="truncate text-xs font-semibold text-[#141416]">{watch.name}</p>
                        <p className="truncate text-[11px] text-[#5C5952]">{watch.colorway}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <label htmlFor={`price-${watch.id}`} className="sr-only">
                        Selling price in Naira for {watch.name}
                      </label>
                      <input
                        id={`price-${watch.id}`}
                        type="text"
                        inputMode="numeric"
                        value={draft.priceRaw}
                        onChange={(e) => updateRowDraft(watch.id, { priceRaw: e.target.value })}
                        placeholder="Price ₦"
                        className="w-28 rounded-lg border border-[#141416]/20 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-[#141416] tabular-nums focus:outline-2 focus:outline-[#8A6721]"
                      />

                      <label htmlFor={`regular-${watch.id}`} className="sr-only">
                        Compare-at price in Naira for {watch.name}
                      </label>
                      <input
                        id={`regular-${watch.id}`}
                        type="text"
                        inputMode="numeric"
                        value={draft.regularPriceRaw}
                        onChange={(e) =>
                          updateRowDraft(watch.id, { regularPriceRaw: e.target.value })
                        }
                        placeholder="Was ₦ (opt)"
                        className="w-28 rounded-lg border border-[#141416]/20 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-[#141416] tabular-nums focus:outline-2 focus:outline-[#8A6721]"
                      />

                      <button
                        type="button"
                        disabled={busyWatchId === watch.id}
                        onClick={() =>
                          handleSaveCatalogWatchPrice(watch.id, watch.modelCode, watch.name)
                        }
                        className="rounded-lg bg-[#141416] px-3 py-1.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#27272B] disabled:opacity-50 cursor-pointer"
                      >
                        Save
                      </button>

                      {saved && (
                        <button
                          type="button"
                          disabled={busyWatchId === watch.id}
                          onClick={() => handleClearCatalogWatchPrice(watch.id, watch.name)}
                          className="rounded-lg border border-[#141416]/20 bg-white px-2.5 py-1.5 text-xs font-medium text-[#4E4C46] hover:bg-[#EDEAE2] disabled:opacity-50 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
