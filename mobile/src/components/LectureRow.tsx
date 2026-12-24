import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { LectureItem } from '../types';
import { useTheme } from '../context/ThemeContext';
import { spacing, radii } from '../theme/spacing';
import { Play, FileText, CheckCircle2 } from 'lucide-react-native';
import { StutosedLogo } from './StutosedLogo';

interface LectureRowProps {
  item: LectureItem;
  index: number;
  isWatched?: boolean;
  variant?: 'list' | 'grid' | 'bento';
  onPress: () => void;
  onToggleWatched?: () => void;
}

const SLIDE_THEMES: Array<{ bg: string; glow: string; accent: string; pillBg: string }> = [
  { bg: '#161412', glow: 'transparent', accent: '#cc785c', pillBg: 'rgba(20, 18, 16, 0.65)' },
];

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function getYouTubeThumb(item: LectureItem): string | null {
  const url = item.links?.url || item.servers?.[0]?.url || item.url || '';
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? `https://i.ytimg.com/vi/${match[1]}/mqdefault.jpg` : null;
}

function isUnreliablePosterUrl(url: string): boolean {
  const lower = url.toLowerCase();
  // syncp2p returns HTTP 522 timeouts and strp2p poster.png often renders blank dark 0:00 frames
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

function buildThumbCandidates(rawUrl: string | null): string[] {
  if (!rawUrl) return [];
  const m = rawUrl.match(/^(https:\/\/videothumbs\.me\/[a-zA-Z0-9]+)(?:_xt|_t)?\.jpg$/i);
  if (m) {
    const base = m[1];
    return [`${base}.jpg`, `${base}_t.jpg`];
  }
  return [rawUrl];
}

export const LectureRow: React.FC<LectureRowProps> = ({
  item,
  index,
  isWatched = false,
  variant = 'list',
  onPress,
  onToggleWatched,
}) => {
  const { colors } = useTheme();
  const isPdf = item.type === 'pdf' || item.category === 'pdfs' || (item.url || '').toLowerCase().endsWith('.pdf');
  const [imgLoaded, setImgLoaded] = useState(false);
  const [candidateIdx, setCandidateIdx] = useState(0);

  const thumbCandidates = useMemo(() => {
    const candidate = item.thumb || item.preview;
    const picked =
      candidate && candidate.startsWith('http') && !isUnreliablePosterUrl(candidate)
        ? candidate
        : getYouTubeThumb(item);
    return buildThumbCandidates(picked);
  }, [item]);

  const remoteThumb = candidateIdx < thumbCandidates.length ? thumbCandidates[candidateIdx] : null;
  const imgFailed = !remoteThumb;

  const slideTheme = useMemo(() => {
    const seed = hashString(`${item.label || ''}-${index}`);
    return SLIDE_THEMES[seed % SLIDE_THEMES.length];
  }, [item.label, index]);

  const slideHeadline = useMemo(() => getSlideHeadline(item.label || ''), [item.label]);
  const indexLabel = String(index + 1).padStart(2, '0');
  const shouldLoadImage = Boolean(remoteThumb) && !imgFailed;

  const renderThumbnail = (isGridMode: boolean) => (
    <View
      style={[
        isGridMode ? styles.gridThumbBox : styles.listThumbBox,
        { backgroundColor: slideTheme.bg, borderColor: 'rgba(255,255,255,0.16)' },
      ]}
    >
      {/* Clean icon-only fallback underneath so loading/error never shows black */}
      <View style={[styles.slideCanvas, { alignItems: 'center', justifyContent: 'center' }]}>
        <View
          style={[
            styles.slideGlowOrb,
            isGridMode && { width: 96, height: 96, borderRadius: 48, right: -16, bottom: -18 },
            { backgroundColor: slideTheme.glow },
          ]}
        />
        {isPdf ? (
          <View
            style={{
              width: isGridMode ? 40 : 28,
              height: isGridMode ? 40 : 28,
              borderRadius: isGridMode ? 20 : 14,
              backgroundColor: 'rgba(204, 120, 92, 0.14)',
              borderWidth: 1,
              borderColor: 'rgba(204, 120, 92, 0.28)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FileText size={isGridMode ? 17 : 12} color="#cc785c" />
          </View>
        ) : (
          <View style={{ opacity: 0.75 }}>
            <StutosedLogo size={isGridMode ? 48 : 30} color="#cc785c" />
          </View>
        )}
      </View>

      {/* Remote thumbnail overlays only once successfully decoded */}
      {shouldLoadImage && remoteThumb && (
        <Image
          source={{ uri: remoteThumb }}
          style={[
            styles.thumbImageOverlay,
            { opacity: imgLoaded ? 1 : 0 },
          ]}
          resizeMode="cover"
          onLoad={() => setImgLoaded(true)}
          onError={() => setCandidateIdx((i) => i + 1)}
        />
      )}
    </View>
  );

  if (isPdf && variant === 'grid') {
    return (
      <TouchableOpacity
        style={[
          styles.pdfGridCard,
          {
            backgroundColor: isWatched ? `${colors.green}08` : colors.bgCard,
            borderColor: isWatched ? colors.greenDim : colors.border,
          },
        ]}
        onPress={onPress}
        activeOpacity={0.78}
      >
        <View style={styles.pdfGridAccentBar} />
        <View style={styles.pdfGridHeader}>
          <View style={styles.pdfDocIconWrap}>
            <FileText size={16} color="#d97706" />
          </View>
          <View style={styles.pdfPillChip}>
            <Text style={styles.pdfPillChipText}>PDF {indexLabel}</Text>
          </View>
        </View>

        <Text
          style={[
            styles.gridLabel,
            { color: isWatched ? colors.textMuted : colors.text },
          ]}
          numberOfLines={2}
        >
          {item.label}
        </Text>

        <View style={styles.gridFooter}>
          <Text style={[styles.gridSubject, { color: colors.textDim }]} numberOfLines={1}>
            {item.subject || 'PDF Notes'}
          </Text>
          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation?.();
              onToggleWatched?.();
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <CheckCircle2
              size={16}
              color={isWatched ? colors.green : colors.border}
              fill={isWatched ? `${colors.green}20` : 'transparent'}
            />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  }

  if (variant === 'bento' && !isPdf) {
    return (
      <TouchableOpacity
        style={{ width: '100%' }}
        onPress={onPress}
        activeOpacity={0.82}
      >
        {/* Full-width crisp 16:9 thumbnail on top */}
        <View
          style={{
            width: '100%',
            aspectRatio: 16 / 9,
            backgroundColor: slideTheme.bg,
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <View style={[styles.slideCanvas, { alignItems: 'center', justifyContent: 'center' }]}>
            <View style={{ opacity: 0.78 }}>
              <StutosedLogo size={56} color="#cc785c" />
            </View>
          </View>
          {shouldLoadImage && remoteThumb && (
            <Image
              source={{ uri: remoteThumb }}
              style={[styles.thumbImageOverlay, { opacity: imgLoaded ? 1 : 0 }]}
              resizeMode="cover"
              onLoad={() => setImgLoaded(true)}
              onError={() => setCandidateIdx((i) => i + 1)}
            />
          )}
          <View
            style={{
              position: 'absolute',
              top: 10,
              left: 10,
              backgroundColor: 'rgba(18, 17, 16, 0.78)',
              paddingHorizontal: 9,
              paddingVertical: 3,
              borderRadius: radii.pill,
            }}
          >
            <Text style={{ color: '#ffffff', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 }}>
              LECTURE {indexLabel}
            </Text>
          </View>
        </View>

        {/* Title & Mark button cleanly below thumbnail */}
        <View
          style={{
            paddingHorizontal: 14,
            paddingVertical: 12,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={{
                fontSize: 14.5,
                fontWeight: '700',
                lineHeight: 20,
                color: isWatched ? colors.textMuted : colors.text,
              }}
              numberOfLines={2}
            >
              {item.label}
            </Text>
            {Boolean(item.subject) && (
              <Text
                style={{ fontSize: 11.5, color: colors.textDim, marginTop: 2 }}
                numberOfLines={1}
              >
                {item.subject}
              </Text>
            )}
          </View>

          <TouchableOpacity
            style={styles.checkButton}
            onPress={(e) => {
              e.stopPropagation?.();
              onToggleWatched?.();
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <CheckCircle2
              size={20}
              color={isWatched ? colors.green : colors.border}
              fill={isWatched ? `${colors.green}20` : 'transparent'}
            />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  }

  if (variant === 'grid') {
    return (
      <TouchableOpacity
        style={[
          styles.gridCard,
          {
            backgroundColor: isWatched ? `${colors.green}08` : colors.bgCard,
            borderColor: isWatched ? colors.greenDim : colors.border,
          },
        ]}
        onPress={onPress}
        activeOpacity={0.78}
      >
        {renderThumbnail(true)}

        <View style={styles.gridBody}>
          <Text
            style={[
              styles.gridLabel,
              { color: isWatched ? colors.textMuted : colors.text },
            ]}
            numberOfLines={2}
          >
            {item.label}
          </Text>

          <View style={styles.gridFooter}>
            <Text style={[styles.gridSubject, { color: colors.textDim }]} numberOfLines={1}>
              {item.subject || `Class ${index + 1}`}
            </Text>
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation?.();
                onToggleWatched?.();
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <CheckCircle2
                size={16}
                color={isWatched ? colors.green : colors.border}
                fill={isWatched ? `${colors.green}20` : 'transparent'}
              />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  if (isPdf) {
    return (
      <TouchableOpacity
        style={[
          styles.pdfRow,
          {
            backgroundColor: isWatched ? `${colors.green}08` : colors.bgCard,
            borderColor: isWatched ? colors.greenDim : colors.borderSubtle,
          },
        ]}
        onPress={onPress}
        activeOpacity={0.75}
      >
        <View style={styles.pdfListIconBox}>
          <FileText size={18} color="#d97706" />
          <Text style={styles.pdfListMicroTag}>PDF</Text>
        </View>

        <View style={styles.info}>
          <Text
            style={[
              styles.label,
              { color: isWatched ? colors.textMuted : colors.text },
            ]}
            numberOfLines={2}
          >
            {item.label}
          </Text>
          <Text style={[styles.subject, { color: colors.textDim }]} numberOfLines={1}>
            {item.subject || 'PDF Document'} • #{index + 1}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.checkButton}
          onPress={(e) => {
            e.stopPropagation?.();
            onToggleWatched?.();
          }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <CheckCircle2
            size={18}
            color={isWatched ? colors.green : colors.border}
            fill={isWatched ? `${colors.green}20` : 'transparent'}
          />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[
        styles.row,
        {
          backgroundColor: isWatched ? `${colors.green}08` : colors.bgCard,
          borderColor: isWatched ? colors.greenDim : colors.borderSubtle,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      {renderThumbnail(false)}

      <View style={styles.info}>
        <Text
          style={[
            styles.label,
            { color: isWatched ? colors.textMuted : colors.text },
          ]}
          numberOfLines={2}
        >
          {item.label}
        </Text>
        <Text style={[styles.subject, { color: colors.textDim }]} numberOfLines={1}>
          {item.subject || (isPdf ? 'PDF Resource' : `Lecture ${index + 1}`)}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.checkButton}
        onPress={(e) => {
          e.stopPropagation?.();
          onToggleWatched?.();
        }}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <CheckCircle2
          size={18}
          color={isWatched ? colors.green : colors.border}
          fill={isWatched ? `${colors.green}20` : 'transparent'}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.md,
    marginBottom: spacing.sm,
  },
  listThumbBox: {
    width: 106,
    height: 60,
    borderRadius: radii.sm,
    overflow: 'hidden',
    borderWidth: 1,
    marginRight: spacing.md,
    position: 'relative',
  },
  gridCard: {
    width: '100%',
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 12,
  },
  gridThumbBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    overflow: 'hidden',
    position: 'relative',
  },
  gridBody: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 5,
    justifyContent: 'space-between',
  },
  gridLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 19,
  },
  gridFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  gridSubject: {
    fontSize: 10.5,
    fontWeight: '600',
    flex: 1,
  },
  thumbImageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  remotePlayOrb: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -12,
    marginLeft: -12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(18, 17, 16, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideCanvas: {
    flex: 1,
    paddingHorizontal: 7,
    paddingTop: 6,
    paddingBottom: 6,
    justifyContent: 'space-between',
    position: 'relative',
  },
  slideTopAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  slideGlowOrb: {
    position: 'absolute',
    right: -12,
    bottom: -14,
    width: 58,
    height: 58,
    borderRadius: 29,
  },
  slideGlowOrbSecondary: {
    position: 'absolute',
    left: -18,
    top: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    opacity: 0.45,
  },
  slideHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  slideIndexChip: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  slideEyebrow: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  slidePlayMini: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideTitleText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '700',
    lineHeight: 12,
    paddingRight: 24,
  },
  thumbTagPill: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  thumbTagText: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  info: {
    flex: 1,
    marginRight: spacing.xs,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  subject: {
    fontSize: 11,
    marginTop: 3,
  },
  checkButton: {
    padding: 4,
  },
  pdfRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: radii.md,
    marginBottom: 7,
  },
  pdfListIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: 'rgba(217, 119, 6, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    gap: 1,
  },
  pdfListMicroTag: {
    color: '#d97706',
    fontSize: 7,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  pdfGridCard: {
    flex: 1,
    maxWidth: '48.8%',
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 11,
    marginBottom: 10,
    gap: 8,
    justifyContent: 'space-between',
    position: 'relative',
  },
  pdfGridAccentBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: '#d97706',
  },
  pdfGridHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  pdfDocIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: 'rgba(217, 119, 6, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.26)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pdfPillChip: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(217, 119, 6, 0.13)',
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.28)',
  },
  pdfPillChipText: {
    color: '#d97706',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
