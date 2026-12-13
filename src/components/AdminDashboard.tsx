import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  FileSpreadsheet,
  LogOut,
  MessageCircle,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  googleSignIn,
  initAuth,
  isAdminUser,
  logoutAdmin,
} from '../firebase';
import {
  appendOrdersToSheet,
  createOrdersSpreadsheet,
  extractSpreadsheetId,
  inspectSpreadsheet,
  overwriteSheetWithAllOrders,
} from '../services/googleSheetsService';
import {
  deleteOrderRecord,
  getSheetsConfig,
  markOrdersSynced,
  saveSheetsConfig,
  subscribeToOrders,
  updateOrderStatus,
  type OrderStatus,
  type SheetsSyncConfig,
  type StoredCustomerOrder,
} from '../services/ordersService';
import { formatNaira } from '../utils/orderPricing';
import { buildCsvFilename, buildOrdersCsv } from '../utils/ordersCsv';
import { AdminWatchesManager } from './AdminWatchesManager';
import { AdminPricingManager } from './AdminPricingManager';

interface AdminDashboardProps {
  onBackToSales: () => void;
}

type ConfirmAction =
  | { type: 'rebuild-sheet' }
  | { type: 'delete-order'; order: StoredCustomerOrder };

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'dispatched', label: 'Dispatched' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

function formatCustomerWhatsAppUrl(phone: string, orderCode: string, fullName: string): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.startsWith('0') ? `234${digits.slice(1)}` : digits;
  const text = `Hello ${fullName}, this is the HainoTeko GP-9 Sales Manager confirming your order #${orderCode}.`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

