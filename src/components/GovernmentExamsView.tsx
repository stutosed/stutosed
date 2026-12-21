'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Course } from '@/types';
import { countCourseStats } from '@/lib/coursesData';
import {
  getGovtFolderActivity,
  recordGovtFolderOpen,
  GOVT_FOLDER_ACTIVITY_EVENT,
} from '@/lib/govtNavigationMemory';
import type { GovtFolderActivity } from '@/lib/govtNavigationMemory';
import {
  Calculator,
  BookOpen,
  Brain,
  Globe,
  Layers,
  Search,
  Video,
  FileText,
  ArrowRight,
  ArrowLeft,
  User,
  Sparkles,
  LayoutGrid,
  List,
  GraduationCap,
  Trophy,
  CheckCircle2,
  X,
  Compass,
  Award,
  Monitor,
  Landmark,
} from 'lucide-react';

export type GovtDisciplineId = 'banking' | 'maths' | 'english' | 'reasoning' | 'gk' | 'computer' | 'complete-ssc';

interface GovtDisciplineDef {
  id: GovtDisciplineId;
  title: string;
  shortTitle: string;
  subjectMatches: string[];
  description: string;
  icon: React.ComponentType<{ width?: number; height?: number; className?: string; style?: React.CSSProperties }>;
  accentColor: string;
  accentDim: string;
  accentGradient: string;
  featuredEducators: string[];
}

export const GOVT_DISCIPLINES: GovtDisciplineDef[] = [
  {
    id: 'banking',
    title: 'Banking Exams (IBPS, SBI, RBI, RRB)',
    shortTitle: 'Banking Exams',
    subjectMatches: ['Banking'],
    description: 'SBI PO/Clerk, IBPS PO/Clerk, RRB, and RBI preparation with Complete Quantitative Aptitude & Speed Maths.',
    icon: Landmark,
    accentColor: 'var(--accent)',
    accentDim: 'rgba(204, 120, 92, 0.14)',
    accentGradient: 'linear-gradient(135deg, #cc785c 0%, #e86238 100%)',
    featuredEducators: ['Aashish Arora Sir', "Nimisha Bansal Ma'am"],
  },
  {
    id: 'maths',
    title: 'Quantitative Aptitude / Mathematics',
    shortTitle: 'Mathematics',
    subjectMatches: ['Maths'],
    description: 'Complete Arithmetic, Advanced Algebra, Geometry, Trigonometry, and Calculation Speed mastery.',
    icon: Calculator,
    accentColor: 'var(--accent)',
    accentDim: 'rgba(204, 120, 92, 0.14)',
    accentGradient: 'linear-gradient(135deg, #cc785c 0%, #e86238 100%)',
    featuredEducators: ['Gagan Pratap Sir', 'Abhinay Sharma Sir', 'Maths Faculty'],
  },
  {
    id: 'english',
    title: 'English Language & Comprehension',
    shortTitle: 'English',
    subjectMatches: ['English'],
    description: 'Comprehensive Grammar rules, Vocabulary flashcards, Cloze tests, and Reading Comprehension.',
    icon: BookOpen,
    accentColor: 'var(--accent)',
    accentDim: 'rgba(204, 120, 92, 0.14)',
    accentGradient: 'linear-gradient(135deg, #cc785c 0%, #e86238 100%)',
    featuredEducators: ['Gopal Verma Sir', 'English Faculty'],
  },
  {
    id: 'reasoning',
    title: 'General Intelligence & Reasoning',
    shortTitle: 'Reasoning',
    subjectMatches: ['Reasoning'],
    description: 'Verbal, Non-Verbal, Analytical puzzles, Syllogisms, Critical thinking, and Speed test series.',
    icon: Brain,
    accentColor: 'var(--accent)',
    accentDim: 'rgba(204, 120, 92, 0.14)',
    accentGradient: 'linear-gradient(135deg, #cc785c 0%, #e86238 100%)',
    featuredEducators: ['Piyush Varshney Sir', 'Reasoning Faculty'],
  },
  {
    id: 'gk',
    title: 'General Studies (GK/GS)',
    shortTitle: 'General Studies (GK/GS)',
    subjectMatches: ['General Knowledge'],
    description: 'Static GK, General Science, Indian History, Polity, Geography, and Revision lectures.',
    icon: Globe,
    accentColor: 'var(--accent)',
    accentDim: 'rgba(204, 120, 92, 0.14)',
    accentGradient: 'linear-gradient(135deg, #cc785c 0%, #e86238 100%)',
    featuredEducators: ['Parmar Sir'],
  },
  {
    id: 'computer',
    title: 'Computer Awareness & Special',
    shortTitle: 'Computer Awareness',
    subjectMatches: ['Computer'],
    description: 'Computer fundamentals, hardware/software, networking, MS Office, and SSC qualifying syllabus.',
    icon: Monitor,
    accentColor: 'var(--accent)',
    accentDim: 'rgba(204, 120, 92, 0.14)',
    accentGradient: 'linear-gradient(135deg, #cc785c 0%, #e86238 100%)',
    featuredEducators: ['Yatendra Sir'],
  },
  {
    id: 'complete-ssc',
    title: 'Complete SSC / Combined Batches',
    shortTitle: 'Combined Batches',
    subjectMatches: ['SSC Complete'],
    description: 'All 4 Subjects (Maths + English + Reasoning + GS) bundled in integrated, exam-targeted programs.',
    icon: Trophy,
    accentColor: 'var(--accent)',
    accentDim: 'rgba(204, 120, 92, 0.14)',
    accentGradient: 'linear-gradient(135deg, #cc785c 0%, #e86238 100%)',
    featuredEducators: ['Selection Faculty', 'Multiple Teachers', 'SSC Faculty'],
  },
];

