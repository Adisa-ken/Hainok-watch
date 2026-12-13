import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroShowcase } from './components/HeroShowcase';
import { ComboContents } from './components/ComboContents';
import { WatchCapabilities } from './components/WatchCapabilities';
import { OfferAndProof } from './components/OfferAndProof';
import { Footer } from './components/Footer';
import { CheckoutModal } from './components/CheckoutModal';
import { AdminDashboard } from './components/AdminDashboard';
import { ShopWatchesPage } from './components/ShopWatchesPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { resolveAppView, type AppView } from './utils/appRoute';
import { initGoogleAnalytics, trackBeginCheckout, trackPageView } from './utils/analytics';
import { DEFAULT_STORE_PRICING, type StoreGp9Pricing } from './utils/orderPricing';
import type { CustomWatchRecord } from './utils/customWatchCore';
import type { CatalogWatchPriceRecord } from './utils/productPricingCore';
import { fetchFeaturedLandingWatches } from './services/watchesService';
import { fetchCatalogWatchPrices, fetchStoreGp9Pricing } from './services/pricingService';

function getInitialView(): AppView {
  if (typeof window === 'undefined') return 'sales';
  return resolveAppView(window.location.pathname, window.location.search);
}

export default function App() {
  const [view, setView] = useState<AppView>(getInitialView);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [customWatches, setCustomWatches] = useState<CustomWatchRecord[]>([]);
  const [storePricing, setStorePricing] = useState<StoreGp9Pricing>(DEFAULT_STORE_PRICING);
  const [catalogWatchPrices, setCatalogWatchPrices] = useState<
    Record<string, CatalogWatchPriceRecord>
  >({});

  useEffect(() => {
    initGoogleAnalytics();
    const handlePopState = () => {
      setView(getInitialView());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    trackPageView(view);
    if (view !== 'admin') {
      let active = true;
      void Promise.all([
        fetchFeaturedLandingWatches(),
        fetchStoreGp9Pricing(),
        fetchCatalogWatchPrices(),
      ]).then(([items, gp9Pricing, watchPrices]) => {
        if (!active) return;
        setCustomWatches(items);
        setStorePricing(gp9Pricing);
        setCatalogWatchPrices(watchPrices);
      });
      return () => {
        active = false;
      };
    }
  }, [view]);

  const openCheckout = () => {
    trackBeginCheckout(1, storePricing.offerPriceNgn, view);
    setIsCheckoutOpen(true);
  };
  const closeCheckout = () => setIsCheckoutOpen(false);

  const navigateToView = (nextView: AppView) => {
    setView(nextView);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('view');
      url.pathname = nextView === 'admin' ? '/admin' : nextView === 'shop' ? '/shop' : '/';
      window.history.pushState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  return (
    <ErrorBoundary>
      {view === 'admin' ? (
        <AdminDashboard onBackToSales={() => navigateToView('sales')} />
      ) : view === 'shop' ? (
        <>
          <ShopWatchesPage
            onBackToSales={() => navigateToView('sales')}
            onOrderGp9Click={openCheckout}
            customWatches={customWatches}
            storePricing={storePricing}
            catalogWatchPrices={catalogWatchPrices}
          />
          <CheckoutModal
            isOpen={isCheckoutOpen}
            onClose={closeCheckout}
            storePricing={storePricing}
          />
        </>
      ) : (
        <div className="min-h-screen bg-[#F7F5F0] text-[#141416]">
          <Navbar
            onOrderClick={openCheckout}
            onShopMoreClick={() => navigateToView('shop')}
            offerPriceNgn={storePricing.offerPriceNgn}
          />

          <main>
            <HeroShowcase
              onOrderClick={openCheckout}
              onShopMoreClick={() => navigateToView('shop')}
              storePricing={storePricing}
              customWatchesCount={customWatches.length}
            />
            <ComboContents
              onOrderClick={openCheckout}
              offerPriceNgn={storePricing.offerPriceNgn}
            />
            <WatchCapabilities />
            <OfferAndProof
              onOrderClick={openCheckout}
              onShopMoreClick={() => navigateToView('shop')}
              customWatches={customWatches}
              storePricing={storePricing}
            />
          </main>

          <Footer
            onOrderClick={openCheckout}
            onShopMoreClick={() => navigateToView('shop')}
            storePricing={storePricing}
          />

          <CheckoutModal
            isOpen={isCheckoutOpen}
            onClose={closeCheckout}
            storePricing={storePricing}
          />
        </div>
      )}
    </ErrorBoundary>
  );
}
