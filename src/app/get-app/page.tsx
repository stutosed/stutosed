'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Download,
  ShieldCheck,
  FileText,
  RefreshCw,
  Moon,
  Bell,
  Cloud,
  Plus,
  Send,
  Layers,
  PlayCircle,
  Sparkles,
  Smartphone,
} from 'lucide-react';

const DEFAULT_APK_URL =
  'https://github.com/stutosed/stutosed/releases/latest/download/stutosed.apk';

const STUTOSE_LOGO_PATH =
  'M71.77 100.00 L439.86 99.63 L445.80 102.60 L449.14 106.69 L449.89 108.91 L449.89 180.97 L450.63 181.71 L450.63 185.43 L447.66 192.11 L443.57 196.20 L440.60 197.69 L403.46 197.69 L399.00 195.46 L392.69 188.40 L392.69 186.91 L391.20 184.69 L391.94 183.94 L391.20 183.20 L390.83 152.37 L125.63 152.37 L121.91 153.86 L118.57 158.69 L118.57 205.49 L117.83 206.23 L118.57 206.97 L119.31 215.89 L122.29 221.09 L127.11 225.91 L133.06 228.89 L134.54 228.89 L136.77 230.37 L141.97 230.37 L142.71 231.11 L276.43 231.11 L277.17 230.37 L282.37 230.37 L283.11 231.11 L289.80 231.11 L290.54 230.37 L307.63 230.37 L308.37 231.11 L312.09 231.11 L312.83 230.37 L441.34 230.37 L443.57 231.11 L448.40 235.20 L449.89 238.91 L449.89 255.26 L450.63 256.00 L450.63 258.23 L449.89 258.97 L449.89 304.29 L450.63 305.03 L449.89 306.51 L449.89 345.89 L450.63 346.63 L450.63 352.57 L449.89 353.31 L449.89 371.89 L450.63 372.63 L449.89 388.23 L450.63 388.97 L450.63 400.11 L447.66 406.06 L445.06 408.66 L440.60 410.89 L70.66 410.89 L67.69 409.40 L62.86 404.57 L62.86 403.09 L61.37 400.86 L61.37 316.91 L62.86 314.69 L62.86 313.20 L69.17 307.63 L107.80 307.63 L112.26 309.86 L117.09 314.69 L119.31 321.37 L119.31 354.80 L120.80 358.51 L123.40 361.11 L127.11 362.60 L367.06 362.60 L367.80 361.86 L371.51 361.86 L376.71 360.37 L383.40 356.66 L390.46 348.86 L392.69 343.66 L392.69 339.94 L393.43 339.20 L393.43 305.03 L392.69 304.29 L392.69 302.06 L390.46 296.86 L387.11 292.77 L384.14 290.54 L376.71 287.57 L135.29 287.57 L131.94 284.23 L130.46 279.77 L126.74 274.57 L121.17 269.74 L116.71 267.51 L112.26 266.03 L107.06 266.03 L106.31 265.29 L74.37 265.29 L73.63 266.03 L71.40 266.03 L65.46 263.06 L63.60 261.20 L61.37 256.74 L61.37 110.40 L64.34 104.46 L68.43 101.11 L71.40 100.37 Z';

function StutosedMetalLogo({
  size = 112,
  idSuffix = 'hero',
  shine = false,
  className,
}: {
  size?: number;
  idSuffix?: string;
  shine?: boolean;
  className?: string;
}) {
  const shineId = `stutosed-shine-${idSuffix}`;
  const clipId = `stutosed-clip-${idSuffix}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="52 90 408 332"
      width={size}
      height={Math.round((size * 332) / 408)}
      className={className}
      role="img"
      aria-label="Stutosed logo"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        {/* Animated diagonal white shine sweep only */}
        {shine && (
          <>
            <clipPath id={clipId}>
              <path d={STUTOSE_LOGO_PATH} />
            </clipPath>
            <linearGradient id={shineId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="38%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="48%" stopColor="#ffffff" stopOpacity="0.85" />
              <stop offset="52%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="62%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </>
        )}
      </defs>

      {/* Pure brand color S (no white tint baked into base color) */}
      <path d={STUTOSE_LOGO_PATH} fill="#cc785c" />

      {/* Sweeping white metallic shine band */}
      {shine && (
        <g clipPath={`url(#${clipId})`} style={{ pointerEvents: 'none' }}>
          <rect
            className="em-metal-sheen"
            x="-220"
            y="60"
            width="240"
            height="420"
            fill={`url(#${shineId})`}
          />
        </g>
      )}
    </svg>
  );
}

