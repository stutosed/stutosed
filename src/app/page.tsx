'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { flushSync } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Sidebar, AppView } from '@/components/Sidebar';
import { MobileHeader } from '@/components/MobileHeader';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { CourseGrid } from '@/components/CourseGrid';
import { GovernmentExamsView, GovtDisciplineId, GOVT_DISCIPLINES } from '@/components/GovernmentExamsView';
import { GateEngineeringView, GateViewStep } from '@/components/GateEngineeringView';
import { CourseModal } from '@/components/CourseModal';
import { AuthModal } from '@/components/AuthModal';
import { PdfViewerModal } from '@/components/PdfViewerModal';
import { getAvatarGradient, getInitials } from '@/components/ProfileMenu';
import { PrivacyTermsModal } from '@/components/PrivacyTermsModal';
import { LibraryView } from '@/components/LibraryView';
import { COURSE_CATEGORIES, getCategoryById } from '@/config/categories';
import { INITIAL_COURSES, getTotalStats, getCourseById, getCoursesByCategory, loadCourseDetails } from '@/lib/coursesData';
import { getSubjectThumbnail, getDynamicThumbnailUrl } from '@/lib/subjectThumbnails';
import { Course, LectureItem, UserProfile } from '@/types';
import { getWorkerProxyUrl, resolveDirectMediaUrl } from '@/lib/proxyConfig';
import {
  pullCloudUserData,
  syncLectureWatched,
  setActiveSyncUser,
  purgeLegacyLocalSyncCache,
  getWatchedLecturesMap,
  getLastPlayedMemory,
  getCanonicalLectureKey,
} from '@/lib/progressSync';
import { authClient } from '@/lib/auth-client';
import { getBookmarkedCourseIds, getSavedVideosGroupedByBatch } from '@/lib/libraryStorage';
import {
  BookOpen,
  BookmarkCheck,
  Send,
  Sparkles,
  LogIn,
  Play,
  CheckCircle2,
  HelpCircle,
  MessageSquare,
  User,
  ShieldCheck,
  Flame,
  ArrowRight,
  ExternalLink,
  GraduationCap,
  Landmark,
  Edit3,
  Compass,
  Calendar,
  Layers,
  FileText,
  Lock,
  Scale,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  Megaphone,
  Atom,
  Cpu,
  ChevronDown,
  Clock,
  Target,
  Bookmark,
} from 'lucide-react';

// Animated Counter Sub-Component for Hero Stats
const StatCounter: React.FC<{ value: number; label: string; suffix?: string }> = ({
  value,
  label,
  suffix = '+',
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const ref = useRef<HTMLDivElement | null>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) {
          setStarted(true);
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [started]);

  useEffect(() => {
    if (!started) return;
    let startTimestamp: number | null = null;
    const duration = 1400;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.floor(ease * value));
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }, [started, value]);

  return (
    <div className="hero-stat" ref={ref}>
      <div className="stat-num">
        {displayValue.toLocaleString()}
        {suffix}
      </div>
      <div className="stat-label">{label}</div>
    </div>
  );
};

// Resilient Thumbnail for Last Played / Resume Section with Dark Fallback
const ResumeThumbnail: React.FC<{
  thumb?: string;
  courseName?: string;
  lectureTitle?: string;
  theme?: 'light' | 'dark';
}> = () => {
  return (
    <div
      style={{
        width: '84px',
        height: '56px',
        borderRadius: 'var(--r-md)',
        background: 'linear-gradient(135deg, rgba(204,120,92,0.18), rgba(204,120,92,0.06))',
        border: '1px solid rgba(204,120,92,0.25)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--accent)',
        flexShrink: 0,
      }}
    >
      <Play width={20} height={20} fill="currentColor" />
    </div>
  );
};

