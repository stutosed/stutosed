import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  AppState,
  Animated,
  Easing,
  Modal,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, Course, LectureItem } from '../types';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Header } from '../components/Header';
import { HomeHaloBackground } from '../components/HomeHaloBackground';
import { StutosedLogo } from '../components/StutosedLogo';
import { FadeInView } from '../components/FadeInView';
import {
  INITIAL_COURSES,
  getCourseById,
  loadCourseDetails,
  countCourseStats,
  isGovernmentCategory,
  getTotalStats,
  useCatalogVersion,
  syncRemoteCoursesCatalog,
} from '../data/coursesData';
import {
  loadStudyMinutesToday,
  subscribeStudyTime,
  computeDashboardMetrics,
  formatStudyDuration,
  getLast7DaysActivity,
} from '../lib/nativeStudyTracker';
import { spacing, radii } from '../theme/spacing';
import {
  Flame,
  Play,
  Clock,
  CheckCircle2,
  Target,
  BookmarkCheck,
  FileText,
  History,
  Landmark,
  Cpu,
  ArrowRight,
  BookOpen,
  X,
  Check,
  Calendar,
} from 'lucide-react-native';

function getGreetingPrefix(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 9) return 'Early start';
  if (hour >= 9 && hour < 12) return "Ready for today's target";
  if (hour >= 12 && hour < 17) return 'Keep the momentum going';
  if (hour >= 17 && hour < 21) return 'Evening revision time';
  if (hour >= 21 && hour < 24) return 'One last session';
  return 'Late night grind';
}

