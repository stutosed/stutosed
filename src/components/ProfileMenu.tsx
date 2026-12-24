'use client';

import React, { useState, useRef, useEffect } from 'react';
import { User, LogOut, BookOpen, CheckCircle2, HelpCircle, Moon, Sun, ChevronDown, Sparkles, ShieldCheck, BookmarkCheck } from 'lucide-react';
import { UserProfile } from '@/types';
import { AppView } from '@/components/Sidebar';

interface ProfileMenuProps {
  user: UserProfile | null;
  userName: string;
  theme: 'light' | 'dark';
  onToggleTheme: (e?: React.MouseEvent<HTMLElement>) => void;
  onSelectView: (view: AppView) => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
  watchedCount: number;
}

// Generate consistent pleasing background gradient from user's name
export function getAvatarGradient(name: string): string {
  const gradients = [
    'linear-gradient(135deg, #cc785c 0%, #e08264 100%)',
    'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
    'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)',
    'linear-gradient(135deg, #10b981 0%, #047857 100%)',
    'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
    'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % gradients.length;
  return gradients[index];
}

// Get user initials (max 2 letters)
export function getInitials(name: string): string {
  if (!name) return 'S';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const ProfileMenu: React.FC<ProfileMenuProps> = ({
  user,
  userName,
  theme,
  onToggleTheme,
  onSelectView,
  onOpenAuth,
  onSignOut,
  watchedCount,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [brandTheme, setBrandTheme] = useState<'default' | 'stumaa'>('default');
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('stutosed-brand-theme');
      if (saved === 'stumaa' || saved === 'default') {
        setBrandTheme(saved);
      }
    } catch {}
  }, []);

  const handleSelectBrand = (next: 'default' | 'stumaa') => {
    setBrandTheme(next);
    try {
      localStorage.setItem('stutosed-brand-theme', next);
      document.documentElement.setAttribute('data-brand', next);
      if (next === 'stumaa') {
        localStorage.setItem('stutosed-theme', 'dark');
        document.documentElement.setAttribute('data-theme', 'dark');
      }
    } catch {}
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Guest profile dropdown (no forced login — lets guests switch Stumaa/Sturple, theme, and sign in optionally)
  if (!user) {
    return (
      <div ref={menuRef} style={{ position: 'relative' }}>
        <button
          onClick={() => setIsOpen((v) => !v)}
          aria-label="Guest Profile"
          className="header-signin-btn"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '7px',
            padding: '5px 12px 5px 6px',
            borderRadius: 'var(--r-pill)',
            background: 'var(--bg-card)',
            color: 'var(--text)',
            fontSize: '13px',
            fontWeight: 600,
            border: '1px solid var(--border)',
            cursor: 'pointer',
            transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {brandTheme === 'stumaa' ? (
            <img
              src="/themes/stumaa-lotus.jpg"
              alt="Guest"
              style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }}
            />
          ) : (
            <span
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: 'var(--accent)',
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <User width={13} height={13} />
            </span>
          )}
          <span className="header-signin-label">Guest</span>
          <ChevronDown width={13} height={13} style={{ color: 'var(--text-dim)' }} className="header-signin-label" />
        </button>

        {isOpen && (
          <div
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              right: 0,
              width: '248px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-xl)',
              padding: '10px',
              boxShadow: '0 16px 40px rgba(0,0,0,0.35)',
              zIndex: 999,
            }}
          >
            <div style={{ padding: '6px 8px 10px' }}>
              <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text)' }}>Guest Student</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
                Sign in optionally to sync progress
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenAuth();
                }}
                style={{
                  marginTop: '10px',
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 'var(--r-md)',
                  background: 'var(--accent)',
                  color: '#ffffff',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Sign In / Sync Account
              </button>
            </div>

            <div style={{ height: '1px', background: 'var(--border)', margin: '4px 0' }} />

            <button
              type="button"
              onClick={(e) => onToggleTheme(e)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 10px',
                borderRadius: 'var(--r-md)',
                fontSize: '13px',
                fontWeight: 500,
                color: 'var(--text)',
                width: '100%',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                {theme === 'light' ? (
                  <Moon width={15} height={15} style={{ color: 'var(--accent)' }} />
                ) : (
                  <Sun width={15} height={15} style={{ color: 'var(--orange)' }} />
                )}
                <span>Theme</span>
              </span>
              <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                {theme === 'light' ? 'Light' : 'Dark'}
              </span>
            </button>

            <div style={{ display: 'flex', gap: '6px', padding: '6px 4px' }}>
              <button
                type="button"
                onClick={() => handleSelectBrand('default')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '6px 8px',
                  borderRadius: 'var(--r-md)',
                  border: `1.5px solid ${brandTheme === 'default' ? '#cc785c' : 'var(--border)'}`,
                  background: brandTheme === 'default' ? 'rgba(204,120,92,0.14)' : 'var(--bg-card-subtle)',
                  color: 'var(--text)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#cc785c' }} />
                <span>Stumaa</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectBrand('stumaa')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '6px 8px',
                  borderRadius: 'var(--r-md)',
                  border: `1.5px solid ${brandTheme === 'stumaa' ? '#a855f7' : 'var(--border)'}`,
                  background: brandTheme === 'stumaa' ? 'rgba(168,85,247,0.18)' : 'var(--bg-card-subtle)',
                  color: 'var(--text)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <img
                  src="/themes/stumaa-lotus.jpg"
                  alt="Sturple"
                  style={{ width: '14px', height: '14px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <span>Sturple</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectView('help');
                setIsOpen(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 10px',
                borderRadius: 'var(--r-md)',
                fontSize: '13px',
                fontWeight: 500,
                color: 'var(--text)',
                width: '100%',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <HelpCircle width={15} height={15} style={{ color: 'var(--govt-indigo)' }} />
              <span>Help &amp; Community</span>
            </button>
          </div>
        )}

        <style>{`
          @media (max-width: 768px) {
            .header-signin-btn {
              width: 34px !important;
              height: 34px !important;
              padding: 0 !important;
              border-radius: 50% !important;
            }
            .header-signin-label {
              display: none !important;
            }
          }
        `}</style>
      </div>
    );
  }

  const initials = getInitials(userName);
  const avatarBg = getAvatarGradient(userName);
  const hasAvatar = !!user.avatar_url && user.avatar_url !== '/profile_icon.jpg' && !imgError;

  return (
    <div ref={menuRef} style={{ position: 'relative', display: 'inline-block' }}>
      {/* Profile Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="User Account Menu"
        aria-expanded={isOpen}
        className="profile-trigger-btn"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '7px',
          padding: '3px 8px 3px 3px',
          borderRadius: 'var(--r-pill)',
          background: 'var(--bg-card-subtle)',
          border: isOpen ? '1px solid var(--accent)' : '1px solid var(--border)',
          color: 'var(--text)',
          cursor: 'pointer',
          boxShadow: 'var(--sh-card)',
          transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Avatar Ring */}
        {hasAvatar ? (
          <img
            src={user.avatar_url!}
            alt={userName}
            onError={() => setImgError(true)}
            style={{ width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover' }}
          />
        ) : (
          <div
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              background: avatarBg,
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '11.5px',
              fontWeight: 700,
              letterSpacing: '0.5px',
            }}
          >
            {initials}
          </div>
        )}

        {/* User Name in Desktop Header */}
        <span
          className="header-username-label"
          style={{
            fontSize: '13px',
            fontWeight: 600,
            maxWidth: '100px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {userName}
        </span>

        <ChevronDown
          width={13}
          height={13}
          className="header-chevron-icon"
          style={{
            color: 'var(--text-dim)',
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0)',
            transition: 'transform 0.2s ease',
          }}
        />
      </button>

      {/* Full Feature-Rich Dropdown Menu */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            width: '235px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--r-xl)',
            boxShadow: '0 12px 36px -4px rgba(0,0,0,0.25), 0 4px 12px rgba(0,0,0,0.1)',
            padding: '7px',
            zIndex: 1000,
            animation: 'dropdownFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
          }}
        >
          {/* User Header Summary with Real Photo if available */}
          <div
            style={{
              padding: '10px 12px',
              marginBottom: '4px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            {hasAvatar ? (
              <img
                src={user.avatar_url!}
                alt={userName}
                onError={() => setImgError(true)}
                style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '1.5px solid var(--accent)' }}
              />
            ) : (
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  background: avatarBg,
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '13px',
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {initials}
              </div>
            )}

            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {userName}
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', color: 'var(--accent)', fontWeight: 600 }}>
                <ShieldCheck width={12} height={12} />
                <span>Verified Student</span>
              </div>
            </div>
          </div>

          {/* Restored Full Suite of Action Items */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <button
              onClick={() => {
                onSelectView('profile');
                setIsOpen(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '8px 12px',
                borderRadius: 'var(--r-md)',
                fontSize: '13px',
                fontWeight: 500,
                color: 'var(--text)',
                width: '100%',
                textAlign: 'left',
                transition: 'background 0.15s ease',
              }}
              className="dropdown-menu-item"
            >
              <User width={15} height={15} style={{ color: 'var(--accent)' }} />
              <span>My Profile</span>
            </button>

            <button
              onClick={() => {
                onSelectView('library');
                setIsOpen(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '8px 12px',
                borderRadius: 'var(--r-md)',
                fontSize: '13px',
                fontWeight: 500,
                color: 'var(--text)',
                width: '100%',
                textAlign: 'left',
                transition: 'background 0.15s ease',
              }}
              className="dropdown-menu-item"
            >
              <BookmarkCheck width={15} height={15} style={{ color: 'var(--accent)' }} />
              <span>My Library</span>
            </button>


            <button
              onClick={() => {
                onSelectView('gov-exams');
                setIsOpen(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '8px 12px',
                borderRadius: 'var(--r-md)',
                fontSize: '13px',
                fontWeight: 500,
                color: 'var(--text)',
                width: '100%',
                textAlign: 'left',
                transition: 'background 0.15s ease',
              }}
              className="dropdown-menu-item"
            >
              <BookOpen width={15} height={15} style={{ color: 'var(--beu-blue)' }} />
              <span>Govt Exams</span>
            </button>

            <button
              onClick={(e) => {
                onToggleTheme(e);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderRadius: 'var(--r-md)',
                fontSize: '13px',
                fontWeight: 500,
                color: 'var(--text)',
                width: '100%',
                textAlign: 'left',
                transition: 'background 0.15s ease',
              }}
              className="dropdown-menu-item"
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {theme === 'light' ? (
                  <Moon width={15} height={15} style={{ color: 'var(--accent)' }} />
                ) : (
                  <Sun width={15} height={15} style={{ color: 'var(--orange)' }} />
                )}
                <span>Theme</span>
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-dim)', background: 'var(--bg)', padding: '1px 6px', borderRadius: 'var(--r-sm)' }}>
                {theme === 'light' ? 'Light' : 'Dark'}
              </span>
            </button>

            {/* Brand Palette Switcher (Stumaa vs Sturple) */}
            <div style={{ display: 'flex', gap: '6px', padding: '6px 8px' }}>
              <button
                type="button"
                onClick={() => handleSelectBrand('default')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '6px 8px',
                  borderRadius: 'var(--r-md)',
                  border: `1.5px solid ${brandTheme === 'default' ? '#cc785c' : 'var(--border)'}`,
                  background: brandTheme === 'default' ? 'rgba(204,120,92,0.14)' : 'var(--bg-card-subtle)',
                  color: 'var(--text)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#cc785c' }} />
                <span>Stumaa</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectBrand('stumaa')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '6px 8px',
                  borderRadius: 'var(--r-md)',
                  border: `1.5px solid ${brandTheme === 'stumaa' ? '#a855f7' : 'var(--border)'}`,
                  background: brandTheme === 'stumaa' ? 'rgba(168,85,247,0.18)' : 'var(--bg-card-subtle)',
                  color: 'var(--text)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <img
                  src="/themes/stumaa-lotus.jpg"
                  alt="Sturple"
                  style={{ width: '14px', height: '14px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <span>Sturple</span>
              </button>
            </div>

            <button
              onClick={() => {
                onSelectView('help');
                setIsOpen(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '8px 12px',
                borderRadius: 'var(--r-md)',
                fontSize: '13px',
                fontWeight: 500,
                color: 'var(--text)',
                width: '100%',
                textAlign: 'left',
                transition: 'background 0.15s ease',
              }}
              className="dropdown-menu-item"
            >
              <HelpCircle width={15} height={15} style={{ color: 'var(--govt-indigo)' }} />
              <span>Help & Community</span>
            </button>
          </div>

          <div style={{ height: '1px', background: 'var(--border)', margin: '4px 0' }} />

          {/* Sign Out Button */}
          <button
            onClick={() => {
              onSignOut();
              setIsOpen(false);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '8px 12px',
              borderRadius: 'var(--r-md)',
              fontSize: '12.5px',
              fontWeight: 600,
              color: 'var(--red)',
              width: '100%',
              textAlign: 'left',
              transition: 'background 0.15s ease',
            }}
            className="dropdown-signout-item"
          >
            <LogOut width={15} height={15} />
            <span>Sign Out</span>
          </button>
        </div>
      )}

      <style>{`
        @keyframes dropdownFadeIn {
          from {
            opacity: 0;
            transform: translateY(-6px) scale(0.97);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .dropdown-menu-item:hover {
          background: var(--bg-card-hover);
        }
        .dropdown-signout-item:hover {
          background: rgba(220, 38, 38, 0.1);
        }
        @media (max-width: 768px) {
          .profile-trigger-btn {
            width: 34px !important;
            height: 34px !important;
            padding: 1px !important;
            border-radius: 50% !important;
          }
          .header-username-label,
          .header-chevron-icon {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};
