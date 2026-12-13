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
import { OFFER_PRICE_NGN } from './utils/orderPricing';
import type { CustomWatchRecord } from './utils/customWatchCore';
import { fetchFeaturedLandingWatches } from './services/watchesService';

function getInitialView(): AppView {
  if (typeof window === 'undefined') return 'sales';
  return resolveAppView(window.location.pathname, window.location.search);
}

export default function App() {
  const [view, setView] = useState<AppView>(getInitialView);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [customWatches, setCustomWatches] = useState<CustomWatchRecord[]>([]);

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
      void fetchFeaturedLandingWatches().then((items) => {
        if (active) {
          setCustomWatches(items);
        }
      });
      return () => {
        active = false;
      };
    }
  }, [view]);

  const openCheckout = () => {
    trackBeginCheckout(1, OFFER_PRICE_NGN, view);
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
          />
          <CheckoutModal isOpen={isCheckoutOpen} onClose={closeCheckout} />
        </>
      ) : (
        <div className="min-h-screen bg-[#F7F5F0] text-[#141416]">
          <Navbar
            onOrderClick={openCheckout}
            onShopMoreClick={() => navigateToView('shop')}
          />

          <main>
            <HeroShowcase
              onOrderClick={openCheckout}
              onShopMoreClick={() => navigateToView('shop')}
            />
            <ComboContents onOrderClick={openCheckout} />
            <WatchCapabilities />
            <OfferAndProof
              onOrderClick={openCheckout}
              onShopMoreClick={() => navigateToView('shop')}
              customWatches={customWatches}
            />
          </main>

          <Footer
            onOrderClick={openCheckout}
            onShopMoreClick={() => navigateToView('shop')}
            onAdminClick={() => navigateToView('admin')}
          />

          <CheckoutModal isOpen={isCheckoutOpen} onClose={closeCheckout} />
        </div>
      )}
    </ErrorBoundary>
  );
}