function getInitials(name: string): string {
  if (!name) return 'A';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function extractCourseLectureItems(course: Course): { item: LectureItem; tabId: string }[] {
  const out: { item: LectureItem; tabId: string }[] = [];
  if (course.tabs && course.tabs.length > 0) {
    for (const tab of course.tabs) {
      for (const item of tab.items || []) {
        out.push({ item, tabId: tab.id });
      }
    }
    return out;
  }
  if (course.isParmar && course.parmarData) {
    for (const [subjKey, subj] of Object.entries(course.parmarData)) {
      subj.lectures.forEach((lec, idx) => {
        const url = lec.links?.url || '';
        out.push({
          tabId: subjKey,
          item: {
            id: `${course.id}-${subjKey}-${idx}`,
            label: lec.title,
            url,
            type: url.toLowerCase().endsWith('.pdf') ? 'pdf' : 'external',
            links: lec.links,
            subject: subjKey,
          },
        });
      });
    }
    return out;
  }
  if (course.isPratham && course.prathamBySubject) {
    for (const [subjKey, list] of Object.entries(course.prathamBySubject)) {
      for (const item of list) {
        out.push({ item, tabId: subjKey });
      }
    }
  }
  return out;
}

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const { colors, brandTheme } = useTheme();
  const {
    user,
    isLoading,
    watchedMap,
    bookmarks,
    lastPlayed,
    refreshSessionAndSync,
  } = useAuth();

  const [hydrating, setHydrating] = useState(true);
  const [studyMinutesToday, setStudyMinutesToday] = useState(0);
  const [dailyMinutesMap, setDailyMinutesMap] = useState<Record<string, number>>({});
  const [resumeCourseDetails, setResumeCourseDetails] = useState<Course | null>(null);
  const [expandedCard, setExpandedCard] = useState<'streak' | 'study' | null>(null);
  const [expandTransform, setExpandTransform] = useState({ dx: 0, dy: 0, sx: 0.45, sy: 0.45 });
  const catalogVersion = useCatalogVersion();

  const pulseAnim = useRef(new Animated.Value(0.45)).current;
  const expandAnim = useRef(new Animated.Value(0)).current;
  const streakCardRef = useRef<any>(null);
  const studyCardRef = useRef<any>(null);
  const safeAreaRef = useRef<any>(null);

  const openExpandedCard = useCallback(
    (type: 'streak' | 'study') => {
      const targetRef = type === 'streak' ? streakCardRef.current : studyCardRef.current;
      const runOpen = (dx: number, dy: number, s: number) => {
        setExpandTransform({ dx, dy, sx: s, sy: s });
        expandAnim.stopAnimation();
        expandAnim.setValue(0);
        setExpandedCard(type);
        requestAnimationFrame(() => {
          Animated.timing(expandAnim, {
            toValue: 1,
            duration: 250,
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            useNativeDriver: true,
          }).start();
        });
      };

      if (targetRef && typeof targetRef.measureInWindow === 'function') {
        targetRef.measureInWindow((x: number, y: number, w: number, h: number) => {
          if (w > 0 && h > 0) {
            const modalW = Math.min(winWidth - 36, 400);
            const uniformScale = Math.max(0.56, Math.min(0.9, w / modalW));
            if (safeAreaRef.current && typeof safeAreaRef.current.measureInWindow === 'function') {
              safeAreaRef.current.measureInWindow((rx: number, ry: number, rw: number, rh: number) => {
                const originCx = (x - rx) + w / 2;
                const originCy = (y - ry) + h / 2;
                const targetCx = (rw || winWidth) / 2;
                const targetCy = (rh || winHeight) / 2;
                runOpen(originCx - targetCx, originCy - targetCy, uniformScale);
              });
            } else {
              runOpen(x + w / 2 - winWidth / 2, y + h / 2 - winHeight / 2, uniformScale);
            }
          } else {
            runOpen(0, -30, 0.72);
          }
        });
      } else {
        runOpen(0, -30, 0.72);
      }
    },
    [expandAnim, winWidth, winHeight]
  );

  const closeExpandedCard = useCallback(() => {
    Animated.timing(expandAnim, {
      toValue: 0,
      duration: 200,
      easing: Easing.bezier(0.4, 0, 0.2, 1),
      useNativeDriver: true,
    }).start(() => setExpandedCard(null));
  }, [expandAnim]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.45, duration: 750, useNativeDriver: true }),
      ])
    );
    if (isLoading || hydrating) {
      loop.start();
    } else {
      loop.stop();
    }
    return () => loop.stop();
  }, [isLoading, hydrating, pulseAnim]);

  // Subscribe to global wall-clock foreground study timer (accurate across Watch/PDF/all screens)
  useEffect(() => {
    loadStudyMinutesToday().then(({ todayMinutes, dailyMinutes }) => {
      setStudyMinutesToday(todayMinutes);
      setDailyMinutesMap(dailyMinutes);
    });

    const unsubscribe = subscribeStudyTime(({ todayMinutes, dailyMinutes }) => {
      setStudyMinutesToday(todayMinutes);
      setDailyMinutesMap(dailyMinutes);
    });

    return unsubscribe;
  }, []);

  const loadDashboardData = useCallback(async () => {
    try {
      const studyState = await loadStudyMinutesToday();
      setStudyMinutesToday(studyState.todayMinutes);
      setDailyMinutesMap(studyState.dailyMinutes);

      if (lastPlayed?.courseId) {
        const detailed = await loadCourseDetails(lastPlayed.courseId);
        setResumeCourseDetails(detailed);
      } else {
        setResumeCourseDetails(null);
      }
    } finally {
      setHydrating(false);
    }
  }, [lastPlayed?.courseId]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const userName = user?.full_name || user?.email?.split('@')[0] || 'Student';
  const firstName = userName.split(' ')[0];
  const initials = getInitials(userName);

  const metrics = useMemo(
    () => computeDashboardMetrics(watchedMap, dailyMinutesMap),
    [watchedMap, dailyMinutesMap]
  );

  const last7Days = useMemo(
    () => getLast7DaysActivity(watchedMap, dailyMinutesMap),
    [watchedMap, dailyMinutesMap]
  );

  const study7DayStats = useMemo(() => {
    const totalMins = last7Days.reduce((acc, d) => acc + d.minutes, 0);
    const activeDays = last7Days.filter((d) => d.isActive).length;
    const maxMins = Math.max(15, ...last7Days.map((d) => d.minutes));
    const avgMins = Math.round(totalMins / 7);
    return { totalMins, activeDays, maxMins, avgMins };
  }, [last7Days]);

  const totalCatalogStats = useMemo(() => {
    void catalogVersion;
    return getTotalStats();
  }, [catalogVersion]);

  const govtBatchesCount = useMemo(
    () => INITIAL_COURSES.filter((c) => isGovernmentCategory(c.category)).length,
    []
  );

  const gateCourse = useMemo(
    () => getCourseById('gate-ece-made-easy-signal-system'),
    []
  );
  const gateLectureCount = gateCourse ? countCourseStats(gateCourse).videos : 229;

  // Resume Lecture computed metrics (real course progress %)
  const lastPlayedCourse = useMemo(() => {
    if (!lastPlayed?.courseId) return null;
    return resumeCourseDetails || getCourseById(lastPlayed.courseId) || null;
  }, [lastPlayed?.courseId, resumeCourseDetails]);

  const resumeProgress = useMemo(() => {
    if (!lastPlayedCourse) return { pct: 0, watched: 0, total: 0, matchedLecture: null as LectureItem | null };
    const entries = extractCourseLectureItems(lastPlayedCourse);
    const totalFromCourse = countCourseStats(lastPlayedCourse).videos || entries.length;

    let matchedLecture: LectureItem | null = null;
    let watchedInCourse = 0;

    for (const entry of entries) {
      const k1 = entry.item.url || '';
      const k2 = entry.item.links?.url || '';
      const k3 = entry.item.id || '';
      if (
        (lastPlayed?.url && (k1 === lastPlayed.url || k2 === lastPlayed.url || k3 === lastPlayed.url)) ||
        (lastPlayed?.lectureTitle && entry.item.label === lastPlayed.lectureTitle)
      ) {
        matchedLecture = entry.item;
      }
      if ((k1 && watchedMap[k1]) || (k2 && watchedMap[k2]) || (k3 && watchedMap[k3])) {
        watchedInCourse++;
      }
    }

    const total = Math.max(totalFromCourse, watchedInCourse, 1);
    const pct = Math.min(100, Math.round((watchedInCourse / total) * 100));
    return { pct, watched: watchedInCourse, total: totalFromCourse || entries.length, matchedLecture };
  }, [lastPlayedCourse, lastPlayed?.url, lastPlayed?.lectureTitle, watchedMap]);

  const handleResumePress = () => {
    if (!lastPlayed || !lastPlayedCourse) {
      (navigation as any).navigate('MainTabs', { screen: 'CoursesTab' });
      return;
    }
    if (resumeProgress.matchedLecture) {
      navigation.navigate('Watch', {
        lecture: resumeProgress.matchedLecture,
        courseId: lastPlayedCourse.id,
        courseTitle: lastPlayedCourse.name,
        tabId: lastPlayed.tabId,
      });
    } else {
      navigation.navigate('CourseDetail', {
        courseId: lastPlayedCourse.id,
        title: lastPlayedCourse.name,
      });
    }
  };

  const firstPdfCourse = useMemo(
    () =>
      INITIAL_COURSES.find((c) => countCourseStats(c).resources > 0) ||
      INITIAL_COURSES[0],
    []
  );

  const resumeThumbUri =
    resumeProgress.matchedLecture?.thumb?.startsWith('http')
      ? resumeProgress.matchedLecture.thumb
      : lastPlayedCourse?.thumb?.startsWith('http')
      ? lastPlayedCourse.thumb
      : undefined;

  const showSkeleton = isLoading || hydrating;

  return (
    <SafeAreaView ref={safeAreaRef} style={[styles.safeArea, { backgroundColor: colors.bg }]} edges={['top']}>
      <HomeHaloBackground />
      <Header />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. COMPACT GREETING ROW (Full width, clean one-line feel) */}
        <FadeInView delay={0}>
          <View style={styles.greetingRow}>
            <View
              style={[
                styles.greetingAvatar,
                {
                  backgroundColor: !user || user?.avatar_url ? 'transparent' : colors.accent,
                  borderColor: !user ? 'transparent' : colors.border,
                  borderWidth: !user ? 0 : 1,
                },
              ]}
            >
              {user?.avatar_url ? (
                <Image source={{ uri: user.avatar_url }} style={styles.greetingAvatarImg} />
              ) : user ? (
                <Text style={styles.greetingAvatarText}>{initials}</Text>
              ) : brandTheme === 'stumaa' ? (
                <Image
                  source={require('../../assets/themes/stumaa-lotus.jpg')}
                  style={styles.greetingAvatarImg}
                />
              ) : (
                <StutosedLogo size={32} color={colors.accent} />
              )}
            </View>
            <Text style={[styles.greetingText, { color: colors.text }]}>
              {getGreetingPrefix()}, {firstName}
            </Text>
          </View>
        </FadeInView>

        {/* 2. ONE ROW, TWO COLUMNS: BIG STREAK SQUARE BOX + TODAY'S STUDY STATS COLUMN */}
        <FadeInView delay={55}>
          <View style={styles.bentoRow}>
          {/* Column 1: Big Static Square Streak Box (Long-Press to Expand) */}
          <TouchableOpacity
            ref={streakCardRef}
            style={[
              styles.streakSquareCard,
              {
                backgroundColor: colors.bgCard,
                borderColor: colors.border,
                opacity: expandedCard === 'streak' ? 0 : 1,
              },
            ]}
            onLongPress={() => openExpandedCard('streak')}
            delayLongPress={220}
            activeOpacity={0.9}
          >
            <View
              style={[
                styles.streakIconOrb,
                { backgroundColor: 'rgba(204, 120, 92, 0.12)', borderColor: 'rgba(204, 120, 92, 0.25)' },
              ]}
            >
              <Flame
                size={24}
                color={colors.accent}
                fill={metrics.streakDays > 0 ? colors.accent : 'transparent'}
              />
            </View>
            <Text style={[styles.streakBigNumber, { color: colors.text }]}>
              {metrics.streakDays}
            </Text>
            <Text style={[styles.streakBoxLabel, { color: colors.accent }]}>Day Streak</Text>
            <Text style={[styles.streakBoxHint, { color: colors.textDim }]} numberOfLines={1}>
              {metrics.streakDays > 0 ? 'Hold for 7-day log' : 'Hold for details'}
            </Text>
          </TouchableOpacity>

          {/* Column 2: Study Duration & Progress Stats (Long-Press to Expand) */}
          <TouchableOpacity
            ref={studyCardRef}
            style={[
              styles.statsColumnCard,
              {
                backgroundColor: colors.bgCard,
                borderColor: colors.border,
                opacity: expandedCard === 'study' ? 0 : 1,
              },
            ]}
            onLongPress={() => openExpandedCard('study')}
            delayLongPress={220}
            activeOpacity={0.9}
          >
            <View style={styles.statLineItem}>
              <View style={[styles.statLineIcon, { backgroundColor: 'rgba(204, 120, 92, 0.12)' }]}>
                <Clock size={14} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.statLineLabel, { color: colors.textDim }]}>
                  Studied Today
                </Text>
                <Text style={[styles.statLineValue, { color: colors.text }]}>
                  {formatStudyDuration(studyMinutesToday)}
                </Text>
              </View>
            </View>

            <View style={[styles.statDivider, { backgroundColor: colors.borderSubtle }]} />

            <View style={styles.statLineItem}>
              <View style={[styles.statLineIcon, { backgroundColor: colors.greenDim }]}>
                <CheckCircle2 size={14} color={colors.green} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.statLineLabel, { color: colors.textDim }]}>
                  Lectures Done
                </Text>
                <Text style={[styles.statLineValue, { color: colors.text }]}>
                  {metrics.lecturesToday} today • {metrics.totalWatched} total
                </Text>
              </View>
            </View>

            <View style={[styles.statDivider, { backgroundColor: colors.borderSubtle }]} />

            <View style={styles.statLineItem}>
              <View style={[styles.statLineIcon, { backgroundColor: colors.govtDim }]}>
                <Target size={14} color={colors.govtIndigo} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.goalHeaderRow}>
                  <Text style={[styles.statLineLabel, { color: colors.textDim }]}>
                    Weekly Goal
                  </Text>
                  <Text style={[styles.goalPctText, { color: colors.govtIndigo }]}>
                    {metrics.weeklyGoalPct}%
                  </Text>
                </View>
                <View style={[styles.goalTrack, { backgroundColor: colors.bgCardSubtle }]}>
                  <View
                    style={[
                      styles.goalFill,
                      {
                        backgroundColor: colors.govtIndigo,
                        width: `${Math.max(metrics.weeklyGoalPct, metrics.weeklyGoalPct > 0 ? 5 : 0)}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            </View>
          </TouchableOpacity>
        </View>
        </FadeInView>

        {/* 3. COMPACT TRACKS (Two small side-by-side tiles: Icon + Name + Count only) */}
        <FadeInView delay={110}>
          <View style={styles.sectionBlock}>
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Tracks</Text>
          <View style={styles.tracksGrid}>
            <TouchableOpacity
              style={[
                styles.trackTile,
                { backgroundColor: colors.bgCard, borderColor: colors.border },
              ]}
              onPress={() => navigation.navigate('GovtExams')}
              activeOpacity={0.82}
            >
              <View style={[styles.trackIconBox, { backgroundColor: colors.govtDim }]}>
                <Landmark size={18} color={colors.govtIndigo} />
              </View>
              <View style={styles.trackTextWrap}>
                <Text style={[styles.trackName, { color: colors.text }]} numberOfLines={1}>
                  Govt Exams
                </Text>
                <Text style={[styles.trackCount, { color: colors.govtIndigo }]}>
                  {govtBatchesCount} Batches
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.trackTile,
                { backgroundColor: colors.bgCard, borderColor: colors.border },
              ]}
              onPress={() => navigation.navigate('Gate')}
              activeOpacity={0.82}
            >
              <View style={[styles.trackIconBox, { backgroundColor: 'rgba(245, 158, 11, 0.12)' }]}>
                <Cpu size={18} color="#f59e0b" />
              </View>
              <View style={styles.trackTextWrap}>
                <Text style={[styles.trackName, { color: colors.text }]} numberOfLines={1}>
                  GATE ECE
                </Text>
                <Text style={[styles.trackCount, { color: '#d97706' }]}>
                  {gateLectureCount} Lectures
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
        </FadeInView>

        {/* 4. RESUME LECTURE CARD (Last Viewed Lecture) OR SKELETON / EMPTY STATE */}
        <FadeInView delay={165}>
        {showSkeleton ? (
          <Animated.View
            style={[
              styles.skeletonCard,
              { backgroundColor: colors.bgCard, borderColor: colors.border, opacity: pulseAnim },
            ]}
          >
            <View style={[styles.skeletonThumb, { backgroundColor: colors.bgCardSubtle }]} />
            <View style={{ flex: 1, gap: 8 }}>
              <View style={[styles.skeletonLine, { width: '45%', backgroundColor: colors.bgCardSubtle }]} />
              <View style={[styles.skeletonLine, { width: '85%', height: 14, backgroundColor: colors.bgCardSubtle }]} />
              <View style={[styles.skeletonLine, { width: '100%', height: 6, backgroundColor: colors.bgCardSubtle }]} />
            </View>
          </Animated.View>
        ) : lastPlayed && lastPlayedCourse ? (
          <TouchableOpacity
            style={[
              styles.resumeBentoCard,
              { backgroundColor: colors.bgCard, borderColor: colors.border },
            ]}
            onPress={handleResumePress}
            activeOpacity={0.86}
          >
            <View style={styles.resumeHeroWrap}>
              {resumeThumbUri ? (
                <Image
                  source={{ uri: resumeThumbUri }}
                  style={styles.resumeHeroImg}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.resumeHeroFallback}>
                  <StutosedLogo size={42} color={colors.accent} />
                </View>
              )}
              <View style={styles.resumeHeroBadge}>
                <Play size={11} color="#ffffff" fill="#ffffff" />
                <Text style={styles.resumeHeroBadgeText}>Continue Watching</Text>
              </View>
              <View style={styles.resumeHeroPlayOrb}>
                <Play size={20} color="#ffffff" fill="#ffffff" />
              </View>
            </View>

            <View style={styles.resumeBentoBody}>
              <Text style={[styles.resumeBatch, { color: colors.accent }]} numberOfLines={1}>
                {lastPlayedCourse.name}
              </Text>
              <Text style={[styles.resumeLectureTitle, { color: colors.text }]} numberOfLines={2}>
                {lastPlayed.lectureTitle || lastPlayedCourse.name}
              </Text>
              <View style={[styles.progressBlock, { marginTop: 4 }]}>
                <View style={[styles.progressTrack, { backgroundColor: colors.bgCardSubtle }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: colors.accent,
                        width: `${Math.max(resumeProgress.pct, resumeProgress.watched > 0 ? 4 : 0)}%`,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.progressLabel, { color: colors.textMuted }]}>
                  {resumeProgress.pct}% ({resumeProgress.watched}/{resumeProgress.total})
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[
              styles.emptyResumeCard,
              { backgroundColor: colors.bgCard, borderColor: colors.border },
            ]}
            onPress={() => (navigation as any).navigate('MainTabs', { screen: 'CoursesTab' })}
            activeOpacity={0.85}
          >
            <View style={[styles.emptyPlayCircle, { backgroundColor: 'rgba(204, 120, 92, 0.12)' }]}>
              <Play size={18} color={colors.accent} fill={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Start your first lecture
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]} numberOfLines={2}>
                Pick a batch from Courses to track daily progress and resume anytime.
              </Text>
            </View>
            <ArrowRight size={18} color={colors.accent} />
          </TouchableOpacity>
        )}
        </FadeInView>

        {/* 5. QUICK ACCESS HORIZONTAL ROW */}
        <FadeInView delay={220}>
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Quick Access</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickAccessScroll}
          >
            <TouchableOpacity
              style={[
                styles.quickTile,
                { backgroundColor: colors.bgCard, borderColor: colors.border },
              ]}
              onPress={() => (navigation as any).navigate('MainTabs', { screen: 'LibraryTab' })}
              activeOpacity={0.8}
            >
              <View style={[styles.quickIconBox, { backgroundColor: 'rgba(204, 120, 92, 0.12)' }]}>
                <BookmarkCheck size={16} color={colors.accent} />
              </View>
              <View>
                <Text style={[styles.quickTitle, { color: colors.text }]}>Bookmarks</Text>
                <Text style={[styles.quickSub, { color: colors.textDim }]}>
                  {bookmarks.length} saved
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.quickTile,
                { backgroundColor: colors.bgCard, borderColor: colors.border },
              ]}
              onPress={() => {
                if (firstPdfCourse) {
                  navigation.navigate('CourseDetail', {
                    courseId: firstPdfCourse.id,
                    title: firstPdfCourse.name,
                  });
                } else {
                  (navigation as any).navigate('MainTabs', { screen: 'CoursesTab' });
                }
              }}
              activeOpacity={0.8}
            >
              <View style={[styles.quickIconBox, { backgroundColor: colors.govtDim }]}>
                <FileText size={16} color={colors.govtIndigo} />
              </View>
              <View>
                <Text style={[styles.quickTitle, { color: colors.text }]}>Notes &amp; PDFs</Text>
                <Text style={[styles.quickSub, { color: colors.textDim }]}>
                  {totalCatalogStats.totalPDFs} resources
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.quickTile,
                { backgroundColor: colors.bgCard, borderColor: colors.border },
              ]}
              onPress={() => (navigation as any).navigate('MainTabs', { screen: 'LibraryTab' })}
              activeOpacity={0.8}
            >
              <View style={[styles.quickIconBox, { backgroundColor: colors.greenDim }]}>
                <History size={16} color={colors.green} />
              </View>
              <View>
                <Text style={[styles.quickTitle, { color: colors.text }]}>Watched</Text>
                <Text style={[styles.quickSub, { color: colors.textDim }]}>
                  {metrics.totalWatched} lectures
                </Text>
              </View>
            </TouchableOpacity>
          </ScrollView>
        </View>
        </FadeInView>
      </ScrollView>

      {/* IN-TREE EXPANDED BLURRED OVERLAY (ZERO MODAL WINDOW JITTER) */}
      {expandedCard !== null && (
        <Pressable
          style={[styles.modalBackdropWrap, { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 100 }]}
          onPress={closeExpandedCard}
        >
          <Animated.View
            renderToHardwareTextureAndroid
            style={[
              StyleSheet.absoluteFill,
              { opacity: expandAnim },
            ]}
          >
            <BlurView
              intensity={38}
              tint="dark"
              blurMethod="dimezisBlurViewSdk31Plus"
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.modalScrim} />
          </Animated.View>

          <Pressable onPress={(e) => e.stopPropagation()} style={styles.modalCardCenter}>
            <Animated.View
              renderToHardwareTextureAndroid
              style={[
                styles.expandedPopupCard,
                {
                  overflow: 'hidden',
                  backgroundColor: colors.bgCard,
                  borderColor: colors.border,
                  opacity: expandAnim.interpolate({
                    inputRange: [0, 0.12, 1],
                    outputRange: [0.92, 1, 1],
                  }),
                  transform: [
                    {
                      translateX: expandAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [expandTransform.dx, 0],
                      }),
                    },
                    {
                      translateY: expandAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [expandTransform.dy, 0],
                      }),
                    },
                    {
                      scale: expandAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [expandTransform.sx, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              {/* SAME SMALL CARD VIEW AT TOP */}
              {expandedCard === 'streak' ? (
                <View style={{ alignItems: 'center', gap: 4 }}>
                  <View
                    style={[
                      styles.streakIconOrb,
                      { backgroundColor: 'rgba(204, 120, 92, 0.12)', borderColor: 'rgba(204, 120, 92, 0.25)' },
                    ]}
                  >
                    <Flame
                      size={24}
                      color={colors.accent}
                      fill={metrics.streakDays > 0 ? colors.accent : 'transparent'}
                    />
                  </View>
                  <Text style={[styles.streakBigNumber, { color: colors.text }]}>
                    {metrics.streakDays}
                  </Text>
                  <Text style={[styles.streakBoxLabel, { color: colors.accent }]}>Day Streak</Text>
                  <Text style={[styles.streakBoxHint, { color: colors.textDim }]}>
                    {study7DayStats.activeDays} of last 7 days active
                  </Text>
                </View>
              ) : (
                <View style={{ gap: 2 }}>
                  <View style={styles.statLineItem}>
                    <View style={[styles.statLineIcon, { backgroundColor: 'rgba(204, 120, 92, 0.12)' }]}>
                      <Clock size={14} color={colors.accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.statLineLabel, { color: colors.textDim }]}>
                        Studied Today
                      </Text>
                      <Text style={[styles.statLineValue, { color: colors.text }]}>
                        {formatStudyDuration(studyMinutesToday)}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.statDivider, { backgroundColor: colors.borderSubtle }]} />

                  <View style={styles.statLineItem}>
                    <View style={[styles.statLineIcon, { backgroundColor: colors.greenDim }]}>
                      <CheckCircle2 size={14} color={colors.green} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.statLineLabel, { color: colors.textDim }]}>
                        Lectures Done
                      </Text>
                      <Text style={[styles.statLineValue, { color: colors.text }]}>
                        {metrics.lecturesToday} today • {metrics.totalWatched} total
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.statDivider, { backgroundColor: colors.borderSubtle }]} />

                  <View style={styles.statLineItem}>
                    <View style={[styles.statLineIcon, { backgroundColor: colors.govtDim }]}>
                      <Target size={14} color={colors.govtIndigo} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.goalHeaderRow}>
                        <Text style={[styles.statLineLabel, { color: colors.textDim }]}>
                          Weekly Goal
                        </Text>
                        <Text style={[styles.goalPctText, { color: colors.govtIndigo }]}>
                          {metrics.weeklyGoalPct}%
                        </Text>
                      </View>
                      <View style={[styles.goalTrack, { backgroundColor: colors.bgCardSubtle }]}>
                        <View
                          style={[
                            styles.goalFill,
                            {
                              backgroundColor: colors.govtIndigo,
                              width: `${Math.max(metrics.weeklyGoalPct, metrics.weeklyGoalPct > 0 ? 5 : 0)}%`,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  </View>
                </View>
              )}

              {/* EXTRA DETAILS UNCROPPING SMOOTHLY AS CARD EXPANDS */}
              <Animated.View
                style={{
                  gap: 14,
                  opacity: expandAnim.interpolate({
                    inputRange: [0.3, 0.9],
                    outputRange: [0, 1],
                    extrapolate: 'clamp',
                  }),
                }}
              >
                <View style={{ height: 1, backgroundColor: colors.borderSubtle }} />

                {expandedCard === 'streak' ? (
                  <>
                    <View style={styles.weekGrid}>
                      {last7Days.map((day) => (
                        <View key={day.dateKey} style={styles.weekDayCol}>
                          <Text
                            style={[
                              styles.weekDayLabel,
                              { color: day.isToday ? colors.accent : colors.textDim },
                            ]}
                          >
                            {day.isToday ? 'Today' : day.dayShort}
                          </Text>
                          <View
                            style={[
                              styles.weekDayOrb,
                              day.isActive
                                ? { backgroundColor: colors.accent, borderColor: colors.accent }
                                : { backgroundColor: colors.bgCardSubtle, borderColor: colors.border },
                              day.isToday && !day.isActive ? { borderStyle: 'dashed', borderColor: colors.accent } : null,
                            ]}
                          >
                            {day.isActive ? (
                              <Check size={14} color="#ffffff" strokeWidth={3} />
                            ) : (
                              <Text style={[styles.weekDayNum, { color: colors.textDim }]}>
                                {day.dayNum}
                              </Text>
                            )}
                          </View>
                          <Text style={[styles.weekDayMeta, { color: day.isActive ? colors.text : colors.textDim }]}>
                            {day.lecturesCount > 0 ? `${day.lecturesCount} lec` : day.minutes > 0 ? `${day.minutes}m` : '—'}
                          </Text>
                        </View>
                      ))}
                    </View>

                    <View style={[styles.popupFooterBanner, { backgroundColor: colors.bgCardSubtle, borderColor: colors.borderSubtle }]}>
                      <Calendar size={14} color={colors.accent} />
                      <Text style={[styles.popupFooterText, { color: colors.textMuted }]}>
                        {metrics.streakDays > 0
                          ? `Total ${metrics.totalWatched} lectures completed · Keep going daily!`
                          : 'Watch 1 lecture or study 5+ mins today to start your streak.'}
                      </Text>
                    </View>
                  </>
                ) : (
                  <>
                    <View style={styles.studySummaryRow}>
                      <View style={[styles.studySummaryPill, { backgroundColor: colors.bgCardSubtle, borderColor: colors.borderSubtle }]}>
                        <Text style={[styles.studyPillLabel, { color: colors.textDim }]}>7-Day Total</Text>
                        <Text style={[styles.studyPillVal, { color: colors.text }]}>
                          {formatStudyDuration(study7DayStats.totalMins)}
                        </Text>
                      </View>
                      <View style={[styles.studySummaryPill, { backgroundColor: colors.bgCardSubtle, borderColor: colors.borderSubtle }]}>
                        <Text style={[styles.studyPillLabel, { color: colors.textDim }]}>Daily Avg</Text>
                        <Text style={[styles.studyPillVal, { color: colors.text }]}>
                          {formatStudyDuration(study7DayStats.avgMins)}
                        </Text>
                      </View>
                      <View style={[styles.studySummaryPill, { backgroundColor: colors.bgCardSubtle, borderColor: colors.borderSubtle }]}>
                        <Text style={[styles.studyPillLabel, { color: colors.textDim }]}>Weekly Goal</Text>
                        <Text style={[styles.studyPillVal, { color: colors.govtIndigo }]}>
                          {metrics.weeklyGoalPct}%
                        </Text>
                      </View>
                    </View>

                    <View style={styles.barChartRow}>
                      {last7Days.map((day) => {
                        const heightPct = day.minutes > 0 ? Math.max(12, Math.round((day.minutes / study7DayStats.maxMins) * 100)) : 4;
                        return (
                          <View key={day.dateKey} style={styles.barCol}>
                            <Text style={[styles.barValueText, { color: day.isToday ? colors.accent : colors.textDim }]}>
                              {day.minutes > 0 ? formatStudyDuration(day.minutes) : '0m'}
                            </Text>
                            <View style={[styles.barTrack, { backgroundColor: colors.bgCardSubtle }]}>
                              <View
                                style={[
                                  styles.barFill,
                                  {
                                    height: `${heightPct}%`,
                                    backgroundColor: day.isToday
                                      ? colors.accent
                                      : day.minutes > 0
                                      ? 'rgba(204, 120, 92, 0.52)'
                                      : colors.border,
                                  },
                                ]}
                              />
                            </View>
                            <Text style={[styles.barDayText, { color: day.isToday ? colors.accent : colors.textDim }]}>
                              {day.isToday ? 'Today' : day.dayShort}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </>
                )}
              </Animated.View>
            </Animated.View>
          </Pressable>
        </Pressable>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.base,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 16,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  greetingAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  greetingAvatarImg: {
    width: '100%',
    height: '100%',
  },
  greetingAvatarText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  greetingText: {
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
  },
  skeletonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radii.xl,
    borderWidth: 1,
  },
  skeletonThumb: {
    width: 68,
    height: 68,
    borderRadius: radii.lg,
  },
  skeletonLine: {
    height: 10,
    borderRadius: 6,
  },
  resumeCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  resumeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  resumeThumb: {
    width: 66,
    height: 66,
    borderRadius: radii.md,
    backgroundColor: '#1a1917',
  },
  resumeThumbPlaceholder: {
    width: 66,
    height: 66,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  resumeBatch: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  resumeLectureTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 19,
  },
  resumePlayBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  emptyResumeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 16,
  },
  emptyPlayCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  emptySub: {
    fontSize: 12,
    lineHeight: 17,
  },
  bentoRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  streakSquareCard: {
    width: '44%',
    aspectRatio: 1,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  streakIconOrb: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  streakBigNumber: {
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 32,
  },
  streakBoxLabel: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  streakBoxHint: {
    fontSize: 10.5,
    fontWeight: '500',
    textAlign: 'center',
  },
  statsColumnCard: {
    flex: 1,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 12,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  statLineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  statLineIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLineLabel: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  statLineValue: {
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 1,
  },
  statDivider: {
    height: 1,
    marginVertical: 4,
  },
  goalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  goalPctText: {
    fontSize: 11,
    fontWeight: '700',
  },
  goalTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 4,
  },
  goalFill: {
    height: '100%',
    borderRadius: 3,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  quickAccessScroll: {
    gap: 10,
    paddingRight: 4,
  },
  quickTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  quickIconBox: {
    width: 32,
    height: 32,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  quickSub: {
    fontSize: 11,
    fontWeight: '500',
  },
  tracksGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  trackTile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  trackIconBox: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  trackName: {
    fontSize: 13,
    fontWeight: '700',
  },
  resumeBentoCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  resumeHeroWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#161412',
    position: 'relative',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeHeroImg: {
    width: '100%',
    height: '100%',
  },
  resumeHeroFallback: {
    width: '100%',
    height: '100%',
    backgroundColor: '#161412',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeHeroBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(18, 17, 16, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  resumeHeroBadgeText: {
    color: '#f5f1e8',
    fontSize: 11,
    fontWeight: '700',
  },
  resumeHeroPlayOrb: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(204, 120, 92, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  resumeBentoBody: {
    padding: 14,
    gap: 6,
  },
  modalBackdropWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  modalCardCenter: {
    width: '100%',
    maxWidth: 400,
  },
  expandedPopupCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 18,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 12,
  },
  popupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  popupTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },
  popupIconOrb: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popupTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  popupSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  popupCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
  },
  weekDayCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  weekDayLabel: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  weekDayOrb: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDayNum: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  weekDayMeta: {
    fontSize: 10,
    fontWeight: '600',
  },
  popupFooterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  popupFooterText: {
    fontSize: 11.5,
    fontWeight: '600',
    flex: 1,
    lineHeight: 16,
  },
  studySummaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  studySummaryPill: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: radii.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: 2,
  },
  studyPillLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  studyPillVal: {
    fontSize: 14,
    fontWeight: '800',
  },
  barChartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
    height: 120,
    paddingTop: 8,
  },
  barCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    gap: 5,
  },
  barValueText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  barTrack: {
    flex: 1,
    width: '100%',
    maxWidth: 26,
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 6,
  },
  barDayText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  trackCount: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 1,
  },
});
