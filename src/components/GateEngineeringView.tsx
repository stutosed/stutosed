'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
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

export type GateViewStep = 'branches' | 'institutes' | 'subjects' | 'playlist' | 'lectures';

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
  const router = useRouter();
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
        if (savedStep === 'lectures') {
          setCurrentStep('playlist');
          sessionStorage.setItem('stutosed_gate_step', 'playlist');
        } else if (savedStep && ['branches', 'institutes', 'subjects', 'playlist'].includes(savedStep)) {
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

  // Extract active subject tab lectures (supports all 8 Made Easy subjects!)
  const subjectTabs = useMemo(() => {
    return (course?.tabs || []).filter((t) => Array.isArray(t.items) && t.items.length > 0);
  }, [course]);

  const activeTab = useMemo(() => {
    if (!subjectTabs.length) return null;
    if (selectedSubject) {
      const found = subjectTabs.find(
        (t) =>
          t.label.toLowerCase() === selectedSubject.toLowerCase() ||
          t.id.toLowerCase() === selectedSubject.toLowerCase()
      );
      if (found) return found;
    }
    return subjectTabs[0];
  }, [subjectTabs, selectedSubject]);

  const allLectures: LectureItem[] = useMemo(() => {
    return activeTab?.items || [];
  }, [activeTab]);

  const totalGateLectures = useMemo(() => {
    return subjectTabs.reduce((acc, t) => acc + t.items.length, 0);
  }, [subjectTabs]);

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

  const handleOpenSubjectTab = (tabLabel: string) => {
    setSelectedSubject(tabLabel);
    setActiveLectureIndex(0);
    setLectureSearch('');
    setGateStep('playlist');
    const slug = tabLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    onStepChange?.('playlist', 'ECE', 'Made Easy', tabLabel, `/ece/madeeasy/${slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectLectureFromList = (idx: number) => {
    const cid = course?.id || 'gate-ece-made-easy-signal-system';
    const folderId = activeTab?.id || '';
    const params = new URLSearchParams({
      course: cid,
      ...(folderId ? { folder: folderId } : {}),
      index: String(idx),
    });
    router.push(`/watch?${params.toString()}`);
  };

  // Redirect legacy 'lectures' step straight to the unified /watch player
  useEffect(() => {
    if (currentStep !== 'lectures') return;
    const cid = course?.id || 'gate-ece-made-easy-signal-system';
    const folderId = activeTab?.id || '';
    const params = new URLSearchParams({
      course: cid,
      ...(folderId ? { folder: folderId } : {}),
      index: String(activeLectureIndex),
    });
    router.replace(`/watch?${params.toString()}`);
  }, [currentStep, course?.id, activeTab?.id, activeLectureIndex, router]);

  if (currentStep === 'lectures') {
    return (
      <div className="watch-page-container">
        <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-muted)' }}>
            <div className="player-spinner" style={{ width: '28px', height: '28px' }} />
            <span>Opening unified lecture player…</span>
          </div>
        </div>
      </div>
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
                    {currentStep === 'playlist' && (activeTab?.label || 'Lectures')}
                  </h1>
                </div>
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
              const allItems = (course?.tabs || []).flatMap((t) =>
                (t.items || []).map((item, origIdx) => ({ item, tabId: t.id, tabLabel: t.label, origIdx }))
              );
              const matchingLectures = allItems.filter(({ item }) =>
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
                      {matchingLectures.map(({ item, tabId, tabLabel, origIdx }, idx) => (
                        <div
                          key={item.id || `${tabId}-${origIdx}-${idx}`}
                          onClick={() => {
                            const cid = course?.id || 'gate-ece-made-easy-signal-system';
                            const params = new URLSearchParams({
                              course: cid,
                              ...(tabId ? { folder: tabId } : {}),
                              index: String(origIdx),
                            });
                            router.push(`/watch?${params.toString()}`);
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
                              Made Easy • {tabLabel || item.subject || 'ECE'}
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
                  padding: 0,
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
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '16 / 9',
                    background: '#141210',
                    borderBottom: '1px solid var(--border)',
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src="/thumbnails/gate/ece.jpg"
                    alt="ECE (Electronics & Communication)"
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: 'var(--r-pill)',
                      background: 'rgba(18, 17, 16, 0.78)',
                      border: '1px solid rgba(255, 255, 255, 0.18)',
                      color: '#f5f1e8',
                      backdropFilter: 'blur(6px)',
                    }}
                  >
                    Active Track
                  </span>
                </div>

                <div style={{ padding: '18px 20px 20px' }}>
                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '19px',
                      fontWeight: 700,
                      color: 'var(--text)',
                      margin: '0 0 12px',
                    }}
                  >
                    ECE (Electronics & Communication)
                  </h3>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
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
                      {subjectTabs.length} Subjects · {totalGateLectures} Lectures
                    </span>
                  </div>

                  <div
                    style={{
                      paddingTop: '12px',
                      borderTop: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600, color: 'var(--text-muted)' }}>
                      <Video width={12} height={12} style={{ color: 'var(--accent)' }} />
                      <span>{totalGateLectures} Video Lectures</span>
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
            </div>
            )}
          </div>
        )}

        {/* =========================================================
            STEP 2: INSTITUTE SELECTION (MADE EASY FOLDER APPEARS)
            ========================================================= */}
        {currentStep === 'institutes' && (
          <div className="gate-institutes-step animate-fade-in">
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
                  padding: 0,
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
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '16 / 9',
                    background: '#141210',
                    borderBottom: '1px solid var(--border)',
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src="/thumbnails/gate/made-easy.jpg"
                    alt="Made Easy"
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: 'var(--r-pill)',
                      background: 'rgba(18, 17, 16, 0.78)',
                      border: '1px solid rgba(255, 255, 255, 0.18)',
                      color: '#f5f1e8',
                      backdropFilter: 'blur(6px)',
                    }}
                  >
                    {subjectTabs.length} Subjects
                  </span>
                </div>

                <div style={{ padding: '18px 20px 20px' }}>
                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '19px',
                      fontWeight: 700,
                      color: 'var(--text)',
                      margin: '0 0 14px',
                    }}
                  >
                    Made Easy
                  </h3>

                  <div
                    style={{
                      paddingTop: '12px',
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
                        color: 'var(--accent)',
                        fontWeight: 700,
                      }}
                    >
                      <span>Open Made Easy</span>
                      <ArrowRight width={14} height={14} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            STEP 3: SUBJECT SELECTION (ALL 8 MADE EASY SUBJECTS)
            ========================================================= */}
        {currentStep === 'subjects' && (
          <div className="gate-subjects-step animate-fade-in">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                gap: '20px',
              }}
            >
              {subjectTabs.map((tab) => {
                const subjectThumbMap: Record<string, string> = {
                  tab_signals_and_systems: '/thumbnails/gate/subjects/signals-and-systems.jpg',
                  tab_network_theory: '/thumbnails/gate/subjects/network-theory.jpg',
                  tab_control_system: '/thumbnails/gate/subjects/control-system.jpg',
                  tab_edc: '/thumbnails/gate/subjects/edc.jpg',
                  tab_analog_electronics: '/thumbnails/gate/subjects/analog-electronics.jpg',
                  tab_digital_electronics: '/thumbnails/gate/subjects/digital-electronics.jpg',
                  tab_microprocessor: '/thumbnails/gate/subjects/microprocessor.jpg',
                  tab_emt: '/thumbnails/gate/subjects/emt.jpg',
                  tab_measurement: '/thumbnails/gate/subjects/measurement.jpg',
                  tab_engineering_maths: '/thumbnails/gate/subjects/engineering-maths.jpg',
                  tab_mathematics: '/thumbnails/gate/subjects/mathematics.jpg',
                  tab_coa: '/thumbnails/gate/subjects/coa.jpg',
                  tab_ict: '/thumbnails/gate/subjects/ict.jpg',
                  tab_ethics: '/thumbnails/gate/subjects/ethics.jpg',
                  tab_engineering_drawing: '/thumbnails/gate/subjects/engineering-drawing.jpg',
                  tab_energy_environment: '/thumbnails/gate/subjects/energy-environment.jpg',
                  tab_project_management: '/thumbnails/gate/subjects/project-management.jpg',
                  tab_standard_quantity: '/thumbnails/gate/subjects/standard-quantity.jpg',
                  tab_material_science: '/thumbnails/gate/subjects/material-science.jpg',
                  tab_material_science_core: '/thumbnails/gate/subjects/material-science-core.jpg',
                };
                const subjThumb = subjectThumbMap[tab.id] || '/thumbnails/gate/made-easy.jpg';
                return (
                <div
                  key={tab.id}
                  onClick={() => handleOpenSubjectTab(tab.label)}
                  className="subject-discipline-card"
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-xl)',
                    padding: 0,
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
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      aspectRatio: '16 / 9',
                      background: '#141210',
                      borderBottom: '1px solid var(--border)',
                      overflow: 'hidden',
                    }}
                  >
                    <img
                      src={subjThumb}
                      alt={tab.label}
                      loading="lazy"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        top: '12px',
                        right: '12px',
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '4px 10px',
                        borderRadius: 'var(--r-pill)',
                        background: 'rgba(18, 17, 16, 0.78)',
                        border: '1px solid rgba(255, 255, 255, 0.18)',
                        color: '#f5f1e8',
                        backdropFilter: 'blur(6px)',
                      }}
                    >
                      {tab.items.length} {tab.items.length === 1 ? 'Lecture' : 'Lectures'}
                    </span>
                  </div>

                  <div style={{ padding: '16px 18px 18px' }}>
                    <h3
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '17.5px',
                        fontWeight: 700,
                        color: 'var(--text)',
                        margin: '0 0 12px',
                        lineHeight: 1.3,
                      }}
                    >
                      {tab.label}
                    </h3>

                    <div
                      style={{
                        paddingTop: '12px',
                        borderTop: '1px solid var(--border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: '12px',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600, color: 'var(--text-muted)' }}>
                        <Video width={12} height={12} style={{ color: 'var(--accent)' }} />
                        <span>{tab.items.length} Videos</span>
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
                        <span>Open Playlist</span>
                        <ArrowRight width={14} height={14} />
                      </div>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        )}

        {/* =========================================================
            STEP 4: SUBJECT LECTURE LIST WITH 16:9 VIDEO THUMBNAILS
            ========================================================= */}
        {currentStep === 'playlist' && (
          <div className="gate-playlist-step animate-fade-in">
            {/* Search & Grid/List Toolbar */}
            <div
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--r-xl)',
                padding: '14px 18px',
                marginBottom: '22px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                boxShadow: 'var(--sh-card)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setGateStep('subjects');
                  setSelectedSubject(null);
                  setLectureSearch('');
                  onStepChange?.('subjects', 'ECE', 'Made Easy', null, '/ece/madeeasy');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent)',
                  fontWeight: 700,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: 0,
                }}
              >
                <ArrowLeft width={15} height={15} />
                <span>Back to Made Easy Subjects</span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', width: '240px' }}>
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
                    placeholder="Search lectures..."
                    value={lectureSearch}
                    onChange={(e) => setLectureSearch(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '7px 28px 7px 32px',
                      borderRadius: 'var(--r-pill)',
                      background: 'var(--bg-card-subtle)',
                      border: '1px solid var(--border)',
                      fontSize: '12.5px',
                      color: 'var(--text)',
                      outline: 'none',
                    }}
                  />
                  {lectureSearch && (
                    <button
                      type="button"
                      onClick={() => setLectureSearch('')}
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
                    type="button"
                    onClick={() => handleViewModeChange('grid')}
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
                    }}
                  >
                    <LayoutGrid width={15} height={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleViewModeChange('list')}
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
                    }}
                  >
                    <List width={15} height={15} />
                  </button>
                </div>
              </div>
            </div>

            {filteredLectures.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '56px 24px',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-xl)',
                  color: 'var(--text-muted)',
                }}
              >
                No lectures match &ldquo;{lectureSearch}&rdquo;.
              </div>
            ) : viewMode === 'grid' ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                  gap: '18px',
                }}
              >
                {filteredLectures.map((lec) => {
                  const origIdx = allLectures.indexOf(lec);
                  const isWatched = watchedUrls.has(lec.url || '');
                  const thumbUrl = lec.thumb || '';
                  return (
                    <div
                      key={lec.id || origIdx}
                      onClick={() => handleSelectLectureFromList(origIdx >= 0 ? origIdx : 0)}
                      className="subject-discipline-card"
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--r-lg)',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        boxShadow: 'var(--sh-card)',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <div
                        style={{
                          position: 'relative',
                          width: '100%',
                          aspectRatio: '16 / 9',
                          background: '#141210',
                          overflow: 'hidden',
                        }}
                      >
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={lec.label}
                            loading="lazy"
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                        ) : (
                          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Play width={26} height={26} style={{ color: 'var(--accent)' }} />
                          </div>
                        )}
                        <span
                          style={{
                            position: 'absolute',
                            top: '8px',
                            left: '8px',
                            fontSize: '10.5px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 'var(--r-pill)',
                            background: 'rgba(18, 17, 16, 0.8)',
                            color: '#ffffff',
                          }}
                        >
                          #{origIdx + 1}
                        </span>
                        {isWatched && (
                          <span
                            style={{
                              position: 'absolute',
                              bottom: '8px',
                              right: '8px',
                              fontSize: '10px',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: 'var(--r-pill)',
                              background: 'rgba(16, 185, 129, 0.9)',
                              color: '#ffffff',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <CheckCircle2 width={11} height={11} />
                            Watched
                          </span>
                        )}
                      </div>
                      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div
                          style={{
                            fontSize: '13.5px',
                            fontWeight: 700,
                            color: 'var(--text)',
                            lineHeight: 1.35,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {lec.label}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <Play width={11} height={11} style={{ color: 'var(--accent)' }} />
                          <span>{activeTab?.label}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {filteredLectures.map((lec) => {
                  const origIdx = allLectures.indexOf(lec);
                  const isWatched = watchedUrls.has(lec.url || '');
                  const thumbUrl = lec.thumb || '';
                  return (
                    <div
                      key={lec.id || origIdx}
                      onClick={() => handleSelectLectureFromList(origIdx >= 0 ? origIdx : 0)}
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--r-lg)',
                        padding: '10px 14px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '14px',
                        boxShadow: 'var(--sh-card)',
                      }}
                    >
                      <div
                        style={{
                          width: '120px',
                          aspectRatio: '16 / 9',
                          borderRadius: 'var(--r-md)',
                          overflow: 'hidden',
                          background: '#141210',
                          flexShrink: 0,
                          position: 'relative',
                        }}
                      >
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={lec.label}
                            loading="lazy"
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                        ) : (
                          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Play width={20} height={20} style={{ color: 'var(--accent)' }} />
                          </div>
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {origIdx + 1}. {lec.label}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {activeTab?.label}{isWatched ? ' · Watched' : ''}
                        </div>
                      </div>
                      <Play width={16} height={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
