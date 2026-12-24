import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Animated,
  Easing,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, Course, LectureItem, CourseTab } from '../types';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Header } from '../components/Header';
import { HomeHaloBackground } from '../components/HomeHaloBackground';
import { LectureRow } from '../components/LectureRow';
import { loadCourseDetails } from '../data/coursesData';
import { spacing, radii } from '../theme/spacing';
import { Cpu, ArrowLeft, ArrowRight, Video, Layers } from 'lucide-react-native';

type GateStep = 'branches' | 'institutes' | 'subjects' | 'lectures';

const GATE_ECE_THUMB = require('../../assets/thumbnails/gate/ece.jpg');
const GATE_MADE_EASY_THUMB = require('../../assets/thumbnails/gate/made-easy.jpg');

const SUBJECT_THUMB_MAP: Record<string, number> = {
  tab_signals_and_systems: require('../../assets/thumbnails/gate/subjects/signals-and-systems.jpg'),
  tab_network_theory: require('../../assets/thumbnails/gate/subjects/network-theory.jpg'),
  tab_control_system: require('../../assets/thumbnails/gate/subjects/control-system.jpg'),
  tab_edc: require('../../assets/thumbnails/gate/subjects/edc.jpg'),
  tab_analog_electronics: require('../../assets/thumbnails/gate/subjects/analog-electronics.jpg'),
  tab_digital_electronics: require('../../assets/thumbnails/gate/subjects/digital-electronics.jpg'),
  tab_microprocessor: require('../../assets/thumbnails/gate/subjects/microprocessor.jpg'),
  tab_emt: require('../../assets/thumbnails/gate/subjects/emt.jpg'),
  tab_measurement: require('../../assets/thumbnails/gate/subjects/measurement.jpg'),
  tab_engineering_maths: require('../../assets/thumbnails/gate/subjects/engineering-maths.jpg'),
  tab_mathematics: require('../../assets/thumbnails/gate/subjects/mathematics.jpg'),
  tab_coa: require('../../assets/thumbnails/gate/subjects/coa.jpg'),
  tab_ict: require('../../assets/thumbnails/gate/subjects/ict.jpg'),
  tab_ethics: require('../../assets/thumbnails/gate/subjects/ethics.jpg'),
  tab_engineering_drawing: require('../../assets/thumbnails/gate/subjects/engineering-drawing.jpg'),
  tab_energy_environment: require('../../assets/thumbnails/gate/subjects/energy-environment.jpg'),
  tab_project_management: require('../../assets/thumbnails/gate/subjects/project-management.jpg'),
  tab_standard_quantity: require('../../assets/thumbnails/gate/subjects/standard-quantity.jpg'),
  tab_material_science: require('../../assets/thumbnails/gate/subjects/material-science.jpg'),
  tab_material_science_core: require('../../assets/thumbnails/gate/subjects/material-science-core.jpg'),
};

const GATE_COURSE_ID = 'gate-ece-made-easy-signal-system';