interface BentoFeature {
  id: string;
  title: string;
  desc: string;
  bg: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  span?: 2 | 3;
  row?: boolean;
}

const BENTO_FEATURES: BentoFeature[] = [
  {
    id: 'adblock',
    title: 'Ad & Popup Blocker Built-in',
    desc: 'Watch lectures cleanly without player popups or redirects, with instant multi-server backup switching whenever you need it.',
    bg: '#b8a4ed',
    icon: ShieldCheck,
    span: 2,
    row: true,
  },
  {
    id: 'pdf',
    title: 'Integrated PDF Support',
    desc: 'Open and read PDF notes directly inside the app in Portrait or Landscape with a smooth collapsible header and one-tap downloads.',
    bg: '#ffb084',
    icon: FileText,
  },
  {
    id: 'sync',
    title: 'Auto-Sync Library',
    desc: 'Watch history, bookmarks, and saved videos stay synced automatically between web and mobile.',
    bg: '#a7c7e7',
    icon: Cloud,
  },
  {
    id: 'live',
    title: 'Live Course Updates',
    desc: 'New batches and lectures appear right inside the app without needing to reinstall a new APK.',
    bg: '#bbf7d0',
    icon: RefreshCw,
  },
  {
    id: 'amoled',
    title: 'AMOLED Dark Mode',
    desc: 'True #000000 OLED dark theme built for late-night study sessions and battery savings.',
    bg: '#e8b94a',
    icon: Moon,
  },
  {
    id: 'reminders',
    title: 'Smart Daily Study Reminders',
    desc: 'Gentle morning, lunch, evening, and night revision nudges — plus a 24-hour streak reminder — to keep you consistent effortlessly.',
    bg: '#fbcfe8',
    icon: Bell,
    span: 3,
    row: true,
  },
];

const FAQS = [
  {
    q: 'How do I install stutosed.apk on Android?',
    a: 'Tap "Download APK" above to save stutosed.apk. Open the downloaded file, allow "Install from this source" if Android prompts you, then launch stutosed and sign in to sync your library.',
  },
  {
    q: 'Do I need to update the APK whenever new courses are added?',
    a: 'No! All courses, chapters, PDFs, and lectures load live from the server. New batches appear automatically — you only need a new APK for app features or player upgrades.',
  },
  {
    q: 'Does my progress sync with the website?',
    a: 'Yes. Sign in with the same account on both web and Android to sync your watch history, saved videos, bookmarked batches, and course progress.',
  },
  {
    q: 'Is the app free and safe to use?',
    a: '100% free with zero paywalls. The APK is built directly from our repository via GitHub Actions and hosted on GitHub Releases.',
  },
  {
    q: 'How can I report a bug or request a new batch?',
    a: 'Tap the Telegram support button in the bottom-right corner or message @chatstubot on Telegram anytime.',
  },
];

