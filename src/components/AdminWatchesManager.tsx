import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Check, Eye, EyeOff, ImagePlus, Plus, Trash2, Watch } from 'lucide-react';
import { WATCH_COLLECTIONS } from '../data/watchesCatalog';
import {
  createCustomWatch,
  deleteCustomWatch,
  subscribeToAdminWatches,
  updateCustomWatchStock,
  updateCustomWatchVisibility,
} from '../services/watchesService';
import {
  CUSTOM_WATCH_LIMITS,
  generateSuggestedModelCode,
  validateCustomWatchInput,
  type CustomWatchRecord,
} from '../utils/customWatchCore';
import { compressWatchImageFile } from '../utils/watchImageUpload';

interface AdminWatchesManagerProps {
  authReady: boolean;
  adminAuthorized: boolean;
}

export function AdminWatchesManager({ authReady, adminAuthorized }: AdminWatchesManagerProps) {
  const [watches, setWatches] = useState<CustomWatchRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [brandLabel, setBrandLabel] = useState('');
  const [modelCode, setModelCode] = useState(() => generateSuggestedModelCode());
  const [colorway, setColorway] = useState('');
  const [strapType, setStrapType] = useState('');
  const [priceLabel, setPriceLabel] = useState('');
  const [highlightsRaw, setHighlightsRaw] = useState('');
  const [image, setImage] = useState('');
  const [featuredOnLanding, setFeaturedOnLanding] = useState(true);

  const [imageBusy, setImageBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyWatchId, setBusyWatchId] = useState<string | null>(null);
  const [pendingDeleteWatch, setPendingDeleteWatch] = useState<CustomWatchRecord | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !adminAuthorized) {
      setWatches([]);
      return;
    }

    setLoading(true);
    setLoadError(null);
    const unsubscribe = subscribeToAdminWatches(
      (nextWatches) => {
        setWatches(nextWatches);
        setLoading(false);
      },
      (err) => {
        setLoadError(err.message);
        setLoading(false);
      },
    );
    return unsubscribe;
  }, [authReady, adminAuthorized]);

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageBusy(true);
    setFormError(null);
    try {
      const compressedDataUri = await compressWatchImageFile(file);
      setImage(compressedDataUri);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to process this watch photo.');
    } finally {
      setImageBusy(false);
      e.target.value = '';
    }
  };

  const handleAddWatch = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setStatusNotice(null);

    const validation = validateCustomWatchInput({
      modelCode,
      name,
      brandLabel,
      colorway,
      strapType,
      priceLabel,
      highlightsRaw,
      image,
      featuredOnLanding,
      inStock: true,
    });

    if (!validation.ok) {
      setFormError(validation.error);
      return;
    }

    setSubmitting(true);
    try {
      await createCustomWatch(validation.payload);
      setStatusNotice(
        `Added "${validation.payload.name}" (${validation.payload.modelCode})${
          validation.payload.featuredOnLanding ? ' to the landing page.' : ' as hidden draft.'
        }`,
      );
      setName('');
      setBrandLabel('');
      setModelCode(generateSuggestedModelCode(Date.now() + 7));
      setColorway('');
      setStrapType('');
      setPriceLabel('');
      setHighlightsRaw('');
      setImage('');
      setFeaturedOnLanding(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save wristwatch.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLandingVisibility = async (watch: CustomWatchRecord) => {
    setBusyWatchId(watch.id);
    setLoadError(null);
    setStatusNotice(null);
    try {
      await updateCustomWatchVisibility(watch.id, !watch.featuredOnLanding);
      setStatusNotice(
        !watch.featuredOnLanding
          ? `"${watch.name}" is now visible on the landing page.`
          : `"${watch.name}" was hidden from the landing page.`,
      );
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not update landing visibility.');
    } finally {
      setBusyWatchId(null);
    }
  };

  const handleToggleStock = async (watch: CustomWatchRecord) => {
    setBusyWatchId(watch.id);
    setLoadError(null);
    setStatusNotice(null);
    try {
      await updateCustomWatchStock(watch.id, !watch.inStock);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not update stock status.');
    } finally {
      setBusyWatchId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteWatch) return;
    const target = pendingDeleteWatch;
    setPendingDeleteWatch(null);
    setBusyWatchId(target.id);
    setLoadError(null);
    setStatusNotice(null);
    try {
      await deleteCustomWatch(target.id);
      setStatusNotice(`Removed "${target.name}" from landing page wristwatches.`);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not delete wristwatch.');
    } finally {
      setBusyWatchId(null);
    }
  };

  const featuredCount = watches.filter((w) => w.featuredOnLanding).length;

  return (
    <section
      id="landing-watches"
      className="rounded-xl border border-[#141416]/12 bg-white p-6"
    >
      <div className="flex flex-col gap-3 border-b border-[#141416]/10 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Watch className="mt-0.5 h-5 w-5 shrink-0 text-[#8A6721]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl font-semibold text-[#141416]">
              Landing Page Wristwatches
            </h2>
            <p className="mt-1 text-sm text-[#4E4C46]">
              Add new wristwatches or combos to publish them directly inside the Watch Vault
              section on your landing page and store catalog.
            </p>
          </div>
        </div>

        <p className="text-xs font-medium text-[#5C5952] tabular-nums whitespace-nowrap">
          {featuredCount} visible on landing · {watches.length} saved
        </p>
      </div>

      {statusNotice && (
        <p
          role="status"
          className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusNotice}</span>
        </p>
      )}

      {loadError && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
        >
          {loadError}
        </p>
      )}

      {/* Add New Wristwatch Form */}
      <form onSubmit={handleAddWatch} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="watch-name" className="block text-xs font-semibold text-[#141416]">
                Watch Name *
              </label>
              <input
                id="watch-name"
                type="text"
                required
                maxLength={CUSTOM_WATCH_LIMITS.nameMax}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rolex Datejust Emerald Dial"
                className="mt-1.5 w-full rounded-lg border border-[#141416]/20 bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#141416] placeholder:text-[#7D786E] focus:outline-2 focus:outline-[#8A6721]"
              />
            </div>

            <div>
              <label htmlFor="watch-brand" className="block text-xs font-semibold text-[#141416]">
                Brand / Collection *
              </label>
              <input
                id="watch-brand"
                type="text"
                required
                list="watch-brand-suggestions"
                maxLength={CUSTOM_WATCH_LIMITS.brandLabelMax}
                value={brandLabel}
                onChange={(e) => setBrandLabel(e.target.value)}
                placeholder="e.g. Rolex 904L or Ultra Combo"
                className="mt-1.5 w-full rounded-lg border border-[#141416]/20 bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#141416] placeholder:text-[#7D786E] focus:outline-2 focus:outline-[#8A6721]"
              />
              <datalist id="watch-brand-suggestions">
                {WATCH_COLLECTIONS.map((col) => (
                  <option key={col.id} value={col.label} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="watch-code" className="block text-xs font-semibold text-[#141416]">
                Model Code *
              </label>
              <input
                id="watch-code"
                type="text"
                required
                maxLength={CUSTOM_WATCH_LIMITS.modelCodeMax}
                value={modelCode}
                onChange={(e) => setModelCode(e.target.value)}
                placeholder="e.g. TW-104"
                className="mt-1.5 w-full rounded-lg border border-[#141416]/20 bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#141416] tabular-nums placeholder:text-[#7D786E] focus:outline-2 focus:outline-[#8A6721]"
              />
            </div>

            <div>
              <label htmlFor="watch-colorway" className="block text-xs font-semibold text-[#141416]">
                Colorway / Finish *
              </label>
              <input
                id="watch-colorway"
                type="text"
                required
                maxLength={CUSTOM_WATCH_LIMITS.colorwayMax}
                value={colorway}
                onChange={(e) => setColorway(e.target.value)}
                placeholder="e.g. Silver Steel · Emerald Dial"
                className="mt-1.5 w-full rounded-lg border border-[#141416]/20 bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#141416] placeholder:text-[#7D786E] focus:outline-2 focus:outline-[#8A6721]"
              />
            </div>

            <div>
              <label htmlFor="watch-strap" className="block text-xs font-semibold text-[#141416]">
                Strap / Bracelet *
              </label>
              <input
                id="watch-strap"
                type="text"
                required
                maxLength={CUSTOM_WATCH_LIMITS.strapTypeMax}
                value={strapType}
                onChange={(e) => setStrapType(e.target.value)}
                placeholder="e.g. Stainless Steel Jubilee"
                className="mt-1.5 w-full rounded-lg border border-[#141416]/20 bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#141416] placeholder:text-[#7D786E] focus:outline-2 focus:outline-[#8A6721]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="watch-price" className="block text-xs font-semibold text-[#141416]">
                Price (Optional)
              </label>
              <input
                id="watch-price"
                type="text"
                maxLength={CUSTOM_WATCH_LIMITS.priceLabelMax}
                value={priceLabel}
                onChange={(e) => setPriceLabel(e.target.value)}
                placeholder="e.g. ₦65,000 (leave blank for WhatsApp quote)"
                className="mt-1.5 w-full rounded-lg border border-[#141416]/20 bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#141416] placeholder:text-[#7D786E] focus:outline-2 focus:outline-[#8A6721]"
              />
            </div>

            <div>
              <label
                htmlFor="watch-highlights"
                className="block text-xs font-semibold text-[#141416]"
              >
                Key Highlights (up to 3, comma-separated)
              </label>
              <input
                id="watch-highlights"
                type="text"
                value={highlightsRaw}
                onChange={(e) => setHighlightsRaw(e.target.value)}
                placeholder="e.g. Sapphire glass, Luminous hands, Box included"
                className="mt-1.5 w-full rounded-lg border border-[#141416]/20 bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#141416] placeholder:text-[#7D786E] focus:outline-2 focus:outline-[#8A6721]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#141416] cursor-pointer">
              <input
                type="checkbox"
                checked={featuredOnLanding}
                onChange={(e) => setFeaturedOnLanding(e.target.checked)}
                className="h-4 w-4 rounded border-[#141416]/30 accent-[#8A6721]"
              />
              <span>Publish directly on Landing Page</span>
            </label>

            <button
              type="submit"
              disabled={submitting || imageBusy}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#141416] px-5 py-2.5 text-xs font-semibold text-[#F7F5F0] transition-colors hover:bg-[#27272B] disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-[#D4AC56]" aria-hidden="true" />
              <span>{submitting ? 'Publishing...' : 'Add Watch to Landing Page'}</span>
            </button>
          </div>
        </div>

        {/* Watch Image Upload & Preview Column */}
        <div className="space-y-3 lg:col-span-4">
          <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#141416]/15 bg-[#FAF9F6]">
            {image ? (
              <img
                src={image}
                alt={name || 'Watch preview'}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-[#6B675E]">
                <Watch className="h-7 w-7 text-[#8A6721]" aria-hidden="true" />
                <p className="mt-2 text-xs font-medium text-[#141416]">Watch Photo Preview</p>
                <p className="mt-0.5 text-[11px]">Upload a photo or paste an HTTPS link below.</p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="watch-photo-upload"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#141416]/20 bg-white px-4 py-2 text-xs font-semibold text-[#141416] hover:bg-[#EDEAE2] cursor-pointer"
            >
              <ImagePlus className="h-3.5 w-3.5 text-[#8A6721]" aria-hidden="true" />
              <span>{imageBusy ? 'Processing Photo...' : 'Upload Watch Photo'}</span>
              <input
                id="watch-photo-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageFileChange}
                className="sr-only"
              />
            </label>

            <div>
              <label htmlFor="watch-image-url" className="sr-only">
                Or paste HTTPS image link
              </label>
              <input
                id="watch-image-url"
                type="text"
                value={image.startsWith('data:') ? '' : image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="Or paste https:// image URL..."
                className="w-full rounded-lg border border-[#141416]/20 bg-[#FAF9F6] px-3 py-2 text-xs text-[#141416] placeholder:text-[#7D786E] focus:outline-2 focus:outline-[#8A6721]"
              />
            </div>
          </div>
        </div>
      </form>

      {formError && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
        >
          {formError}
        </p>
      )}

      {/* Existing Added Watches List */}
      <div className="mt-8 border-t border-[#141416]/10 pt-6">
        {loading ? (
          <p className="py-6 text-center text-sm text-[#5C5952]">
            Loading landing page wristwatches...
          </p>
        ) : watches.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#141416]/15 bg-[#FAF9F6] p-8 text-center">
            <p className="text-sm font-medium text-[#141416]">
              No extra wristwatches added to the landing page yet
            </p>
            <p className="mt-1 text-xs text-[#5C5952]">
              Use the form above to add new wristwatches and they will appear live on your
              landing page immediately.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#141416]/10">
            {watches.map((watch) => (
              <div
                key={watch.id}
                className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg border border-[#141416]/10 bg-[#FAF9F6]">
                    <img
                      src={watch.image}
                      alt={watch.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#8A6721]">
                      {watch.brandLabel} · {watch.modelCode} ·{' '}
                      {watch.featuredOnLanding ? 'Visible on Landing' : 'Hidden Draft'} ·{' '}
                      {watch.inStock ? 'In Stock' : 'Sold Out'}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-[#141416]">
                      {watch.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#5C5952]">
                      {watch.colorway} · {watch.strapType}
                      {watch.priceLabel ? ` · ${watch.priceLabel}` : ' · WhatsApp Quote'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyWatchId === watch.id}
                    onClick={() => handleToggleLandingVisibility(watch)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#141416]/20 bg-white px-3 py-1.5 text-xs font-medium text-[#141416] hover:bg-[#EDEAE2] disabled:opacity-50 cursor-pointer"
                  >
                    {watch.featuredOnLanding ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hide from Landing</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5 text-[#8A6721]" aria-hidden="true" />
                        <span>Show on Landing</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={busyWatchId === watch.id}
                    onClick={() => handleToggleStock(watch)}
                    className="rounded-lg border border-[#141416]/20 bg-white px-3 py-1.5 text-xs font-medium text-[#141416] hover:bg-[#EDEAE2] disabled:opacity-50 cursor-pointer"
                  >
                    {watch.inStock ? 'Mark Sold Out' : 'Mark In Stock'}
                  </button>

                  <button
                    type="button"
                    disabled={busyWatchId === watch.id}
                    onClick={() => setPendingDeleteWatch(watch)}
                    aria-label={`Delete watch ${watch.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#141416]/15 text-[#5C5952] hover:bg-red-50 hover:text-red-700 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Explicit Confirmation Dialog for Watch Deletion */}
      {pendingDeleteWatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-watch-title"
            className="w-full max-w-md rounded-2xl border border-[#141416]/15 bg-white p-6 shadow-xl"
          >
            <h3 id="delete-watch-title" className="font-display text-xl font-semibold text-[#141416]">
              Remove &ldquo;{pendingDeleteWatch.name}&rdquo;?
            </h3>
            <p className="mt-2 text-sm text-[#4E4C46]">
              This removes {pendingDeleteWatch.modelCode} from your landing page and watch store
              database permanently.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPendingDeleteWatch(null)}
                className="rounded-lg border border-[#141416]/20 bg-white px-4 py-2 text-xs font-semibold text-[#141416] hover:bg-[#EDEAE2] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
              >
                Delete Watch
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
