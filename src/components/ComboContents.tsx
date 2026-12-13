import { Check } from 'lucide-react';
import { EXECUTIVE_ACCESSORIES, SMART_DEVICES } from '../data/gp9Catalog';
import { OFFER_PRICE_NGN, formatNaira } from '../utils/orderPricing';

interface ComboContentsProps {
  onOrderClick: () => void;
  offerPriceNgn?: number;
}

export function ComboContents({
  onOrderClick,
  offerPriceNgn = OFFER_PRICE_NGN,
}: ComboContentsProps) {
  return (
    <section id="package" className="bg-[#F7F5F0] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-[#8A6721] uppercase">
            Complete Box Breakdown
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#141416] text-balance sm:text-4xl">
            Every Piece Inside the GP-9 Valued Combo
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#4E4C46]">
            Built for gifting or personal rotation: two distinct smartwatches with purpose-fitted
            straps alongside three everyday executive essentials.
          </p>
        </div>

        {/* Two Upgraded Smart Devices */}
        <div id="watches" className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {SMART_DEVICES.map((device) => (
            <article
              key={device.id}
              className="flex flex-col justify-between rounded-xl border border-[#141416]/12 bg-white p-6 sm:p-8"
            >
              <div>
                <div className="flex items-center justify-between gap-4 border-b border-[#141416]/10 pb-4">
                  <span className="text-xs font-semibold tracking-wider text-[#8A6721] uppercase tabular-nums">
                    Device {device.number}
                  </span>
                  <span className="text-xs font-medium text-[#5C5952]">
                    1 Dedicated Strap Included
                  </span>
                </div>

                <h3 className="mt-5 font-display text-2xl font-semibold text-[#141416]">
                  {device.title}
                </h3>
                <p className="mt-1 text-sm font-medium text-[#6B675E]">{device.subtitle}</p>
                <p className="mt-4 text-sm leading-relaxed text-[#3F3D38]">{device.description}</p>
              </div>

              <ul className="mt-6 space-y-2 border-t border-[#141416]/10 pt-5">
                {device.highlights.map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-[#141416]">
                    <Check className="h-4 w-4 shrink-0 text-[#8A6721]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        {/* Flat-Lay Real Photo + 3 Executive Accessories */}
        <div className="mt-8 grid grid-cols-1 gap-8 rounded-xl border border-[#141416]/12 bg-white p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-[#141416]/10 bg-[#EDEAE2] aspect-[4/3]">
              <img
                src="/assets/aistudio/PHOTO-2026-12-05-13-08-27_fc74a53b.jpg"
                alt="HainoTeko GP-9 full tray showing Series smartwatch, Round smartwatch, dedicated straps, pen, wallet, belt, and dual chargers"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <p className="mt-3 text-xs text-[#5C5952]">
              Actual GP-9 tray layout: two smartwatches, matching straps, dual magnetic chargers,
              executive pen, wallet, and gold-buckle belt.
            </p>
          </div>

          <div className="lg:col-span-6">
            <p className="text-xs font-semibold tracking-wider text-[#8A6721] uppercase">
              Matched Executive Trio
            </p>
            <h3 className="mt-2 font-display text-2xl font-semibold text-[#141416]">
              Plus Pen, Leather Wallet &amp; Designer Belt
            </h3>

            <div className="mt-5 divide-y divide-[#141416]/10">
              {EXECUTIVE_ACCESSORIES.map((item) => (
                <div key={item.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h4 className="text-base font-semibold text-[#141416]">
                      {item.number}. {item.title}
                    </h4>
                    <span className="text-xs text-[#6B675E]">{item.subtitle}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4E4C46]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-7 pt-2">
              <button
                type="button"
                onClick={onOrderClick}
                className="w-full rounded-lg bg-[#141416] px-6 py-3.5 text-sm font-semibold text-[#F7F5F0] transition-colors hover:bg-[#27272B] sm:w-auto cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A6721] tabular-nums"
              >
                Reserve Your 5-Piece Combo — {formatNaira(offerPriceNgn)}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