export const GateScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, brandTheme } = useTheme();
  const { watchedMap, markLectureWatched, toggleLectureWatched, recordCourseMemory } = useAuth();

  const [step, setStep] = useState<GateStep>('branches');
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTabId, setSelectedTabId] = useState<string | null>(null);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const layerSlideX = useRef(new Animated.Value(0)).current;
  const layerOpacity = useRef(new Animated.Value(1)).current;

  const animateLayerTransition = useCallback(
    (direction: 'forward' | 'back') => {
      layerSlideX.setValue(direction === 'forward' ? 28 : -28);
      layerOpacity.setValue(0.35);
      Animated.parallel([
        Animated.timing(layerSlideX, {
          toValue: 0,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(layerOpacity, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    },
    [layerSlideX, layerOpacity]
  );

  const changeStep = useCallback(
    (nextStep: GateStep, direction: 'forward' | 'back') => {
      setStep(nextStep);
      animateLayerTransition(direction);
    },
    [animateLayerTransition]
  );

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (step === 'lectures') {
          changeStep('subjects', 'back');
          return true;
        }
        if (step === 'subjects') {
          changeStep('institutes', 'back');
          return true;
        }
        if (step === 'institutes') {
          changeStep('branches', 'back');
          return true;
        }
        return false;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => sub.remove();
    }, [step, changeStep])
  );

  useEffect(() => {
    loadCourseDetails(GATE_COURSE_ID).then((c) => {
      setCourse(c);
      setLoading(false);
    });
  }, []);

  const subjectTabs: CourseTab[] = useMemo(
    () => (course?.tabs || []).filter((t) => Array.isArray(t.items) && t.items.length > 0),
    [course]
  );

  const activeTab: CourseTab | null = useMemo(() => {
    if (!subjectTabs.length) return null;
    if (selectedTabId) {
      const found = subjectTabs.find((t) => t.id === selectedTabId);
      if (found) return found;
    }
    return subjectTabs[0];
  }, [subjectTabs, selectedTabId]);

  const lectures: LectureItem[] = useMemo(() => activeTab?.items || [], [activeTab]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]} edges={['top']}>
      <HomeHaloBackground />
      <Header />

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            opacity: layerOpacity,
            transform: [{ translateX: layerSlideX }],
          }}
        >
          {/* Breadcrumb */}
          <View style={styles.breadcrumbRow}>
            {step === 'branches' ? (
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() => {
                  if (navigation.canGoBack()) {
                    navigation.goBack();
                  } else {
                    (navigation as any).navigate('MainTabs', { screen: 'CoursesTab' });
                  }
                }}
              >
                <ArrowLeft size={14} color={colors.accent} />
                <Text style={[styles.backText, { color: colors.accent }]}>Back</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() => {
                  if (step === 'institutes') changeStep('branches', 'back');
                  else if (step === 'subjects') changeStep('institutes', 'back');
                  else changeStep('subjects', 'back');
                }}
              >
                <ArrowLeft size={14} color={colors.accent} />
                <Text style={[styles.backText, { color: colors.accent }]}>
                  {step === 'institutes'
                    ? 'GATE'
                    : step === 'subjects'
                    ? 'ECE'
                    : 'Made Easy'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Header */}
          <View style={styles.headerBlock}>
            <View style={[styles.headerIconBox, { backgroundColor: 'rgba(204, 120, 92, 0.14)' }]}>
              <Cpu size={22} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pageTitle, { color: colors.text }]}>
                {step === 'branches' && 'GATE Engineering'}
                {step === 'institutes' && 'ECE'}
                {step === 'subjects' && 'Made Easy — GATE ECE'}
                {step === 'lectures' && (activeTab?.label || 'Playlist')}
              </Text>
            </View>
          </View>

          {/* STEP 1: ECE BRANCH CARD */}
          {step === 'branches' && (
            <TouchableOpacity
              style={[
                styles.thumbCard,
                { backgroundColor: colors.bgCard, borderColor: colors.border },
              ]}
              onPress={() => changeStep('institutes', 'forward')}
              activeOpacity={0.84}
            >
              <View style={styles.thumbWrap}>
                <Image source={GATE_ECE_THUMB} style={styles.thumbImg} resizeMode="cover" />
                {brandTheme === 'stumaa' && (
                  <View
                    pointerEvents="none"
                    style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(168, 85, 247, 0.28)' }]}
                  />
                )}
                <View style={styles.thumbPill}>
                  <Layers size={11} color="#f5f1e8" />
                  <Text style={styles.thumbPillText}>Active Track</Text>
                </View>
              </View>
              <View style={styles.cardBody}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  ECE (Electronics &amp; Communication)
                </Text>
                <View style={[styles.cardFooter, { borderTopColor: colors.borderSubtle }]}>
                  <Text style={[styles.footerCta, { color: colors.accent }]}>Open ECE</Text>
                  <ArrowRight size={14} color={colors.accent} />
                </View>
              </View>
            </TouchableOpacity>
          )}

          {/* STEP 2: MADE EASY CARD */}
          {step === 'institutes' && (
            <TouchableOpacity
              style={[
                styles.thumbCard,
                { backgroundColor: colors.bgCard, borderColor: colors.border },
              ]}
              onPress={() => changeStep('subjects', 'forward')}
              activeOpacity={0.84}
            >
              <View style={styles.thumbWrap}>
                <Image source={GATE_MADE_EASY_THUMB} style={styles.thumbImg} resizeMode="cover" />
                {brandTheme === 'stumaa' && (
                  <View
                    pointerEvents="none"
                    style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(168, 85, 247, 0.28)' }]}
                  />
                )}
                <View style={styles.thumbPill}>
                  <Layers size={11} color="#f5f1e8" />
                  <Text style={styles.thumbPillText}>
                    {subjectTabs.length || 8} Subjects
                  </Text>
                </View>
              </View>
              <View style={styles.cardBody}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>Made Easy</Text>
                <View style={[styles.cardFooter, { borderTopColor: colors.borderSubtle }]}>
                  <Text style={[styles.footerCta, { color: colors.accent }]}>Open Made Easy</Text>
                  <ArrowRight size={14} color={colors.accent} />
                </View>
              </View>
            </TouchableOpacity>
          )}

          {/* STEP 3: ALL 8 MADE EASY SUBJECT CARDS */}
          {step === 'subjects' && (
            <View style={{ gap: 14 }}>
              {loading ? (
                <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 32 }} />
              ) : (
                subjectTabs.map((tab) => {
                  const subjThumb = SUBJECT_THUMB_MAP[tab.id] || GATE_MADE_EASY_THUMB;
                  return (
                    <TouchableOpacity
                      key={tab.id}
                      style={[
                        styles.thumbCard,
                        { backgroundColor: colors.bgCard, borderColor: colors.border },
                      ]}
                      onPress={() => {
                        setSelectedTabId(tab.id);
                        changeStep('lectures', 'forward');
                      }}
                      activeOpacity={0.84}
                    >
                      <View style={styles.thumbWrap}>
                        <Image source={subjThumb} style={styles.thumbImg} resizeMode="cover" />
                        {brandTheme === 'stumaa' && (
                          <View
                            pointerEvents="none"
                            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(168, 85, 247, 0.28)' }]}
                          />
                        )}
                        <View style={styles.thumbPill}>
                          <Video size={11} color="#f5f1e8" />
                          <Text style={styles.thumbPillText}>
                            {tab.items.length} {tab.items.length === 1 ? 'Lecture' : 'Lectures'}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.cardBody}>
                        <Text style={[styles.cardTitle, { color: colors.text }]}>
                          {tab.label}
                        </Text>
                        <View style={[styles.cardFooter, { borderTopColor: colors.borderSubtle }]}>
                          <Text style={[styles.footerCta, { color: colors.accent }]}>
                            Open Playlist
                          </Text>
                          <ArrowRight size={14} color={colors.accent} />
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          )}

          {/* STEP 4: SELECTED SUBJECT PLAYLIST */}
          {step === 'lectures' && (
            <View>
              {loading ? (
                <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 32 }} />
              ) : (
                <View style={{ gap: 12 }}>
                  {lectures.map((item, idx) => {
                    const watchKey = item.url || item.links?.url || item.id || `${idx}`;
                    const subjThumbUri = item.thumb || item.preview || undefined;
                    return (
                      <LectureRow
                        key={watchKey}
                        item={item}
                        index={idx}
                        variant="bento"
                        isWatched={!!watchedMap[watchKey]}
                        onToggleWatched={() =>
                          toggleLectureWatched(GATE_COURSE_ID, watchKey, {
                            label: item.label,
                            courseName: activeTab ? `Made Easy — ${activeTab.label}` : course?.name,
                            thumb: subjThumbUri,
                            tabId: activeTab?.id || 'videos',
                          })
                        }
                        onPress={() => {
                          navigation.navigate('Watch', {
                            lecture: item,
                            courseId: GATE_COURSE_ID,
                            courseTitle: activeTab ? `Made Easy — ${activeTab.label}` : (course?.name || 'Made Easy'),
                            tabId: activeTab?.id || 'videos',
                            initialIndex: idx,
                          });
                          setTimeout(() => {
                            markLectureWatched(GATE_COURSE_ID, watchKey, {
                              label: item.label,
                              courseName: activeTab ? `Made Easy — ${activeTab.label}` : course?.name,
                              thumb: subjThumbUri,
                              tabId: activeTab?.id || 'videos',
                            });
                            if (
                              item.type !== 'pdf' &&
                              item.category !== 'pdfs' &&
                              !(item.url || '').toLowerCase().endsWith('.pdf')
                            ) {
                              recordCourseMemory({
                                courseId: GATE_COURSE_ID,
                                courseName: activeTab ? `Made Easy — ${activeTab.label}` : course?.name,
                                lectureTitle: item.label,
                                tabId: activeTab?.id || 'videos',
                                url: watchKey,
                                timestamp: Date.now(),
                              });
                            }
                          }, 150);
                        }}
                      />
                    );
                  })}
                </View>
              )}
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    padding: spacing.lg,
    paddingBottom: 120,
  },
  breadcrumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  headerBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  headerIconBox: {
    width: 44,
    height: 44,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  thumbCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  thumbWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#141210',
    position: 'relative',
    overflow: 'hidden',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  thumbPill: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(18, 17, 16, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  thumbPillText: {
    color: '#f5f1e8',
    fontSize: 11,
    fontWeight: '700',
  },
  cardBody: {
    padding: 16,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  cardFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
  },
  footerCta: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
