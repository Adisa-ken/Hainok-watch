import { useState } from 'react';
import {
  Activity,
  AlarmClock,
  Bell,
  Calendar,
  Camera,
  CloudSun,
  Gamepad2,
  Globe,
  HeartPulse,
  Image as ImageIcon,
  Languages,
  Mic,
  Music,
  PhoneCall,
  Timer,
  Watch,
} from 'lucide-react';
import { WATCH_FEATURES, type FeatureCategory, type WatchFeature } from '../data/gp9Catalog';

const CATEGORY_TABS: { id: FeatureCategory; label: string }[] = [
  { id: 'all', label: `All Features (${WATCH_FEATURES.length})` },
  {
    id: 'abilities',
    label: `Core Abilities (${WATCH_FEATURES.filter((f) => f.category === 'abilities').length})`,
  },
  {
    id: 'health-sport',
    label: `Health & Sport (${WATCH_FEATURES.filter((f) => f.category === 'health-sport').length})`,
  },
  {
    id: 'daily-tools',
    label: `Daily Tools (${WATCH_FEATURES.filter((f) => f.category === 'daily-tools').length})`,
  },
];

function FeatureIcon({ id }: { id: string }) {
  const iconClass = 'h-4 w-4 text-[#8A6721] shrink-0';
  switch (id) {
    case 'call-responsiveness':
      return <PhoneCall className={iconClass} aria-hidden="true" />;
    case 'message-notifying':
      return <Bell className={iconClass} aria-hidden="true" />;
    case 'health-tracking':
      return <HeartPulse className={iconClass} aria-hidden="true" />;
    case 'sport-tracking':
      return <Activity className={iconClass} aria-hidden="true" />;
    case 'menstrual-cycle':
      return <Calendar className={iconClass} aria-hidden="true" />;
    case 'alarm':
      return <AlarmClock className={iconClass} aria-hidden="true" />;
    case 'stopwatch':
      return <Timer className={iconClass} aria-hidden="true" />;
    case 'music-player':
      return <Music className={iconClass} aria-hidden="true" />;
    case 'wallpaper-choice-display':
      return <ImageIcon className={iconClass} aria-hidden="true" />;
    case 'calendar':
      return <Calendar className={iconClass} aria-hidden="true" />;
    case 'weather-update':
      return <CloudSun className={iconClass} aria-hidden="true" />;
    case 'voice-assistant':
      return <Mic className={iconClass} aria-hidden="true" />;
    case 'game':
      return <Gamepad2 className={iconClass} aria-hidden="true" />;
    case 'camera':
      return <Camera className={iconClass} aria-hidden="true" />;
    case 'language':
      return <Languages className={iconClass} aria-hidden="true" />;
    case 'different-time-zone':
      return <Globe className={iconClass} aria-hidden="true" />;
    default:
      return <Watch className={iconClass} aria-hidden="true" />;
  }
}

export function WatchCapabilities() {
  const [activeCategory, setActiveCategory] = useState<FeatureCategory>('all');

  const visibleFeatures: WatchFeature[] =
    activeCategory === 'all'
      ? WATCH_FEATURES
      : WATCH_FEATURES.filter((feature) => feature.category === activeCategory);

  return (
    <section id="features" className="border-y border-[#141416]/10 bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-wider text-[#8A6721] uppercase">
              Smart Abilities &amp; Built-In Tools
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#141416] text-balance sm:text-4xl">
              Built for Calls, Health Insights, and Daily Utility
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#4E4C46]">
              Both the Series and Round smartwatches run crisp touch interfaces equipped with
              Bluetooth calling, live notifications, wellness tracking, and 13 everyday tools.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter watch capabilities"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F3F0E9] p-1 self-start lg:shrink-0 lg:flex-nowrap"
          >
            {CATEGORY_TABS.map((tab) => {
              const isSelected = tab.id === activeCategory;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A6721] ${
                    isSelected
                      ? 'bg-[#141416] text-[#F7F5F0]'
                      : 'text-[#4E4C46] hover:text-[#141416]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Feature Grid */}
          <div
            data-testid="features-grid"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8"
          >
            {visibleFeatures.map((feature) => (
              <div
                key={feature.id}
                className="rounded-xl border border-[#141416]/10 bg-[#FAF9F6] p-4 transition-colors hover:border-[#8A6721]/40"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FeatureIcon id={feature.id} />
                    <h3 className="truncate text-sm font-semibold text-[#141416]">{feature.name}</h3>
                  </div>
                  <span className="text-[11px] font-medium text-[#6B675E] shrink-0">
                    {feature.kind}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#4E4C46]">{feature.description}</p>
              </div>
            ))}
          </div>

          {/* Real Hands-On Walkthrough Video */}
          <aside className="rounded-xl border border-[#141416]/12 bg-[#121215] p-5 text-[#F7F5F0] lg:col-span-4 lg:sticky lg:top-24">
            <p className="text-xs font-semibold tracking-wider text-[#D4AC56] uppercase">
              Real Unit Preview
            </p>
            <h3 className="mt-1.5 font-display text-xl font-semibold text-[#F7F5F0]">
              Watch the GP-9 Up Close
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#C9C4B8]">
              Inspect the metallic gunmetal finish, silicone sport strap, pebbled leather wallet,
              and gold-accented buckle directly in motion.
            </p>

            <div className="mt-4 overflow-hidden rounded-lg border border-white/12 bg-black aspect-[3/4]">
              <video
                src="/assets/aistudio/VIDEO-2026-12-05-13-08-21_8dd200f4.mp4"
                poster="/assets/aistudio/PHOTO-2026-12-05-13-08-27_fc74a53b.jpg"
                controls
                playsInline
                preload="metadata"
                className="h-full w-full object-cover"
              >
                Your browser does not support video playback.
              </video>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
