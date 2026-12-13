import { SALES_WHATSAPP_NUMBER } from './orderPricing';

export const CUSTOM_WATCH_LIMITS = {
  modelCodeMin: 2,
  modelCodeMax: 24,
  modelCodePattern: /^[A-Za-z0-9_-]{2,24}$/,
  nameMin: 2,
  nameMax: 100,
  brandLabelMin: 2,
  brandLabelMax: 60,
  colorwayMin: 2,
  colorwayMax: 120,
  strapTypeMin: 2,
  strapTypeMax: 80,
  priceLabelMax: 40,
  highlightMin: 2,
  highlightMax: 120,
  highlightsMaxCount: 3,
  imageMin: 10,
  imageMax: 250000,
} as const;

const SAFE_IMAGE_URL_PATTERN =
  /^(https:\/\/\S+|\/assets\/[A-Za-z0-9_./-]+|data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+)$/;

export interface CustomWatchFormInput {
  modelCode: string;
  name: string;
  brandLabel: string;
  colorway: string;
  strapType: string;
  priceLabel: string;
  highlightsRaw: string;
  image: string;
  featuredOnLanding: boolean;
  inStock: boolean;
}

export interface SanitizedCustomWatchInput {
  modelCode: string;
  name: string;
  brandLabel: string;
  colorway: string;
  strapType: string;
  priceLabel: string;
  highlights: string[];
  image: string;
  featuredOnLanding: boolean;
  inStock: boolean;
}

export interface CustomWatchRecord extends SanitizedCustomWatchInput {
  id: string;
  createdBy: string;
  createdAtMs: number;
}

export function isValidWatchImageUri(image: string): boolean {
  const trimmed = image.trim();
  if (
    trimmed.length < CUSTOM_WATCH_LIMITS.imageMin ||
    trimmed.length > CUSTOM_WATCH_LIMITS.imageMax
  ) {
    return false;
  }
  return SAFE_IMAGE_URL_PATTERN.test(trimmed);
}

export function parseWatchHighlightsInput(raw: string): string[] {
  const parts = raw
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter((item) => item.length >= CUSTOM_WATCH_LIMITS.highlightMin)
    .map((item) => item.slice(0, CUSTOM_WATCH_LIMITS.highlightMax));

  if (parts.length === 0) {
    return ['Factory-boxed watch ready for Lagos dispatch'];
  }
  return parts.slice(0, CUSTOM_WATCH_LIMITS.highlightsMaxCount);
}

export function validateCustomWatchInput(
  input: CustomWatchFormInput,
): { ok: true; payload: SanitizedCustomWatchInput } | { ok: false; error: string } {
  const modelCode = input.modelCode.trim().slice(0, CUSTOM_WATCH_LIMITS.modelCodeMax);
  const name = input.name.trim().slice(0, CUSTOM_WATCH_LIMITS.nameMax);
  const brandLabel = input.brandLabel.trim().slice(0, CUSTOM_WATCH_LIMITS.brandLabelMax);
  const colorway = input.colorway.trim().slice(0, CUSTOM_WATCH_LIMITS.colorwayMax);
  const strapType = input.strapType.trim().slice(0, CUSTOM_WATCH_LIMITS.strapTypeMax);
  const priceLabel = input.priceLabel.trim().slice(0, CUSTOM_WATCH_LIMITS.priceLabelMax);
  const image = input.image.trim();
  const highlights = parseWatchHighlightsInput(input.highlightsRaw);

  if (
    modelCode.length < CUSTOM_WATCH_LIMITS.modelCodeMin ||
    !CUSTOM_WATCH_LIMITS.modelCodePattern.test(modelCode)
  ) {
    return {
      ok: false,
      error: 'Model code must be 2–24 characters using letters, numbers, dashes, or underscores.',
    };
  }
  if (name.length < CUSTOM_WATCH_LIMITS.nameMin) {
    return { ok: false, error: 'Please enter the watch name (at least 2 characters).' };
  }
  if (brandLabel.length < CUSTOM_WATCH_LIMITS.brandLabelMin) {
    return { ok: false, error: 'Please enter the brand or collection name.' };
  }
  if (colorway.length < CUSTOM_WATCH_LIMITS.colorwayMin) {
    return { ok: false, error: 'Please enter the colorway or dial finish.' };
  }
  if (strapType.length < CUSTOM_WATCH_LIMITS.strapTypeMin) {
    return { ok: false, error: 'Please enter the strap or bracelet type.' };
  }
  if (!isValidWatchImageUri(image)) {
    return {
      ok: false,
      error:
        'Upload a watch photo or provide a valid https:// or /assets/ image link (compressed under 250 KB).',
    };
  }

  return {
    ok: true,
    payload: {
      modelCode,
      name,
      brandLabel,
      colorway,
      strapType,
      priceLabel,
      highlights,
      image,
      featuredOnLanding: Boolean(input.featuredOnLanding),
      inStock: Boolean(input.inStock),
    },
  };
}

export function generateSuggestedModelCode(seed = Date.now()): string {
  const num = 100 + (Math.abs(Math.floor(seed)) % 900);
  return `TW-${num}`;
}

export function buildCustomWatchWhatsAppUrl(
  watch: Pick<CustomWatchRecord, 'name' | 'brandLabel' | 'modelCode' | 'colorway' | 'priceLabel'>,
): string {
  const priceNote = watch.priceLabel ? ` (Listed: ${watch.priceLabel})` : '';
  const text = `Hello Sales Manager, I saw the ${watch.brandLabel} — ${watch.name} [${watch.modelCode}] (${watch.colorway})${priceNote} on your website. Is it available and what is the delivery timeline?`;
  return `https://wa.me/${SALES_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
