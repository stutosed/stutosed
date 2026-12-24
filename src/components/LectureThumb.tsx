'use client';

import React, { useState, useMemo } from 'react';
import { LectureItem } from '@/types';
import { FileText, Play } from 'lucide-react';

const SIMPLE_PLACEHOLDER = {
  bg: '#161412',
  iconBg: 'rgba(204, 120, 92, 0.14)',
  iconBorder: 'rgba(204, 120, 92, 0.28)',
  iconColor: '#cc785c',
};

function hashThumbSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function getYouTubeThumbUrl(item: Partial<LectureItem>): string | null {
  const url = item.links?.url || item.servers?.[0]?.url || item.url || '';
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? `https://i.ytimg.com/vi/${match[1]}/mqdefault.jpg` : null;
}

function isUnreliablePosterUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return lower.includes('syncp2p.com') || lower.includes('strp2p.site');
}

function getSlideHeadline(label: string): string {
  const cleaned = label
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\b(Class|Lec|Lecture|Part)\s*[-:#]?\s*\d+/gi, ' ')
    .replace(/[|•\-–—]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || label.trim() || 'Video Lecture';
}

export function isPdfItem(item: Partial<LectureItem>): boolean {
  return (
    item.type === 'pdf' ||
    item.category === 'pdfs' ||
    (item.url || '').toLowerCase().endsWith('.pdf')
  );
}

function buildThumbCandidates(rawUrl: string | null): string[] {
  if (!rawUrl) return [];
  const m = rawUrl.match(/^(https:\/\/videothumbs\.me\/[a-zA-Z0-9]+)(?:_xt|_t)?\.jpg$/i);
  if (m) {
    const base = m[1];
    return [`${base}.jpg`, `${base}_t.jpg`];
  }
  return [rawUrl];
}

export const LectureThumb: React.FC<{
  item: Partial<LectureItem>;
  index: number;
  isWatched?: boolean;
  variant: 'grid' | 'list' | 'compact';
}> = ({ item, index, isWatched = false, variant }) => {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [candidateIdx, setCandidateIdx] = useState(0);
  const isPdf = isPdfItem(item);

  const thumbCandidates = useMemo(() => {
    const candidate = item.thumb || item.preview;
    const picked =
      candidate && candidate.startsWith('http') && !isUnreliablePosterUrl(candidate)
        ? candidate
        : getYouTubeThumbUrl(item);
    return buildThumbCandidates(picked);
  }, [item]);

  const remoteThumb = candidateIdx < thumbCandidates.length ? thumbCandidates[candidateIdx] : null;
  const imgFailed = !remoteThumb;

  const isGrid = variant === 'grid';
  const isCompact = variant === 'compact';

  const thumbWidth = isGrid ? '100%' : isCompact ? '96px' : '116px';
  const thumbHeight = isGrid ? undefined : isCompact ? '54px' : '65px';

  return (
    <div
      className={isGrid ? 'lecture-thumb-grid-box' : undefined}
      style={{
        position: 'relative',
        width: thumbWidth,
        height: thumbHeight,
        borderRadius: isGrid ? '0' : '8px',
        overflow: 'hidden',
        flexShrink: 0,
        background: SIMPLE_PLACEHOLDER.bg,
        border: isGrid ? 'none' : '1px solid rgba(255, 255, 255, 0.10)',
      }}
    >
      {/* Simple consistent single-tone placeholder underneath */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxSizing: 'border-box',
        }}
      >
        {isPdf ? (
          <span
            style={{
              position: 'relative',
              zIndex: 1,
              width: isGrid ? '38px' : isCompact ? '24px' : '28px',
              height: isGrid ? '38px' : isCompact ? '24px' : '28px',
              borderRadius: '50%',
              background: SIMPLE_PLACEHOLDER.iconBg,
              border: `1px solid ${SIMPLE_PLACEHOLDER.iconBorder}`,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: SIMPLE_PLACEHOLDER.iconColor,
            }}
          >
            <FileText width={isGrid ? 16 : 12} height={isGrid ? 16 : 12} />
          </span>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="52 90 408 332"
            width={isGrid ? 58 : isCompact ? 28 : 34}
            height={isGrid ? 47 : isCompact ? 23 : 28}
            aria-hidden="true"
            style={{ display: 'block', opacity: 0.72 }}
          >
            <path
              d="M71.77 100.00 L439.86 99.63 L445.80 102.60 L449.14 106.69 L449.89 108.91 L449.89 180.97 L450.63 181.71 L450.63 185.43 L447.66 192.11 L443.57 196.20 L440.60 197.69 L403.46 197.69 L399.00 195.46 L392.69 188.40 L392.69 186.91 L391.20 184.69 L391.94 183.94 L391.20 183.20 L390.83 152.37 L125.63 152.37 L121.91 153.86 L118.57 158.69 L118.57 205.49 L117.83 206.23 L118.57 206.97 L119.31 215.89 L122.29 221.09 L127.11 225.91 L133.06 228.89 L134.54 228.89 L136.77 230.37 L141.97 230.37 L142.71 231.11 L276.43 231.11 L277.17 230.37 L282.37 230.37 L283.11 231.11 L289.80 231.11 L290.54 230.37 L307.63 230.37 L308.37 231.11 L312.09 231.11 L312.83 230.37 L441.34 230.37 L443.57 231.11 L448.40 235.20 L449.89 238.91 L449.89 255.26 L450.63 256.00 L450.63 258.23 L449.89 258.97 L449.89 304.29 L450.63 305.03 L449.89 306.51 L449.89 345.89 L450.63 346.63 L450.63 352.57 L449.89 353.31 L449.89 371.89 L450.63 372.63 L449.89 388.23 L450.63 388.97 L450.63 400.11 L447.66 406.06 L445.06 408.66 L440.60 410.89 L70.66 410.89 L67.69 409.40 L62.86 404.57 L62.86 403.09 L61.37 400.86 L61.37 316.91 L62.86 314.69 L62.86 313.20 L69.17 307.63 L107.80 307.63 L112.26 309.86 L117.09 314.69 L119.31 321.37 L119.31 354.80 L120.80 358.51 L123.40 361.11 L127.11 362.60 L367.06 362.60 L367.80 361.86 L371.51 361.86 L376.71 360.37 L383.40 356.66 L390.46 348.86 L392.69 343.66 L392.69 339.94 L393.43 339.20 L393.43 305.03 L392.69 304.29 L392.69 302.06 L390.46 296.86 L387.11 292.77 L384.14 290.54 L376.71 287.57 L135.29 287.57 L131.94 284.23 L130.46 279.77 L126.74 274.57 L121.17 269.74 L116.71 267.51 L112.26 266.03 L107.06 266.03 L106.31 265.29 L74.37 265.29 L73.63 266.03 L71.40 266.03 L65.46 263.06 L63.60 261.20 L61.37 256.74 L61.37 110.40 L64.34 104.46 L68.43 101.11 L71.40 100.37 Z"
              fill="#cc785c"
            />
          </svg>
        )}
      </div>

      {remoteThumb && !imgFailed && (
        <img
          src={remoteThumb}
          alt={item.label || 'Lecture thumbnail'}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          onError={() => {
            if (candidateIdx + 1 < thumbCandidates.length) {
              setCandidateIdx((i) => i + 1);
            } else {
              setCandidateIdx(thumbCandidates.length);
            }
          }}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: imgLoaded ? 1 : 0,
            transition: 'opacity 0.2s ease',
          }}
        />
      )}
    </div>
  );
};
