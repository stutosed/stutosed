import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Header } from '../components/Header';
import { CourseCard } from '../components/CourseCard';
import {
  INITIAL_COURSES,
  getCourseById,
  resolveWatchedLecturesMap,
  WatchedLectureMatch,
  useCatalogVersion,
} from '../data/coursesData';
import { triggerSmoothLayout } from '../lib/layoutAnim';
import { spacing, radii } from '../theme/spacing';
import {
  BookmarkCheck,
  CheckCircle2,
  BookOpen,
  ArrowRight,
  FolderHeart,
  Folder,
  ChevronRight,
  ChevronDown,
  Play,
  Trash2,
} from 'lucide-react-native';

export const LibraryScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors } = useTheme();
  const {
    user,
    watchedMap,
    bookmarks,
    savedVideos,
    lastPlayed,
    removeSavedVideo,
    refreshSessionAndSync,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'history' | 'saved' | 'bookmarks'>('history');
  const [expandedFolderId, setExpandedFolderId] = useState<string | null>(null);
  const [watchedLookup, setWatchedLookup] = useState<Record<string, WatchedLectureMatch>>({});
  const catalogVersion = useCatalogVersion();

  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        refreshSessionAndSync();
      }
    }, [user?.id, refreshSessionAndSync])
  );

  const watchedEntries = useMemo(
    () => Object.entries(watchedMap).sort((a, b) => Number(b[1]) - Number(a[1])),
    [watchedMap]
  );

  useEffect(() => {
    let active = true;
    const keys = Object.keys(watchedMap);
    if (keys.length === 0) {
      setWatchedLookup({});
      return;
    }
    resolveWatchedLecturesMap(keys).then((resolved) => {
      if (active) setWatchedLookup(resolved);
    });
    return () => {
      active = false;
    };
  }, [watchedMap]);
  const bookmarkedCourses = useMemo(
    () => {
      void catalogVersion;
      return bookmarks
        .map((id) => getCourseById(id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c));
    },
    [bookmarks, catalogVersion]
  );

  const lastPlayedCourse = useMemo(
    () => (lastPlayed?.courseId ? getCourseById(lastPlayed.courseId) || null : null),
    [lastPlayed]
  );

  const savedBatchFolders = useMemo(() => {
    const map = new Map<
      string,
      { courseId: string; courseName: string; items: typeof savedVideos }
    >();
    for (const vid of savedVideos) {
      const cid = vid.courseId || 'other';
      const cname = vid.courseName || getCourseById(cid)?.name || 'Saved Lectures';
      const existing = map.get(cid);
      if (existing) {
        existing.items.push(vid);
      } else {
        map.set(cid, { courseId: cid, courseName: cname, items: [vid] });
      }
    }
    return Array.from(map.values());
  }, [savedVideos]);

  useEffect(() => {
    if (savedBatchFolders.length > 0 && !expandedFolderId) {
      setExpandedFolderId(savedBatchFolders[0].courseId);
    }
  }, [savedBatchFolders, expandedFolderId]);

  const suggestedCourses = useMemo(() => {
    void catalogVersion;
    const preferredIds = ['parmar-gk-3-0', 'banking-quant-hero', 'maths-spl-b43', 'english-spl'];
    const matched = preferredIds
      .map((id) => getCourseById(id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    return (matched.length > 0 ? matched : INITIAL_COURSES.slice(0, 4)).slice(0, 4);
  }, [catalogVersion]);

  const renderSuggestedBatches = () => (
    <View style={styles.suggestedSection}>
      <View style={styles.suggestedHeader}>
        <Text style={[styles.suggestedTitle, { color: colors.text }]}>
          Suggested Batches to Explore
        </Text>
        <TouchableOpacity
          style={styles.viewAllBtn}
          onPress={() => (navigation as any).navigate('MainTabs', { screen: 'CoursesTab' })}
          activeOpacity={0.75}
        >
          <Text style={[styles.viewAllText, { color: colors.accent }]}>View All</Text>
          <ArrowRight size={14} color={colors.accent} />
        </TouchableOpacity>
      </View>

      <View style={styles.suggestedList}>
        {suggestedCourses.map((course) => (
          <TouchableOpacity
            key={course.id}
            style={[
              styles.suggestedCard,
              { backgroundColor: colors.bgCard, borderColor: colors.border },
            ]}
            onPress={() =>
              navigation.navigate('CourseDetail', {
                courseId: course.id,
                title: course.name,
              })
            }
            activeOpacity={0.82}
          >
            <View style={styles.suggestedBadge}>
              <Text style={[styles.suggestedBadgeText, { color: colors.accent }]}>
                {course.subject || 'Batch'}
              </Text>
            </View>
            <Text style={[styles.suggestedName, { color: colors.text }]} numberOfLines={2}>
              {course.name}
            </Text>
            <Text style={[styles.suggestedSub, { color: colors.textMuted }]} numberOfLines={1}>
              {course.teacher || course.subname}
            </Text>
            <View style={styles.suggestedFooter}>
              <Text style={[styles.suggestedCta, { color: colors.accent }]}>Start Learning</Text>
              <ArrowRight size={13} color={colors.accent} />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]} edges={['top']}>
      <Header />

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Clean Title Header matching Web LibraryView */}
        <Text style={[styles.mainTitle, { color: colors.text }]}>My Study Library</Text>

        {/* Primary Scrollable Tab Switcher matching Web */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[
            styles.tabsDock,
            { backgroundColor: colors.bgCard, borderColor: colors.border },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.tabPill,
              activeTab === 'history' && { backgroundColor: colors.accent },
            ]}
            onPress={() => {
              if (activeTab !== 'history') {
                triggerSmoothLayout();
                setActiveTab('history');
              }
            }}
            activeOpacity={0.85}
          >
            <CheckCircle2
              size={15}
              color={activeTab === 'history' ? '#ffffff' : colors.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                { color: activeTab === 'history' ? '#ffffff' : colors.textMuted },
              ]}
              numberOfLines={1}
            >
              Watched Activity
            </Text>
            <View
              style={[
                styles.countTag,
                {
                  backgroundColor:
                    activeTab === 'history' ? 'rgba(0,0,0,0.2)' : colors.bgCardSubtle,
                },
              ]}
            >
              <Text
                style={[
                  styles.countTagText,
                  { color: activeTab === 'history' ? '#ffffff' : colors.textDim },
                ]}
              >
                {watchedEntries.length}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabPill,
              activeTab === 'saved' && { backgroundColor: colors.accent },
            ]}
            onPress={() => {
              if (activeTab !== 'saved') {
                triggerSmoothLayout();
                setActiveTab('saved');
              }
            }}
            activeOpacity={0.85}
          >
            <FolderHeart
              size={15}
              color={activeTab === 'saved' ? '#ffffff' : colors.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                { color: activeTab === 'saved' ? '#ffffff' : colors.textMuted },
              ]}
              numberOfLines={1}
            >
              Saved Videos by Batch
            </Text>
            <View
              style={[
                styles.countTag,
                {
                  backgroundColor:
                    activeTab === 'saved' ? 'rgba(0,0,0,0.2)' : colors.bgCardSubtle,
                },
              ]}
            >
              <Text
                style={[
                  styles.countTagText,
                  { color: activeTab === 'saved' ? '#ffffff' : colors.textDim },
                ]}
              >
                {savedVideos.length}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabPill,
              activeTab === 'bookmarks' && { backgroundColor: colors.accent },
            ]}
            onPress={() => {
              if (activeTab !== 'bookmarks') {
                triggerSmoothLayout();
                setActiveTab('bookmarks');
              }
            }}
            activeOpacity={0.85}
          >
            <BookmarkCheck
              size={15}
              color={activeTab === 'bookmarks' ? '#ffffff' : colors.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                { color: activeTab === 'bookmarks' ? '#ffffff' : colors.textMuted },
              ]}
              numberOfLines={1}
            >
              Bookmarked Batches
            </Text>
            <View
              style={[
                styles.countTag,
                {
                  backgroundColor:
                    activeTab === 'bookmarks' ? 'rgba(0,0,0,0.2)' : colors.bgCardSubtle,
                },
              ]}
            >
              <Text
                style={[
                  styles.countTagText,
                  { color: activeTab === 'bookmarks' ? '#ffffff' : colors.textDim },
                ]}
              >
                {bookmarkedCourses.length}
              </Text>
            </View>
          </TouchableOpacity>
        </ScrollView>

        {/* TAB 1: WATCHED ACTIVITY */}
        {activeTab === 'history' && (
          <View style={styles.historyList}>
            {lastPlayed && lastPlayedCourse && (
              <TouchableOpacity
                style={[
                  styles.resumeBanner,
                  { backgroundColor: colors.bgCard, borderColor: colors.accent },
                ]}
                onPress={() =>
                  navigation.navigate('CourseDetail', {
                    courseId: lastPlayedCourse.id,
                    title: lastPlayedCourse.name,
                  })
                }
                activeOpacity={0.82}
              >
                <View style={[styles.resumeIconBox, { backgroundColor: colors.accent }]}>
                  <Play size={15} color="#ffffff" fill="#ffffff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.resumeEyebrow, { color: colors.accent }]}>
                    LAST PLAYED LECTURE
                  </Text>
                  <Text style={[styles.resumeTitle, { color: colors.text }]} numberOfLines={1}>
                    {lastPlayed.lectureTitle || lastPlayedCourse.name}
                  </Text>
                  <Text style={[styles.resumeCourse, { color: colors.textMuted }]} numberOfLines={1}>
                    {lastPlayedCourse.name}
                  </Text>
                </View>
              </TouchableOpacity>
            )}

            {watchedEntries.length > 0 ? (
              watchedEntries.slice(0, 30).map(([watchKey, timestamp]) => {
                const match = watchedLookup[watchKey];
                const cleanTitle = match?.label || 'Watched Lecture';
                return (
                  <TouchableOpacity
                    key={watchKey}
                    style={[
                      styles.historyRow,
                      { backgroundColor: colors.bgCard, borderColor: colors.border },
                    ]}
                    activeOpacity={match ? 0.78 : 1}
                    onPress={() => {
                      if (match) {
                        navigation.navigate('Watch', {
                          lecture: match.lecture,
                          courseId: match.courseId,
                          courseTitle: match.courseName,
                          tabId: match.tabId,
                        });
                      }
                    }}
                  >
                    <CheckCircle2 size={17} color={colors.green} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.historyLabel, { color: colors.text }]} numberOfLines={1}>
                        {cleanTitle}
                      </Text>
                      <Text style={[styles.historyTime, { color: colors.textDim }]} numberOfLines={1}>
                        {match?.courseName ? `${match.courseName} • ` : ''}
                        Completed {new Date(timestamp).toLocaleDateString()}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            ) : (
              <>
                <View
                  style={[
                    styles.emptyStateCard,
                    { backgroundColor: colors.bgCard, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.emptyIconCircle}>
                    <CheckCircle2 size={28} color={colors.accent} />
                  </View>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>
                    No Watched Lectures Yet
                  </Text>
                  <Text style={[styles.emptyDesc, { color: colors.textMuted }]}>
                    Sign in and watch any lecture or PDF across web or mobile — your progress syncs
                    automatically here.
                  </Text>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.accent }]}
                    onPress={() => (navigation as any).navigate('MainTabs', { screen: 'CoursesTab' })}
                    activeOpacity={0.85}
                  >
                    <BookOpen size={15} color="#ffffff" />
                    <Text style={styles.actionBtnText}>Explore All Batches</Text>
                  </TouchableOpacity>
                </View>
                {renderSuggestedBatches()}
              </>
            )}
          </View>
        )}

        {/* TAB 2: SAVED VIDEOS BY BATCH */}
        {activeTab === 'saved' && (
          <View style={styles.historyList}>
            {savedBatchFolders.length > 0 ? (
              savedBatchFolders.map((folder) => {
                const isExpanded = expandedFolderId === folder.courseId;
                return (
                  <View
                    key={folder.courseId}
                    style={[
                      styles.folderCard,
                      { backgroundColor: colors.bgCard, borderColor: colors.border },
                    ]}
                  >
                    <TouchableOpacity
                      style={styles.folderHeader}
                      onPress={() => {
                        triggerSmoothLayout();
                        setExpandedFolderId(isExpanded ? null : folder.courseId);
                      }}
                      activeOpacity={0.8}
                    >
                      <View style={styles.folderHeaderLeft}>
                        <View style={styles.folderIconBox}>
                          <Folder size={17} color={colors.accent} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.historyLabel, { color: colors.text }]} numberOfLines={1}>
                            {folder.courseName}
                          </Text>
                          <Text style={[styles.historyTime, { color: colors.textDim }]}>
                            {folder.items.length} {folder.items.length === 1 ? 'Saved Video' : 'Saved Videos'}
                          </Text>
                        </View>
                      </View>
                      {isExpanded ? (
                        <ChevronDown size={17} color={colors.textDim} />
                      ) : (
                        <ChevronRight size={17} color={colors.textDim} />
                      )}
                    </TouchableOpacity>

                    {isExpanded && (
                      <View style={[styles.folderBody, { borderTopColor: colors.borderSubtle }]}>
                        {folder.items.map((vid, idx) => (
                          <TouchableOpacity
                            key={vid.id || `sv-${idx}`}
                            style={[
                              styles.savedRowItem,
                              { backgroundColor: colors.bgCardSubtle, borderColor: colors.border },
                            ]}
                            activeOpacity={0.8}
                            onPress={() =>
                              navigation.navigate('Watch', {
                                lecture: {
                                  id: vid.id,
                                  label: vid.label,
                                  url: vid.url,
                                  type: (vid.type as any) || 'abyss',
                                  fileStoreUrl: vid.fileStoreUrl,
                                  streamBotUrl: vid.streamBotUrl,
                                  servers: vid.servers,
                                  links: vid.links,
                                },
                                courseId: vid.courseId,
                                courseTitle: vid.courseName || folder.courseName,
                              })
                            }
                          >
                            <Play size={14} color={colors.accent} fill={colors.accent} />
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.historyLabel, { color: colors.text }]} numberOfLines={1}>
                                {vid.label}
                              </Text>
                              {vid.subject ? (
                                <Text style={[styles.historyTime, { color: colors.textDim }]} numberOfLines={1}>
                                  {vid.subject}
                                </Text>
                              ) : null}
                            </View>
                            <TouchableOpacity
                              onPress={(e) => {
                                e.stopPropagation?.();
                                removeSavedVideo(vid.id || vid.url);
                              }}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <Trash2 size={15} color={colors.textDim} />
                            </TouchableOpacity>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })
            ) : (
              <>
                <View
                  style={[
                    styles.emptyStateCard,
                    { backgroundColor: colors.bgCard, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.emptyIconCircle}>
                    <FolderHeart size={28} color={colors.accent} />
                  </View>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>
                    No Saved Videos Yet
                  </Text>
                  <Text style={[styles.emptyDesc, { color: colors.textMuted }]}>
                    When you tap Save Video while watching any lecture, it will automatically be
                    saved into its batch folder here.
                  </Text>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.accent }]}
                    onPress={() => (navigation as any).navigate('MainTabs', { screen: 'CoursesTab' })}
                    activeOpacity={0.85}
                  >
                    <BookOpen size={15} color="#ffffff" />
                    <Text style={styles.actionBtnText}>Explore All Batches</Text>
                  </TouchableOpacity>
                </View>
                {renderSuggestedBatches()}
              </>
            )}
          </View>
        )}

        {/* TAB 3: BOOKMARKED BATCHES */}
        {activeTab === 'bookmarks' && (
          <View>
            {bookmarkedCourses.length > 0 ? (
              bookmarkedCourses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  onPress={() =>
                    navigation.navigate('CourseDetail', {
                      courseId: course.id,
                      title: course.name,
                    })
                  }
                />
              ))
            ) : (
              <>
                <View
                  style={[
                    styles.emptyStateCard,
                    { backgroundColor: colors.bgCard, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.emptyIconCircle}>
                    <BookmarkCheck size={28} color={colors.accent} />
                  </View>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>
                    No Bookmarked Batches Yet
                  </Text>
                  <Text style={[styles.emptyDesc, { color: colors.textMuted }]}>
                    Tap Bookmark Batch on any course card or video page to pin it here for quick
                    access.
                  </Text>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.accent }]}
                    onPress={() => (navigation as any).navigate('MainTabs', { screen: 'CoursesTab' })}
                    activeOpacity={0.85}
                  >
                    <BookOpen size={15} color="#ffffff" />
                    <Text style={styles.actionBtnText}>Explore All Batches</Text>
                  </TouchableOpacity>
                </View>
                {renderSuggestedBatches()}
              </>
            )}
          </View>
        )}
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
  mainTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 14,
  },
  tabsDock: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginBottom: 18,
    gap: 6,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
  },
  tabLabel: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  countTag: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radii.pill,
  },
  countTagText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  emptyStateCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(204,120,92,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radii.pill,
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  historyList: {
    gap: 10,
  },
  resumeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    borderRadius: radii.lg,
    borderWidth: 1,
    marginBottom: 4,
  },
  resumeIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  resumeTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  resumeCourse: {
    fontSize: 12,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  historyLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  historyTime: {
    fontSize: 11,
    marginTop: 2,
  },
  folderCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  folderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 13,
    gap: 10,
  },
  folderHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  folderIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(204,120,92,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  folderBody: {
    borderTopWidth: 1,
    padding: 10,
    gap: 8,
  },
  savedRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  suggestedSection: {
    marginTop: 18,
  },
  suggestedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  suggestedTitle: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  suggestedList: {
    gap: 10,
  },
  suggestedCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 16,
    gap: 6,
  },
  suggestedBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(204,120,92,0.12)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radii.pill,
    marginBottom: 4,
  },
  suggestedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  suggestedName: {
    fontSize: 15.5,
    fontWeight: '700',
    lineHeight: 21,
  },
  suggestedSub: {
    fontSize: 12.5,
  },
  suggestedFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  suggestedCta: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