export default function HomePage() {
  const router = useRouter();
  useEffect(() => {
    router.prefetch('/watch');
  }, [router]);
  const [activeView, setActiveView] = useState<AppView>('home');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const [selectedGovtDiscipline, setSelectedGovtDiscipline] = useState<GovtDisciplineId | null>(null);

  // GATE Engineering hierarchical navigation state
  const [gateStep, setGateStep] = useState<GateViewStep>('branches');
  const [gateBranch, setGateBranch] = useState<string | null>('ECE');
  const [gateInstitute, setGateInstitute] = useState<string | null>('Made Easy');
  const [gateSubject, setGateSubject] = useState<string | null>('Signal and System');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const syncGateNavigation = (
    step: GateViewStep,
    branch: string | null = null,
    institute: string | null = null,
    subject: string | null = null,
    urlPath?: string
  ) => {
    setGateStep(step);
    if (branch !== undefined) setGateBranch(branch);
    if (institute !== undefined) setGateInstitute(institute);
    if (subject !== undefined) setGateSubject(subject);
    setActiveView('cat-gate');
    setSelectedCourse(null);
    setOpenFolderId(null);
    setPlayerPlaylist(null);
    setPdfModalData(null);

    if (typeof window !== 'undefined') {
      let targetPath = urlPath;
      if (!targetPath) {
        if (step === 'branches') targetPath = '/gate';
        else if (step === 'institutes') targetPath = '/ece';
        else if (step === 'subjects') targetPath = '/ece/madeeasy';
        else if (step === 'lectures') targetPath = '/ece/madeeasy/signal-system';
        else targetPath = '/gate';
      }
      try {
        sessionStorage.setItem('stutosed_active_view', 'cat-gate');
        sessionStorage.setItem('stutosed_gate_step', step);
        window.history.pushState(
          { view: 'cat-gate', gateStep: step, gateBranch: branch, gateInstitute: institute, gateSubject: subject },
          '',
          targetPath
        );
      } catch {}
    }
  };

  // Video Player state
  const [playerPlaylist, setPlayerPlaylist] = useState<LectureItem[] | null>(null);
  const [playerIndex, setPlayerIndex] = useState<number>(0);
  const [playerCourseInfo, setPlayerCourseInfo] = useState<{ id?: string; name?: string; category?: string; thumb?: string } | null>(null);

  // PDF Viewer Modal state
  const [pdfModalData, setPdfModalData] = useState<{
    item: LectureItem;
    playlist?: LectureItem[];
    currentIndex?: number;
  } | null>(null);

  // Auth & Watched state
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAuthCompulsory, setIsAuthCompulsory] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [userName, setUserName] = useState<string>('Student');
  const [memberSince, setMemberSince] = useState<string>('August 2026');
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const [primaryTrack, setPrimaryTrack] = useState<'all' | 'ssc-banking' | 'gate-ece'>('all');
  const [brandTheme, setBrandTheme] = useState<'default' | 'stumaa'>(() => {
    if (typeof window !== 'undefined') {
      try {
        return localStorage.getItem('stutosed-brand-theme') === 'stumaa' ? 'stumaa' : 'default';
      } catch {}
    }
    return 'default';
  });

  const handleSelectBrandTheme = (next: 'default' | 'stumaa') => {
    setBrandTheme(next);
    try {
      localStorage.setItem('stutosed-brand-theme', next);
      document.documentElement.setAttribute('data-brand', next);
      if (next === 'stumaa') {
        localStorage.setItem('stutosed-theme', 'dark');
        document.documentElement.setAttribute('data-theme', 'dark');
        setTheme('dark');
      }
    } catch {}
  };
  const [showChangePassword, setShowChangePassword] = useState<boolean>(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState<string>('');
  const [newPasswordInput, setNewPasswordInput] = useState<string>('');
  const [passwordStatus, setPasswordStatus] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('stutosed_primary_track_v1');
      if (saved === 'all' || saved === 'ssc-banking' || saved === 'gate-ece') {
        setPrimaryTrack(saved);
      }
    } catch {}
  }, []);
  const [nameInput, setNameInput] = useState<string>('');
  const [watchedUrls, setWatchedUrls] = useState<Set<string>>(new Set());

  // Privacy & Terms Modal state
  const [privacyModalState, setPrivacyModalState] = useState<{
    isOpen: boolean;
    tab: 'privacy' | 'terms';
  }>({ isOpen: false, tab: 'privacy' });

  // Last Played / Resume Memory
  const [lastPlayed, setLastPlayed] = useState<{
    courseId: string;
    courseName: string;
    courseThumb: string;
    lectureTitle: string;
    url: string;
    timestamp: number;
  } | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Dynamic Time-Based Greeting calculation
  const greetingData = useMemo(() => {
    const displayUser = user ? userName : 'Student';
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 9) {
      return {
        greeting: `Early start, ${displayUser}`,
        subtext: '',
        timeSlot: 'morning' as const,
      };
    } else if (hour >= 9 && hour < 12) {
      return {
        greeting: `Ready for today's target, ${displayUser}?`,
        subtext: '',
        timeSlot: 'morning' as const,
      };
    } else if (hour >= 12 && hour < 17) {
      return {
        greeting: `Keep the momentum going, ${displayUser}`,
        subtext: '',
        timeSlot: 'afternoon' as const,
      };
    } else if (hour >= 17 && hour < 21) {
      return {
        greeting: `Evening revision time, ${displayUser}`,
        subtext: '',
        timeSlot: 'evening' as const,
      };
    } else if (hour >= 21 && hour < 24) {
      return {
        greeting: `One last session, ${displayUser}`,
        subtext: '',
        timeSlot: 'night' as const,
      };
    } else {
      return {
        greeting: `Late night grind, ${displayUser}`,
        subtext: '',
        timeSlot: 'night' as const,
      };
    }
  }, [user, userName]);

  // Helper to sync URL search parameters, sessionStorage, and browser history
  const syncNavigationState = (
    view: AppView,
    courseId: string | null = null,
    folderId: string | null = null,
    isPush: boolean = true,
    subjId?: string | null
  ) => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams();
      if (view && view !== 'home') {
        params.set('view', view);
        sessionStorage.setItem('stutosed_active_view', view);
      } else {
        sessionStorage.removeItem('stutosed_active_view');
      }

      if (courseId) {
        params.set('course', courseId);
        sessionStorage.setItem('stutosed_open_course', courseId);
      } else {
        sessionStorage.removeItem('stutosed_open_course');
      }

      if (folderId) {
        params.set('folder', folderId);
        sessionStorage.setItem('stutosed_open_folder', folderId);
      } else {
        sessionStorage.removeItem('stutosed_open_folder');
      }

      const activeSubj = subjId !== undefined ? subjId : selectedGovtDiscipline;
      let nextUrl = '/';

      if (view === 'gov-exams') {
        if (activeSubj) {
          sessionStorage.setItem('stutosed_govt_subj', activeSubj);
          if (courseId) {
            const courseSlug = courseId === 'banking-quant-hero' ? 'quant' : courseId;
            if (folderId) {
              nextUrl = `/gov-exams/${activeSubj}/${courseSlug}/${folderId}`;
            } else {
              nextUrl = `/gov-exams/${activeSubj}/${courseSlug}`;
            }
          } else {
            nextUrl = `/gov-exams/${activeSubj}`;
          }
        } else {
          sessionStorage.removeItem('stutosed_govt_subj');
          nextUrl = '/gov-exams';
        }
      } else {
        const queryString = params.toString();
        nextUrl = queryString ? `/?${queryString}` : '/';
      }

      const historyState = { view, courseId, folderId, subjId: activeSubj };

      if (isPush) {
        window.history.pushState(historyState, '', nextUrl);
      } else {
        window.history.replaceState(historyState, '', nextUrl);
      }
    } catch {}
  };

  // Initial load: Theme, Watched URLs, Avatar, Last Played, and URL/Session View Restoration
  useEffect(() => {
    try {
      const savedTheme = (localStorage.getItem('stutosed-theme') as 'light' | 'dark') || 'light';
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);

      purgeLegacyLocalSyncCache();
      setMemberSince(new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));

      // Restore view & course from URL query params or sessionStorage on refresh
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        const storedSessionView = sessionStorage.getItem('stutosed_active_view') as AppView | null;
        const validViews = ['courses', 'gov-exams', 'library', 'profile', 'help', 'home'];

        let viewParam = (urlParams.get('view') as AppView) || storedSessionView || 'home';

        // Purge legacy/deleted views from storage (e.g. 'announcements', 'updates', 'pdf-notes')
        if (storedSessionView && !validViews.includes(storedSessionView) && !storedSessionView.startsWith('cat-')) {
          sessionStorage.removeItem('stutosed_active_view');
          viewParam = 'home';
        }

        const courseParam = urlParams.get('course') || sessionStorage.getItem('stutosed_open_course');
        const folderParam = urlParams.get('folder') || sessionStorage.getItem('stutosed_open_folder');

        // Detect direct path-based navigation for /gov-exams, /ece, /ece/madeeasy, /gate
        const currentPath = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
        if (currentPath === '/gov-exams' || currentPath === '/gov-exams/') {
          viewParam = 'gov-exams';
          setSelectedGovtDiscipline(null);
        } else if (currentPath === '/gov-exams/banking') {
          viewParam = 'gov-exams';
          setSelectedGovtDiscipline('banking');
        } else if (
          currentPath === '/gov-exams/banking/quant' ||
          currentPath.startsWith('/gov-exams/banking/quant/')
        ) {
          viewParam = 'gov-exams';
          setSelectedGovtDiscipline('banking');
          const quantCourse = getCourseById('banking-quant-hero');
          if (quantCourse) {
            setSelectedCourse(quantCourse);
            const pathParts = currentPath.split('/');
            if (pathParts[4]) {
              setOpenFolderId(pathParts[4]);
            }
          }
        } else if (currentPath.startsWith('/gov-exams/')) {
          viewParam = 'gov-exams';
          const parts = currentPath.split('/').filter(Boolean);
          if (parts[1]) {
            const matchedDiscipline = GOVT_DISCIPLINES.find((d) => d.id === parts[1]);
            if (matchedDiscipline) {
              setSelectedGovtDiscipline(matchedDiscipline.id as any);
            }
            if (parts[2]) {
              const matchedCourse = INITIAL_COURSES.find(
                (c) => c.id === parts[2] || (c.id === 'banking-quant-hero' && parts[2] === 'quant')
              );
              if (matchedCourse) {
                setSelectedCourse(matchedCourse);
                if (parts[3]) {
                  setOpenFolderId(parts[3]);
                }
              }
            }
          }
        } else if (currentPath === '/ece') {
          viewParam = 'cat-gate';
          setGateStep('institutes');
          setGateBranch('ECE');
        } else if (currentPath === '/ece/madeeasy' || currentPath === '/ece/made-easy') {
          viewParam = 'cat-gate';
          setGateStep('subjects');
          setGateBranch('ECE');
          setGateInstitute('Made Easy');
        } else if (
          currentPath === '/ece/madeeasy/signal-system' ||
          currentPath === '/ece/madeeasy/signals-and-systems' ||
          currentPath.startsWith('/ece/madeeasy/')
        ) {
          viewParam = 'cat-gate';
          setGateStep('lectures');
          setGateBranch('ECE');
          setGateInstitute('Made Easy');
          setGateSubject('Signal and System');
        } else if (currentPath === '/gate' || currentPath === '/gate/') {
          viewParam = 'cat-gate';
          setGateStep('branches');
        } else if (currentPath === '/gate/ece') {
          viewParam = 'cat-gate';
          setGateStep('institutes');
          setGateBranch('ECE');
        } else if (currentPath === '/gate/ece/madeeasy') {
          viewParam = 'cat-gate';
          setGateStep('subjects');
          setGateBranch('ECE');
          setGateInstitute('Made Easy');
        } else if (currentPath.startsWith('/gate/ece/madeeasy/')) {
          viewParam = 'cat-gate';
          setGateStep('lectures');
          setGateBranch('ECE');
          setGateInstitute('Made Easy');
          setGateSubject('Signal and System');
        }

        if (viewParam && (validViews.includes(viewParam) || (typeof viewParam === 'string' && viewParam.startsWith('cat-')))) {
          setActiveView(viewParam);
        } else {
          setActiveView('home');
          viewParam = 'home';
        }

        if (courseParam) {
          const course = getCourseById(courseParam);
          if (course) {
            setSelectedCourse(course);
            if (folderParam) {
              setOpenFolderId(folderParam);
            }
          } else {
            sessionStorage.removeItem('stutosed_open_course');
          }
        }

        const subjParam = urlParams.get('subj') || sessionStorage.getItem('stutosed_govt_subj');
        if (subjParam && ['maths', 'english', 'reasoning', 'gk', 'computer', 'complete-ssc'].includes(subjParam)) {
          setSelectedGovtDiscipline(subjParam as GovtDisciplineId);
        }

        // Seed initial history state
        const currentSearch = window.location.search;
        window.history.replaceState(
          { view: viewParam, courseId: courseParam || null, folderId: folderParam || null, subjId: subjParam || null },
          '',
          currentSearch || '/'
        );
      }
    } catch {}
  }, []);

  // Better Auth session & Turso cloud state loader (never caches synced data locally)
  useEffect(() => {
    let cancelled = false;
    purgeLegacyLocalSyncCache();

    authClient
      .getSession()
      .then(async (sessionRes) => {
        if (cancelled) return;
        const u = sessionRes?.data?.user;
        if (u) {
          const profile: UserProfile = {
            id: u.id,
            email: u.email,
            full_name: u.name || 'Student',
            avatar_url: u.image || undefined,
          };
          setUser(profile);
          setUserName(profile.full_name || 'Student');
          setActiveSyncUser(profile);
          await pullCloudUserData(profile.id);
          if (cancelled) return;
          setWatchedUrls(new Set(Object.keys(getWatchedLecturesMap())));
          setLastPlayed(getLastPlayedMemory());
        } else {
          setActiveSyncUser(null);
          setUser(null);
          setUserName('Student');
          setWatchedUrls(new Set());
          setLastPlayed(null);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setActiveSyncUser(null);
        setUser(null);
        setUserName('Student');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Synchronize watched progress from in-memory Turso store & window/app focus
  useEffect(() => {
    const handleProgressUpdate = () => {
      setWatchedUrls(new Set(Object.keys(getWatchedLecturesMap())));
      setLastPlayed(getLastPlayedMemory());
    };

    window.addEventListener('stutosed_progress_updated', handleProgressUpdate);

    // Auto-sync from Turso when tab becomes visible or focused (e.g. switching between mobile & PC)
    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        pullCloudUserData()
          .then(handleProgressUpdate)
          .catch(() => {});
      }
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    return () => {
      window.removeEventListener('stutosed_progress_updated', handleProgressUpdate);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, []);

  // Gracefully handle Next.js deployment desync (stale chunks cached in browser after deployment)
  useEffect(() => {
    const handleChunkError = (event: ErrorEvent | PromiseRejectionEvent) => {
      const errorMsg = (event as any)?.message || (event as any)?.reason?.message || '';
      if (
        typeof errorMsg === 'string' &&
        (errorMsg.includes('Loading chunk') ||
          errorMsg.includes('Failed to fetch dynamically imported module') ||
          errorMsg.includes('ChunkLoadError'))
      ) {
        const lastReload = sessionStorage.getItem('stutosed_chunk_reload');
        const now = Date.now();
        if (!lastReload || now - Number(lastReload) > 10000) {
          sessionStorage.setItem('stutosed_chunk_reload', String(now));
          window.location.reload();
        }
      }
    };

    window.addEventListener('error', handleChunkError);
    window.addEventListener('unhandledrejection', handleChunkError);
    return () => {
      window.removeEventListener('error', handleChunkError);
      window.removeEventListener('unhandledrejection', handleChunkError);
    };
  }, []);

  // Mobile & Desktop Layered Browser Back Button Management
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      // Layer 1: If Mobile Sidebar is open, close it
      if (isSidebarOpen) {
        setIsSidebarOpen(false);
        return;
      }

      // Layer 2: If Privacy modal is open, close it
      if (privacyModalState.isOpen) {
        setPrivacyModalState((prev) => ({ ...prev, isOpen: false }));
        return;
      }

      // Layer 3: If PDF Viewer Modal is open, close it
      if (pdfModalData) {
        setPdfModalData(null);
        return;
      }

      // Layer 4: If Video Player is open, close it (returns to lecture list)
      if (playerPlaylist) {
        setPlayerPlaylist(null);
        return;
      }

      // Layer 5: If in a sub-folder inside Course Modal, go back to folder root
      if (openFolderId) {
        setOpenFolderId(null);
        syncNavigationState(activeView, selectedCourse?.id || null, null, false);
        return;
      }

      // Layer 6: If Course Modal is open, close it (returns to Category / Home)
      if (selectedCourse) {
        setSelectedCourse(null);
        setOpenFolderId(null);
        syncNavigationState(activeView, null, null, false);
        return;
      }

      // Layer 6.5: If in Government Exams discipline sub-folder, go back to discipline hub
      if (activeView === 'gov-exams' && selectedGovtDiscipline) {
        setSelectedGovtDiscipline(null);
        syncNavigationState('gov-exams', null, null, false, null);
        return;
      }

      // Layer 6.6: Government Exams hierarchical path layer popstate
      const currentPath = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
      if (currentPath === '/gov-exams/banking/quant' || currentPath.startsWith('/gov-exams/banking/quant/')) {
        setActiveView('gov-exams');
        setSelectedGovtDiscipline('banking');
        const quantCourse = getCourseById('banking-quant-hero');
        if (quantCourse) setSelectedCourse(quantCourse);
        return;
      }
      if (currentPath === '/gov-exams/banking') {
        setActiveView('gov-exams');
        setSelectedGovtDiscipline('banking');
        setSelectedCourse(null);
        setOpenFolderId(null);
        return;
      }
      if (currentPath === '/gov-exams') {
        setActiveView('gov-exams');
        setSelectedGovtDiscipline(null);
        setSelectedCourse(null);
        setOpenFolderId(null);
        return;
      }

      // Layer 6.7: GATE Engineering hierarchical path layer popstate
      if (currentPath === '/ece') {
        setActiveView('cat-gate');
        setGateStep('institutes');
        setGateBranch('ECE');
        setSelectedCourse(null);
        return;
      }
      if (currentPath === '/ece/madeeasy' || currentPath === '/ece/made-easy') {
        setActiveView('cat-gate');
        setGateStep('subjects');
        setGateBranch('ECE');
        setGateInstitute('Made Easy');
        setSelectedCourse(null);
        return;
      }
      if (
        currentPath === '/ece/madeeasy/signal-system' ||
        currentPath === '/ece/madeeasy/signals-and-systems' ||
        currentPath.startsWith('/ece/madeeasy/')
      ) {
        setActiveView('cat-gate');
        setGateStep('lectures');
        setGateBranch('ECE');
        setGateInstitute('Made Easy');
        setGateSubject('Signal and System');
        setSelectedCourse(null);
        return;
      }
      if (currentPath === '/gate') {
        setActiveView('cat-gate');
        setGateStep('branches');
        setSelectedCourse(null);
        return;
      }

      // Layer 7: Respect target view stored in browser history state before falling back to home
      const targetHistoryView = event.state?.view as AppView | undefined;
      if (targetHistoryView && targetHistoryView !== activeView) {
        setActiveView(targetHistoryView);
        setSelectedGovtDiscipline(
          targetHistoryView === 'gov-exams' ? (event.state?.subjId || null) : null
        );
        return;
      }

      if (activeView === 'gov-exams' || (typeof activeView === 'string' && activeView.startsWith('cat-'))) {
        const searchParams = new URLSearchParams(window.location.search);
        if (searchParams.get('view') === 'courses') {
          setActiveView('courses');
          setSelectedGovtDiscipline(null);
          return;
        }
      }

      if (activeView !== 'home') {
        setActiveView('home');
        setSelectedGovtDiscipline(null);
        syncNavigationState('home', null, null, false);
        return;
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [
    isSidebarOpen,
    privacyModalState.isOpen,
    pdfModalData,
    playerPlaylist,
    openFolderId,
    selectedCourse,
    selectedGovtDiscipline,
    activeView,
  ]);

  // Mobile touch gesture: swipe left-to-right to open sidebar, right-to-left to close
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let startX = 0;
    let startY = 0;
    let tracking = false;

    const handleTouchStart = (e: TouchEvent) => {
      if (window.innerWidth > 768 || e.touches.length !== 1) {
        tracking = false;
        return;
      }
      if (selectedCourse || pdfModalData || privacyModalState.isOpen || playerPlaylist) {
        tracking = false;
        return;
      }
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      tracking = true;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!tracking || e.changedTouches.length !== 1) return;
      tracking = false;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;

      if (Math.abs(dx) < Math.abs(dy) * 1.5) return;

      if (!isSidebarOpen && dx > 65 && startX < window.innerWidth * 0.7) {
        setIsSidebarOpen(true);
      } else if (isSidebarOpen && dx < -55) {
        setIsSidebarOpen(false);
      }
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isSidebarOpen, selectedCourse, pdfModalData, privacyModalState.isOpen, playerPlaylist]);

  // Toggle Theme with Terracotta Halo Boundary & Bouncy 80% Pause Sweep
  const handleToggleTheme = (e?: React.MouseEvent<HTMLElement>) => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    const applyTheme = () => {
      setTheme(nextTheme);
      localStorage.setItem('stutosed-theme', nextTheme);
      document.documentElement.setAttribute('data-theme', nextTheme);
    };

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (
      typeof window === 'undefined' ||
      !doc.startViewTransition ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      applyTheme();
      return;
    }

    const x = e?.clientX ?? window.innerWidth / 2;
    const y = e?.clientY ?? window.innerHeight / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const isMobile = window.innerWidth < 768;
    const duration = isMobile ? 460 : 620;
    const diameter = Math.ceil(endRadius * 2);

    // GPU-composited terracotta halo ring (no width/height layout thrashing or box-shadow lag)
    const halo = document.createElement('div');
    halo.setAttribute('aria-hidden', 'true');
    Object.assign(halo.style, {
      position: 'fixed',
      left: `${x}px`,
      top: `${y}px`,
      width: `${diameter}px`,
      height: `${diameter}px`,
      borderRadius: '9999px',
      transform: 'translate(-50%, -50%) scale(0)',
      willChange: 'transform, opacity',
      pointerEvents: 'none',
      zIndex: '2147483647',
      background:
        'radial-gradient(circle, transparent 67.5%, rgba(204, 120, 92, 0.32) 69%, rgba(232, 98, 56, 0.85) 70%, rgba(232, 98, 56, 0.25) 71%, transparent 72.5%)',
    });
    document.body.appendChild(halo);
    document.documentElement.classList.add('theme-transitioning');

    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        applyTheme();
      });
    });

    transition.ready
      .then(() => {
        const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
        const clipKeyframes = isMobile
          ? [
              { clipPath: `circle(0px at ${x}px ${y}px)` },
              { clipPath: `circle(${endRadius}px at ${x}px ${y}px)` },
            ]
          : [
              { clipPath: `circle(0px at ${x}px ${y}px)`, offset: 0 },
              { clipPath: `circle(${endRadius * 0.78}px at ${x}px ${y}px)`, offset: 0.48 },
              { clipPath: `circle(${endRadius * 0.83}px at ${x}px ${y}px)`, offset: 0.68 },
              { clipPath: `circle(${endRadius}px at ${x}px ${y}px)`, offset: 1 },
            ];

        // Circle diameter covers edge at scale ~1.414 of inner 70% gradient ring -> scale(1.43)
        const haloKeyframes = isMobile
          ? [
              { transform: 'translate(-50%, -50%) scale(0)', opacity: 0.95 },
              { transform: 'translate(-50%, -50%) scale(1.43)', opacity: 0 },
            ]
          : [
              { transform: 'translate(-50%, -50%) scale(0)', opacity: 0.95, offset: 0 },
              { transform: 'translate(-50%, -50%) scale(1.11)', opacity: 1, offset: 0.48 },
              { transform: 'translate(-50%, -50%) scale(1.19)', opacity: 0.9, offset: 0.68 },
              { transform: 'translate(-50%, -50%) scale(1.43)', opacity: 0, offset: 1 },
            ];

        const clipAnim = document.documentElement.animate(clipKeyframes, {
          duration,
          easing,
          pseudoElement: '::view-transition-new(root)',
        });

        halo.animate(haloKeyframes, {
          duration,
          easing,
          fill: 'forwards',
        });

        clipAnim.finished.finally(() => {
          halo.remove();
          document.documentElement.classList.remove('theme-transitioning');
        });
      })
      .catch(() => {
        halo.remove();
        document.documentElement.classList.remove('theme-transitioning');
      });
  };

  const selectedCourseRef = useRef(selectedCourse);
  selectedCourseRef.current = selectedCourse;

  // Mark URL as watched (In-Memory + Turso Cloud) - Memoized with guard against redundant renders
  const handleMarkWatched = useCallback((url: string, courseId?: string, label?: string) => {
    if (!url) return;
    setWatchedUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });

    syncLectureWatched(courseId || selectedCourseRef.current?.id || 'unknown', url, label).catch(() => {});
  }, []);

  // Navigation handlers
  const handleViewChange = (newView: AppView) => {
    if (newView === activeView && !selectedCourse && !openFolderId && (newView !== 'cat-gate' || gateStep === 'branches')) return;

    if (newView !== 'gov-exams') {
      setSelectedGovtDiscipline(null);
    }

    if (newView === 'cat-gate') {
      setGateStep('branches');
      syncGateNavigation('branches', null, null, null, '/gate');
      return;
    }

    setActiveView(newView);
    setSelectedCourse(null);
    setOpenFolderId(null);
    setPlayerPlaylist(null);
    setPdfModalData(null);
    syncNavigationState(newView, null, null, true, newView === 'gov-exams' ? selectedGovtDiscipline : null);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Open Course Modal
  const handleOpenCourse = (course: Course) => {
    setSelectedCourse(course);
    setOpenFolderId(null);
    syncNavigationState(activeView, course.id, null, true);
  };

  const handleCloseCourse = () => {
    setSelectedCourse(null);
    setOpenFolderId(null);
    syncNavigationState(activeView, null, null, false);
  };

  const handleFolderTabChange = (folderId: string | null) => {
    setOpenFolderId(folderId);
    syncNavigationState(activeView, selectedCourse?.id || null, folderId, folderId !== null);
  };

  // Open Video Player with instant navigation & background sync
  const handlePlayVideo = (
    playlist: LectureItem[],
    index: number,
    overrideCourseName?: string,
    courseContext?: { id?: string; name?: string; category?: string; thumb?: string }
  ) => {
    const current = playlist[index];
    const activeCourseName = overrideCourseName || courseContext?.name || selectedCourse?.name || 'Lecture';
    const activeCourseId = courseContext?.id || selectedCourse?.id || '';
    const activeCategory = courseContext?.category || selectedCourse?.category || 'all';
    const activeThumb = courseContext?.thumb || selectedCourse?.thumb || '';
    const watchKey = current ? getCanonicalLectureKey(current) : '';

    // If YouTube URL, open directly in YouTube in a new tab
    if (
      watchKey &&
      (watchKey.includes('youtube.com') ||
        watchKey.includes('youtu.be') ||
        current.type === 'youtube')
    ) {
      handleMarkWatched(watchKey, activeCourseId, current.label);
      window.open(watchKey, '_blank', 'noopener,noreferrer');
      return;
    }

    const activeSubject = playlist[index]?.folderName || playlist[index]?.subject || selectedCourse?.name || '';

    // Persist full session data for the dedicated /watch page synchronously before routing
    try {
      sessionStorage.setItem(
        'stutosed_watch_data',
        JSON.stringify({
          playlist,
          index,
          courseName: activeCourseName,
          courseId: activeCourseId,
          courseCategory: activeCategory,
          subjectName: activeSubject,
        })
      );
    } catch {}

    // Navigate immediately so /watch opens without waiting on home re-renders
    router.push(`/watch?course=${encodeURIComponent(activeCourseId)}&index=${index}`);

    // Defer non-blocking state updates & background stream prefetch
    queueMicrotask(() => {
      setPlayerCourseInfo({
        id: activeCourseId,
        name: activeCourseName,
        category: activeCategory,
        thumb: activeThumb,
      });

      if (watchKey) {
        handleMarkWatched(watchKey, activeCourseId, current.label);
        if (selectedCourse || activeCourseName) {
          setLastPlayed({
            courseId: activeCourseId,
            courseName: activeCourseName,
            courseThumb: activeThumb,
            lectureTitle: current.label,
            url: watchKey,
            timestamp: Date.now(),
          });
        }
      }

      const targetItem = playlist[index];
      if (targetItem?.url) {
        const vidmolyMatch = targetItem.url.match(/(?:embed-|w\/|vidmoly\.(?:net|me)\/)([a-zA-Z0-9]{10,16})/);
        const earnvidsMatch = targetItem.url.match(/morencius\.com\/v\/([a-zA-Z0-9]{10,16})/);
        const code = vidmolyMatch?.[1] || earnvidsMatch?.[1];
        const provider = earnvidsMatch ? 'earnvids' : 'vidmoly';
        if (code) {
          fetch(`/api/v1/stream?code=${encodeURIComponent(code)}&provider=${provider}`)
            .then((r) => r.json())
            .then((json: any) => {
              const streamData = json?.data || json;
              if (streamData?.streamUrl) {
                sessionStorage.setItem(
                  'stutosed_prefetched_stream',
                  JSON.stringify({ url: targetItem.url, streamUrl: streamData.streamUrl })
                );
              }
            })
            .catch(() => {});
        }
      }
    });
  };

  // Resume last played lecture
  const handleResumeLastPlayed = async () => {
    if (!lastPlayed) return;
    const course = (lastPlayed.courseId ? await loadCourseDetails(lastPlayed.courseId) : null) || (lastPlayed.courseId ? getCourseById(lastPlayed.courseId) : undefined);
    if (!course) return;

    let targetList: LectureItem[] = [];
    let targetIdx = 0;

    if (course.tabs) {
      for (const tab of course.tabs) {
        const idx = tab.items.findIndex((i) => i.url === lastPlayed.url);
        if (idx !== -1) {
          targetList = tab.items;
          targetIdx = idx;
          break;
        }
      }
    }

    if (targetList.length === 0 && course.tabs?.[0]?.items) {
      targetList = course.tabs[0].items;
      targetIdx = 0;
    }

    setSelectedCourse(course);
    handlePlayVideo(targetList, targetIdx);
  };

  // Open PDF directly in new tab for crystal clear native fonts and reader fidelity
  const handleOpenPdf = (
    itemOrUrl: LectureItem | string,
    playlist?: LectureItem[],
    index?: number
  ) => {
    let item: LectureItem;
    if (typeof itemOrUrl === 'string') {
      item = { label: 'Document', url: itemOrUrl, type: 'pdf' };
      handleMarkWatched(itemOrUrl, selectedCourse?.id);
    } else {
      item = itemOrUrl;
      const pdfKey = getCanonicalLectureKey(item);
      if (pdfKey) handleMarkWatched(pdfKey, selectedCourse?.id, item.label);
    }

    // Determine cleanest target URL
    const servers = item.servers && item.servers.length > 0 ? item.servers : [];
    const botServer = servers.find(
      (s) =>
        s.name?.toUpperCase().includes('PUBLICBOTSHUB') ||
        s.name?.toUpperCase().includes('ESTE') ||
        s.url?.includes('publicbotshub')
    );
    let viewUrl = botServer?.downloadUrl || botServer?.url || item.downloadUrl || item.url || '';

    // Auto-resolve any bot wrappers or redirect links
    viewUrl = resolveDirectMediaUrl(viewUrl);

    if (
      viewUrl.includes('publicbotshub') ||
      viewUrl.includes('file-stream-bot') ||
      viewUrl.includes('crwilladmin.com') ||
      viewUrl.includes('herokuapp.com') ||
      viewUrl.includes('catbox.moe') ||
      viewUrl.toLowerCase().includes('.pdf')
    ) {
      window.open(viewUrl, '_blank', 'noopener,noreferrer');
    } else if (viewUrl) {
      const proxiedUrl = getWorkerProxyUrl(viewUrl, 'pdf');
      window.open(proxiedUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const stats = getTotalStats();
  const initials = getInitials(userName);
  const avatarBg = getAvatarGradient(userName);

  // Dedicated full-width Watch format for GATE Signal & System (matching screenshot & /watch)
  const isGateWatchMode = activeView === 'cat-gate' && gateStep === 'lectures';
  if (isGateWatchMode) {
    const gateCourse =
      INITIAL_COURSES.find((c) => c.id === 'gate-ece-made-easy-signal-system') ||
      null;

    return (
      <GateEngineeringView
        course={gateCourse}
        theme={theme}
        watchedUrls={watchedUrls}
        step={gateStep}
        branch={gateBranch}
        institute={gateInstitute}
        subject={gateSubject}
        onStepChange={(step, br, inst, subj, path) => {
          syncGateNavigation(step, br, inst, subj, path);
        }}
        onMarkWatched={handleMarkWatched}
      />
    );
  }

  return (
    <div>
      {/* Sidebar Navigation */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        user={user}
        userName={userName}
        activeView={activeView}
        onSelectView={(v) => handleViewChange(v)}
        onOpenAuth={() => {
          setIsAuthCompulsory(false);
          setIsAuthOpen(true);
        }}
      />

      {/* Main Content Layout */}
      <div id="main-content-layout">
        {/* Mobile Header */}
        <MobileHeader
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onOpenAuth={() => {
            setIsAuthCompulsory(false);
            setIsAuthOpen(true);
          }}
          user={user}
          userName={userName}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onSelectView={(v) => handleViewChange(v)}
          onSignOut={() => {
            authClient.signOut().catch(() => {});
            setActiveSyncUser(null);
            setUser(null);
            setUserName('Student');
            setWatchedUrls(new Set());
            setLastPlayed(null);
            setIsAuthCompulsory(false);
            setIsAuthOpen(false);
          }}
          watchedCount={watchedUrls.size}
        />

        {/* ============================================================
            VIEW 1: HOME VIEW (Minimal Cinematic Hero)
            ============================================================ */}
        {activeView === 'home' && (
          <div
            className="animate-fade-in relative w-full min-h-[calc(100vh-128px)] md:min-h-screen flex items-center justify-center px-6 py-12 overflow-hidden select-none"
          >
            {/* Morphing Organic Claude Terracotta Aura Shapes */}
            <div
              aria-hidden="true"
              className="home-halo-primary pointer-events-none absolute top-1/2 left-1/2 w-[min(82vw,540px)] md:w-[min(78vw,780px)] h-[min(64vw,420px)] md:h-[min(60vw,580px)] blur-[56px] md:blur-[64px]"
              style={{
                background:
                  theme === 'dark'
                    ? 'linear-gradient(135deg, rgba(232, 98, 56, 0.44) 0%, rgba(204, 120, 92, 0.32) 50%, rgba(245, 158, 11, 0.24) 100%)'
                    : 'linear-gradient(135deg, rgba(232, 98, 56, 0.38) 0%, rgba(204, 120, 92, 0.30) 50%, rgba(245, 158, 11, 0.24) 100%)',
              }}
            />
            <div
              aria-hidden="true"
              className="home-halo-secondary pointer-events-none absolute top-1/2 left-1/2 w-[min(68vw,440px)] md:w-[min(66vw,640px)] h-[min(56vw,360px)] md:h-[min(52vw,500px)] blur-[52px] md:blur-[60px]"
              style={{
                background:
                  theme === 'dark'
                    ? 'linear-gradient(225deg, rgba(249, 115, 22, 0.34) 0%, rgba(217, 119, 87, 0.28) 55%, rgba(180, 62, 32, 0.22) 100%)'
                    : 'linear-gradient(225deg, rgba(249, 115, 22, 0.32) 0%, rgba(217, 119, 87, 0.28) 55%, rgba(204, 120, 92, 0.2) 100%)',
              }}
            />

            {/* Centered Editorial Statement */}
            <div className="relative z-10 max-w-[900px] w-full flex flex-col items-center">
              <h1
                className="text-center pt-[1.15em]"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(28px, 4.4vw, 54px)',
                  fontWeight: 700,
                  lineHeight: 1.18,
                  letterSpacing: '-0.025em',
                  color: 'var(--text)',
                  margin: 0,
                }}
              >
                <span className="relative inline-block mr-[0.26em] align-baseline">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[-0.12em] bottom-[48%] whitespace-nowrap line-through decoration-[2.5px] opacity-45"
                    style={{
                      color: 'var(--text-muted)',
                      textDecorationColor: 'var(--text-muted)',
                    }}
                  >
                    Education
                  </span>
                  <span
                    className="inline-block translate-y-[0.2em]"
                    style={{ color: '#e86238' }}
                  >
                    stutosed
                  </span>
                </span>
                <span>is the key to success.</span>
              </h1>
            </div>
          </div>
        )}

        {/* ============================================================
            VIEW 2A: GOVERNMENT EXAM PREP VIEW (Hierarchical Redesign)
            ============================================================ */}
        {activeView === 'gov-exams' && (
          <div className="animate-fade-in" style={{ padding: '16px 0 36px' }}>
            <GovernmentExamsView
              courses={INITIAL_COURSES.filter((c) => c.id !== 'beu-1st-year')}
              onSelectCourse={(course) => handleOpenCourse(course)}
              theme={theme}
              initialDiscipline={selectedGovtDiscipline}
              onDisciplineChange={(disc) => {
                setSelectedGovtDiscipline(disc);
                syncNavigationState('gov-exams', null, null, true, disc);
              }}
            />
          </div>
        )}

        {/* ============================================================
            VIEW 2B: UNIFIED COURSES HUB (GOVERNMENT EXAMS + GATE)
            ============================================================ */}
        {activeView === 'courses' && (
          <div className="animate-fade-in" style={{ padding: '20px 0 48px' }}>
            <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <button
                  onClick={() => handleViewChange('home')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--accent)',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer',
                    padding: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  ← Home
                </button>
                <span style={{ color: 'var(--text-muted)' }}>/</span>
                <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 600 }}>Courses</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: 'var(--r-md)',
                    background: 'rgba(204,120,92,0.12)',
                    color: 'var(--accent)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Layers width={20} height={20} strokeWidth={2} />
                </div>
                <div>
                  <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 700, color: 'var(--text)', margin: 0 }}>
                    Explore All Courses
                  </h1>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                    Choose Government Exam batches or GATE Engineering preparation tracks below.
                  </p>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  gap: '20px',
                  marginTop: '20px',
                }}
              >
                {/* Portal 1: Government Exam Section */}
                <div
                  onClick={() => {
                    handleViewChange('gov-exams');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="domain-portal-card"
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-xl)',
                    padding: '26px',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: 'var(--sh-card)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: 'var(--r-lg)',
                        background: 'var(--govt-dim)',
                        color: 'var(--govt-indigo)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Landmark width={24} height={24} strokeWidth={2} />
                    </div>
                    <span
                      style={{
                        background: 'var(--govt-dim)',
                        color: 'var(--govt-indigo)',
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '5px 12px',
                        borderRadius: 'var(--r-pill)',
                      }}
                    >
                      9 Batches • 1,400+ Classes
                    </span>
                  </div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 700, color: 'var(--text)', margin: '0 0 8px' }}>
                    Government Exams
                  </h2>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.55, margin: '0 0 18px' }}>
                    SSC CGL, CHSL, MTS, Railway &amp; Banking batches — Maths, Reasoning, English, GK/GS &amp; Computer folders.
                  </p>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--govt-indigo)' }}>
                    <span>Open Government Section</span>
                    <ArrowRight width={14} height={14} />
                  </div>
                </div>

                {/* Portal 2: GATE Engineering */}
                <div
                  onClick={() => {
                    handleViewChange('cat-gate');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="domain-portal-card"
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-xl)',
                    padding: '26px',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: 'var(--sh-card)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: 'var(--r-lg)',
                        background: 'rgba(245, 158, 11, 0.12)',
                        color: '#f59e0b',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Cpu width={24} height={24} strokeWidth={2} />
                    </div>
                    <span
                      style={{
                        background: 'rgba(245, 158, 11, 0.12)',
                        color: '#d97706',
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '5px 12px',
                        borderRadius: 'var(--r-pill)',
                      }}
                    >
                      ECE • 36 Lectures
                    </span>
                  </div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 700, color: 'var(--text)', margin: '0 0 8px' }}>
                    GATE Engineering
                  </h2>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.55, margin: '0 0 18px' }}>
                    GATE ECE premier Made Easy track — Signals &amp; Systems complete video lectures and syllabus modules.
                  </p>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '13px', fontWeight: 700, color: '#d97706' }}>
                    <span>Open GATE Section</span>
                    <ArrowRight width={14} height={14} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}



        {/* ============================================================
            VIEW 2D: DYNAMIC COURSE CATEGORY VIEW (JEE, GATE, ETC.)
            ============================================================ */}
        {Boolean(typeof activeView === 'string' && activeView.startsWith('cat-')) && (() => {
          const catId = (activeView || '').replace('cat-', '');
          const categoryConfig = getCategoryById(catId);
          const categoryCourses = getCoursesByCategory(catId);
          const catLabel = categoryConfig?.label || catId.toUpperCase();

          // Dedicated GATE Engineering hierarchical hub (ECE > Made Easy > Signal and System)
          if (catId === 'gate') {
            const gateCourse =
              INITIAL_COURSES.find((c) => c.id === 'gate-ece-made-easy-signal-system') ||
              categoryCourses[0] ||
              null;

            return (
              <GateEngineeringView
                course={gateCourse}
                theme={theme}
                watchedUrls={watchedUrls}
                step={gateStep}
                branch={gateBranch}
                institute={gateInstitute}
                subject={gateSubject}
                onStepChange={(step, br, inst, subj, path) => {
                  syncGateNavigation(step, br, inst, subj, path);
                }}
                onMarkWatched={handleMarkWatched}
              />
            );
          }

          return (
            <div className="animate-fade-in" style={{ padding: '12px 0 36px' }}>
              <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 24px 8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <button
                    onClick={() => handleViewChange('home')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--accent)',
                      fontWeight: 700,
                      fontSize: '13px',
                      cursor: 'pointer',
                      padding: 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    ← Home
                  </button>
                  <span style={{ color: 'var(--text-muted)' }}>/</span>
                  <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 600 }}>{catLabel}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: 'var(--r-md)',
                      background: categoryConfig?.accentDim || 'rgba(204,120,92,0.12)',
                      color: categoryConfig?.accentColor || 'var(--accent)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {categoryConfig?.iconName === 'Atom' && <Atom width={20} height={20} strokeWidth={2} />}
                    {categoryConfig?.iconName === 'Cpu' && <Cpu width={20} height={20} strokeWidth={2} />}
                    {categoryConfig?.iconName !== 'Atom' && categoryConfig?.iconName !== 'Cpu' && (
                      <BookOpen width={20} height={20} strokeWidth={2} />
                    )}
                  </div>
                  <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 700, color: 'var(--text)', margin: 0 }}>
                    {catLabel}
                  </h1>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>
                  {categoryConfig?.description || `Curated batches and lectures for ${catLabel}.`}
                </p>
              </div>

              {categoryCourses.length > 0 ? (
                <CourseGrid
                  courses={categoryCourses}
                  onSelectCourse={(course) => handleOpenCourse(course)}
                  searchInputRef={searchInputRef}
                  theme={theme}
                />
              ) : (
                <div style={{ maxWidth: '800px', margin: '36px auto', padding: '0 24px' }}>
                  <div
                    style={{
                      background: 'var(--bg-card)',
                      border: '1px dashed var(--border)',
                      borderRadius: 'var(--r-xl)',
                      padding: '48px 24px',
                      textAlign: 'center',
                      boxShadow: 'var(--sh-card)',
                    }}
                  >
                    <div
                      style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '50%',
                        background: categoryConfig?.accentDim || 'rgba(204,120,92,0.12)',
                        color: categoryConfig?.accentColor || 'var(--accent)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '14px',
                      }}
                    >
                      <Sparkles width={26} height={26} />
                    </div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 700, color: 'var(--text)', margin: '0 0 8px' }}>
                      {catLabel} Batches Coming Soon!
                    </h3>
                    <p style={{ fontSize: '14px', color: 'var(--text-muted)', maxWidth: '480px', margin: '0 auto 24px', lineHeight: 1.55 }}>
                      Hum jald hi {catLabel} ke comprehensive video batches aur study materials add kar rahe hain. Agar aapko koi specific course chahiye to hume Telegram par batayein!
                    </p>
                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                      <a
                        href="https://t.me/chatstubot"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary"
                        style={{ padding: '10px 22px', fontSize: '13px' }}
                      >
                        <Send width={15} height={15} />
                        Request Batch on Telegram
                      </a>
                      <button
                        onClick={() => handleViewChange('home')}
                        className="btn-ghost"
                        style={{ padding: '10px 20px', fontSize: '13px' }}
                      >
                        Explore Other Batches
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* ============================================================
            VIEW 2D: MY LIBRARY VIEW (Bookmarked Batches & Batch Folders)
            ============================================================ */}
        {activeView === 'library' && (
          <LibraryView
            theme={theme}
            onSelectCourse={handleOpenCourse}
            onPlayVideo={(playlist, index, courseName) => {
              const matchedCourse = INITIAL_COURSES.find((c) => c.name === courseName);
              if (matchedCourse) {
                setSelectedCourse(matchedCourse);
                handlePlayVideo(playlist, index, courseName, {
                  id: matchedCourse.id,
                  name: matchedCourse.name,
                  category: matchedCourse.category,
                  thumb: matchedCourse.thumb,
                });
              } else {
                handlePlayVideo(playlist, index, courseName, {
                  name: courseName,
                });
              }
            }}
            onBackHome={() => handleViewChange('home')}
            onExploreCourses={() => handleViewChange('gov-exams')}
          />
        )}

        {/* ============================================================
            VIEW 3: REDESIGNED USER PROFILE & LEARNING HISTORY
            ============================================================ */}
        {activeView === 'profile' && (() => {
          const savedFolders = typeof window !== 'undefined' ? getSavedVideosGroupedByBatch() : [];
          const totalSavedCount = savedFolders.reduce((sum, f) => sum + f.videos.length, 0);
          const bookmarkedCount = typeof window !== 'undefined' ? getBookmarkedCourseIds().length : 0;
          const watchedCount = user ? watchedUrls.size : 0;
          const isGoogleUser = Boolean(user?.avatar_url && user.avatar_url !== '/profile_icon.jpg');

          return (
          <div className="animate-fade-in profile-page-container">
            <div className="profile-page-header" style={{ marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <User width={22} height={22} color="var(--accent)" />
                <h1 className="profile-page-title">
                  Student Profile
                </h1>
              </div>
            </div>

            {/* 1. Main Profile Card (Top) */}
            <div className="profile-overview-card" style={{ marginBottom: '20px' }}>
              <div className="profile-overview-main">
                {user && user.avatar_url && user.avatar_url !== '/profile_icon.jpg' ? (
                  <img
                    src={user.avatar_url}
                    alt={userName}
                    className="profile-avatar-box"
                    style={{ objectFit: 'cover', border: '2px solid rgba(204, 120, 92, 0.45)' }}
                  />
                ) : (
                  <div
                    className="profile-avatar-box"
                    style={{
                      background: 'rgba(204, 120, 92, 0.14)',
                      border: '1px solid rgba(204, 120, 92, 0.35)',
                      color: 'var(--accent)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      lineHeight: 1,
                      textAlign: 'center',
                    }}
                  >
                    {user ? initials : 'GU'}
                  </div>
                )}

                <div style={{ minWidth: 0, flex: 1 }}>
                  {user && isEditingName ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: 'var(--r-md)',
                          border: '1px solid var(--border)',
                          background: 'var(--bg)',
                          color: 'var(--text)',
                          fontSize: '14px',
                          fontWeight: 600,
                          outline: 'none',
                          maxWidth: '200px',
                        }}
                        placeholder="Enter full name"
                      />
                      <button
                        onClick={() => {
                          const clean = nameInput.trim() || 'Student';
                          setUserName(clean);
                          setUser({ ...user, full_name: clean });
                          setIsEditingName(false);
                        }}
                        style={{
                          padding: '5px 12px',
                          borderRadius: 'var(--r-md)',
                          background: 'var(--accent)',
                          color: '#ffffff',
                          fontSize: '12px',
                          fontWeight: 700,
                          border: 'none',
                          cursor: 'pointer',
                        }}
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setIsEditingName(false)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: 'var(--r-md)',
                          background: 'none',
                          color: 'var(--text-muted)',
                          fontSize: '12px',
                          border: 'none',
                          cursor: 'pointer',
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                      <h2 className="profile-user-name">
                        {user ? userName : 'Guest User'}
                      </h2>
                      {user && (
                        <button
                          onClick={() => {
                            setNameInput(userName);
                            setIsEditingName(true);
                          }}
                          style={{
                            background: 'rgba(204,120,92,0.1)',
                            border: '1px solid rgba(204,120,92,0.2)',
                            color: 'var(--accent)',
                            borderRadius: 'var(--r-pill)',
                            padding: '2px 8px',
                            fontSize: '10.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          <Edit3 width={11} height={11} />
                          <span>Edit</span>
                        </button>
                      )}
                    </div>
                  )}

                  {user ? (
                    <>
                      {user.email && (
                        <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                          {user.email}
                        </div>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--green)', fontWeight: 600 }}>
                          <ShieldCheck width={13} height={13} />
                          <span>{isGoogleUser ? 'Google Account' : 'Email Verified'}</span>
                        </div>
                        <span style={{ color: 'var(--border)' }}>•</span>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar width={12} height={12} />
                          <span>Joined {memberSince}</span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '2px 0 0', lineHeight: 1.45 }}>
                      Sign in to save your watch history, bookmarks, and profile across devices.
                    </p>
                  )}
                </div>
              </div>

              <div className="profile-signout-wrap">
                {user ? (
                  <button
                    onClick={() => {
                      authClient.signOut().catch(() => {});
                      setActiveSyncUser(null);
                      setUser(null);
                      setUserName('Student');
                      setWatchedUrls(new Set());
                      setLastPlayed(null);
                      setIsAuthCompulsory(false);
                      setIsAuthOpen(false);
                    }}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 'var(--r-md)',
                      background: 'rgba(239,68,68,0.08)',
                      color: '#ef4444',
                      border: '1px solid rgba(239,68,68,0.28)',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'background 0.2s',
                    }}
                  >
                    Sign Out
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setIsAuthCompulsory(false);
                      setIsAuthOpen(true);
                    }}
                    className="btn-primary"
                    style={{ padding: '8px 18px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <LogIn width={14} height={14} />
                    <span>Sign In</span>
                  </button>
                )}
              </div>
            </div>

            {/* 2. Quick Study Stats (3 small stat cards) */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '14px',
              marginBottom: '20px',
            }}>
              {[
                { label: 'Lectures Watched', value: watchedCount, icon: CheckCircle2, color: 'var(--green)' },
                { label: 'Saved Videos', value: user ? totalSavedCount : 0, icon: Play, color: 'var(--accent)' },
                { label: 'Bookmarked Batches', value: user ? bookmarkedCount : 0, icon: BookmarkCheck, color: '#f59e0b' },
              ].map((stat) => {
                const StatIcon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    style={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--r-xl)',
                      padding: '18px 20px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                      boxShadow: 'var(--sh-card)',
                      opacity: user ? 1 : 0.78,
                    }}
                  >
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: 'var(--r-lg)',
                        background: 'var(--bg-card-subtle)',
                        color: stat.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <StatIcon width={19} height={19} />
                    </div>
                    <div>
                      <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text)', lineHeight: 1.15 }}>
                        {stat.value}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {stat.label}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 2b. App Theme (Stumaa Terracotta vs Sturple Dark Mode Only) */}
            <div
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--r-xl)',
                padding: '20px 24px',
                boxShadow: 'var(--sh-card)',
                marginBottom: '20px',
              }}
            >
              <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text)', marginBottom: '4px' }}>
                App Theme
              </div>
              <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', margin: '0 0 14px' }}>
                Choose between classic Stumaa (Terracotta) and Sturple (Dark Mode Only).
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => handleSelectBrandTheme('default')}
                  style={{
                    flex: '1 1 180px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px 16px',
                    borderRadius: 'var(--r-lg)',
                    border: `1.5px solid ${brandTheme === 'default' ? '#cc785c' : 'var(--border)'}`,
                    background: brandTheme === 'default' ? 'rgba(204,120,92,0.12)' : 'var(--bg-card-subtle)',
                    color: 'var(--text)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ width: '34px', height: '34px', borderRadius: '50%', background: '#cc785c', flexShrink: 0, display: 'inline-block' }} />
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700 }}>Stumaa</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>Terracotta</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectBrandTheme('stumaa')}
                  style={{
                    flex: '1 1 180px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px 16px',
                    borderRadius: 'var(--r-lg)',
                    border: `1.5px solid ${brandTheme === 'stumaa' ? '#a855f7' : 'var(--border)'}`,
                    background: brandTheme === 'stumaa' ? 'rgba(168,85,247,0.16)' : 'var(--bg-card-subtle)',
                    color: 'var(--text)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <img
                    src="/themes/stumaa-lotus.jpg"
                    alt="Sturple"
                    style={{ width: '34px', height: '34px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '1px solid rgba(168,85,247,0.5)' }}
                  />
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700 }}>Sturple</div>
                    <div style={{ fontSize: '11px', color: '#a855f7', fontWeight: 600 }}>Dark Mode Only</div>
                  </div>
                </button>
              </div>
            </div>

            {/* 3. Target Exam / Track Preference */}
            <div
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--r-xl)',
                padding: '20px 24px',
                boxShadow: 'var(--sh-card)',
                marginBottom: user ? '20px' : '0',
              }}
            >
              <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text)', marginBottom: '4px' }}>
                Target Exam Preference
              </div>
              <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', margin: '0 0 14px' }}>
                Choose your primary study track for quick focus across the portal.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {(
                  [
                    { id: 'ssc-banking', label: 'SSC / Banking' },
                    { id: 'gate-ece', label: 'GATE ECE' },
                    { id: 'all', label: 'Both (All Tracks)' },
                  ] as const
                ).map((opt) => {
                  const active = primaryTrack === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setPrimaryTrack(opt.id);
                        try {
                          localStorage.setItem('stutosed_primary_track_v1', opt.id);
                        } catch {}
                      }}
                      style={{
                        padding: '8px 16px',
                        borderRadius: 'var(--r-pill)',
                        border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                        background: active ? 'rgba(204,120,92,0.14)' : 'var(--bg-card-subtle)',
                        color: active ? 'var(--accent)' : 'var(--text-muted)',
                        fontSize: '13px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Account & Security (Logged-in only) */}
            {user && (
              <div
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-xl)',
                  padding: '20px 24px',
                  boxShadow: 'var(--sh-card)',
                }}
              >
                <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text)', marginBottom: '12px' }}>
                  Account &amp; Security
                </div>

                {isGoogleUser ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-muted)' }}>
                      <ShieldCheck width={16} height={16} color="var(--green)" />
                      <span>Signed in with Google ({user.email})</span>
                    </div>
                  </div>
                ) : (
                  <div>
                    {!showChangePassword ? (
                      <button
                        type="button"
                        onClick={() => {
                          setShowChangePassword(true);
                          setPasswordStatus(null);
                        }}
                        style={{
                          padding: '8px 16px',
                          borderRadius: 'var(--r-md)',
                          background: 'var(--bg-card-subtle)',
                          border: '1px solid var(--border)',
                          color: 'var(--text)',
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Change Password
                      </button>
                    ) : (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          setPasswordStatus(null);
                          if (newPasswordInput.length < 8) {
                            setPasswordStatus({ text: 'New password must be at least 8 characters.', ok: false });
                            return;
                          }
                          try {
                            const res = await (authClient as any).changePassword({
                              currentPassword: currentPasswordInput,
                              newPassword: newPasswordInput,
                              revokeOtherSessions: false,
                            });
                            if (res?.error) {
                              setPasswordStatus({ text: res.error.message || 'Could not update password.', ok: false });
                            } else {
                              setPasswordStatus({ text: 'Password updated successfully.', ok: true });
                              setCurrentPasswordInput('');
                              setNewPasswordInput('');
                            }
                          } catch {
                            setPasswordStatus({ text: 'Could not update password.', ok: false });
                          }
                        }}
                        style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxWidth: '360px' }}
                      >
                        <input
                          type="password"
                          required
                          value={currentPasswordInput}
                          onChange={(e) => setCurrentPasswordInput(e.target.value)}
                          placeholder="Current password"
                          className="auth-input-field"
                        />
                        <input
                          type="password"
                          required
                          value={newPasswordInput}
                          onChange={(e) => setNewPasswordInput(e.target.value)}
                          placeholder="New password (min. 8 characters)"
                          className="auth-input-field"
                        />
                        {passwordStatus && (
                          <div style={{ fontSize: '12px', color: passwordStatus.ok ? 'var(--green)' : '#ef4444' }}>
                            {passwordStatus.text}
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="submit"
                            style={{
                              padding: '8px 16px',
                              borderRadius: 'var(--r-md)',
                              background: 'var(--accent)',
                              color: '#ffffff',
                              border: 'none',
                              fontSize: '13px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Update Password
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowChangePassword(false)}
                            style={{
                              padding: '8px 14px',
                              borderRadius: 'var(--r-md)',
                              background: 'var(--bg-card-subtle)',
                              border: '1px solid var(--border)',
                              color: 'var(--text-muted)',
                              fontSize: '13px',
                              cursor: 'pointer',
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
          );
        })()}

        {/* ============================================================
            VIEW 4: HELP & COMMUNITY VIEW
            ============================================================ */}
        {activeView === 'help' && (
          <div className="animate-fade-in help-page-container">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <HelpCircle width={22} height={22} color="var(--accent)" />
              <h1 className="help-page-title">
                Help & Community Support
              </h1>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* LEFT COLUMN (7 cols): Frequently Asked Questions Accordion */}
              <div className="lg:col-span-7">
                <div
                  className="bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--r-xl)] p-5 sm:p-6"
                  style={{ boxShadow: 'var(--sh-card)' }}
                >
                  <h2 className="help-card-title" style={{ marginBottom: '14px' }}>
                    Frequently Asked Questions
                  </h2>

                  <div className="flex flex-col divide-y divide-[var(--border)]">
                    {[
                      {
                        q: '1. Is everything on this website really 100% free?',
                        a: 'Yes! All lectures, PDF notes, and resources are curated and accessible completely free with no subscriptions or paywalls.',
                      },
                      {
                        q: '2. Why is student login required?',
                        a: 'Creating a student account syncs your watched lecture history, saved videos, bookmarked batches, and last-played lectures across all your devices securely.',
                      },
                      {
                        q: '3. How do I report a broken video link or missing notes?',
                        a: 'You can directly report any broken link to the developer via Telegram @chatstubot or check updates in our official Telegram channel for quick resolution.',
                      },
                      {
                        q: '4. Can I watch lectures offline or on mobile?',
                        a: 'You can use the Stutosed Android app or bookmark your favorite batches in My Library so you can resume right where you left off on any device.',
                      },
                    ].map((item, idx) => {
                      const isOpen = openFaqIndex === idx;
                      return (
                        <div key={item.q} className="py-3.5 first:pt-1 last:pb-1">
                          <button
                            type="button"
                            onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                            aria-expanded={isOpen}
                            className="w-full flex items-center justify-between gap-3 text-left cursor-pointer bg-transparent border-0 p-0"
                          >
                            <span className="faq-question" style={{ margin: 0 }}>
                              {item.q}
                            </span>
                            <ChevronDown
                              width={16}
                              height={16}
                              className={`shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${
                                isOpen ? 'rotate-180 text-[var(--accent)]' : ''
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <p className="faq-answer" style={{ marginTop: '8px', paddingRight: '20px' }}>
                              {item.a}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN (5 cols): Community Channels + Privacy & Terms */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                {/* Direct Community Channels */}
                <div
                  className="bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--r-xl)] p-5 sm:p-6"
                  style={{ boxShadow: 'var(--sh-card)' }}
                >
                  <h2 className="help-card-title" style={{ marginBottom: '14px' }}>
                    Connect Directly with Community
                  </h2>

                  <div className="flex flex-col gap-2.5">
                    {/* Official Telegram Channel */}
                    <a
                      href="https://t.me/stutosed"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-black/[0.025] dark:bg-white/[0.04] px-3.5 py-3 no-underline transition-all duration-150 hover:border-[#229ED9]/45 hover:bg-[#229ED9]/[0.06]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-[#229ED9]/15 text-[#229ED9] flex items-center justify-center shrink-0">
                          <Send width={17} height={17} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[var(--text)] leading-tight">
                            Official Telegram Channel
                          </div>
                          <div className="text-[11.5px] text-[var(--text-muted)] mt-0.5 truncate">
                            New batch alerts, lecture drops & PDF updates
                          </div>
                        </div>
                      </div>
                      <ArrowRight width={15} height={15} className="shrink-0 text-[var(--text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#229ED9]" />
                    </a>

                    {/* Contact Developer DM */}
                    <a
                      href="https://t.me/chatstubot"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-black/[0.025] dark:bg-white/[0.04] px-3.5 py-3 no-underline transition-all duration-150 hover:border-[var(--accent)]/45 hover:bg-[var(--accent)]/[0.06]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-[var(--accent)]/15 text-[var(--accent)] flex items-center justify-center shrink-0">
                          <MessageSquare width={17} height={17} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[var(--text)] leading-tight">
                            Contact Developer (@chatstubot)
                          </div>
                          <div className="text-[11.5px] text-[var(--text-muted)] mt-0.5 truncate">
                            Report broken links & request missing lectures
                          </div>
                        </div>
                      </div>
                      <ArrowRight width={15} height={15} className="shrink-0 text-[var(--text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                    </a>

                    {/* Discord Community (Dimmed / Coming Soon) */}
                    <div
                      aria-disabled="true"
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-black/[0.02] dark:bg-white/[0.02] px-3.5 py-3 opacity-50 cursor-not-allowed select-none"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-neutral-500/15 text-neutral-500 dark:text-neutral-400 flex items-center justify-center shrink-0">
                          <ExternalLink width={16} height={16} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[var(--text)] leading-tight">
                            Discord Community
                          </div>
                          <div className="text-[11.5px] text-[var(--text-muted)] mt-0.5 truncate">
                            Peer study groups & doubt discussions
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] text-[var(--text-muted)]">
                        Soon
                      </span>
                    </div>
                  </div>
                </div>

                {/* Legal & Privacy Center */}
                <div
                  className="bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--r-xl)] p-5 sm:p-6"
                  style={{ boxShadow: 'var(--sh-card)' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <ShieldCheck width={17} height={17} color="var(--green)" />
                    <h2 className="help-card-title" style={{ margin: 0 }}>
                      Privacy, Transparency & Terms
                    </h2>
                  </div>
                  <p className="faq-answer" style={{ marginBottom: '14px' }}>
                    stutosed is built on strict student-first principles. We do not sell personal data, we do not host ads, and we respect educational fair use guidelines.
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      onClick={() => setPrivacyModalState({ isOpen: true, tab: 'privacy' })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-black/[0.03] dark:bg-white/[0.04] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--text)] hover:border-[var(--accent)]/45 transition-colors cursor-pointer"
                    >
                      <ShieldCheck width={13} height={13} className="text-[var(--green)]" />
                      <span>Read Privacy Policy</span>
                    </button>
                    <button
                      onClick={() => setPrivacyModalState({ isOpen: true, tab: 'terms' })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-black/[0.03] dark:bg-white/[0.04] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--text)] hover:border-[var(--accent)]/45 transition-colors cursor-pointer"
                    >
                      <Scale width={13} height={13} className="text-[var(--accent)]" />
                      <span>Terms & Conditions</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* UPGRADED MULTI-COLUMN FOOTER (Hidden on Home) */}
        {activeView !== 'home' && (
        <footer
          id="site-footer"
          style={{
            background: 'var(--bg-card)',
            borderTop: '1px solid var(--border)',
            padding: '48px 24px 32px',
            marginTop: 'auto',
          }}
        >
          <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '40px',
                paddingBottom: '36px',
                borderBottom: '1px solid var(--border)',
              }}
            >
              {/* Column 1: Brand & Tagline */}
              {/* Column 1: Brand & Tagline */}
              <div style={{ textAlign: 'left' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontFamily: 'var(--font-display)',
                    fontSize: '22px',
                    fontWeight: 700,
                    color: 'var(--text)',
                    marginBottom: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <svg className="brand-spike" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="3.5" fill="currentColor" />
                      <circle cx="12" cy="12" r="6.5" stroke="currentColor" strokeWidth="1.2" />
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="0.8" />
                      <path d="M12 3.5V1M12 20.5v2.5M3.5 12H1M20.5 12h2.5M6 6L4 4M18 18l2 2M6 18l-2 2M18 6l2-2" />
                    </svg>
                    <span>stutosed</span>
                  </div>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6, margin: '0 0 16px', maxWidth: '300px', textAlign: 'left' }}>
                  Free, ad-free study portal providing structured lectures, curated video series, and verified PDF notes for competitive exams & B.Tech curricula.
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-dim)', textAlign: 'left' }}>
                  <ShieldCheck width={14} height={14} style={{ color: 'var(--green)', flexShrink: 0 }} />
                  <span>Non-Commercial Student Platform</span>
                </div>
              </div>

              {/* Column 2: Navigation Tracks */}
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.6px', fontWeight: 700, color: 'var(--text)', marginBottom: '16px', textAlign: 'left' }}>
                  Learning Tracks
                </div>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'left' }}>
                  <li>
                    <button onClick={() => handleViewChange('gov-exams')} className="footer-link-btn">
                      <Landmark width={14} height={14} style={{ color: 'var(--govt-indigo)', flexShrink: 0 }} />
                      <span>Government Exams (SSC CGL/CHSL)</span>
                    </button>
                  </li>
                  <li>
                    <button onClick={() => handleViewChange('cat-gate')} className="footer-link-btn">
                      <Cpu width={14} height={14} style={{ color: '#f59e0b', flexShrink: 0 }} />
                      <span>GATE Engineering (ECE Made Easy)</span>
                    </button>
                  </li>
                  <li>
                    <button onClick={() => handleViewChange('help')} className="footer-link-btn">
                      <HelpCircle width={14} height={14} style={{ flexShrink: 0 }} />
                      <span>Help Center & FAQs</span>
                    </button>
                  </li>
                </ul>
              </div>

              {/* Column 3: Community & Social Channels */}
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.6px', fontWeight: 700, color: 'var(--text)', marginBottom: '16px', textAlign: 'left' }}>
                  Community & Connect
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <a
                    href="https://t.me/stutosed"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 14px',
                      borderRadius: 'var(--r-md)',
                      background: 'var(--bg)',
                      border: '1px solid var(--border)',
                      fontSize: '13px',
                      fontWeight: 600,
                      color: 'var(--text)',
                      transition: 'all 0.2s',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Send width={14} height={14} style={{ color: '#229ED9', flexShrink: 0 }} />
                      <span>Telegram Channel</span>
                    </div>
                    <ExternalLink width={13} height={13} style={{ color: 'var(--text-dim)', flexShrink: 0 }} />
                  </a>

                  <a
                    href="https://t.me/chatstubot"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 14px',
                      borderRadius: 'var(--r-md)',
                      background: 'var(--bg)',
                      border: '1px solid var(--border)',
                      fontSize: '13px',
                      fontWeight: 600,
                      color: 'var(--text)',
                      transition: 'all 0.2s',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <MessageSquare width={14} height={14} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                      <span>Contact Developer</span>
                    </div>
                    <ExternalLink width={13} height={13} style={{ color: 'var(--text-dim)', flexShrink: 0 }} />
                  </a>
                </div>
              </div>
            </div>

            {/* Bottom credits */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px', paddingTop: '24px', fontSize: '12px', color: 'var(--text-dim)', textAlign: 'left' }}>
              <div style={{ textAlign: 'left' }}>
                © {new Date().getFullYear()} stutosed. Designed for students. All course content belongs to respective educators.
              </div>
              <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setPrivacyModalState({ isOpen: true, tab: 'privacy' })}
                  className="footer-credit-btn"
                >
                  Privacy Policy
                </button>
                <span style={{ color: 'var(--border)' }}>•</span>
                <button
                  onClick={() => setPrivacyModalState({ isOpen: true, tab: 'terms' })}
                  className="footer-credit-btn"
                >
                  Terms of Service
                </button>
                <span style={{ color: 'var(--border)' }}>•</span>
                <button
                  onClick={() => handleViewChange('help')}
                  className="footer-credit-btn"
                >
                  Support & Help Center
                </button>
              </div>
            </div>
          </div>
        </footer>
        )}
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        activeView={activeView}
        onSelectView={(v) => handleViewChange(v)}
        onOpenAuth={() => {
          setIsAuthCompulsory(false);
          setIsAuthOpen(true);
        }}
        user={user}
        isHidden={Boolean(selectedCourse || pdfModalData)}
      />

      {/* Course View Modal */}
      {selectedCourse && (
        <CourseModal
          course={selectedCourse}
          onClose={handleCloseCourse}
          onPlayVideo={handlePlayVideo}
          onOpenPdf={handleOpenPdf}
          watchedUrls={watchedUrls}
          initialFolderTabId={openFolderId}
          onFolderTabChange={handleFolderTabChange}
          theme={theme}
        />
      )}


      {/* PDF Viewer Modal */}
      {pdfModalData && (
        <PdfViewerModal
          item={pdfModalData.item}
          courseName={selectedCourse?.name || 'Lecture Notes'}
          onClose={() => setPdfModalData(null)}
          playlist={pdfModalData.playlist}
          currentIndex={pdfModalData.currentIndex}
          onNavigate={(newIdx) => {
            if (pdfModalData.playlist && pdfModalData.playlist[newIdx]) {
              const nextItem = pdfModalData.playlist[newIdx];
              handleMarkWatched(nextItem.url, selectedCourse?.id, nextItem.label);
              setPdfModalData({
                ...pdfModalData,
                item: nextItem,
                currentIndex: newIdx,
              });
            }
          }}
        />
      )}

      {/* Student Profile / Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        isCompulsory={isAuthCompulsory}
        onClose={() => setIsAuthOpen(false)}
        user={user}
        onSignOut={() => {
          authClient.signOut().catch(() => {});
          setActiveSyncUser(null);
          setUser(null);
          setUserName('Student');
          setWatchedUrls(new Set());
          setLastPlayed(null);
          setIsAuthCompulsory(false);
          setIsAuthOpen(false);
        }}
      />

      {/* Privacy Policy & Terms of Service Modal */}
      <PrivacyTermsModal
        isOpen={privacyModalState.isOpen}
        initialTab={privacyModalState.tab}
        onClose={() => setPrivacyModalState((prev) => ({ ...prev, isOpen: false }))}
      />

    </div>
  );
}
