'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Download,
  Smartphone,
  ShieldCheck,
  Sparkles,
  FileText,
  RefreshCw,
  Moon,
  CheckCircle2,
  Play,
} from 'lucide-react';

const APP_FEATURES = [
  {
    icon: ShieldCheck,
    color: '#4ade80',
    bg: 'rgba(74, 222, 128, 0.12)',
    title: 'Ad & Popup Blocker Built-in',
    desc: 'Watch lectures smoothly without annoying player popups or redirects, with multi-server backup switching.',
  },
  {
    icon: FileText,
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.12)',
    title: 'Fit-to-Width PDF Reader',
    desc: 'Dedicated Portrait & Landscape PDF viewer with collapsible toolbar and instant one-tap downloads.',
  },
  {
    icon: RefreshCw,
    color: '#60a5fa',
    bg: 'rgba(96, 165, 250, 0.12)',
    title: 'Auto-Sync & Live Courses',
    desc: 'Your watch history, bookmarks, and saved lectures sync automatically. New batches appear live without updating the APK.',
  },
  {
    icon: Moon,
    color: '#cc785c',
    bg: 'rgba(204, 120, 92, 0.14)',
    title: 'AMOLED Dark & Light Themes',
    desc: 'True #000000 OLED dark mode for comfortable late-night study sessions and battery savings.',
  },
];

const DEFAULT_APK_URL =
  'https://github.com/stutosed/stutosed/releases/latest/download/stutosed.apk';

export default function GetAppPage() {
  const [downloadUrl, setDownloadUrl] = useState<string>(DEFAULT_APK_URL);
  const [version, setVersion] = useState<string>('1.0.4');

  useEffect(() => {
    fetch('/api/v1/app-version', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const info = json?.data ?? json;
        if (info?.downloadUrl && info.downloadUrl.endsWith('.apk')) {
          setDownloadUrl(info.downloadUrl);
        }
        if (info?.latestVersion) {
          setVersion(info.latestVersion);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--bg)',
        color: 'var(--text)',
        padding: '28px 20px 64px',
      }}
    >
      <div style={{ maxWidth: 920, margin: '0 auto' }}>
        {/* Back Link */}
        <div style={{ marginBottom: 24 }}>
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 14px',
              borderRadius: 'var(--r-pill)',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              color: 'var(--text-muted)',
              fontSize: 13.5,
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            <ArrowLeft width={15} height={15} />
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Hero Download Card */}
        <div
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--r-xl)',
            padding: '32px 28px',
            marginBottom: 24,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '5px 12px',
              borderRadius: 'var(--r-pill)',
              background: 'rgba(204, 120, 92, 0.12)',
              border: '1px solid rgba(204, 120, 92, 0.28)',
              color: 'var(--accent)',
              fontSize: 12,
              fontWeight: 700,
              marginBottom: 18,
            }}
          >
            <Smartphone width={14} height={14} />
            <span>OFFICIAL ANDROID APP • v{version}</span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(26px, 4vw, 36px)',
              fontWeight: 800,
              letterSpacing: '-0.5px',
              marginBottom: 12,
              lineHeight: 1.15,
            }}
          >
            Study Faster with the{' '}
            <span style={{ color: 'var(--accent)' }}>Stutosed Android App</span>
          </h1>

          <p
            style={{
              fontSize: 15,
              lineHeight: 1.65,
              color: 'var(--text-muted)',
              maxWidth: 660,
              marginBottom: 26,
            }}
          >
            Access all Government Exam (SSC, Banking, Railway) and GATE ECE lectures, PDF notes,
            and your synced Study Library right from your phone — ad-free, fast, and built for
            focused daily preparation.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}>
            <a
              href={downloadUrl}
              download="stutosed.apk"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '13px 24px',
                borderRadius: 'var(--r-md)',
                background: 'var(--accent)',
                color: '#ffffff',
                fontSize: 15,
                fontWeight: 700,
                textDecoration: 'none',
                boxShadow: '0 8px 24px rgba(204, 120, 92, 0.32)',
              }}
            >
              <Download width={18} height={18} />
              <span>Download stutosed.apk (v{version})</span>
            </a>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 14,
                fontSize: 13,
                color: 'var(--text-dim)',
                fontWeight: 500,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <CheckCircle2 width={14} height={14} style={{ color: 'var(--green)' }} />
                Android 8.0+
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Sparkles width={14} height={14} style={{ color: 'var(--accent)' }} />
                100% Free
              </span>
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 14,
            marginBottom: 24,
          }}
        >
          {APP_FEATURES.map((feat) => {
            const IconComp = feat.icon;
            return (
              <div
                key={feat.title}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-lg)',
                  padding: 20,
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 'var(--r-md)',
                    background: feat.bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 14,
                  }}
                >
                  <IconComp width={20} height={20} style={{ color: feat.color }} />
                </div>
                <h2 style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 6 }}>
                  {feat.title}
                </h2>
                <p style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--text-muted)' }}>
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Quick Install Guide */}
        <div
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--r-lg)',
            padding: 22,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <Play width={16} height={16} style={{ color: 'var(--accent)' }} />
            <h3 style={{ fontSize: 15.5, fontWeight: 700 }}>How to Install</h3>
          </div>
          <ol
            style={{
              margin: 0,
              paddingLeft: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              fontSize: 13.5,
              lineHeight: 1.55,
              color: 'var(--text-muted)',
            }}
          >
            <li>
              Tap <strong style={{ color: 'var(--text)' }}>Download stutosed.apk</strong> above to
              save the installer.
            </li>
            <li>
              Open the downloaded <code style={{ color: 'var(--accent)' }}>stutosed.apk</code> file
              and allow <strong style={{ color: 'var(--text)' }}>Install from this source</strong>{' '}
              if prompted by Android.
            </li>
            <li>
              Launch <strong style={{ color: 'var(--text)' }}>stutosed</strong> and sign in with
              your account to sync your progress automatically.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