function formatGoogleSignInError(err: unknown): string {
  const message =
    err instanceof Error ? err.message : 'Google Sign-In failed. Please try again.';
  if (message.includes('auth/unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Google Sign-In is blocked on "${host}" because it is not listed under Firebase Console → Authentication → Settings → Authorized domains yet (and ensure HTTPS is enabled on your domain).`;
  }
  if (message.includes('auth/popup-blocked')) {
    return 'Your browser blocked the Google Sign-In popup. Allow popups for this site or open the Admin Console in a full browser tab and try again.';
  }
  if (message.includes('auth/popup-closed-by-user')) {
    return 'Google Sign-In was cancelled before finishing. Click Sign in with Google to try again.';
  }
  return message;
}

export function AdminDashboard({ onBackToSales }: AdminDashboardProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [orders, setOrders] = useState<StoredCustomerOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [sheetsConfig, setSheetsConfig] = useState<SheetsSyncConfig | null>(null);
  const [sheetInput, setSheetInput] = useState('');
  const [sheetsBusy, setSheetsBusy] = useState(false);
  const [sheetsMessage, setSheetsMessage] = useState<string | null>(null);
  const [sheetsError, setSheetsError] = useState<string | null>(null);
  const [csvNotice, setCsvNotice] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

  const adminAuthorized = isAdminUser(user);

  useEffect(() => {
    const unsubscribe = initAuth(({ user: nextUser, accessToken: nextToken }) => {
      setUser(nextUser);
      setAccessToken(nextToken);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !adminAuthorized) {
      setOrders([]);
      return;
    }

    setOrdersLoading(true);
    setOrdersError(null);

    const unsubscribe = subscribeToOrders(
      (nextOrders) => {
        setOrders(nextOrders);
        setOrdersLoading(false);
      },
      (err) => {
        setOrdersError(err.message);
        setOrdersLoading(false);
      },
    );

    getSheetsConfig()
      .then((cfg) => setSheetsConfig(cfg))
      .catch((err) => {
        setSheetsError(err instanceof Error ? err.message : 'Unable to load Google Sheets config.');
      });

    return unsubscribe;
  }, [authReady, adminAuthorized]);

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setAccessToken(result.accessToken);
    } catch (err) {
      setAuthError(formatGoogleSignInError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await logoutAdmin();
    setUser(null);
    setAccessToken(null);
    setSheetsMessage(null);
    setSheetsError(null);
  };

  const handleCreateNewSheet = async () => {
    if (!accessToken || !user?.email) {
      setSheetsError('Please reconnect Google Sheets permission first.');
      return;
    }
    setSheetsBusy(true);
    setSheetsError(null);
    setSheetsMessage(null);
    try {
      const createdConfig = await createOrdersSpreadsheet(accessToken, user.email);
      await saveSheetsConfig(createdConfig);
      setSheetsConfig(createdConfig);
      setSheetsMessage(`Created and linked "${createdConfig.spreadsheetTitle}".`);
    } catch (err) {
      setSheetsError(
        err instanceof Error ? err.message : 'Failed to create Google Spreadsheet.',
      );
    } finally {
      setSheetsBusy(false);
    }
  };

  const handleLinkExistingSheet = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!accessToken || !user?.email) {
      setSheetsError('Please reconnect Google Sheets permission first.');
      return;
    }
    const spreadsheetId = extractSpreadsheetId(sheetInput);
    if (!spreadsheetId) {
      setSheetsError('Paste a valid Google Sheets URL or Spreadsheet ID.');
      return;
    }

    setSheetsBusy(true);
    setSheetsError(null);
    setSheetsMessage(null);
    try {
      const inspected = await inspectSpreadsheet(accessToken, spreadsheetId, user.email);
      await saveSheetsConfig(inspected);
      setSheetsConfig(inspected);
      setSheetInput('');
      setSheetsMessage(`Connected to "${inspected.spreadsheetTitle}" (${inspected.sheetName}).`);
    } catch (err) {
      setSheetsError(
        err instanceof Error
          ? err.message
          : 'Could not access this spreadsheet. Verify you have edit permission.',
      );
    } finally {
      setSheetsBusy(false);
    }
  };

  const unsyncedOrders = useMemo(
    () => orders.filter((order) => !order.syncedToSheet),
    [orders],
  );

  const handleSyncUnsynced = async () => {
    if (!accessToken || !sheetsConfig) return;
    if (unsyncedOrders.length === 0) {
      setSheetsMessage('All orders are already synced to Google Sheets.');
      return;
    }

    setSheetsBusy(true);
    setSheetsError(null);
    setSheetsMessage(null);
    try {
      // Chronological order (oldest unsynced first)
      const chronological = [...unsyncedOrders].reverse();
      const appended = await appendOrdersToSheet(accessToken, sheetsConfig, chronological);
      await markOrdersSynced(chronological.map((o) => o.id));
      setSheetsMessage(`Appended ${appended} new order(s) to "${sheetsConfig.spreadsheetTitle}".`);
    } catch (err) {
      setSheetsError(err instanceof Error ? err.message : 'Failed to append rows to Google Sheets.');
    } finally {
      setSheetsBusy(false);
    }
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    const current = confirmAction;
    setConfirmAction(null);

    if (current.type === 'rebuild-sheet') {
      if (!accessToken || !sheetsConfig) return;
      setSheetsBusy(true);
      setSheetsError(null);
      setSheetsMessage(null);
      try {
        const chronological = [...orders].reverse();
        const count = await overwriteSheetWithAllOrders(accessToken, sheetsConfig, chronological);
        await markOrdersSynced(chronological.map((o) => o.id));
        setSheetsMessage(`Rebuilt "${sheetsConfig.spreadsheetTitle}" with ${count} total order(s).`);
      } catch (err) {
        setSheetsError(err instanceof Error ? err.message : 'Failed to rebuild Google Sheet.');
      } finally {
        setSheetsBusy(false);
      }
    } else if (current.type === 'delete-order') {
      try {
        await deleteOrderRecord(current.order.id);
      } catch (err) {
        setOrdersError(err instanceof Error ? err.message : 'Failed to delete order.');
      }
    }
  };

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        order.orderCode.toLowerCase().includes(q) ||
        order.fullName.toLowerCase().includes(q) ||
        order.phone.toLowerCase().includes(q) ||
        order.address.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, searchQuery]);

  const metrics = useMemo(() => {
    const totalRevenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    const pendingCount = orders.filter((o) => o.status === 'pending').length;
    const activeCount = orders.filter(
      (o) => o.status === 'confirmed' || o.status === 'dispatched',
    ).length;
    return {
      totalOrders: orders.length,
      pendingCount,
      activeCount,
      totalRevenue,
    };
  }, [orders]);

  const handleExportCsv = () => {
    if (filteredOrders.length === 0) return;

    const csvContent = buildOrdersCsv(filteredOrders);
    const filename = buildCsvFilename(statusFilter);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setCsvNotice(`Downloaded ${filteredOrders.length} order(s) to ${filename}.`);
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#141416]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#121215]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <span className="font-display text-lg font-semibold tracking-tight text-[#F7F5F0] whitespace-nowrap shrink-0">
            HainoTeko GP-9
          </span>

          <nav aria-label="Admin sections" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#D6D2C9]">
            <a href="#orders-overview" className="hover:text-[#F7F5F0] whitespace-nowrap shrink-0">
              Orders
            </a>
            <a href="#landing-watches" className="hover:text-[#F7F5F0] whitespace-nowrap shrink-0">
              Wristwatches
            </a>
            <a href="#product-pricing" className="hover:text-[#F7F5F0] whitespace-nowrap shrink-0">
              Prices
            </a>
            <a href="#sheets-sync" className="hover:text-[#F7F5F0] whitespace-nowrap shrink-0">
              Google Sheets
            </a>
          </nav>

          <button
            type="button"
            onClick={onBackToSales}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D4AC56] px-4 py-2 text-xs font-semibold text-[#121215] transition-colors hover:bg-[#E0BC6C] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Sales Page</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {!authReady ? (
          <div className="rounded-xl border border-[#141416]/12 bg-white p-10 text-center">
            <p className="text-sm text-[#5C5952]">Checking store session...</p>
          </div>
        ) : !user ? (
          <section className="mx-auto max-w-lg rounded-2xl border border-[#141416]/12 bg-white p-8 text-center">
            <p className="text-xs font-semibold tracking-wider text-[#8A6721] uppercase">
              Store Owner Access
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-[#141416]">
              Orders &amp; Google Sheets Console
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#4E4C46]">
              Sign in with your authorized store owner Google account to view customer orders saved
              in the database and sync them directly to Google Sheets.
            </p>

            {authError && (
              <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
                {authError}
              </p>
            )}

            {/* Official Sign in with Google button */}
            <div className="mt-6 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={authLoading}
                className="inline-flex h-11 items-center gap-3 rounded-md border border-[#747775] bg-white px-4 text-sm font-medium text-[#1f1f1f] transition-colors hover:bg-[#f8fafd] disabled:opacity-60 cursor-pointer"
              >
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                <span>{authLoading ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>

              {typeof window !== 'undefined' && window.self !== window.top && (
                <a
                  href="/admin"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8A6721] underline-offset-4 hover:underline"
                >
                  <span>Open Admin in Full Browser Tab</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </section>
        ) : !adminAuthorized ? (
          <section className="mx-auto max-w-lg rounded-2xl border border-[#141416]/12 bg-white p-8 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#141416]">
              Restricted Admin View
            </h1>
            <p className="mt-2 text-sm text-[#4E4C46]">
              Signed in as <span className="font-semibold text-[#141416]">{user.email}</span>.
              Customer order records are restricted to the authorized store owner account.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg border border-[#141416]/20 bg-white px-4 py-2.5 text-sm font-medium text-[#141416] hover:bg-[#EDEAE2] cursor-pointer"
              >
                Sign Out
              </button>
              <button
                type="button"
                onClick={onBackToSales}
                className="rounded-lg bg-[#141416] px-5 py-2.5 text-sm font-semibold text-[#F7F5F0] cursor-pointer"
              >
                Return to Store
              </button>
            </div>
          </section>
        ) : (
          <div className="space-y-8">
            {/* Admin Header Row */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#8A6721] uppercase">
                  Live Store Operations
                </p>
                <h1 className="mt-1 font-display text-3xl font-semibold text-[#141416]">
                  GP-9 Customer Orders &amp; Sheets Sync
                </h1>
                <p className="mt-1 text-xs text-[#5C5952]">
                  Signed in as {user.email}
                </p>
              </div>

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 self-start rounded-lg border border-[#141416]/15 bg-white px-4 py-2.5 text-xs font-semibold text-[#141416] hover:bg-[#EDEAE2] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>

            {/* 4-Column KPI Strip */}
            <section
              id="orders-overview"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div className="rounded-xl border border-[#141416]/12 bg-white p-5">
                <p className="text-xs text-[#5C5952]">Total Orders Saved</p>
                <p className="mt-2 font-display text-3xl font-bold text-[#141416] tabular-nums">
                  {metrics.totalOrders}
                </p>
              </div>
              <div className="rounded-xl border border-[#141416]/12 bg-white p-5">
                <p className="text-xs text-[#5C5952]">Awaiting Confirmation</p>
                <p className="mt-2 font-display text-3xl font-bold text-[#8A6721] tabular-nums">
                  {metrics.pendingCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#141416]/12 bg-white p-5">
                <p className="text-xs text-[#5C5952]">Confirmed / Dispatched</p>
                <p className="mt-2 font-display text-3xl font-bold text-[#141416] tabular-nums">
                  {metrics.activeCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#141416]/12 bg-white p-5">
                <p className="text-xs text-[#5C5952]">Active Order Value</p>
                <p className="mt-2 font-display text-3xl font-bold text-[#141416] tabular-nums">
                  {formatNaira(metrics.totalRevenue)}
                </p>
              </div>
            </section>

            {/* Admin-Managed Landing Page Wristwatches */}
            <AdminWatchesManager authReady={authReady} adminAuthorized={adminAuthorized} />

            {/* Admin-Managed All Product Prices */}
            <AdminPricingManager authReady={authReady} adminAuthorized={adminAuthorized} />

            {/* Google Sheets Integration Panel */}
            <section
              id="sheets-sync"
              className="rounded-xl border border-[#141416]/12 bg-white p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <FileSpreadsheet className="mt-0.5 h-5 w-5 shrink-0 text-[#8A6721]" aria-hidden="true" />
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#141416]">
                      Google Sheets Sync
                    </h2>
                    <p className="mt-1 text-sm text-[#4E4C46]">
                      Send saved customer orders directly to a Google Spreadsheet for rider dispatch
                      and bookkeeping.
                    </p>
                  </div>
                </div>

                {!accessToken && (
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={authLoading}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#141416] px-4 py-2.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#27272B] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{authLoading ? 'Connecting...' : 'Authorize Google Sheets'}</span>
                  </button>
                )}
              </div>

              {sheetsError && (
                <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
                  {sheetsError}
                </p>
              )}

              {sheetsMessage && (
                <p className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{sheetsMessage}</span>
                </p>
              )}

              {accessToken && (
                <div className="mt-5 border-t border-[#141416]/10 pt-5">
                  {sheetsConfig ? (
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#141416]">
                          Connected: {sheetsConfig.spreadsheetTitle}
                        </p>
                        <p className="mt-0.5 text-xs text-[#5C5952]">
                          Worksheet Tab: {sheetsConfig.sheetName} · Unsynced Orders:{' '}
                          <span className="font-semibold text-[#141416] tabular-nums">
                            {unsyncedOrders.length}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={handleSyncUnsynced}
                          disabled={sheetsBusy}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {sheetsBusy
                              ? 'Syncing...'
                              : `Sync Unsynced (${unsyncedOrders.length})`}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmAction({ type: 'rebuild-sheet' })}
                          disabled={sheetsBusy || orders.length === 0}
                          className="rounded-lg border border-[#141416]/20 bg-white px-4 py-2.5 text-xs font-semibold text-[#141416] hover:bg-[#EDEAE2] disabled:opacity-50 cursor-pointer"
                        >
                          Rebuild Full Sheet
                        </button>

                        <a
                          href={sheetsConfig.spreadsheetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#141416]/20 bg-white px-4 py-2.5 text-xs font-semibold text-[#141416] hover:bg-[#EDEAE2]"
                        >
                          <span>Open Sheet</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
                      <div className="lg:col-span-5">
                        <button
                          type="button"
                          onClick={handleCreateNewSheet}
                          disabled={sheetsBusy}
                          className="w-full rounded-lg bg-[#141416] px-5 py-3 text-xs font-semibold text-[#F7F5F0] hover:bg-[#27272B] disabled:opacity-60 cursor-pointer"
                        >
                          {sheetsBusy ? 'Creating Sheet...' : 'Create New "GP-9 Orders" Google Sheet'}
                        </button>
                      </div>

                      <form
                        onSubmit={handleLinkExistingSheet}
                        className="flex flex-col gap-2 sm:flex-row lg:col-span-7"
                      >
                        <label htmlFor="existing-sheet-input" className="sr-only">
                          Existing Google Sheet URL or ID
                        </label>
                        <input
                          id="existing-sheet-input"
                          type="text"
                          value={sheetInput}
                          onChange={(e) => setSheetInput(e.target.value)}
                          placeholder="Or paste an existing Google Sheet URL or ID..."
                          className="flex-1 rounded-lg border border-[#141416]/20 bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#141416] placeholder:text-[#7D786E] focus:outline-2 focus:outline-[#8A6721]"
                        />
                        <button
                          type="submit"
                          disabled={sheetsBusy}
                          className="rounded-lg border border-[#141416]/20 bg-white px-4 py-2.5 text-xs font-semibold text-[#141416] hover:bg-[#EDEAE2] whitespace-nowrap cursor-pointer"
                        >
                          Link Sheet
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Orders Table */}
            <section className="rounded-xl border border-[#141416]/12 bg-white p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F3F0E9] p-1">
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      statusFilter === 'all' ? 'bg-[#141416] text-[#F7F5F0]' : 'text-[#4E4C46]'
                    }`}
                  >
                    All ({orders.length})
                  </button>
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStatusFilter(opt.value)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        statusFilter === opt.value
                          ? 'bg-[#141416] text-[#F7F5F0]'
                          : 'text-[#4E4C46]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="relative w-full md:w-64">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7D786E]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, phone, code..."
                      aria-label="Search orders"
                      className="w-full rounded-lg border border-[#141416]/20 bg-[#FAF9F6] py-2 pl-9 pr-3 text-xs text-[#141416] placeholder:text-[#7D786E] focus:outline-2 focus:outline-[#8A6721]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={filteredOrders.length === 0}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#141416]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#141416] transition-colors hover:bg-[#EDEAE2] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Export CSV ({filteredOrders.length})</span>
                  </button>
                </div>
              </div>

              {csvNotice && (
                <p
                  role="status"
                  className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800"
                >
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{csvNotice}</span>
                </p>
              )}

              {ordersError && (
                <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                  {ordersError}
                </p>
              )}

              {ordersLoading ? (
                <p className="py-10 text-center text-sm text-[#5C5952]">Loading saved orders...</p>
              ) : filteredOrders.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-medium text-[#141416]">No matching orders yet</p>
                  <p className="mt-1 text-xs text-[#5C5952]">
                    Every customer submission from the pop-up order form appears here automatically.
                  </p>
                </div>
              ) : (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#141416]/12 text-[#5C5952]">
                        <th className="py-3 pr-4 font-semibold">Order</th>
                        <th className="py-3 pr-4 font-semibold">Customer</th>
                        <th className="py-3 pr-4 font-semibold">Delivery Details</th>
                        <th className="py-3 pr-4 font-semibold">Qty &amp; Total</th>
                        <th className="py-3 pr-4 font-semibold">Sheet</th>
                        <th className="py-3 pr-4 font-semibold">Status</th>
                        <th className="py-3 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#141416]/10">
                      {filteredOrders.map((order) => (
                        <tr key={order.id} className="align-top">
                          <td className="py-3.5 pr-4">
                            <p className="font-semibold text-[#141416] tabular-nums">
                              #{order.orderCode}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#5C5952]">
                              {new Date(order.createdAtMs).toLocaleString('en-NG', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </p>
                          </td>

                          <td className="py-3.5 pr-4">
                            <p className="font-semibold text-[#141416]">{order.fullName}</p>
                            <p className="mt-0.5 text-[#4E4C46] tabular-nums">{order.phone}</p>
                            <a
                              href={formatCustomerWhatsAppUrl(
                                order.phone,
                                order.orderCode,
                                order.fullName,
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#14532D] hover:underline"
                            >
                              <MessageCircle className="h-3 w-3" aria-hidden="true" />
                              <span>Message Customer</span>
                            </a>
                          </td>

                          <td className="py-3.5 pr-4 max-w-xs">
                            <p className="font-medium text-[#141416]">{order.zoneLabel}</p>
                            <p className="mt-0.5 text-[#4E4C46]">{order.address}</p>
                            {order.note && (
                              <p className="mt-1 text-[11px] text-[#6B675E]">Note: {order.note}</p>
                            )}
                          </td>

                          <td className="py-3.5 pr-4">
                            <p className="font-semibold text-[#141416] tabular-nums">
                              {order.quantity} × {formatNaira(order.unitOfferPrice)}
                            </p>
                            <p className="mt-0.5 font-bold text-[#8A6721] tabular-nums">
                              Total: {formatNaira(order.total)}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#5C5952]">
                              {order.paymentMethod === 'cash-on-delivery'
                                ? 'Pay on Delivery'
                                : 'Bank Transfer'}
                            </p>
                          </td>

                          <td className="py-3.5 pr-4 text-[11px] font-medium">
                            {order.syncedToSheet ? (
                              <span className="text-emerald-700">Synced</span>
                            ) : (
                              <span className="text-[#6B675E]">Pending Sync</span>
                            )}
                          </td>

                          <td className="py-3.5 pr-4">
                            <label htmlFor={`status-${order.id}`} className="sr-only">
                              Order status for {order.orderCode}
                            </label>
                            <select
                              id={`status-${order.id}`}
                              value={order.status}
                              onChange={(e) =>
                                void updateOrderStatus(order.id, e.target.value as OrderStatus)
                              }
                              className="rounded-md border border-[#141416]/20 bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-medium text-[#141416]"
                            >
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: 'delete-order', order })}
                              aria-label={`Delete order ${order.orderCode}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#141416]/15 text-[#5C5952] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Explicit Confirmation Modal for Destructive / Overwrite Operations */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-action-title"
            className="w-full max-w-md rounded-2xl border border-[#141416]/15 bg-white p-6 shadow-xl"
          >
            <h2 id="confirm-action-title" className="font-display text-xl font-semibold text-[#141416]">
              {confirmAction.type === 'rebuild-sheet'
                ? 'Overwrite & Rebuild Google Sheet?'
                : `Delete Order #${confirmAction.order.orderCode}?`}
            </h2>
            <p className="mt-2 text-sm text-[#4E4C46]">
              {confirmAction.type === 'rebuild-sheet'
                ? `This will clear rows A1:M1000 in "${sheetsConfig?.spreadsheetTitle}" (${sheetsConfig?.sheetName}) and write all ${orders.length} database order(s) from scratch.`
                : `This permanently removes ${confirmAction.order.fullName}'s order record from the Firestore database.`}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="rounded-lg border border-[#141416]/20 bg-white px-4 py-2 text-xs font-semibold text-[#141416] hover:bg-[#EDEAE2] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeConfirmedAction}
                className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
              >
                {confirmAction.type === 'rebuild-sheet' ? 'Confirm Rebuild' : 'Delete Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
