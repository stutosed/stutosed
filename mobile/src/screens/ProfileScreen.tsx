import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  TextInput,
  Alert,
  Linking,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useDrawer } from '../context/DrawerContext';
import { Header } from '../components/Header';
import { HomeHaloBackground } from '../components/HomeHaloBackground';
import { StutosedLogo } from '../components/StutosedLogo';
import { API_BASE_URL } from '../lib/config';
import { spacing, radii } from '../theme/spacing';
import {
  LogOut,
  LogIn,
  ShieldCheck,
  CheckCircle2,
  Play,
  BookmarkCheck,
  Calendar,
  Edit3,
  Lock,
  Scale,
  ChevronRight,
  MessageSquare,
} from 'lucide-react-native';

const PRIMARY_TRACK_KEY = 'stutosed_primary_track_v1';
const STUMAA_LOTUS = require('../../assets/themes/stumaa-lotus.jpg');
type PrimaryTrack = 'ssc-banking' | 'gate-ece' | 'all';

function getInitials(name: string): string {
  if (!name) return 'ST';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, brandTheme, setBrandTheme } = useTheme();
  const { openPrivacyModal } = useDrawer();
  const {
    user,
    watchedMap,
    bookmarks,
    savedVideos,
    signOutUser,
  } = useAuth();

  const [customName, setCustomName] = useState<string | null>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [primaryTrack, setPrimaryTrack] = useState<PrimaryTrack>('ssc-banking');
  const [sendingReset, setSendingReset] = useState(false);

  const displayName = customName || user?.full_name || 'Student';
  const watchedCount = Object.keys(watchedMap || {}).length;
  const savedCount = user ? savedVideos.length : 0;
  const bookmarkedCount = user ? bookmarks.length : 0;
  const isGoogleUser = Boolean(user?.avatar_url);

  useEffect(() => {
    AsyncStorage.getItem(PRIMARY_TRACK_KEY)
      .then((val) => {
        if (val === 'ssc-banking' || val === 'gate-ece' || val === 'all') {
          setPrimaryTrack(val);
        }
      })
      .catch(() => {});
  }, []);

  const handleSelectTrack = (track: PrimaryTrack) => {
    setPrimaryTrack(track);
    AsyncStorage.setItem(PRIMARY_TRACK_KEY, track).catch(() => {});
  };

  const handleSendPasswordReset = async () => {
    if (!user?.email) return;
    setSendingReset(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/request-password-reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, redirectTo: `${API_BASE_URL}/login` }),
      });
      if (res.ok) {
        Alert.alert('Reset Link Sent', `Check ${user.email} for your password reset link.`);
      } else {
        Alert.alert('Error', 'Unable to send password reset email right now.');
      }
    } catch {
      Alert.alert('Error', 'Network error while sending reset link.');
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]} edges={['top']}>
      <HomeHaloBackground />
      <Header />
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.pageTitle, { color: colors.text }]}>Student Profile</Text>

        {/* 1. Main Profile Card (Guest vs Signed-In) */}
        <View
          style={[
            styles.profileCard,
            { backgroundColor: colors.bgCard, borderColor: colors.border },
          ]}
        >
          <View style={styles.profileTop}>
            {user?.avatar_url ? (
              <Image
                source={{ uri: user.avatar_url }}
                style={[styles.avatarImg, { borderColor: colors.border }]}
              />
            ) : user ? (
              <View style={styles.avatarCircle}>
                <Text style={[styles.avatarText, { color: colors.accent }]}>
                  {getInitials(displayName)}
                </Text>
              </View>
            ) : (
              <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
                <StutosedLogo size={42} color={colors.accent} />
              </View>
            )}

            <View style={{ flex: 1 }}>
              {isEditingName && user ? (
                <View style={styles.editNameRow}>
                  <TextInput
                    style={[
                      styles.nameInput,
                      {
                        backgroundColor: colors.bg,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                    value={nameInput}
                    onChangeText={setNameInput}
                    placeholder="Enter full name"
                    placeholderTextColor={colors.textDim}
                  />
                  <TouchableOpacity
                    style={[styles.saveNameBtn, { backgroundColor: colors.accent }]}
                    onPress={() => {
                      setCustomName(nameInput.trim() || 'Student');
                      setIsEditingName(false);
                    }}
                  >
                    <Text style={styles.saveNameBtnText}>Save</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.nameHeaderRow}>
                  <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
                    {user ? displayName : 'Guest User'}
                  </Text>
                  {user && (
                    <TouchableOpacity
                      style={styles.editBadgeBtn}
                      onPress={() => {
                        setNameInput(displayName);
                        setIsEditingName(true);
                      }}
                    >
                      <Edit3 size={11} color={colors.accent} />
                      <Text style={[styles.editBadgeText, { color: colors.accent }]}>Edit</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {user ? (
                <>
                  {user.email ? (
                    <Text style={[styles.userEmail, { color: colors.textMuted }]} numberOfLines={1}>
                      {user.email}
                    </Text>
                  ) : null}
                  <View style={styles.verifiedRow}>
                    <View style={styles.verifiedItem}>
                      <ShieldCheck size={13} color={colors.green} />
                      <Text style={[styles.verifiedText, { color: colors.green }]}>
                        {isGoogleUser ? 'Google Account' : 'Email Verified'}
                      </Text>
                    </View>
                    <Text style={{ color: colors.border }}>•</Text>
                    <View style={styles.verifiedItem}>
                      <Calendar size={12} color={colors.textDim} />
                      <Text style={[styles.joinedText, { color: colors.textMuted }]}>
                        Synced with Turso
                      </Text>
                    </View>
                  </View>
                </>
              ) : (
                <Text style={[styles.guestDesc, { color: colors.textMuted }]}>
                  Sign in to save your watch history, bookmarks, and profile across devices.
                </Text>
              )}
            </View>
          </View>

          {!user ? (
            <TouchableOpacity
              style={[styles.authBtn, { backgroundColor: colors.accent }]}
              onPress={() => navigation.navigate('Auth')}
              activeOpacity={0.85}
            >
              <LogIn size={16} color="#ffffff" />
              <Text style={styles.authBtnText}>Sign In</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.signOutBtn,
                { backgroundColor: `${colors.red}12`, borderColor: `${colors.red}38` },
              ]}
              onPress={signOutUser}
              activeOpacity={0.8}
            >
              <LogOut size={14} color={colors.red} />
              <Text style={[styles.signOutText, { color: colors.red }]}>Sign Out</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 2. Quick Study Stats (3 Stat Cards matching Web) */}
        <View style={styles.statsRow}>
          {[
            { label: 'Lectures Watched', value: watchedCount, icon: CheckCircle2, color: colors.green },
            { label: 'Saved Videos', value: savedCount, icon: Play, color: colors.accent },
            { label: 'Bookmarked', value: bookmarkedCount, icon: BookmarkCheck, color: '#f59e0b' },
          ].map((stat) => {
            const StatIcon = stat.icon;
            return (
              <View
                key={stat.label}
                style={[
                  styles.statCard,
                  {
                    backgroundColor: colors.bgCard,
                    borderColor: colors.border,
                    opacity: user ? 1 : 0.78,
                  },
                ]}
              >
                <View style={[styles.statIconBox, { backgroundColor: colors.bgCardSubtle }]}>
                  <StatIcon size={17} color={stat.color} />
                </View>
                <Text style={[styles.statValue, { color: colors.text }]}>{stat.value}</Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]} numberOfLines={2}>
                  {stat.label}
                </Text>
              </View>
            );
          })}
        </View>

        {/* 3. App Theme (Default Terracotta vs Stumaa Lotus Purple) */}
        <View
          style={[
            styles.prefCard,
            { backgroundColor: colors.bgCard, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.prefTitle, { color: colors.text }]}>App Theme</Text>
          <Text style={[styles.prefSub, { color: colors.textMuted }]}>
            Choose between classic Stumaa (Terracotta) and Sturple (Dark Mode Only).
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              style={{
                flex: 1,
                borderRadius: radii.lg,
                borderWidth: 1.5,
                borderColor: brandTheme === 'default' ? '#cc785c' : colors.border,
                backgroundColor: brandTheme === 'default' ? 'rgba(204,120,92,0.12)' : colors.bgCardSubtle,
                padding: 10,
                alignItems: 'center',
                gap: 6,
              }}
              onPress={() => setBrandTheme('default')}
              activeOpacity={0.82}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: '#cc785c',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <StutosedLogo size={20} color="#ffffff" />
              </View>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>
                Stumaa
              </Text>
              <Text style={{ fontSize: 10.5, fontWeight: '600', color: colors.textDim }}>
                Terracotta
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flex: 1,
                borderRadius: radii.lg,
                borderWidth: 1.5,
                borderColor: brandTheme === 'stumaa' ? '#a855f7' : colors.border,
                backgroundColor: brandTheme === 'stumaa' ? 'rgba(168,85,247,0.14)' : colors.bgCardSubtle,
                padding: 10,
                alignItems: 'center',
                gap: 6,
              }}
              onPress={() => setBrandTheme('stumaa')}
              activeOpacity={0.82}
            >
              <Image
                source={STUMAA_LOTUS}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  borderWidth: 1,
                  borderColor: 'rgba(168,85,247,0.5)',
                }}
                resizeMode="cover"
              />
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>
                Sturple
              </Text>
              <Text style={{ fontSize: 10.5, fontWeight: '600', color: '#a855f7' }}>
                Dark Mode Only
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 3b. Target Exam Preference */}
        <View
          style={[
            styles.prefCard,
            { backgroundColor: colors.bgCard, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.prefTitle, { color: colors.text }]}>Target Exam Preference</Text>
          <Text style={[styles.prefSub, { color: colors.textMuted }]}>
            Choose your primary study track for quick focus across the app.
          </Text>
          <View style={styles.trackChipsRow}>
            {(
              [
                { id: 'ssc-banking' as const, label: 'SSC / Banking' },
                { id: 'gate-ece' as const, label: 'GATE ECE' },
                { id: 'all' as const, label: 'Both (All Tracks)' },
              ] as const
            ).map((opt) => {
              const active = primaryTrack === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  style={[
                    styles.trackChip,
                    {
                      backgroundColor: active ? 'rgba(204,120,92,0.14)' : colors.bgCardSubtle,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                  onPress={() => handleSelectTrack(opt.id)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.trackChipText,
                      { color: active ? colors.accent : colors.textMuted },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 4. Account & Security (Signed-in only) */}
        {user && (
          <View
            style={[
              styles.prefCard,
              { backgroundColor: colors.bgCard, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.prefTitle, { color: colors.text }]}>Account &amp; Security</Text>
            {isGoogleUser ? (
              <View style={styles.googleSecurityRow}>
                <ShieldCheck size={16} color={colors.green} />
                <Text style={[styles.prefSub, { color: colors.textMuted, marginBottom: 0, flex: 1 }]}>
                  Signed in with Google — your account security is managed by Google.
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.changePwBtn,
                  { backgroundColor: colors.bgCardSubtle, borderColor: colors.border },
                ]}
                onPress={handleSendPasswordReset}
                disabled={sendingReset}
                activeOpacity={0.8}
              >
                <Lock size={14} color={colors.accent} />
                <Text style={[styles.changePwText, { color: colors.text }]}>
                  {sendingReset ? 'Sending Reset Link...' : 'Change Password'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Suggestion & Report (Contact Developer on Telegram) */}
        <TouchableOpacity
          style={[
            styles.legalCard,
            { backgroundColor: colors.bgCard, borderColor: colors.border, marginBottom: 12 },
          ]}
          onPress={() => Linking.openURL('https://t.me/chatstubot').catch(() => {})}
          activeOpacity={0.75}
        >
          <View style={styles.legalLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: 'rgba(204,120,92,0.14)' }]}>
              <MessageSquare size={17} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.menuTitle, { color: colors.text }]}>
                Suggestion &amp; Report
              </Text>
              <Text style={[styles.menuSubtitle, { color: colors.textDim }]}>
                Message developer directly on Telegram (@chatstubot)
              </Text>
            </View>
          </View>
          <ChevronRight size={17} color={colors.textDim} />
        </TouchableOpacity>

        {/* Legal Row */}
        <TouchableOpacity
          style={[
            styles.legalCard,
            { backgroundColor: colors.bgCard, borderColor: colors.border },
          ]}
          onPress={() => openPrivacyModal('privacy')}
          activeOpacity={0.75}
        >
          <View style={styles.legalLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: 'rgba(22,163,74,0.12)' }]}>
              <Scale size={17} color={colors.green} />
            </View>
            <View>
              <Text style={[styles.menuTitle, { color: colors.text }]}>
                Privacy Policy &amp; Terms
              </Text>
              <Text style={[styles.menuSubtitle, { color: colors.textDim }]}>
                Student-first fair use &amp; transparency
              </Text>
            </View>
          </View>
          <ChevronRight size={17} color={colors.textDim} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    padding: spacing.base,
    paddingBottom: 120,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginBottom: spacing.base,
  },
  profileCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.lg,
    marginBottom: 14,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 14,
  },
  avatarImg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(204, 120, 92, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(204, 120, 92, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 19,
    fontWeight: '800',
  },
  nameHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
  },
  editBadgeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(204,120,92,0.12)',
  },
  editBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  editNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  nameInput: {
    flex: 1,
    height: 36,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 13.5,
    fontWeight: '600',
  },
  saveNameBtn: {
    paddingHorizontal: 12,
    height: 36,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveNameBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  userEmail: {
    fontSize: 12.5,
    marginBottom: 4,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  verifiedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  verifiedText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  joinedText: {
    fontSize: 11.5,
  },
  guestDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 2,
  },
  authBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: radii.md,
  },
  authBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  signOutText: {
    fontSize: 13,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 12,
    alignItems: 'flex-start',
    gap: 6,
  },
  statIconBox: {
    width: 34,
    height: 34,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 19,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    lineHeight: 14,
  },
  prefCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  prefTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  prefSub: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 12,
  },
  trackChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  trackChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  trackChipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  googleSecurityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  changePwBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    marginTop: 4,
  },
  changePwText: {
    fontSize: 13,
    fontWeight: '600',
  },
  legalCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legalLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  menuSubtitle: {
    fontSize: 11.5,
    marginTop: 1,
  },
});
