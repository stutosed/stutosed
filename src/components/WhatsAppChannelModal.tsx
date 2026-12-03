'use client';

import React, { useEffect, useState } from 'react';
import { MessageCircle, ExternalLink, X } from 'lucide-react';

const WHATSAPP_CHANNEL_URL = 'https://whatsapp.com/channel/0029Vb9aKusFMqrY34ut7o1l';
const STORAGE_KEY = 'stutosed_wa_channel_disabled_v1';

export const WhatsAppChannelModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === '1') return;
    } catch {
      return;
    }

    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  const closeForNow = () => {
    setIsOpen(false);
  };

  const disableForever = () => {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {}
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-channel-title"
      onClick={closeForNow}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        background: 'rgba(10, 10, 12, 0.62)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '400px',
          borderRadius: '20px',
          background: 'var(--bg-card, #18181b)',
          border: '1px solid var(--border, rgba(255,255,255,0.12))',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
          padding: '24px',
          position: 'relative',
          color: 'var(--text, #ffffff)',
        }}
      >
        <button
          type="button"
          onClick={closeForNow}
          aria-label="Close"
          style={{
            position: 'absolute',
            top: '14px',
            right: '14px',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--bg-card-subtle, rgba(255,255,255,0.08))',
            color: 'var(--text-muted, #a1a1aa)',
            border: '1px solid var(--border, rgba(255,255,255,0.1))',
            cursor: 'pointer',
          }}
        >
          <X width={16} height={16} />
        </button>

        <div
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '16px',
            background: 'rgba(37, 211, 102, 0.14)',
            border: '1px solid rgba(37, 211, 102, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#25D366',
            marginBottom: '16px',
          }}
        >
          <MessageCircle width={26} height={26} />
        </div>

        <h3
          id="wa-channel-title"
          style={{
            fontSize: '19px',
            fontWeight: 700,
            margin: '0 0 8px 0',
            lineHeight: 1.3,
          }}
        >
          Join Stutosed WhatsApp Channel
        </h3>

        <p
          style={{
            fontSize: '14px',
            lineHeight: 1.55,
            color: 'var(--text-muted, #a1a1aa)',
            margin: '0 0 20px 0',
          }}
        >
          Naye batches, daily lecture updates, PDFs aur app updates sabse pehle paane ke liye humara official WhatsApp Channel join karein.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <a
            href={WHATSAPP_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={closeForNow}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              width: '100%',
              padding: '12px 16px',
              borderRadius: '12px',
              background: '#25D366',
              color: '#09140d',
              fontWeight: 700,
              fontSize: '14.5px',
              textDecoration: 'none',
              cursor: 'pointer',
            }}
          >
            <span>Join WhatsApp Channel</span>
            <ExternalLink width={16} height={16} />
          </a>

          <button
            type="button"
            onClick={closeForNow}
            style={{
              width: '100%',
              padding: '11px 16px',
              borderRadius: '12px',
              background: 'var(--bg-card-subtle, rgba(255,255,255,0.06))',
              border: '1px solid var(--border, rgba(255,255,255,0.12))',
              color: 'var(--text-muted, #a1a1aa)',
              fontWeight: 600,
              fontSize: '14px',
              cursor: 'pointer',
            }}
          >
            Maybe Later
          </button>

          <button
            type="button"
            onClick={disableForever}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-dim, #71717a)',
              fontSize: '12.5px',
              fontWeight: 500,
              padding: '4px 8px',
              cursor: 'pointer',
              alignSelf: 'center',
            }}
          >
            Don&apos;t show again
          </button>
        </div>
      </div>
    </div>
  );
};
