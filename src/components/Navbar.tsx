import { OFFER_PRICE_NGN, formatNaira } from '../utils/orderPricing';

interface NavbarProps {
  onOrderClick: () => void;
  onShopMoreClick: () => void;
  offerPriceNgn?: number;
}

export function Navbar({
  onOrderClick,
  onShopMoreClick,
  offerPriceNgn = OFFER_PRICE_NGN,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#121215]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <a
          href="#top"
          className="font-display text-lg font-semibold tracking-tight text-[#F7F5F0] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AC56]"
        >
          HainoTeko GP-9
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#D6D2C9]"
        >
          <a
            href="#package"
            className="hover:text-[#F7F5F0] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AC56]"
          >
            Package
          </a>
          <a
            href="#watches"
            className="hover:text-[#F7F5F0] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AC56]"
          >
            Watches
          </a>
          <a
            href="#features"
            className="hover:text-[#F7F5F0] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AC56]"
          >
            Features
          </a>
          <a
            href="#delivery"
            className="hover:text-[#F7F5F0] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AC56]"
          >
            Delivery
          </a>
          <a
            href="/shop"
            onClick={(e) => {
              e.preventDefault();
              onShopMoreClick();
            }}
            className="text-[#D4AC56] hover:text-[#F7F5F0] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AC56]"
          >
            Shop More
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOrderClick}
            className="rounded-lg bg-[#D4AC56] px-4 py-2.5 text-sm font-semibold text-[#121215] transition-colors hover:bg-[#E0BC6C] whitespace-nowrap shrink-0 tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F5F0]"
          >
            Order {formatNaira(offerPriceNgn)}
          </button>
        </div>
      </div>
    </header>
  );
}