export default function GetAppPage() {
  const [downloadUrl, setDownloadUrl] = useState<string>(DEFAULT_APK_URL);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    fetch('/api/v1/app-version', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const info = json?.data ?? json;
        if (info?.downloadUrl && info.downloadUrl.endsWith('.apk')) {
          setDownloadUrl(info.downloadUrl);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="echo-page">
      <style>{`
        .echo-page {
          --em-canvas: #fffaf0;
          --em-soft: #faf5e8;
          --em-card: #f5f0e0;
          --em-dark: #0a1a1a;
          --em-ink: #0a0a0a;
          --em-body: #3a3a3a;
          --em-muted: #6a6a6a;
          --em-line: #e5dfd0;
          min-height: 100vh;
          background: var(--em-canvas);
          color: var(--em-ink);
          font-family: inherit;
          overflow-x: clip;
          position: relative;
        }
        html[data-theme="dark"] .echo-page,
        .dark .echo-page {
          --em-canvas: #0f0e0d;
          --em-soft: #171513;
          --em-card: #1d1a17;
          --em-dark: #ffffff;
          --em-ink: #f5f1e8;
          --em-body: #cbc4b8;
          --em-muted: #9e968a;
          --em-line: #2e2a25;
        }

        .em-nav {
          position: sticky;
          top: 0;
          z-index: 40;
          height: 70px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 28px;
          background: color-mix(in srgb, var(--em-canvas) 88%, transparent);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--em-line);
        }
        .em-nav-brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: var(--em-ink);
          font-weight: 800;
          font-size: 19px;
          letter-spacing: -0.4px;
        }
        .em-nav-actions {
          display: inline-flex;
          align-items: center;
          gap: 10px;
        }

        .em-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          height: 48px;
          padding: 0 26px;
          border-radius: 9999px;
          font-size: 14.5px;
          font-weight: 700;
          text-decoration: none;
          cursor: pointer;
          border: none;
          transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275),
            box-shadow 0.2s ease,
            background-color 0.2s ease;
        }
        .em-btn-sm {
          height: 40px;
          padding: 0 18px;
          font-size: 13.5px;
        }
        .em-btn-primary {
          background: #0a1a1a;
          color: #ffffff;
        }
        html[data-theme="dark"] .em-btn-primary,
        .dark .em-btn-primary {
          background: #cc785c;
          color: #ffffff;
        }
        .em-btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 4px 4px 0px #0a0a0a;
        }
        html[data-theme="dark"] .em-btn-primary:hover,
        .dark .em-btn-primary:hover {
          box-shadow: 4px 4px 0px rgba(255, 255, 255, 0.28);
        }
        .em-btn-secondary {
          background: var(--em-canvas);
          color: var(--em-ink);
          border: 1.5px solid var(--em-line);
        }
        .em-btn-secondary:hover {
          background: var(--em-soft);
          transform: translateY(-2px);
        }

        .em-hero {
          position: relative;
          max-width: 1120px;
          margin: 0 auto;
          padding: 76px 24px 68px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .em-aura {
          position: absolute;
          top: -60px;
          left: 50%;
          transform: translateX(-50%);
          width: min(760px, 120vw);
          height: 460px;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 40%, rgba(184, 164, 237, 0.28), rgba(255, 176, 132, 0.16) 45%, rgba(255, 77, 139, 0.06) 72%, transparent 80%);
          filter: blur(48px);
          pointer-events: none;
          z-index: 0;
          animation: em-aura-spin 18s ease-in-out infinite alternate;
        }
        @keyframes em-aura-spin {
          0% { transform: translateX(-50%) scale(1) rotate(0deg); }
          100% { transform: translateX(-50%) scale(1.08) rotate(12deg); }
        }
        .em-hero > *:not(.em-aura) {
          position: relative;
          z-index: 1;
        }

        .em-hero-logo {
          margin-bottom: 28px;
          filter: drop-shadow(0 14px 24px rgba(138, 66, 44, 0.28)) drop-shadow(0 2px 4px rgba(10, 10, 10, 0.14));
        }
        .em-metal-sheen {
          animation: em-sheen-sweep 3.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        @keyframes em-sheen-sweep {
          0% { transform: translateX(-220px) skewX(-24deg); opacity: 0; }
          15% { opacity: 1; }
          55% { transform: translateX(760px) skewX(-24deg); opacity: 1; }
          56%, 100% { transform: translateX(760px) skewX(-24deg); opacity: 0; }
        }

        .em-display-xl {
          font-family: var(--font-display, inherit);
          font-size: clamp(38px, 6.2vw, 68px);
          font-weight: 800;
          letter-spacing: -2px;
          line-height: 1.04;
          margin: 0 0 8px;
          color: var(--em-ink);
        }
        .em-display-lg {
          display: block;
          font-size: clamp(30px, 5vw, 54px);
          letter-spacing: -1.6px;
          line-height: 1.08;
          color: #cc785c;
        }
        .em-hero-sub {
          max-width: 540px;
          font-size: 16px;
          line-height: 1.6;
          color: var(--em-muted);
          margin: 18px 0 32px;
        }
        .em-cta-row {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 12px;
          margin-bottom: 16px;
        }
        .em-helper {
          font-size: 13px;
          color: var(--em-muted);
          opacity: 0.85;
          margin: 0;
        }

        .em-ticker {
          width: 100%;
          background: var(--em-soft);
          border-top: 1px solid var(--em-line);
          border-bottom: 1px solid var(--em-line);
          padding: 20px 24px;
        }
        .em-ticker-inner {
          max-width: 1080px;
          margin: 0 auto;
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          align-items: center;
          gap: 28px 48px;
        }
        .em-stat {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          font-size: 15px;
          font-weight: 700;
          color: var(--em-ink);
        }
        .em-stat span.muted {
          font-weight: 500;
          color: var(--em-muted);
        }

        .em-container {
          max-width: 1180px;
          margin: 0 auto;
          padding: 0 24px;
        }

        .em-bento-shell {
          background: var(--em-card);
          border: 1px solid var(--em-line);
          border-radius: 36px;
          padding: 64px 52px;
          margin: 68px auto;
        }
        .em-eyebrow {
          display: inline-block;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          color: var(--em-muted);
          margin-bottom: 10px;
        }
        .em-section-title {
          font-family: var(--font-display, inherit);
          font-size: clamp(28px, 4vw, 42px);
          font-weight: 800;
          letter-spacing: -1.1px;
          line-height: 1.1;
          margin: 0 0 12px;
          color: var(--em-ink);
        }
        .em-section-sub {
          font-size: 15.5px;
          line-height: 1.55;
          color: var(--em-muted);
          max-width: 520px;
          margin: 0 0 40px;
        }

        .em-bento-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 24px;
        }
        .em-bento-card {
          border-radius: 24px;
          padding: 32px;
          color: #0a0a0a;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 18px;
          transition: transform 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275),
            box-shadow 0.25s ease;
        }
        .em-bento-card:hover {
          transform: translateY(-4px) scale(1.015);
          box-shadow: 0 18px 34px rgba(10, 10, 10, 0.12);
        }
        .em-bento-card.span-2 {
          grid-column: span 2;
        }
        .em-bento-card.span-3 {
          grid-column: span 3;
        }
        .em-bento-card.is-row {
          flex-direction: row;
          align-items: center;
          gap: 28px;
        }
        .em-bento-icon {
          width: 54px;
          height: 54px;
          border-radius: 16px;
          background: rgba(255, 255, 255, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #0a0a0a;
          flex-shrink: 0;
        }
        .em-bento-card h3 {
          font-size: 19px;
          font-weight: 800;
          letter-spacing: -0.3px;
          margin: 0 0 6px;
          color: #0a0a0a;
        }
        .em-bento-card p {
          font-size: 14.5px;
          line-height: 1.55;
          margin: 0;
          color: rgba(10, 10, 10, 0.78);
        }

        .em-faq-wrap {
          max-width: 780px;
          margin: 0 auto;
          padding: 20px 24px 88px;
        }
        .em-faq-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
          margin-top: 28px;
        }
        .em-faq-item {
          background: var(--em-canvas);
          border: 2px solid var(--em-line);
          border-radius: 16px;
          overflow: hidden;
          transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .em-faq-item.open {
          background: var(--em-soft);
          border-color: var(--em-ink);
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.06);
        }
        .em-faq-btn {
          width: 100%;
          padding: 20px 22px;
          background: none;
          border: none;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          text-align: left;
          font-size: 15.5px;
          font-weight: 700;
          color: var(--em-ink);
          cursor: pointer;
        }
        .em-faq-plus {
          flex-shrink: 0;
          transition: transform 0.2s ease;
        }
        .em-faq-item.open .em-faq-plus {
          transform: rotate(45deg);
        }
        .em-faq-ans {
          padding: 0 22px 20px;
          font-size: 14.5px;
          line-height: 1.6;
          color: var(--em-body);
        }

        .em-footer {
          background: var(--em-soft);
          border-top: 1px solid var(--em-line);
          padding: 40px 24px 64px;
        }
        .em-footer-inner {
          max-width: 1120px;
          margin: 0 auto;
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 32px;
        }
        .em-footer-links {
          display: flex;
          flex-wrap: wrap;
          gap: 18px 28px;
          align-items: center;
        }
        .em-footer-links a {
          color: var(--em-muted);
          text-decoration: none;
          font-size: 14.5px;
          font-weight: 600;
        }
        .em-footer-links a:hover {
          color: var(--em-ink);
          text-decoration: underline;
        }

        .em-fab {
          position: fixed;
          right: 24px;
          bottom: 24px;
          z-index: 50;
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 12px 18px;
          border-radius: 9999px;
          background: #fffaf0;
          color: #0a0a0a;
          border: 2.5px solid #0a0a0a;
          box-shadow: 4px 4px 0px #0a0a0a;
          font-size: 13.5px;
          font-weight: 800;
          text-decoration: none;
          transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275),
            box-shadow 0.2s ease;
        }
        .em-fab:hover {
          transform: translateY(-3px);
          box-shadow: 6px 6px 0px #0a0a0a;
        }

        @media (max-width: 960px) {
          .em-bento-shell {
            padding: 40px 24px;
            border-radius: 24px;
            margin: 48px auto;
          }
          .em-bento-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 16px;
          }
          .em-bento-card.span-2,
          .em-bento-card.span-3 {
            grid-column: span 2;
          }
        }
        @media (max-width: 680px) {
          .em-nav {
            padding: 0 16px;
            height: 60px;
          }
          .em-nav-download {
            display: none;
          }
          .em-hero {
            padding: 52px 20px 48px;
          }
          .em-cta-row {
            width: 100%;
            flex-direction: column;
          }
          .em-cta-row .em-btn {
            width: 100%;
          }
          .em-bento-grid {
            grid-template-columns: 1fr;
          }
          .em-bento-card.span-2,
          .em-bento-card.span-3 {
            grid-column: span 1;
          }
          .em-bento-card.is-row {
            flex-direction: column;
            align-items: flex-start;
            gap: 16px;
          }
          .em-fab span {
            display: none;
          }
          .em-fab {
            padding: 14px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .em-aura,
          .em-metal-sheen {
            animation: none;
          }
          .em-bento-card:hover,
          .em-btn:hover,
          .em-fab:hover {
            transform: none;
          }
        }
      `}</style>

      {/* Sticky Glass Navbar */}
      <nav className="em-nav">
        <Link href="/" className="em-nav-brand">
          <StutosedMetalLogo size={32} idSuffix="nav" />
          <span>stutosed</span>
        </Link>
        <div className="em-nav-actions">
          <Link href="/" className="em-btn em-btn-secondary em-btn-sm">
            <ArrowLeft size={15} />
            <span>Home</span>
          </Link>
          <a
            href={downloadUrl}
            download="stutosed.apk"
            className="em-btn em-btn-primary em-btn-sm em-nav-download"
          >
            <Download size={15} />
            <span>Download APK</span>
          </a>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="em-hero">
        <div className="em-aura" aria-hidden="true" />
        <div className="em-hero-logo">
          <StutosedMetalLogo size={118} idSuffix="hero" shine />
        </div>

        <h1 className="em-display-xl">
          Study that moves you.
          <span className="em-display-lg">No ads. No limits.</span>
        </h1>

        <p className="em-hero-sub">
          Government Exam (SSC, Banking, Railway) and GATE ECE lectures, integrated PDF support
          to view notes right inside the app, and your synced Study Library — right in your pocket.
        </p>

        <div className="em-cta-row">
          <a href={downloadUrl} download="stutosed.apk" className="em-btn em-btn-primary">
            <Download size={18} />
            <span>Download APK</span>
          </a>
          <Link href="/" className="em-btn em-btn-secondary">
            <span>Open Web App</span>
          </Link>
        </div>

        <p className="em-helper">
          100% Free &bull; Android 8.0+ &bull; Lightweight &amp; Ad-Free
        </p>
      </header>

      {/* Stats Ticker */}
      <div className="em-ticker">
        <div className="em-ticker-inner">
          <div className="em-stat">
            <Layers size={18} style={{ color: '#cc785c' }} />
            <span>26+</span>
            <span className="muted">Batches</span>
          </div>
          <div className="em-stat">
            <PlayCircle size={18} style={{ color: '#6366f1' }} />
            <span>8,000+</span>
            <span className="muted">Lectures</span>
          </div>
          <div className="em-stat">
            <Sparkles size={18} style={{ color: '#eab308' }} />
            <span>100%</span>
            <span className="muted">Free &amp; Ad-Free</span>
          </div>
          <div className="em-stat">
            <Smartphone size={18} style={{ color: '#22c55e' }} />
            <span>Always Latest</span>
            <span className="muted">Android App</span>
          </div>
        </div>
      </div>

      {/* Bento Feature Grid */}
      <div className="em-container">
        <section className="em-bento-shell">
          <span className="em-eyebrow">Why Stutosed</span>
          <h2 className="em-section-title">Built for serious aspirants.</h2>
          <p className="em-section-sub">
            Everything you need for distraction-free daily preparation, wrapped inside a fast and
            clean native Android app.
          </p>

          <div className="em-bento-grid">
            {BENTO_FEATURES.map((feat) => {
              const IconComp = feat.icon;
              return (
                <div
                  key={feat.id}
                  className={`em-bento-card${feat.span === 2 ? ' span-2' : feat.span === 3 ? ' span-3' : ''}${feat.row ? ' is-row' : ''}`}
                  style={{ background: feat.bg }}
                >
                  <div className="em-bento-icon">
                    <IconComp size={26} strokeWidth={2.2} />
                  </div>
                  <div>
                    <h3>{feat.title}</h3>
                    <p>{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* FAQ & Install Accordion */}
      <section className="em-faq-wrap">
        <div style={{ textAlign: 'center' }}>
          <span className="em-eyebrow">Questions</span>
          <h2 className="em-section-title">Got questions?</h2>
        </div>

        <div className="em-faq-list">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className={`em-faq-item${isOpen ? ' open' : ''}`}>
                <button
                  type="button"
                  className="em-faq-btn"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                >
                  <span>{item.q}</span>
                  <Plus size={20} className="em-faq-plus" />
                </button>
                {isOpen && <div className="em-faq-ans">{item.a}</div>}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="em-footer">
        <div className="em-footer-inner">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <StutosedMetalLogo size={26} idSuffix="footer" />
              <span style={{ fontWeight: 800, fontSize: 18 }}>stutosed</span>
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--em-muted)', maxWidth: 280 }}>
              Free, ad-free study portal and Android app for SSC, Banking, Railway &amp; GATE ECE.
            </p>
          </div>
          <div className="em-footer-links">
            <Link href="/">Home</Link>
            <a href={downloadUrl} download="stutosed.apk">
              Download APK
            </a>
            <a href="https://t.me/chatstubot" target="_blank" rel="noopener noreferrer">
              Support
            </a>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </div>
        </div>
      </footer>

      {/* Floating Support Pill */}
      <a
        href="https://t.me/chatstubot"
        target="_blank"
        rel="noopener noreferrer"
        className="em-fab"
        aria-label="Need help on Telegram"
      >
        <Send size={17} />
        <span>Need help?</span>
      </a>
    </div>
  );
}
