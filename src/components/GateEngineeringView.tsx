'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import { Course, LectureItem } from '@/types';
import { INITIAL_COURSES, loadCourseDetails } from '@/lib/coursesData';
import { getSubjectThumbnail, getDynamicThumbnailUrl } from '@/lib/subjectThumbnails';
import { getLectureTopicDescription } from '@/lib/topicDescriptions';
import {
  isCourseBookmarked,
  toggleCourseBookmark,
  isVideoSaved,
  toggleSaveVideo,
} from '@/lib/libraryStorage';

const GateWatchWorkspace = dynamic(
  () => import('./GateWatchWorkspace').then((m) => m.GateWatchWorkspace),
  {
    ssr: false,
    loading: () => (
      <div className="watch-page-container">
        <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-muted)' }}>
            <div className="player-spinner" style={{ width: '28px', height: '28px' }} />
            <span>Loading GATE lecture workspace…</span>
          </div>
        </div>
      </div>
    ),
  }
);
import {
  Cpu,
  Layers,
  GraduationCap,
  Folder,
  ArrowRight,
  ArrowLeft,
  Video,
  FileText,
  Search,
  X,
  LayoutGrid,
  List,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Sparkles,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  FolderPlus,
  FolderHeart,
  Share2,
  ListVideo,
  Moon,
  Sun,
} from 'lucide-react';

export type GateViewStep = 'branches' | 'institutes' | 'subjects' | 'lectures';

export interface GateEngineeringViewProps {
  course: Course | null;
  onSelectCourse?: (course: Course) => void;
  onPlayVideo?: (playlist: LectureItem[], index: number) => void;
  theme?: 'light' | 'dark';
  watchedUrls?: Set<string>;
  step?: GateViewStep;
  branch?: string | null;
  institute?: string | null;
  subject?: string | null;
  onStepChange?: (
    step: GateViewStep,
    branch: string | null,
    institute: string | null,
    subject: string | null,
    urlPath: string
  ) => void;
  onMarkWatched?: (url: string, courseId?: string, label?: string) => void;
}

function formatLectureTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  }
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}



