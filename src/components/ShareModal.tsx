'use client';

import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Share2,
  MessageCircle,
  Send,
  Instagram,
  Mail,
  Globe,
} from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  shareUrl: string;
  title: string;
  courseName?: string;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  shareUrl,
  title,
  courseName,
}) => {
  const [copied, setCopied] = useState(false);
  const [instaNotice, setInstaNotice] = useState(false);

  if (!isOpen) return null;

  const shareText = courseName
    ? `Watch "${title}" (${courseName}) on Stutosed`
    : `Watch "${title}" on Stutosed`;

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareText);
  const encodedFull = encodeURIComponent(`${shareText}\n${shareUrl}`);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  const handleInstagramShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setInstaNotice(true);
      setTimeout(() => {
        setCopied(false);
        setInstaNotice(false);
      }, 3000);
    } catch {}
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title,
          text: shareText,
          url: shareUrl,
        });
      } catch {}
    } else {
      handleCopy();
    }
  };

  const platforms = [
    {
      name: 'WhatsApp',
      href: `https://wa.me/?text=${encodedFull}`,
      bg: 'rgba(37, 211, 102, 0.14)',
      border: 'rgba(37, 211, 102, 0.35)',
      color: '#25D366',
      icon: <MessageCircle width={20} height={20} />,
    },
    {
      name: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      bg: 'rgba(56, 189, 248, 0.14)',
      border: 'rgba(56, 189, 248, 0.35)',
      color: '#38bdf8',
      icon: <Send width={20} height={20} />,
    },
    {
      name: 'Instagram',
      onClick: handleInstagramShare,
      bg: 'rgba(225, 48, 108, 0.14)',
      border: 'rgba(225, 48, 108, 0.35)',
      color: '#E1306C',
      icon: <Instagram width={20} height={20} />,
    },
    {
      name: 'X / Twitter',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`,
      bg: 'rgba(161, 161, 170, 0.14)',
      border: 'rgba(161, 161, 170, 0.3)',
      color: 'var(--text, #ffffff)',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
    },
    {
      name: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      bg: 'rgba(24, 119, 242, 0.14)',
      border: 'rgba(24, 119, 242, 0.35)',
      color: '#1877F2',
      icon: <Globe width={20} height={20} />,
    },
    {
      name: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      bg: 'rgba(10, 102, 194, 0.14)',
      border: 'rgba(10, 102, 194, 0.35)',
      color: '#0A66C2',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
        </svg>
      ),
    },
    {
      name: 'Email',
      href: `mailto:?subject=${encodedText}&body=${encodedFull}`,
      bg: 'rgba(204, 120, 92, 0.14)',
      border: 'rgba(204, 120, 92, 0.35)',
      color: 'var(--accent, #cc785c)',
      icon: <Mail width={20} height={20} />,
    },
    {
      name: 'More',
      onClick: handleNativeShare,
      bg: 'var(--bg-card-subtle, rgba(255,255,255,0.06))',
      border: 'var(--border, rgba(255,255,255,0.14))',
      color: 'var(--text, #ffffff)',
      icon: <Share2 width={20} height={20} />,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        background: 'rgba(10, 10, 12, 0.65)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '460px',
          borderRadius: '20px',
          background: 'var(--bg-card, #18181b)',
          border: '1px solid var(--border, rgba(255,255,255,0.12))',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.5)',
          padding: '22px',
          color: 'var(--text, #ffffff)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '14px',
          }}
        >
          <h3
            id="share-modal-title"
            style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}
          >
            Share Lecture
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--bg-card-subtle, rgba(255,255,255,0.08))',
              border: '1px solid var(--border, rgba(255,255,255,0.1))',
              color: 'var(--text-muted, #a1a1aa)',
              cursor: 'pointer',
            }}
          >
            <X width={16} height={16} />
          </button>
        </div>

        <p
          style={{
            fontSize: '13px',
            color: 'var(--text-muted, #a1a1aa)',
            margin: '0 0 16px 0',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
          title={title}
        >
          {title}
        </p>

        {/* Share Platforms Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: '12px',
            marginBottom: '18px',
          }}
        >
          {platforms.map((p) => {
            const tileStyle: React.CSSProperties = {
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '6px',
              textDecoration: 'none',
              background: 'transparent',
              border: 'none',
              padding: '4px 0',
              cursor: 'pointer',
              color: 'var(--text, #ffffff)',
            };
            const iconWrap: React.CSSProperties = {
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: p.bg,
              border: `1px solid ${p.border}`,
              color: p.color,
            };
            const labelEl = (
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 600,
                  color: 'var(--text-muted, #a1a1aa)',
                }}
              >
                {p.name}
              </span>
            );

            if (p.href) {
              return (
                <a
                  key={p.name}
                  href={p.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={tileStyle}
                >
                  <div style={iconWrap}>{p.icon}</div>
                  {labelEl}
                </a>
              );
            }

            return (
              <button
                key={p.name}
                type="button"
                onClick={p.onClick}
                style={tileStyle}
              >
                <div style={iconWrap}>{p.icon}</div>
                {labelEl}
              </button>
            );
          })}
        </div>

        {instaNotice && (
          <div
            style={{
              fontSize: '12.5px',
              color: '#E1306C',
              background: 'rgba(225, 48, 108, 0.12)',
              border: '1px solid rgba(225, 48, 108, 0.25)',
              borderRadius: '10px',
              padding: '8px 12px',
              marginBottom: '12px',
              textAlign: 'center',
            }}
          >
            Link copied! Paste it in Instagram DM, Bio, or Story.
          </div>
        )}

        {/* Direct URL Copy Box */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 6px 6px 12px',
            borderRadius: '12px',
            background: 'var(--bg-card-subtle, rgba(255,255,255,0.06))',
            border: '1px solid var(--border, rgba(255,255,255,0.12))',
          }}
        >
          <input
            type="text"
            readOnly
            value={shareUrl}
            onFocus={(e) => e.target.select()}
            aria-label="Lecture share URL"
            style={{
              flex: 1,
              minWidth: 0,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text, #ffffff)',
              fontSize: '13px',
            }}
          />
          <button
            type="button"
            onClick={handleCopy}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '9px',
              background: copied ? '#22c55e' : 'var(--accent, #cc785c)',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '13px',
              border: 'none',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            {copied ? <Check width={14} height={14} /> : <Copy width={14} height={14} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