const compareGovtActivity = (a?: GovtFolderActivity, b?: GovtFolderActivity): number => {
  if ((b?.count || 0) !== (a?.count || 0)) return (b?.count || 0) - (a?.count || 0);
  return (b?.lastOpened || 0) - (a?.lastOpened || 0);
};

interface GovernmentExamsViewProps {
  courses: Course[];
  onSelectCourse: (course: Course) => void;
  theme?: 'light' | 'dark';
  initialDiscipline?: GovtDisciplineId | null;
  onDisciplineChange?: (discipline: GovtDisciplineId | null) => void;
  userId?: string | null;
}

export const GovernmentExamsView: React.FC<GovernmentExamsViewProps> = ({
  courses,
  onSelectCourse,
  theme = 'light',
  initialDiscipline = null,
  onDisciplineChange,
  userId = null,
}) => {
  // Navigation State: null = Level 1 (Discipline Hub), or a GovtDisciplineId = Level 2 (Sub-Folder)
  const [activeDiscipline, setActiveDiscipline] = useState<GovtDisciplineId | null>(initialDiscipline);
  const [globalSearch, setGlobalSearch] = useState('');
  const [subSearch, setSubSearch] = useState('');
  const [selectedFaculty, setSelectedFaculty] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activityRevision, setActivityRevision] = useState(0);
  const lastTrackedDiscipline = useRef<{ id: GovtDisciplineId | null; scope: string }>({ id: null, scope: 'guest' });
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeDiscipline) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDiscipline]);

  // Refresh ordering when activity changes in this tab or another open tab.
  useEffect(() => {
    const refreshActivity = () => setActivityRevision((revision) => revision + 1);
    window.addEventListener(GOVT_FOLDER_ACTIVITY_EVENT, refreshActivity);
    window.addEventListener('storage', refreshActivity);
    return () => {
      window.removeEventListener(GOVT_FOLDER_ACTIVITY_EVENT, refreshActivity);
      window.removeEventListener('storage', refreshActivity);
    };
  }, []);

  useEffect(() => {
    if (initialDiscipline !== undefined) {
      setActiveDiscipline(initialDiscipline);
    }
  }, [initialDiscipline]);

  // Count both button navigation and direct URL navigation once per scope.
  useEffect(() => {
    const scope = userId || 'guest';
    const previous = lastTrackedDiscipline.current;
    if (activeDiscipline && (previous.id !== activeDiscipline || previous.scope !== scope)) {
      // The parent records course opens; this view only owns discipline folders.
      recordGovtFolderOpen(`discipline:${activeDiscipline}`, userId);
    }
    lastTrackedDiscipline.current = { id: activeDiscipline, scope };
  }, [activeDiscipline, userId]);

  const handleSelectDiscipline = (discId: GovtDisciplineId | null) => {
    setActiveDiscipline(discId);
    setSelectedFaculty('All');
    setSubSearch('');
    if (onDisciplineChange) {
      onDisciplineChange(discId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const folderActivity = useMemo(() => getGovtFolderActivity(userId), [userId, activityRevision]);

  const sortedDisciplines = useMemo(
    () =>
      GOVT_DISCIPLINES.map((discipline, index) => ({ discipline, index }))
        .sort((a, b) => compareGovtActivity(folderActivity[`discipline:${a.discipline.id}`], folderActivity[`discipline:${b.discipline.id}`]) || a.index - b.index)
        .map(({ discipline }) => discipline),
    [folderActivity]
  );

  // Map courses to disciplines + folder progress
  const disciplineStats = useMemo(() => {
    const map = new Map<
      GovtDisciplineId,
      { courses: Course[]; videoCount: number; pdfCount: number; watchedCount: number }
    >();

    GOVT_DISCIPLINES.forEach((disc) => {
      const discCourses = courses.filter((c) => disc.subjectMatches.includes(c.subject || ''));
      let vCount = 0;
      let pCount = 0;
      let watchedBatches = 0;
      discCourses.forEach((c) => {
        const stats = countCourseStats(c);
        vCount += stats.videos;
        pCount += stats.resources;
        if ((folderActivity[`course:${c.id}`]?.count || 0) > 0) {
          watchedBatches += 1;
        }
      });
      map.set(disc.id, {
        courses: discCourses,
        videoCount: vCount,
        pdfCount: pCount,
        watchedCount: watchedBatches,
      });
    });

    return map;
  }, [courses, folderActivity]);

  // Overall Govt Exams Stats
  const overallStats = useMemo(() => {
    let totalVideos = 0;
    let totalPDFs = 0;
    courses.forEach((c) => {
      const stats = countCourseStats(c);
      totalVideos += stats.videos;
      totalPDFs += stats.resources;
    });
    return {
      totalCourses: courses.length,
      totalVideos,
      totalPDFs,
    };
  }, [courses]);

  // Active discipline definition & courses
  const currentDisciplineDef = useMemo(() => {
    if (!activeDiscipline) return null;
    return GOVT_DISCIPLINES.find((d) => d.id === activeDiscipline) || null;
  }, [activeDiscipline]);

  const currentDisciplineCourses = useMemo(() => {
    if (!currentDisciplineDef) return [];
    return courses.filter((c) => currentDisciplineDef.subjectMatches.includes(c.subject || ''));
  }, [courses, currentDisciplineDef]);

  // Extract unique faculties in the current discipline
  const availableFaculties = useMemo(() => {
    const teachers = new Set<string>();
    currentDisciplineCourses.forEach((c) => {
      if (c.teacher) teachers.add(c.teacher.trim());
    });
    const list = Array.from(teachers);
    return list.length > 1 ? ['All', ...list] : [];
  }, [currentDisciplineCourses]);

  // Scoped filtered courses for Level 2
  const filteredSubCourses = useMemo(() => {
    const q = (subSearch || '').trim().toLowerCase();
    return currentDisciplineCourses
      .map((course, index) => ({ course, index }))
      .filter(({ course: c }) => {
        const matchFaculty = selectedFaculty === 'All' || c.teacher?.trim() === selectedFaculty;
        const matchQuery =
          q === '' ||
          (c.name || '').toLowerCase().includes(q) ||
          (c.subname || '').toLowerCase().includes(q) ||
          (c.teacher || '').toLowerCase().includes(q);
        return matchFaculty && matchQuery;
      })
      .sort((a, b) => compareGovtActivity(folderActivity[`course:${a.course.id}`], folderActivity[`course:${b.course.id}`]) || a.index - b.index)
      .map(({ course }) => course);
  }, [currentDisciplineCourses, selectedFaculty, subSearch, folderActivity]);

  // Global search results across all govt courses (when searching in Level 1)
  const globalSearchResults = useMemo(() => {
    const q = (globalSearch || '').trim().toLowerCase();
    if (!q) return [];
    return courses
      .map((course, index) => ({ course, index }))
      .filter(
        ({ course: c }) =>
          (c.name || '').toLowerCase().includes(q) ||
          (c.subname || '').toLowerCase().includes(q) ||
          (c.teacher || '').toLowerCase().includes(q) ||
          (c.subject || '').toLowerCase().includes(q)
      )
      .sort((a, b) => compareGovtActivity(folderActivity[`course:${a.course.id}`], folderActivity[`course:${b.course.id}`]) || a.index - b.index)
      .map(({ course }) => course);
  }, [courses, globalSearch, folderActivity]);

  return (
    <div className="gov-exams-container animate-fade-in" style={{ padding: '8px 0 48px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 24px' }}>
        {/* =========================================================
            HEADER & BREADCRUMBS
            ========================================================= */}
        <div style={{ marginBottom: '20px' }}>
          {activeDiscipline && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                marginBottom: '10px',
                flexWrap: 'wrap',
              }}
            >
              <button
                onClick={() => handleSelectDiscipline(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent)',
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <ArrowLeft width={14} height={14} />
                <span>All Govt Subjects</span>
              </button>
              <span style={{ color: 'var(--text-muted)' }}>/</span>
              <span style={{ color: 'var(--text)', fontWeight: 600 }}>{currentDisciplineDef?.shortTitle}</span>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              flexWrap: 'wrap',
            }}
          >
            {/* Left: Icon + Title + Inline Batches Pill */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: 'var(--r-lg)',
                  background: activeDiscipline ? currentDisciplineDef?.accentDim : 'rgba(99, 102, 241, 0.12)',
                  color: activeDiscipline ? currentDisciplineDef?.accentColor : '#6366f1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: activeDiscipline ? `0 4px 14px ${currentDisciplineDef?.accentDim}` : 'none',
                  transition: 'all 0.3s ease',
                }}
              >
                {activeDiscipline && currentDisciplineDef ? (
                  <currentDisciplineDef.icon width={22} height={22} />
                ) : (
                  <Layers width={22} height={22} />
                )}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <h1
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '23px',
                      fontWeight: 700,
                      color: 'var(--text)',
                      margin: 0,
                      lineHeight: 1.25,
                    }}
                  >
                    {activeDiscipline && currentDisciplineDef
                      ? currentDisciplineDef.title
                      : 'Government Exam Courses'}
                  </h1>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--r-pill)',
                      padding: '4px 11px',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: 'var(--text)',
                      boxShadow: 'var(--sh-card)',
                    }}
                  >
                    <Layers width={13} height={13} style={{ color: 'var(--accent)' }} />
                    <span>
                      {(() => {
                        const count = activeDiscipline
                          ? currentDisciplineCourses.length
                          : overallStats.totalCourses;
                        return count === 1 ? '1 Batch' : `${count} Batches`;
                      })()}
                    </span>
                  </div>
                </div>

                {activeDiscipline && currentDisciplineDef && (
                  <p
                    style={{
                      fontSize: '13.5px',
                      color: 'var(--text-muted)',
                      margin: '3px 0 0',
                      lineHeight: 1.45,
                    }}
                  >
                    {currentDisciplineDef.description}
                  </p>
                )}
              </div>
            </div>

            {/* Right: Inline Search Bar (Level 1) */}
            {!activeDiscipline && (
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  maxWidth: '360px',
                  flex: '1 1 280px',
                }}
              >
                <Search
                  width={16}
                  height={16}
                  style={{
                    position: 'absolute',
                    left: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                    pointerEvents: 'none',
                  }}
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search courses, teachers, or topics..."
                  style={{
                    width: '100%',
                    padding: '10px 64px 10px 40px',
                    borderRadius: 'var(--r-pill)',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    fontSize: '13.5px',
                    color: 'var(--text)',
                    boxShadow: 'var(--sh-card)',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                  }}
                />
                {globalSearch ? (
                  <button
                    onClick={() => setGlobalSearch('')}
                    aria-label="Clear search"
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: '4px',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <X width={15} height={15} />
                  </button>
                ) : (
                  <kbd
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      background: 'var(--bg-card-subtle)',
                      border: '1px solid var(--border)',
                      borderRadius: '6px',
                      padding: '2px 6px',
                      pointerEvents: 'none',
                    }}
                  >
                    Ctrl K
                  </kbd>
                )}
              </div>
            )}
          </div>
        </div>

        {/* =========================================================
            LEVEL 1: CATEGORY SELECTION HUB
            ========================================================= */}
        {!activeDiscipline && (
          <div className="gov-level-1-hub">

            {/* IF GLOBAL SEARCH IS ACTIVE: Show Instant Search Results */}
            {globalSearch.trim() !== '' ? (
              <div style={{ marginBottom: '36px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <h2 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: 'var(--text)' }}>
                    Search Results ({globalSearchResults.length} batches found)
                  </h2>
                  <button
                    onClick={() => setGlobalSearch('')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--accent)',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Clear Search & View Subject Folders
                  </button>
                </div>

                {globalSearchResults.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '48px 24px',
                      background: 'var(--bg-card)',
                      borderRadius: 'var(--r-xl)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <p style={{ margin: 0, fontSize: '15px', fontWeight: 600 }}>No courses match &ldquo;{globalSearch}&rdquo;</p>
                    <p style={{ margin: '6px 0 0', fontSize: '13px' }}>Try searching by educator name or subject.</p>
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                      gap: '18px',
                    }}
                  >
                    {globalSearchResults.map((course) => (
                      <CourseCardItem
                        key={course.id}
                        course={course}
                        onSelectCourse={onSelectCourse}
                        theme={theme}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ marginBottom: '16px' }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                      gap: '20px',
                    }}
                  >
                    {sortedDisciplines.map((disc) => {
                      const stat = disciplineStats.get(disc.id) || {
                        courses: [],
                        videoCount: 0,
                        pdfCount: 0,
                        watchedCount: 0,
                      };
                      const DiscIcon = disc.icon;

                      return (
                        <div
                          key={disc.id}
                          onClick={() => handleSelectDiscipline(disc.id)}
                          className="subject-discipline-card"
                          style={{
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r-xl)',
                            padding: '24px',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            position: 'relative',
                            overflow: 'hidden',
                            boxShadow: 'var(--sh-card)',
                            transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                          }}
                        >
                          <div>
                            {/* Card Top: Icon & Folder Badge */}
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                marginBottom: '14px',
                              }}
                            >
                              <div
                                style={{
                                  width: '48px',
                                  height: '48px',
                                  borderRadius: 'var(--r-lg)',
                                  background: disc.accentDim,
                                  color: disc.accentColor,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                }}
                              >
                                <DiscIcon width={24} height={24} />
                              </div>

                              <span
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  padding: '4px 10px',
                                  borderRadius: 'var(--r-pill)',
                                  background: disc.accentDim,
                                  color: disc.accentColor,
                                }}
                              >
                                {stat.courses.length === 1 ? '1 Batch' : `${stat.courses.length} Batches`}
                              </span>
                            </div>

                            {/* Title & Description */}
                            <h3
                              style={{
                                fontFamily: 'var(--font-display)',
                                fontSize: '18px',
                                fontWeight: 700,
                                color: 'var(--text)',
                                margin: '0 0 6px',
                                lineHeight: 1.3,
                              }}
                            >
                              {disc.title}
                            </h3>

                            <p
                              style={{
                                fontSize: '13px',
                                color: 'var(--text-muted)',
                                margin: '0 0 16px',
                                lineHeight: 1.45,
                              }}
                            >
                              {disc.description}
                            </p>

                            {/* Featured Educators Pills */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '18px' }}>
                              {disc.featuredEducators.map((edu) => (
                                <span
                                  key={edu}
                                  style={{
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    padding: '2px 8px',
                                    borderRadius: 'var(--r-sm)',
                                    background: 'var(--bg-card-subtle)',
                                    color: 'var(--text-muted)',
                                    border: '1px solid var(--border)',
                                  }}
                                >
                                  {edu}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Card Footer: Explore Action */}
                          <div
                            style={{
                              paddingTop: '14px',
                              borderTop: '1px solid var(--border)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'flex-end',
                              fontSize: '12px',
                            }}
                          >
                            <div
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                color: disc.accentColor,
                                fontWeight: 700,
                              }}
                            >
                              <span>Explore</span>
                              <ArrowRight width={14} height={14} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
            )}
          </div>
        )}

        {/* =========================================================
            LEVEL 2: CONTENT DISCOVERY (DISCIPLINE SUB-VIEW)
            ========================================================= */}
        {activeDiscipline && currentDisciplineDef && (
          <div className="gov-level-2-subview animate-fade-in">
            {/* Toolbar: Faculty Filter Pills, In-Discipline Search, View Mode Toggle */}
            <div
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--r-xl)',
                padding: '16px 20px',
                marginBottom: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '14px',
                boxShadow: 'var(--sh-card)',
              }}
            >
              {/* Left: Faculty Filter Chips */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginRight: '4px' }}>
                  Faculty:
                </span>
                {availableFaculties.map((fac) => {
                  const isSelected = selectedFaculty === fac;
                  return (
                    <button
                      key={fac}
                      onClick={() => setSelectedFaculty(fac)}
                      style={{
                        cursor: 'pointer',
                        padding: '5px 13px',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        borderRadius: 'var(--r-pill)',
                        border: isSelected ? `1px solid ${currentDisciplineDef.accentColor}` : '1px solid var(--border)',
                        background: isSelected ? currentDisciplineDef.accentColor : 'var(--bg-card-subtle)',
                        color: isSelected ? '#ffffff' : 'var(--text-muted)',
                        boxShadow: isSelected ? `0 2px 8px ${currentDisciplineDef.accentDim}` : 'none',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {fac === 'All' ? 'All Educators' : fac}
                    </button>
                  );
                })}
              </div>

              {/* Right: Search & View Mode Switcher */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ position: 'relative', width: '220px' }}>
                  <Search
                    width={14}
                    height={14}
                    style={{
                      position: 'absolute',
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                      pointerEvents: 'none',
                    }}
                  />
                  <input
                    type="search"
                    placeholder={`Filter ${currentDisciplineDef.shortTitle}...`}
                    value={subSearch}
                    onChange={(e) => setSubSearch(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '7px 28px 7px 32px',
                      borderRadius: 'var(--r-pill)',
                      background: 'var(--bg-card-subtle)',
                      border: '1px solid var(--border)',
                      fontSize: '12px',
                      color: 'var(--text)',
                      outline: 'none',
                    }}
                  />
                  {subSearch && (
                    <button
                      onClick={() => setSubSearch('')}
                      style={{
                        position: 'absolute',
                        right: '8px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                      }}
                    >
                      <X width={12} height={12} />
                    </button>
                  )}
                </div>

                {/* View Mode Toggle */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    background: 'var(--bg-card-subtle)',
                    borderRadius: 'var(--r-md)',
                    border: '1px solid var(--border)',
                    padding: '2px',
                  }}
                >
                  <button
                    onClick={() => setViewMode('grid')}
                    title="Grid View"
                    style={{
                      background: viewMode === 'grid' ? 'var(--bg-card)' : 'none',
                      border: 'none',
                      borderRadius: 'var(--r-sm)',
                      padding: '5px 8px',
                      color: viewMode === 'grid' ? 'var(--text)' : 'var(--text-muted)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      boxShadow: viewMode === 'grid' ? 'var(--sh-card)' : 'none',
                    }}
                  >
                    <LayoutGrid width={15} height={15} />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    title="List View"
                    style={{
                      background: viewMode === 'list' ? 'var(--bg-card)' : 'none',
                      border: 'none',
                      borderRadius: 'var(--r-sm)',
                      padding: '5px 8px',
                      color: viewMode === 'list' ? 'var(--text)' : 'var(--text-muted)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      boxShadow: viewMode === 'list' ? 'var(--sh-card)' : 'none',
                    }}
                  >
                    <List width={15} height={15} />
                  </button>
                </div>
              </div>
            </div>

            {/* Courses Display */}
            {filteredSubCourses.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '60px 24px',
                  background: 'var(--bg-card)',
                  borderRadius: 'var(--r-xl)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-muted)',
                }}
              >
                <p style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>No batches found in this category.</p>
                <p style={{ margin: '6px 0 16px', fontSize: '13px' }}>
                  Try resetting your faculty or search filters.
                </p>
                <button
                  onClick={() => {
                    setSelectedFaculty('All');
                    setSubSearch('');
                  }}
                  style={{
                    padding: '8px 18px',
                    borderRadius: 'var(--r-pill)',
                    background: 'var(--accent)',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Reset Filters
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              /* GRID VIEW */
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                  gap: '20px',
                }}
              >
                {filteredSubCourses.map((course) => (
                  <CourseCardItem
                    key={course.id}
                    course={course}
                    onSelectCourse={onSelectCourse}
                    theme={theme}
                    disciplineColor={currentDisciplineDef.accentColor}
                  />
                ))}
              </div>
            ) : (
              /* COMPACT LIST VIEW */
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                {filteredSubCourses.map((course) => (
                  <CourseListItem
                    key={course.id}
                    course={course}
                    onSelectCourse={onSelectCourse}
                    theme={theme}
                    disciplineColor={currentDisciplineDef.accentColor}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* =====================================================================
   SUB-COMPONENT 1: COURSE CARD ITEM (Grid View with Elevated Metadata)
   ===================================================================== */
interface CourseCardItemProps {
  course: Course;
  onSelectCourse: (course: Course) => void;
  theme: 'light' | 'dark';
  disciplineColor?: string;
  isCombinedHighlight?: boolean;
}

const CourseCardItem: React.FC<CourseCardItemProps> = ({
  course,
  onSelectCourse,
  theme,
  disciplineColor,
  isCombinedHighlight = false,
}) => {
  const stats = countCourseStats(course);

  return (
    <div
      onClick={() => onSelectCourse(course)}
      className="course-card-enhanced"
      style={{
        background: 'var(--bg-card)',
        border: isCombinedHighlight
          ? '1px solid rgba(139, 92, 246, 0.35)'
          : '1px solid var(--border)',
        borderRadius: 'var(--r-xl)',
        overflow: 'hidden',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: 'var(--sh-card)',
        transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        position: 'relative',
      }}
    >
      {/* Course Banner Header */}
      {course.thumb && /\.(jpe?g|png|webp)(\?|$)/i.test(course.thumb) ? (
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '16 / 9',
            overflow: 'hidden',
            borderBottom: '1px solid var(--border)',
            background: '#121110',
          }}
        >
          <img
            src={course.thumb}
            alt={course.name}
            loading="lazy"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: '10px',
              right: '10px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {isCombinedHighlight && (
              <div
                style={{
                  padding: '3px 8px',
                  borderRadius: 'var(--r-pill)',
                  background: 'rgba(15, 23, 42, 0.75)',
                  backdropFilter: 'blur(6px)',
                  color: '#ffffff',
                  fontSize: '10px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Sparkles width={10} height={10} style={{ color: '#f59e0b' }} />
                <span>All-In-One</span>
              </div>
            )}
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: '#ffffff',
                background: 'rgba(18, 17, 16, 0.78)',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                padding: '3px 9px',
                borderRadius: 'var(--r-pill)',
                backdropFilter: 'blur(6px)',
              }}
            >
              {stats.videos} Lectures
            </span>
          </div>
        </div>
      ) : (
        <div
          style={{
            width: '100%',
            padding: '18px 20px 14px',
            background: 'linear-gradient(135deg, rgba(204, 120, 92, 0.14) 0%, rgba(204, 120, 92, 0.03) 100%)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: 'var(--r-md)',
              background: 'rgba(204, 120, 92, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent)',
              flexShrink: 0,
            }}
          >
            <BookOpen width={18} height={18} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Top-Right Tag */}
            {isCombinedHighlight && (
              <div
                style={{
                  padding: '3px 8px',
                  borderRadius: 'var(--r-pill)',
                  background: 'rgba(15, 23, 42, 0.75)',
                  backdropFilter: 'blur(6px)',
                  color: '#ffffff',
                  fontSize: '10px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Sparkles width={10} height={10} style={{ color: '#f59e0b' }} />
                <span>All-In-One</span>
              </div>
            )}

            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--accent)',
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                padding: '3px 8px',
                borderRadius: 'var(--r-pill)',
              }}
            >
              {stats.videos} Lectures
            </span>
          </div>
        </div>
      )}

      {/* Course Body */}
      <div
        style={{
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          justifyContent: 'space-between',
        }}
      >
        <div>
          {/* Course Name */}
          <h3
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '15.5px',
              fontWeight: 700,
              color: 'var(--text)',
              margin: '0 0 6px',
              lineHeight: 1.35,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {course.name}
          </h3>

          {/* Faculty / Instructor Line */}
          {course.teacher && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--text-muted)',
                marginBottom: '14px',
              }}
            >
              <User width={13} height={13} style={{ color: disciplineColor || 'var(--accent)' }} />
              <span>{course.teacher}</span>
            </div>
          )}
        </div>

        <div>
          {/* Open Course Action Hint */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '12px',
              fontWeight: 700,
              color: disciplineColor || 'var(--accent)',
              paddingTop: '4px',
            }}
          >
            <span>Open Syllabus</span>
            <ArrowRight width={14} height={14} />
          </div>
        </div>
      </div>
    </div>
  );
};

