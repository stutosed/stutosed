import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Animated,
  Easing,
} from 'react-native';
import Constants from 'expo-constants';
import { Download, ExternalLink, X } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { API_BASE_URL } from '../lib/config';
import { BrandSpike } from './BrandSpike';
import { StutosedLogo } from './StutosedLogo';
import { radii, spacing } from '../theme/spacing';

interface AppPopupConfig {
  enabled?: boolean;
  title?: string;
  badge?: string;
  notesTitle?: string;
  notes?: string[];
  primaryButtonText?: string;
  secondaryButtonText?: string;
  showVersionLine?: boolean;
  showLogoWatermark?: boolean;
  showTopLogo?: boolean;
  showReleaseNotesLink?: boolean;
  accentColor?: string;
  forceUpdate?: boolean;
  downloadUrlOverride?: string;
}

interface AppVersionPayload {
  latestVersion: string;
  minVersion: string;
  downloadUrl: string;
  releasePageUrl?: string;
  releaseNotes?: string;
  popup?: AppPopupConfig;
}

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

export const AppUpdateModal: React.FC = () => {
  const { colors } = useTheme();
  const [updateInfo, setUpdateInfo] = useState<AppVersionPayload | null>(null);
  const [visible, setVisible] = useState(false);
  const [isForced, setIsForced] = useState(false);
  const [cardWidth, setCardWidth] = useState(340);

  const flowAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    let active = true;
    const installedVersion = Constants.expoConfig?.version || '1.0.1';

    fetch(`${API_BASE_URL}/api/v1/app-version?_ts=${Date.now()}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const payload = (json?.data || json) as AppVersionPayload;
        if (!payload?.latestVersion) return;

        const popup = payload.popup || {};
        if (popup.enabled === false) return;

        const hasNewer = compareSemver(payload.latestVersion, installedVersion) > 0;
        const belowMin =
          Boolean(payload.minVersion) &&
          compareSemver(installedVersion, payload.minVersion) < 0;

        if (hasNewer || belowMin || popup.forceUpdate) {
          setUpdateInfo(payload);
          setIsForced(belowMin || Boolean(popup.forceUpdate));
          setVisible(true);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    const flowLoop = Animated.loop(
      Animated.timing(flowAnim, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 1100, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0.55, duration: 1100, useNativeDriver: true }),
      ])
    );
    flowLoop.start();
    glowLoop.start();
    return () => {
      flowLoop.stop();
      glowLoop.stop();
    };
  }, [visible, flowAnim, glowAnim]);

  if (!visible || !updateInfo) return null;

  const installedVersion = Constants.expoConfig?.version || '1.0.1';
  const popup = updateInfo.popup || {};
  const accent = popup.accentColor || colors.accent;
  const titleText = popup.title || 'New stutosed is available';
  const badgeText = (popup.badge || '').trim();
  const notesTitle = popup.notesTitle || "What's New:";
  const notesLines =
    Array.isArray(popup.notes) && popup.notes.length > 0
      ? popup.notes.filter(Boolean)
      : (updateInfo.releaseNotes || '')
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
  const primaryBtnText = popup.primaryButtonText || 'Update Now';
  const secondaryBtnText = popup.secondaryButtonText || 'Remind me later';
  const showVersionLine = Boolean(popup.showVersionLine);
  const showLogoWatermark = popup.showLogoWatermark !== false;
  const showTopLogo = popup.showTopLogo !== false;
  const showReleaseNotesLink = popup.showReleaseNotesLink !== false;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isForced) setVisible(false);
      }}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.bgCard,
              borderColor: colors.border,
              borderRadius: 26,
            },
          ]}
        >
          {/* Subtle Stutosed S logo watermark in background (server-controlled) */}
          {showLogoWatermark && (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                right: -28,
                bottom: -24,
                opacity: 0.06,
              }}
            >
              <StutosedLogo size={190} color={accent} />
            </View>
          )}

          <View style={styles.body}>
            {!isForced && (
              <TouchableOpacity
                style={{
                  position: 'absolute',
                  top: 16,
                  right: 16,
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: colors.bgCardSubtle,
                  borderWidth: 1,
                  borderColor: colors.borderSubtle,
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 4,
                }}
                onPress={() => setVisible(false)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={17} color={colors.textMuted} />
              </TouchableOpacity>
            )}

            {/* Centered transparent Stutosed S Logo (server-controlled) */}
            {showTopLogo && (
              <View style={{ alignItems: 'center', marginTop: 10, marginBottom: 12 }}>
                <StutosedLogo size={58} color={accent} />
              </View>
            )}

            {Boolean(badgeText) && (
              <View style={{ alignItems: 'center', marginBottom: 4 }}>
                <View style={styles.badge}>
                  <Text style={[styles.badgeText, { color: accent }]}>{badgeText}</Text>
                </View>
              </View>
            )}

            <Text
              style={[
                styles.title,
                {
                  color: colors.text,
                  textAlign: 'center',
                  fontSize: 21,
                  fontWeight: '800',
                  marginBottom: showVersionLine ? 2 : 16,
                },
              ]}
            >
              {titleText}
            </Text>

            {showVersionLine && (
              <Text
                style={[
                  styles.sub,
                  { color: colors.textMuted, textAlign: 'center', marginBottom: 14 },
                ]}
              >
                Installed: v{installedVersion} → Latest: v{updateInfo.latestVersion}
              </Text>
            )}

            {notesLines.length > 0 && (
              <View
                style={[
                  styles.notesBox,
                  {
                    backgroundColor: 'rgba(204, 120, 92, 0.08)',
                    borderColor: 'rgba(204, 120, 92, 0.22)',
                    borderRadius: 16,
                    padding: 16,
                    marginBottom: 18,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 13.5,
                    fontWeight: '700',
                    color: colors.text,
                    marginBottom: 8,
                  }}
                >
                  {notesTitle}
                </Text>
                {notesLines.map((line, i) => (
                  <Text
                    key={`${i}-${line.slice(0, 16)}`}
                    style={[
                      styles.notesText,
                      { color: colors.textMuted, fontSize: 14, lineHeight: 21 },
                    ]}
                  >
                    {line.startsWith('•') || line.startsWith('-') ? line : `• ${line}`}
                  </Text>
                ))}
                {showReleaseNotesLink && Boolean(updateInfo.releasePageUrl) && (
                  <TouchableOpacity
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 10 }}
                    onPress={() => Linking.openURL(updateInfo.releasePageUrl!).catch(() => {})}
                    activeOpacity={0.75}
                  >
                    <Text style={{ fontSize: 12.5, fontWeight: '600', color: accent }}>
                      View full release notes
                    </Text>
                    <ExternalLink size={12} color={accent} />
                  </TouchableOpacity>
                )}
              </View>
            )}

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: accent, borderRadius: 14, height: 48 }]}
              activeOpacity={0.85}
              onPress={() => {
                const target =
                  popup.downloadUrlOverride || updateInfo.downloadUrl || updateInfo.releasePageUrl;
                if (target) Linking.openURL(target).catch(() => {});
              }}
            >
              <Download size={17} color="#ffffff" />
              <Text style={styles.primaryBtnText}>{primaryBtnText}</Text>
            </TouchableOpacity>

            {!isForced && (
              <TouchableOpacity
                style={[styles.laterBtn, { borderColor: colors.border, borderRadius: 14, height: 46 }]}
                onPress={() => setVisible(false)}
                activeOpacity={0.75}
              >
                <Text style={[styles.laterBtnText, { color: colors.textMuted }]}>
                  {secondaryBtnText}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 10, 12, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  topBarTrack: {
    width: '100%',
    height: 4,
    overflow: 'hidden',
  },
  topBarStrip: {
    height: 4,
  },
  body: {
    padding: spacing.lg,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(204, 120, 92, 0.14)',
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  sub: {
    fontSize: 12,
    fontWeight: '600',
  },
  notesBox: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: 12,
    marginVertical: 2,
  },
  notesText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: radii.md,
    marginTop: 4,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  laterBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  laterBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