export const GateEngineeringView: React.FC<GateEngineeringViewProps> = ({
  course: initialCourse,
  onSelectCourse,
  onPlayVideo,
  theme = 'light',
  watchedUrls = new Set(),
  step: stepProp,
  branch: branchProp,
  institute: instituteProp,
  subject: subjectProp,
  onStepChange,
  onMarkWatched,
}) => {
  const [loadedCourse, setLoadedCourse] = useState<Course | null>(initialCourse);
  const [loadingDetails, setLoadingDetails] = useState<boolean>(false);

  useEffect(() => {
    if (initialCourse?.tabs && initialCourse.tabs.length > 0) {
      setLoadedCourse(initialCourse);
      return;
    }
    const targetId = initialCourse?.id || 'gate-ece-made-easy-signal-system';
    setLoadingDetails(true);
    let isCancelled = false;
    loadCourseDetails(targetId).then((detailed) => {
      if (!isCancelled && detailed) {
        setLoadedCourse(detailed);
      }
      if (!isCancelled) {
        setLoadingDetails(false);
      }
    });
    return () => {
      isCancelled = true;
    };
  }, [initialCourse]);

  const course = loadedCourse || initialCourse;

  // Navigation drill-down state:
  // Step 1: 'branches' (ECE)
  // Step 2: 'institutes' (Made Easy under ECE)
  // Step 3: 'subjects' (Signal and System under Made Easy)
  // Step 4: 'lectures' (All 36 lectures of Signal and System)
  const [currentStep, setCurrentStep] = useState<GateViewStep>(stepProp || 'branches');
  const [selectedBranch, setSelectedBranch] = useState<string | null>(branchProp ?? 'ECE');
  const [selectedInstitute, setSelectedInstitute] = useState<string | null>(instituteProp ?? 'Made Easy');
  const [selectedSubject, setSelectedSubject] = useState<string | null>(subjectProp ?? 'Signal and System');
  const [activeLectureIndex, setActiveLectureIndex] = useState<number>(0);

  const [lectureSearch, setLectureSearch] = useState<string>('');
  const [gateSearch, setGateSearch] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const gateSearchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (currentStep !== 'branches') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        gateSearchInputRef.current?.focus();
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        gateSearchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentStep]);

  // Sync with incoming step/branch/institute/subject prop
  useEffect(() => {
    if (stepProp && stepProp !== currentStep) {
      setCurrentStep(stepProp);
    }
  }, [stepProp, currentStep]);

  useEffect(() => {
    if (branchProp !== undefined) setSelectedBranch(branchProp);
  }, [branchProp]);

  useEffect(() => {
    if (instituteProp !== undefined) setSelectedInstitute(instituteProp);
  }, [instituteProp]);

  useEffect(() => {
    if (subjectProp !== undefined) setSelectedSubject(subjectProp);
  }, [subjectProp]);

  // Load and remember gate navigation step & view mode
  useEffect(() => {
    try {
      if (!stepProp) {
        const savedStep = sessionStorage.getItem('stutosed_gate_step') as GateViewStep | null;
        if (savedStep && ['branches', 'institutes', 'subjects', 'lectures'].includes(savedStep)) {
          setCurrentStep(savedStep);
        }
      }
      const savedMode = localStorage.getItem('stutosed_lecture_view_mode') as 'grid' | 'list' | null;
      if (savedMode === 'grid' || savedMode === 'list') {
        setViewMode(savedMode);
      }
    } catch {}
  }, [stepProp]);

  const setGateStep = (step: GateViewStep) => {
    setCurrentStep(step);
    try {
      sessionStorage.setItem('stutosed_gate_step', step);
    } catch {}
  };

  const handleViewModeChange = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    try {
      localStorage.setItem('stutosed_lecture_view_mode', mode);
    } catch {}
  };

  // Extract all 36 lectures from the course tabs
  const allLectures: LectureItem[] = useMemo(() => {
    if (course?.tabs && course.tabs.length > 0 && course.tabs[0].items?.length > 0) {
      return course.tabs[0].items;
    }
    return [];
  }, [course]);

  // Filter lectures based on search query
  const filteredLectures = useMemo(() => {
    const q = lectureSearch.toLowerCase().trim();
    if (!q) return allLectures;
    return allLectures.filter(
      (lec) =>
        (lec.label || '').toLowerCase().includes(q) ||
        (lec.subject || '').toLowerCase().includes(q)
    );
  }, [allLectures, lectureSearch]);

  const handleOpenEce = () => {
    setSelectedBranch('ECE');
    setGateStep('institutes');
    onStepChange?.('institutes', 'ECE', null, null, '/ece');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenMadeEasy = () => {
    setSelectedInstitute('Made Easy');
    setGateStep('subjects');
    onStepChange?.('subjects', 'ECE', 'Made Easy', null, '/ece/madeeasy');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSignalSystem = () => {
    setSelectedSubject('Signal and System');
    setActiveLectureIndex(0);
    setGateStep('lectures');
    onStepChange?.('lectures', 'ECE', 'Made Easy', 'Signal and System', '/ece/madeeasy/signal-system');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Dedicated 2-Column Watch Experience for Signal & System (matching screenshot & /watch format)
  if (currentStep === 'lectures') {
    if (loadingDetails || allLectures.length === 0) {
      return (
        <div className="watch-page-container">
          <header className="watch-top-nav">
            <div className="nav-left-cell">
              <button
                className="watch-nav-btn"
                onClick={() => {
                  setGateStep('subjects');
                  setSelectedSubject(null);
                  onStepChange?.('subjects', 'ECE', 'Made Easy', null, '/ece/madeeasy');
                }}
                title="Back to Made Easy Subjects"
              >
                <ArrowLeft width={18} height={18} />
                <span className="btn-label-desktop">Back</span>
              </button>
            </div>
            <div className="nav-center-cell">
              <span className="nav-course-brand">{course?.name || 'Signal and System — Made Easy'}</span>
            </div>
            <div className="nav-right-cell" />
          </header>
          <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-muted)' }}>
              <div className="player-spinner" style={{ width: '28px', height: '28px' }} />
              <span>Loading GATE lecture…</span>
            </div>
          </div>
        </div>
      );
    }

    return (
      <GateWatchWorkspace
        allLectures={allLectures}
        activeLectureIndex={activeLectureIndex}
        onSelectLecture={(idx) => setActiveLectureIndex(idx)}
        onBackToSubjects={() => {
          setGateStep('subjects');
          setSelectedSubject(null);
          onStepChange?.('subjects', 'ECE', 'Made Easy', null, '/ece/madeeasy');
        }}
        courseId={course?.id || 'gate-ece-made-easy-signal-system'}
        courseName={course?.name || 'Signal and System — Made Easy'}
        theme={theme}
        watchedUrls={watchedUrls}
        onMarkWatched={onMarkWatched}
      />
    );
  }

  return (
    <div className="gate-view-container animate-fade-in" style={{ padding: '28px 0 48px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 24px' }}>
        {/* =========================================================
            HEADER & BREADCRUMBS
            ========================================================= */}
        <div style={{ marginBottom: '28px' }}>
          {/* Breadcrumb Navigation Trail */}
          {currentStep !== 'branches' && (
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
            {currentStep === 'institutes' && (
              <>
                <button
                  onClick={() => {
                    setGateStep('branches');
                    setSelectedBranch(null);
                    onStepChange?.('branches', null, null, null, '/gate');
                  }}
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
                  <span>All GATE Branches</span>
                </button>
                <span style={{ color: 'var(--text-muted)' }}>/</span>
                <span style={{ color: 'var(--text)', fontWeight: 600 }}>ECE</span>
              </>
            )}

            {currentStep === 'subjects' && (
              <>
                <button
                  onClick={() => {
                    setGateStep('branches');
                    setSelectedBranch(null);
                    onStepChange?.('branches', null, null, null, '/gate');
                  }}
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
                  <span>GATE</span>
                </button>
                <span style={{ color: 'var(--text-muted)' }}>/</span>
                <button
                  onClick={() => {
                    setGateStep('institutes');
                    setSelectedInstitute(null);
                    onStepChange?.('institutes', 'ECE', null, null, '/ece');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--accent)',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  ECE Branches
                </button>
                <span style={{ color: 'var(--text-muted)' }}>/</span>
                <span style={{ color: 'var(--text)', fontWeight: 600 }}>Made Easy</span>
              </>
            )}
          </div>
          )}

          {/* Section Title & Inline Search */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: 'var(--r-lg)',
                  background: 'rgba(204, 120, 92, 0.14)',
                  color: 'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 4px 14px rgba(204, 120, 92, 0.2)',
                }}
              >
                <Cpu width={22} height={22} />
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
                    {currentStep === 'branches' && 'GATE Engineering Preparation'}
                    {currentStep === 'institutes' && 'ECE — Electronics & Communication'}
                    {currentStep === 'subjects' && 'Made Easy — GATE ECE'}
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
                    <span>1 Branch (ECE)</span>
                  </div>
                </div>

                {currentStep !== 'branches' && (
                <p
                  style={{
                    fontSize: '13.5px',
                    color: 'var(--text-muted)',
                    margin: '3px 0 0',
                    lineHeight: 1.45,
                  }}
                >
                  {currentStep === 'institutes' &&
                    'Select coaching provider to explore specialized modules for Electronics & Communication Engineering.'}
                  {currentStep === 'subjects' &&
                    'Curated subject playlists and full-length video courses from Made Easy faculty.'}
                </p>
                )}
              </div>
            </div>

            {currentStep === 'branches' && (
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
                  ref={gateSearchInputRef}
                  type="search"
                  value={gateSearch}
                  onChange={(e) => setGateSearch(e.target.value)}
                  placeholder="Search GATE courses, subjects, or topics..."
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
                {gateSearch ? (
                  <button
                    onClick={() => setGateSearch('')}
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
            STEP 1: BRANCH SELECTION (ECE FOLDER APPEARS)
            ========================================================= */}
        {currentStep === 'branches' && (
          <div className="gate-branches-step animate-fade-in">
            {gateSearch.trim() !== '' ? (() => {
              const q = gateSearch.trim().toLowerCase();
              const allItems = (course?.tabs || []).flatMap((t) => t.items || []);
              const matchingLectures = allItems
                .map((item, idx) => ({ item, idx }))
                .filter(({ item }) =>
                  `${item.label || ''} ${item.subject || ''} ${item.topic || ''}`.toLowerCase().includes(q)
                );
              const matchesBranch = 'ece electronics communication signals systems made easy'.includes(q);
              return (
                <div style={{ marginBottom: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'var(--text)' }}>
                      Search Results ({matchingLectures.length > 0 ? `${matchingLectures.length} Lectures` : matchesBranch ? '1 Branch' : '0 Results'})
                    </h2>
                    <button
                      onClick={() => setGateSearch('')}
                      style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Clear Search
                    </button>
                  </div>
                  {matchingLectures.length > 0 ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px' }}>
                      {matchingLectures.map(({ item, idx }) => (
                        <div
                          key={item.id || idx}
                          onClick={() => {
                            setSelectedBranch('ECE');
                            setSelectedInstitute('Made Easy');
                            setSelectedSubject('Signal and System');
                            setActiveLectureIndex(idx);
                            setGateStep('lectures');
                            onStepChange?.('lectures', 'ECE', 'Made Easy', 'Signal and System', '/ece/made-easy/signal-and-system');
                          }}
                          style={{
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r-lg)',
                            padding: '14px 16px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            boxShadow: 'var(--sh-card)',
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.label}
                            </div>
                            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                              Made Easy • Signals & Systems
                            </div>
                          </div>
                          <Play width={16} height={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                        </div>
                      ))}
                    </div>
                  ) : matchesBranch ? (
                    <div
                      onClick={handleOpenEce}
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--r-xl)',
                        padding: '20px',
                        cursor: 'pointer',
                        maxWidth: '400px',
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '16px', color: 'var(--text)' }}>ECE (Electronics & Communication)</div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px' }}>Made Easy • 36 Lectures</div>
                    </div>
                  ) : (
                    <div style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--r-xl)' }}>
                      No matching GATE courses or lectures found for &ldquo;{gateSearch}&rdquo;.
                    </div>
                  )}
                </div>
              );
            })() : (

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: '20px',
              }}
            >
              {/* ECE FOLDER CARD */}
              <div
                onClick={handleOpenEce}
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
                        background: 'rgba(204, 120, 92, 0.14)',
                        color: 'var(--accent)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Cpu width={24} height={24} />
                    </div>

                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '4px 10px',
                        borderRadius: 'var(--r-pill)',
                        background: 'rgba(204, 120, 92, 0.14)',
                        color: 'var(--accent)',
                      }}
                    >
                      Active Track
                    </span>
                  </div>

                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '19px',
                      fontWeight: 700,
                      color: 'var(--text)',
                      margin: '0 0 6px',
                    }}
                  >
                    ECE (Electronics & Communication)
                  </h3>

                  <p
                    style={{
                      fontSize: '13px',
                      color: 'var(--text-muted)',
                      margin: '0 0 16px',
                      lineHeight: 1.45,
                    }}
                  >
                    Signals & Systems, Network Theory, Electronic Devices, Analog & Digital Circuits, Communication Systems, and Control Systems.
                  </p>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '18px' }}>
                    <span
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
                      Made Easy Faculty
                    </span>
                    <span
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
                      36 Lectures
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    paddingTop: '14px',
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600, color: 'var(--text-muted)' }}>
                    <Video width={12} height={12} style={{ color: 'var(--accent)' }} />
                    <span>36 Video Lectures</span>
                  </span>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      color: 'var(--accent)',
                      fontWeight: 700,
                    }}
                  >
                    <span>Open ECE Folder</span>
                    <ArrowRight width={14} height={14} />
                  </div>
                </div>
              </div>
            </div>
            )}
          </div>
        )}

        {/* =========================================================
            STEP 2: INSTITUTE SELECTION (MADE EASY FOLDER APPEARS)
            ========================================================= */}
        {currentStep === 'institutes' && (
          <div className="gate-institutes-step animate-fade-in">
            <div style={{ marginBottom: '18px' }}>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '20px',
                  fontWeight: 700,
                  color: 'var(--text)',
                  margin: 0,
                }}
              >
                ECE Coaching Tracks
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '4px 0 0' }}>
                Select coaching provider folder to view organized subject modules.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: '20px',
              }}
            >
              {/* MADE EASY FOLDER CARD */}
              <div
                onClick={handleOpenMadeEasy}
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
                        background: 'rgba(99, 102, 241, 0.12)',
                        color: '#6366f1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <GraduationCap width={24} height={24} />
                    </div>

                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '4px 10px',
                        borderRadius: 'var(--r-pill)',
                        background: 'rgba(99, 102, 241, 0.12)',
                        color: '#6366f1',
                      }}
                    >
                      Made Easy GATE
                    </span>
                  </div>

                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '19px',
                      fontWeight: 700,
                      color: 'var(--text)',
                      margin: '0 0 6px',
                    }}
                  >
                    Made Easy
                  </h3>

                  <p
                    style={{
                      fontSize: '13px',
                      color: 'var(--text-muted)',
                      margin: '0 0 16px',
                      lineHeight: 1.45,
                    }}
                  >
                    Premier GATE preparation modules curated and delivered by renowned Made Easy faculty.
                  </p>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '18px' }}>
                    <span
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
                      Signal & System (36 Lectures)
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    paddingTop: '14px',
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600, color: 'var(--text-muted)' }}>
                    <Video width={12} height={12} style={{ color: '#6366f1' }} />
                    <span>36 Video Lectures</span>
                  </span>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      color: '#6366f1',
                      fontWeight: 700,
                    }}
                  >
                    <span>Open Made Easy Folder</span>
                    <ArrowRight width={14} height={14} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            STEP 3: SUBJECT SELECTION (SIGNAL AND SYSTEM FOLDER APPEARS)
            ========================================================= */}
        {currentStep === 'subjects' && (
          <div className="gate-subjects-step animate-fade-in">
            <div style={{ marginBottom: '18px' }}>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '20px',
                  fontWeight: 700,
                  color: 'var(--text)',
                  margin: 0,
                }}
              >
                Made Easy Subjects
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '4px 0 0' }}>
                Select a subject folder below to open the lecture playlist and video player.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: '20px',
              }}
            >
              {/* SIGNAL AND SYSTEM FOLDER CARD */}
              <div
                onClick={handleOpenSignalSystem}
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
                        background: 'rgba(255, 107, 74, 0.12)',
                        color: 'var(--accent)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Folder width={24} height={24} />
                    </div>

                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '4px 10px',
                        borderRadius: 'var(--r-pill)',
                        background: 'rgba(255, 107, 74, 0.12)',
                        color: 'var(--accent)',
                      }}
                    >
                      36 Lectures
                    </span>
                  </div>

                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '19px',
                      fontWeight: 700,
                      color: 'var(--text)',
                      margin: '0 0 6px',
                    }}
                  >
                    Signal and System
                  </h3>

                  <p
                    style={{
                      fontSize: '13px',
                      color: 'var(--text-muted)',
                      margin: '0 0 16px',
                      lineHeight: 1.45,
                    }}
                  >
                    Complete Signals and Systems curriculum covering CT/DT Signals, Operations, Fourier Series, Laplace Transform, Z-Transform, Sampling, and Digital Filters.
                  </p>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '18px' }}>
                    <span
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
                      Made Easy Faculty
                    </span>
                    <span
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
                      HLS High-Speed Stream
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    paddingTop: '14px',
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600, color: 'var(--text-muted)' }}>
                    <Video width={12} height={12} style={{ color: 'var(--accent)' }} />
                    <span>36 Video Lectures</span>
                  </span>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      color: 'var(--accent)',
                      fontWeight: 700,
                    }}
                  >
                    <span>Open Lectures Playlist</span>
                    <ArrowRight width={14} height={14} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