/* =====================================================================
   SUB-COMPONENT 2: COURSE LIST ITEM (Dense View for High Legibility)
   ===================================================================== */
interface CourseListItemProps {
  course: Course;
  onSelectCourse: (course: Course) => void;
  theme: 'light' | 'dark';
  disciplineColor?: string;
}

const CourseListItem: React.FC<CourseListItemProps> = ({
  course,
  onSelectCourse,
  theme,
  disciplineColor,
}) => {
  const stats = countCourseStats(course);

  return (
    <div
      onClick={() => onSelectCourse(course)}
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-lg)',
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        cursor: 'pointer',
        gap: '16px',
        boxShadow: 'var(--sh-card)',
        transition: 'all 0.2s ease',
      }}
      className="course-list-item-hover"
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
        {course.thumb && /\.(jpe?g|png|webp)(\?|$)/i.test(course.thumb) ? (
          <img
            src={course.thumb}
            alt={course.name}
            loading="lazy"
            style={{
              width: '72px',
              height: '42px',
              borderRadius: 'var(--r-md)',
              objectFit: 'cover',
              flexShrink: 0,
              border: '1px solid var(--border)',
              background: '#121110',
            }}
          />
        ) : (
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--r-md)',
              background: 'rgba(204, 120, 92, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent)',
              flexShrink: 0,
            }}
          >
            <BookOpen width={18} height={18} />
          </div>
        )}

        <div style={{ minWidth: 0 }}>
          <h4
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '14.5px',
              fontWeight: 700,
              color: 'var(--text)',
              margin: '0 0 2px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {course.name}
          </h4>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-muted)' }}>
            {course.teacher && <span>{course.teacher}</span>}
            {course.subname && <span>• {course.subname}</span>}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexShrink: 0 }}>
        <button
          style={{
            background: 'none',
            border: 'none',
            color: disciplineColor || 'var(--accent)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            fontWeight: 700,
            fontSize: '12.5px',
            cursor: 'pointer',
          }}
        >
          <span>Open</span>
          <ArrowRight width={14} height={14} />
        </button>
      </div>
    </div>
  );
};
