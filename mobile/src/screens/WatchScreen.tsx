import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
  BackHandler,
  StatusBar,
  ScrollView,
  Image,
  Linking,
  Share,
  Animated,
  Easing,
  Modal,
  Pressable,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { WebView } from 'react-native-webview';
import type {
  ShouldStartLoadRequest,
  WebViewMessageEvent,
} from 'react-native-webview/lib/WebViewTypes';
import * as ScreenOrientation from 'expo-screen-orientation';
import { BlurView } from 'expo-blur';
import { RootStackParamList, LectureItem, ServerOption } from '../types';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../lib/config';
import { loadCourseDetails } from '../data/coursesData';
import { resolveMobileMedia, fetchResolvedStreamUrl, getWorkerProxyUrl } from '../lib/streamResolver';
import { VideoView, useVideoPlayer } from 'expo-video';
import { LectureRow } from '../components/LectureRow';
import { HomeHaloBackground } from '../components/HomeHaloBackground';
import { spacing, radii } from '../theme/spacing';
import {
  ArrowLeft,
  RefreshCw,
  Maximize2,
  Minimize2,
  FileText,
  Bookmark,
  BookmarkCheck,
  FolderPlus,
  FolderHeart,
  Share2,
  Send,
  Download,
  ExternalLink,
  ListVideo,
  ThumbsUp,
  ThumbsDown,
  MoreHorizontal,
  Flag,
} from 'lucide-react-native';

type WatchRouteProp = RouteProp<RootStackParamList, 'Watch'>;

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isPdfLecture(item: LectureItem): boolean {
  return (
    item.type === 'pdf' ||
    item.category === 'pdfs' ||
    (item.url || '').toLowerCase().endsWith('.pdf')
  );
}

const AD_BLOCK_HOST_FRAGMENTS = [
  'decafeligiblyhad',
  'doubleclick.net',
  'googlesyndication',
  'popads',
  'popcash',
  'propellerads',
  'adsterra',
  'exoclick',
  'clickadu',
  'trafficjunky',
  'hilltopads',
  'juicyads',
  'ad-maven',
  'admaven',
  'monetag',
  'richads',
  'onclickalgo',
  'onclkds',
  'pushance',
  'acscdn',
  'tsyndicate',
  'realsrv',
  'adskeeper',
  'mgid',
  'taboola',
  'outbrain',
  'histats',
  'mc.yandex.ru',
  '1xbet',
  'mostbet',
  'parimatch',
  'bet365',
];

const AD_BLOCK_BEFORE_LOAD_JS = `
(function() {
  if (window.__stutosedAdBlock) return;
  window.__stutosedAdBlock = true;

  var AD_FRAGMENTS = [
    'acscdn.com', 'aclib', 'decafeligiblyhad', 'doubleclick.net', 'googlesyndication',
    'popads', 'popcash', 'propellerads', 'adsterra', 'exoclick', 'clickadu',
    'trafficjunky', 'hilltopads', 'juicyads', 'ad-maven', 'admaven', 'monetag',
    'richads', 'onclickalgo', 'onclkds', 'pushance', 'tsyndicate', 'realsrv',
    'adskeeper', 'mgid', 'taboola', 'outbrain', 'histats', 'mc.yandex.ru',
    '1xbet', 'mostbet', 'parimatch', 'bet365'
  ];
  function isAdUrl(u) {
    if (!u || typeof u !== 'string') return false;
    var low = u.toLowerCase();
    for (var i = 0; i < AD_FRAGMENTS.length; i++) {
      if (low.indexOf(AD_FRAGMENTS[i]) !== -1) return true;
    }
    return false;
  }

  try {
    window.open = function() { return null; };
    Object.defineProperty(window, 'open', {
      value: function() { return null; },
      writable: false,
      configurable: false
    });
  } catch (e) {}

  try {
    var noop = function() {};
    var fakeAclib = {
      runAutoTag: noop,
      runPop: noop,
      runBanner: noop,
      runInPagePush: noop,
      runInterstitial: noop,
      runVideoSlider: noop,
      runNative: noop,
      runOverlay: noop
    };
    Object.defineProperty(window, 'aclib', {
      get: function() { return fakeAclib; },
      set: noop,
      configurable: false
    });
  } catch (e) {}

  try {
    var origParse = JSON.parse;
    JSON.parse = function(text, reviver) {
      var res = origParse.call(this, text, reviver);
      if (res && typeof res === 'object' && !Array.isArray(res)) {
        if ('vast_ads' in res) res.vast_ads = null;
        if ('vast_provider' in res) res.vast_provider = null;
        if ('pop_ads' in res) res.pop_ads = null;
        if ('popup_url' in res) res.popup_url = null;
        if ('ad_url' in res) res.ad_url = null;
      }
      return res;
    };
  } catch (e) {}

  try {
    var origCreate = Document.prototype.createElement;
    Document.prototype.createElement = function(tagName, options) {
      var el = origCreate.call(this, tagName, options);
      if (typeof tagName === 'string' && tagName.toLowerCase() === 'script') {
        var origSetAttr = el.setAttribute;
        el.setAttribute = function(k, v) {
          if (k && k.toLowerCase() === 'src' && isAdUrl(v)) {
            return;
          }
          return origSetAttr.call(this, k, v);
        };
        try {
          var desc = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, 'src');
          if (desc && desc.set) {
            Object.defineProperty(el, 'src', {
              get: function() { return desc.get ? desc.get.call(this) : ''; },
              set: function(v) {
                if (isAdUrl(v)) return;
                desc.set.call(this, v);
              },
              configurable: true
            });
          }
        } catch (e2) {}
      }
      return el;
    };
  } catch (e) {}

  document.addEventListener('click', function(e) {
    var el = e.target && e.target.closest ? e.target.closest('a') : null;
    if (!el) return;
    var href = el.getAttribute('href') || '';
    var target = (el.getAttribute('target') || '').toLowerCase();
    if (target === '_blank' || isAdUrl(href)) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
})();
true;
`;

const FULLSCREEN_BRIDGE_JS = `
(function() {
  if (window.__stutosedFsHooked) return;
  window.__stutosedFsHooked = true;
  function notifyFs() {
    var active = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement);
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'fullscreen', active: active }));
    }
  }
  document.addEventListener('fullscreenchange', notifyFs, true);
  document.addEventListener('webkitfullscreenchange', notifyFs, true);
  document.addEventListener('mozfullscreenchange', notifyFs, true);
})();
true;
`;

const PDF_SCROLL_BRIDGE_JS = `
(function() {
  if (window.__stutosedPdfScrollHooked) return;
  window.__stutosedPdfScrollHooked = true;
  var lastY = 0;
  var lastSent = null;
  var lastToggleAt = 0;
  var touchStartY = 0;
  var sawScrollEvent = false;
  var activeScroller = null;

  function send(show) {
    if (lastSent === show) return;
    var now = Date.now();
    if (lastSent !== null && now - lastToggleAt < 280) return;
    lastSent = show;
    lastToggleAt = now;
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pdfScroll', show: show }));
    }
  }

  function handleScroll(e) {
    var target = e && e.target;
    var isDoc = !target || target === document || target === document.documentElement || target === document.body;
    var el = isDoc ? (document.scrollingElement || document.documentElement) : target;
    if (!el || typeof el.scrollTop !== 'number') return;

    var maxScroll = (el.scrollHeight || 0) - (el.clientHeight || 0);
    if (maxScroll < 40) return;

    if (!activeScroller || activeScroller !== el) {
      var prevMax = activeScroller ? ((activeScroller.scrollHeight || 0) - (activeScroller.clientHeight || 0)) : 0;
      if (maxScroll >= prevMax) {
        activeScroller = el;
        lastY = el.scrollTop;
      } else {
        return;
      }
    }

    sawScrollEvent = true;
    var y = el.scrollTop;
    if (y <= 12) {
      lastY = y;
      send(true);
      return;
    }
    var diff = y - lastY;
    if (diff > 36) {
      lastY = y;
      send(false);
    } else if (diff < -36) {
      lastY = y;
      send(true);
    }
  }

  document.addEventListener('scroll', handleScroll, true);
  window.addEventListener('scroll', handleScroll, true);

  document.addEventListener('touchstart', function(e) {
    if (e.touches && e.touches.length === 1) {
      touchStartY = e.touches[0].clientY;
    }
  }, { passive: true });

  document.addEventListener('touchmove', function(e) {
    if (sawScrollEvent) return;
    if (e.touches && e.touches.length === 1) {
      var dy = e.touches[0].clientY - touchStartY;
      if (dy < -28) {
        touchStartY = e.touches[0].clientY;
        send(false);
      } else if (dy > 28) {
        touchStartY = e.touches[0].clientY;
        send(true);
      }
    }
  }, { passive: true });

  // Clean PDF.js fit-to-width & hide duplicate PDF.js top toolbar
  if (location.hostname.indexOf('mozilla.github.io') !== -1) {
    try {
      var pdfjsStyle = document.getElementById('stutosed-pdfjs-style');
      if (!pdfjsStyle) {
        pdfjsStyle = document.createElement('style');
        pdfjsStyle.id = 'stutosed-pdfjs-style';
        pdfjsStyle.textContent = [
          '.toolbar { display: none !important; }',
          '#viewerContainer { top: 0 !important; inset-block-start: 0 !important; background: #000000 !important; }',
          '#outerContainer, body { background: #000000 !important; }',
          '.pdfViewer .page { margin: 4px auto !important; border: none !important; }'
        ].join('\\n');
        (document.head || document.documentElement).appendChild(pdfjsStyle);
      }
    } catch (e) {}
  }

  // Fit-to-width CSS + intermittent blank-screen detection for Google Docs Viewer
  if (location.hostname.indexOf('docs.google.com') !== -1) {
    try {
      var meta = document.querySelector('meta[name="viewport"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'viewport';
        document.head && document.head.appendChild(meta);
      }
      meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes';

      var fitStyle = document.getElementById('stutosed-pdf-fit-style');
      if (!fitStyle) {
        fitStyle = document.createElement('style');
        fitStyle.id = 'stutosed-pdf-fit-style';
        fitStyle.textContent = [
          'html, body { width: 100% !important; margin: 0 !important; padding: 0 !important; overflow-x: hidden !important; }',
          '.ndfHFb-c4YZDc-cYSp0e-s2gQvd, .ndfHFb-c4YZDc-cYSp0e-DARUcf, .ndfHFb-c4YZDc-cYSp0e-DARUcf-RJLb9c { width: 100% !important; max-width: 100% !important; left: 0 !important; margin-left: 0 !important; margin-right: 0 !important; padding-left: 0 !important; padding-right: 0 !important; }',
          '.ndfHFb-c4YZDc-C7uZwb-LgbsSe, .ndfHFb-c4YZDc-C7uZwb-LgbsSe img, .ndfHFb-c4YZDc-cYSp0e-DARUcf-RJLb9c img { width: 100% !important; max-width: 100% !important; height: auto !important; }'
        ].join('\\n');
        (document.head || document.documentElement).appendChild(fitStyle);
      }
    } catch (e) {}

    setTimeout(function() {
      try {
        var textLen = (document.body && document.body.innerText ? document.body.innerText.trim().length : 0);
        var hasContent = document.querySelectorAll('img, canvas, iframe, [role="document"], .ndfHFb-c4YZDc-cYSp0e-DARUcf').length > 0;
        if (!hasContent && textLen === 0 && window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pdfBlank' }));
        }
      } catch (e) {}
    }, 1500);
  }
})();
true;
`;

export const WatchScreen: React.FC = () => {
  const route = useRoute<WatchRouteProp>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const {
    bookmarks,
    savedVideos,
    markLectureWatched,
    recordCourseMemory,
    toggleCourseBookmark,
    toggleSaveVideo,
  } = useAuth();

  const { lecture: initialLecture, courseId, courseTitle, tabId, playlist: paramPlaylist, initialIndex } =
    route.params;

  const [playlist, setPlaylist] = useState<LectureItem[]>(
    paramPlaylist && paramPlaylist.length > 0 ? paramPlaylist : [initialLecture]
  );
  const [currentIdx, setCurrentIdx] = useState<number>(
    paramPlaylist && paramPlaylist.length > 0 ? Math.max(0, initialIndex || 0) : 0
  );

  // If opened from Home/Library without playlist, hydrate the full section playlist from course catalog
  useEffect(() => {
    if (paramPlaylist && paramPlaylist.length > 1) {
      setPlaylist(paramPlaylist);
      setCurrentIdx(Math.max(0, initialIndex || 0));
      return;
    }
    if (!courseId || isPdfLecture(initialLecture)) return;

    let active = true;
    loadCourseDetails(courseId).then((course) => {
      if (!active || !course) return;
      let candidateItems: LectureItem[] = [];
      if (course.tabs && course.tabs.length > 0) {
        const matchedTab =
          (tabId ? course.tabs.find((t) => t.id === tabId) : null) ||
          course.tabs.find((t) =>
            t.items.some(
              (it) =>
                (it.id && it.id === initialLecture.id) ||
                (it.url && it.url === initialLecture.url)
            )
          ) ||
          course.tabs[0];
        candidateItems = (matchedTab?.items || []).filter((i) => !isPdfLecture(i));
      } else if (course.isPratham && course.prathamBySubject) {
        const list =
          (tabId ? course.prathamBySubject[tabId] : null) ||
          Object.values(course.prathamBySubject).find((arr) =>
            arr.some((it) => it.url === initialLecture.url)
          ) ||
          [];
        candidateItems = list.filter((i) => !isPdfLecture(i));
      }

      if (candidateItems.length > 0) {
        const foundIdx = candidateItems.findIndex(
          (it) =>
            (initialLecture.id && it.id === initialLecture.id) ||
            (initialLecture.url && it.url === initialLecture.url)
        );
        setPlaylist(candidateItems);
        if (foundIdx >= 0) setCurrentIdx(foundIdx);
      }
    });

    return () => {
      active = false;
    };
  }, [courseId, tabId, initialLecture, paramPlaylist, initialIndex]);

  const lecture = playlist[currentIdx] || initialLecture;

  const [selectedServerIdx, setSelectedServerIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [webViewKey, setWebViewKey] = useState(0);
  const [isManualFullscreen, setIsManualFullscreen] = useState(false);
  const webViewRef = useRef<React.ComponentRef<typeof WebView>>(null);
  const [apiStreamUrl, setApiStreamUrl] = useState<string | null>(null);
  const [nativeFallbackToWebView, setNativeFallbackToWebView] = useState(false);
  const [embedFallbackToInlineHtml, setEmbedFallbackToInlineHtml] = useState(false);
  const [pdfLoadError, setPdfLoadError] = useState(false);
  const [pdfRetryCount, setPdfRetryCount] = useState(0);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const sheetBackdropAnim = useRef(new Animated.Value(0)).current;
  const sheetSlideAnim = useRef(new Animated.Value(360)).current;

  const openMoreMenu = useCallback(() => {
    sheetBackdropAnim.stopAnimation();
    sheetSlideAnim.stopAnimation();
    sheetBackdropAnim.setValue(0);
    sheetSlideAnim.setValue(360);
    setMoreMenuOpen(true);
    Animated.parallel([
      Animated.timing(sheetBackdropAnim, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(sheetSlideAnim, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [sheetBackdropAnim, sheetSlideAnim]);

  const closeMoreMenu = useCallback(
    (after?: () => void) => {
      Animated.parallel([
        Animated.timing(sheetBackdropAnim, {
          toValue: 0,
          duration: 150,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(sheetSlideAnim, {
          toValue: 360,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setMoreMenuOpen(false);
        if (after) after();
      });
    },
    [sheetBackdropAnim, sheetSlideAnim]
  );
  const [likesCount, setLikesCount] = useState(0);
  const [dislikesCount, setDislikesCount] = useState(0);
  const [userReaction, setUserReaction] = useState<'like' | 'dislike' | null>(null);
  const clientIdRef = useRef<string>('');
  const [pdfChromeVisible, setPdfChromeVisible] = useState(true);
  const [pdfChromeHeight, setPdfChromeHeight] = useState(106);
  const pdfHeaderAnim = useRef(new Animated.Value(1)).current;
  const lastPdfScrollYRef = useRef(0);

  const setPdfHeaderShown = useCallback(
    (show: boolean) => {
      setPdfChromeVisible((prev) => {
        if (prev === show) return prev;
        Animated.timing(pdfHeaderAnim, {
          toValue: show ? 1 : 0,
          duration: 240,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
          useNativeDriver: true,
        }).start();
        return show;
      });
    },
    [pdfHeaderAnim]
  );

  // Native video player (expo-video) for direct HLS/MP4 streams
  const videoPlayer = useVideoPlayer('', (p) => {
    p.loop = false;
    p.preservesPitch = true;
  });

  // EdgA bypasses Abyss broken ServiceWorker (/sw.import.v3.js) and serves direct mp4_native streams to JWPlayer
  const webViewUserAgent =
    'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36 EdgA/126.0.0.0';

  const isLandscape = width > height;
  const isExpandedPlayer = isLandscape || isManualFullscreen;

  const servers: ServerOption[] = useMemo(() => {
    if (!lecture.servers || lecture.servers.length === 0) return [];
    const seen = new Set<string>();
    const out: ServerOption[] = [];
    for (const s of lecture.servers) {
      const k = s.url?.trim().toLowerCase();
      if (k && !seen.has(k)) {
        seen.add(k);
        out.push(s);
      }
    }
    return out;
  }, [lecture]);

  const activeServer = servers[selectedServerIdx] || servers[0] || null;

  const mediaConfig = useMemo(
    () => resolveMobileMedia(lecture, activeServer),
    [lecture, activeServer]
  );

  // Unlock orientation while watching a lecture, restore portrait cleanly on exit
  useEffect(() => {
    ScreenOrientation.unlockAsync().catch(() => {});
    return () => {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
    };
  }, []);

  // Resolve Vidmoly/Earnvids streams via backend API when needed
  useEffect(() => {
    setNativeFallbackToWebView(false);
    setApiStreamUrl(null);

    if (!mediaConfig.needsApiResolution || !mediaConfig.provider || !mediaConfig.code) {
      // Not API-resolved: feed direct URL straight into videoPlayer if native mode
      if (mediaConfig.mode === 'native-video' && mediaConfig.resolvedUrl) {
        videoPlayer.replace({ uri: mediaConfig.resolvedUrl });
        videoPlayer.preservesPitch = true;
        videoPlayer.play();
      }
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    fetchResolvedStreamUrl(mediaConfig.provider, mediaConfig.code, controller.signal)
      .then((url) => {
        if (url) {
          setApiStreamUrl(url);
          videoPlayer.replace({ uri: url });
          videoPlayer.preservesPitch = true;
          videoPlayer.play();
        } else {
          setNativeFallbackToWebView(true);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setNativeFallbackToWebView(true);
          setLoading(false);
        }
      });

    return () => controller.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaConfig]);

  const exitLandscapeFullscreen = useCallback(async () => {
    setIsManualFullscreen(false);
    try {
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
      setTimeout(() => {
        ScreenOrientation.unlockAsync().catch(() => {});
      }, 800);
    } catch {}
  }, []);

  const toggleManualFullscreen = useCallback(async () => {
    if (isExpandedPlayer) {
      await exitLandscapeFullscreen();
    } else {
      try {
        await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
      } catch {}
      setIsManualFullscreen(true);
    }
  }, [isExpandedPlayer, exitLandscapeFullscreen]);

  // Android Back exits landscape fullscreen back to portrait first
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isManualFullscreen) {
        exitLandscapeFullscreen();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [isManualFullscreen, exitLandscapeFullscreen]);

  const watchKey =
    lecture.url ||
    lecture.links?.url ||
    lecture.servers?.[0]?.url ||
    mediaConfig.rawUrl ||
    lecture.id ||
    '';

  const isBookmarked = Boolean(courseId && bookmarks.includes(courseId));
  const isSaved = savedVideos.some(
    (v) => v.id === (lecture.id || watchKey) || v.url === watchKey || v.url === lecture.url
  );

  const reactionKey = useMemo(
    () => `${courseId}:${lecture.id || lecture.label || watchKey}`.slice(0, 480),
    [courseId, lecture.id, lecture.label, watchKey]
  );

  // Sync universal real-time likes/dislikes from Turso DB via /api/v1/reactions
  useEffect(() => {
    if (mediaConfig.mode === 'pdf' || !reactionKey) return;
    let active = true;

    const loadReactions = async () => {
      try {
        if (!clientIdRef.current) {
          let stored = await AsyncStorage.getItem('stutosed_device_client_id');
          if (!stored) {
            stored = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
            await AsyncStorage.setItem('stutosed_device_client_id', stored);
          }
          clientIdRef.current = stored;
        }
        const url = `${API_BASE_URL.replace(/\/+$/, '')}/api/v1/reactions?lectureKey=${encodeURIComponent(
          reactionKey
        )}&clientId=${encodeURIComponent(clientIdRef.current)}`;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok || !active) return;
        const json = await res.json();
        const data = json?.data;
        if (data && active) {
          setLikesCount(Number(data.likes || 0));
          setDislikesCount(Number(data.dislikes || 0));
          setUserReaction(data.userReaction === 'like' || data.userReaction === 'dislike' ? data.userReaction : null);
        }
      } catch {}
    };

    loadReactions();
    const interval = setInterval(loadReactions, 15000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [reactionKey, mediaConfig.mode]);

  const handleToggleReaction = useCallback(
    async (target: 'like' | 'dislike') => {
      const next: 'like' | 'dislike' | 'none' = userReaction === target ? 'none' : target;
      const prev = userReaction;
      const prevLikes = likesCount;
      const prevDislikes = dislikesCount;

      // Optimistic real-time update
      setUserReaction(next === 'none' ? null : next);
      if (prev === 'like') setLikesCount((c) => Math.max(0, c - 1));
      if (prev === 'dislike') setDislikesCount((c) => Math.max(0, c - 1));
      if (next === 'like') setLikesCount((c) => c + 1);
      if (next === 'dislike') setDislikesCount((c) => c + 1);

      try {
        if (!clientIdRef.current) {
          let stored = await AsyncStorage.getItem('stutosed_device_client_id');
          if (!stored) {
            stored = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
            await AsyncStorage.setItem('stutosed_device_client_id', stored);
          }
          clientIdRef.current = stored;
        }
        const res = await fetch(`${API_BASE_URL.replace(/\/+$/, '')}/api/v1/reactions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lectureKey: reactionKey,
            reaction: next,
            clientId: clientIdRef.current,
          }),
        });
        if (res.ok) {
          const json = await res.json();
          const data = json?.data;
          if (data) {
            setLikesCount(Number(data.likes || 0));
            setDislikesCount(Number(data.dislikes || 0));
            setUserReaction(
              data.userReaction === 'like' || data.userReaction === 'dislike'
                ? data.userReaction
                : null
            );
          }
        }
      } catch {
        setUserReaction(prev);
        setLikesCount(prevLikes);
        setDislikesCount(prevDislikes);
      }
    },
    [userReaction, likesCount, dislikesCount, reactionKey]
  );

  const finalNativeStreamUrl =
    mediaConfig.mode === 'native-video' && !nativeFallbackToWebView
      ? mediaConfig.needsApiResolution
        ? apiStreamUrl
        : mediaConfig.resolvedUrl
      : null;

  const isNativeVideoActive = Boolean(finalNativeStreamUrl);
  const isPdfMode = mediaConfig.mode === 'pdf';
  const useIframeWrapper = mediaConfig.mode === 'abyss' || mediaConfig.mode === 'youtube';

  const pdfDirectUrl = mediaConfig.rawUrl || lecture.downloadUrl || lecture.url || '';
  const pdfProxiedUrl = useMemo(
    () => (pdfDirectUrl ? getWorkerProxyUrl(pdfDirectUrl) : ''),
    [pdfDirectUrl]
  );
  const isPdfImageNote = useMemo(() => {
    const check = `${lecture.label || ''} ${pdfDirectUrl}`.toLowerCase();
    return /\.(png|jpe?g|webp)(\?|$)/i.test(check);
  }, [lecture.label, pdfDirectUrl]);

  const activePdfViewerUrl = useMemo(() => {
    if (!pdfDirectUrl) return '';
    return `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(pdfDirectUrl)}`;
  }, [pdfDirectUrl]);

  // Safety auto-dismiss PDF loading spinner so streaming PDFs stay immediately visible
  useEffect(() => {
    if (!isPdfMode || !loading) return;
    const timer = setTimeout(() => setLoading(false), 1800);
    return () => clearTimeout(timer);
  }, [isPdfMode, loading, webViewKey, selectedServerIdx]);

  const handleSelectPlaylistLecture = useCallback(
    (idx: number) => {
      const target = playlist[idx];
      if (!target) return;
      setCurrentIdx(idx);
      setSelectedServerIdx(0);
      setLoading(true);
      setWebViewKey((k) => k + 1);

      const targetKey =
        target.url || target.links?.url || target.servers?.[0]?.url || target.id || '';
      if (targetKey) {
        markLectureWatched(courseId, targetKey, {
          label: target.label,
          courseName: courseTitle,
          thumb: target.thumb || target.preview,
          tabId: tabId || 'videos',
        });
        if (!isPdfLecture(target)) {
          recordCourseMemory({
            courseId,
            courseName: courseTitle,
            lectureTitle: target.label,
            tabId: tabId || 'videos',
            url: targetKey,
            timestamp: Date.now(),
          });
        }
      }
    },
    [playlist, courseId, courseTitle, tabId, markLectureWatched, recordCourseMemory]
  );

  const handleShareLecture = useCallback(async () => {
    try {
      const webShareUrl = `https://web.stutosed.workers.dev/watch?course=${encodeURIComponent(courseId)}&index=${currentIdx}`;
      await Share.share({
        message: `${lecture.label} — ${courseTitle}\n${webShareUrl}`,
        title: lecture.label,
      });
    } catch {}
  }, [courseId, currentIdx, lecture.label, courseTitle]);

  useEffect(() => {
    setEmbedFallbackToInlineHtml(false);
  }, [currentIdx, selectedServerIdx, lecture?.url]);

  const iframeWrapperHtml = useMemo(() => {
    const safeSrc = escapeHtmlAttr(mediaConfig.resolvedUrl);
    return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 100%; height: 100%; background: #000000; overflow: hidden; }
      iframe { width: 100%; height: 100%; border: none; display: block; }
    </style>
  </head>
  <body>
    <iframe
      id="stutosed-player-frame"
      src="${safeSrc}"
      sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
      allowfullscreen
      webkitallowfullscreen
      mozallowfullscreen
    ></iframe>
    <script>
      (function() {
        function notifyFs() {
          var active = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement);
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'fullscreen', active: active }));
          }
        }
        document.addEventListener('fullscreenchange', notifyFs, true);
        document.addEventListener('webkitfullscreenchange', notifyFs, true);
        document.addEventListener('mozfullscreenchange', notifyFs, true);
      })();
    </script>
  </body>
</html>`;
  }, [mediaConfig.resolvedUrl]);

  const embedPageUrl = useMemo(() => {
    if (!mediaConfig.resolvedUrl) return '';
    return `${API_BASE_URL.replace(/\/+$/, '')}/embed?src=${encodeURIComponent(mediaConfig.resolvedUrl)}`;
  }, [mediaConfig.resolvedUrl]);

  const webViewSource = useMemo(() => {
    if (!useIframeWrapper) {
      return { uri: mediaConfig.resolvedUrl };
    }
    if (!embedFallbackToInlineHtml && embedPageUrl) {
      return { uri: embedPageUrl };
    }
    return { html: iframeWrapperHtml, baseUrl: `${API_BASE_URL}/` };
  }, [useIframeWrapper, embedFallbackToInlineHtml, embedPageUrl, iframeWrapperHtml, mediaConfig.resolvedUrl]);

  const handleWebViewMessage = async (event: WebViewMessageEvent) => {
    try {
      const payload = JSON.parse(event.nativeEvent.data || '{}');
      if (payload?.type === 'pdfBlank') {
        if (pdfRetryCount < 2) {
          setPdfRetryCount((c) => c + 1);
          setLoading(true);
          setWebViewKey((k) => k + 1);
        } else {
          setLoading(false);
          setPdfLoadError(true);
        }
        return;
      }
      if (payload?.type === 'pdfScroll' && typeof payload.show === 'boolean') {
        setPdfHeaderShown(payload.show);
        return;
      }
      if (payload?.type === 'fullscreen') {
        if (payload.active) {
          await ScreenOrientation.lockAsync(
            ScreenOrientation.OrientationLock.LANDSCAPE
          ).catch(() => {});
        } else {
          await exitLandscapeFullscreen();
        }
      }
    } catch {}
  };

  const handleShouldStartLoad = (request: ShouldStartLoadRequest): boolean => {
    const reqUrl = (request.url || '').toLowerCase();

    if (AD_BLOCK_HOST_FRAGMENTS.some((frag) => reqUrl.includes(frag))) {
      return false;
    }

    if (useIframeWrapper) {
      if (reqUrl === 'about:blank' || reqUrl.startsWith(API_BASE_URL.toLowerCase())) {
        return true;
      }
      if (request.isTopFrame) {
        return false;
      }
      return true;
    }

    if (
      reqUrl !== 'about:blank' &&
      !reqUrl.startsWith('data:') &&
      !reqUrl.startsWith('blob:')
    ) {
      if (!reqUrl.startsWith('http://') && !reqUrl.startsWith('https://')) {
        return false;
      }
      if (request.isTopFrame !== false) {
        try {
          const reqHost = new URL(reqUrl).hostname;
          const allowedHosts = ['byse', 'vidara', 'ogbnequ', 's1q2105', 'vjobaio', 'abyss', 'hydrax', 'short.icu', 'stutosed', 'youtube', 'youtu.be'];
          const initialHost = mediaConfig.resolvedUrl ? new URL(mediaConfig.resolvedUrl).hostname.toLowerCase() : '';
          if (
            reqHost !== initialHost &&
            !allowedHosts.some((h) => reqHost.includes(h))
          ) {
            return false;
          }
        } catch {}
      }
    }

    return true;
  };

  const playerBoxStyle = isExpandedPlayer
    ? { flex: 1, width: '100%' as const, height: '100%' as const, backgroundColor: '#000000' }
    : { width, height: (width * 9) / 16, backgroundColor: '#000000' };

  useEffect(() => {
    setPdfHeaderShown(true);
    setPdfRetryCount(0);
    setPdfLoadError(false);
    lastPdfScrollYRef.current = 0;
  }, [currentIdx, isExpandedPlayer, setPdfHeaderShown]);

  if (isPdfMode) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.bg }]}
        edges={['top', 'bottom']}
      >
        <StatusBar hidden={false} />

        <View style={{ flex: 1, position: 'relative', overflow: 'hidden', backgroundColor: colors.bg }}>
        {/* Full-Height PDF Reading Canvas: starts right below header via translateY (never resizes -> zero white flash) */}
        <Animated.View
          style={[
            styles.pdfCanvas,
            {
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: colors.bg,
              transform: [
                {
                  translateY: pdfHeaderAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, pdfChromeHeight],
                  }),
                },
              ],
            },
          ]}
        >
          {isPdfImageNote ? (
            <ScrollView
              contentContainerStyle={styles.pdfImageScroll}
              maximumZoomScale={4}
              minimumZoomScale={1}
              centerContent
              scrollEventThrottle={16}
              onScroll={(e) => {
                const y = e.nativeEvent.contentOffset.y;
                if (y <= 16) {
                  lastPdfScrollYRef.current = y;
                  setPdfHeaderShown(true);
                  return;
                }
                const diff = y - lastPdfScrollYRef.current;
                if (diff > 14) {
                  lastPdfScrollYRef.current = y;
                  setPdfHeaderShown(false);
                } else if (diff < -14) {
                  lastPdfScrollYRef.current = y;
                  setPdfHeaderShown(true);
                }
              }}
            >
              <Image
                source={{ uri: pdfDirectUrl || pdfProxiedUrl }}
                style={{ width, height: Math.max(height * 0.78, 420) }}
                resizeMode="contain"
                onLoadEnd={() => setLoading(false)}
              />
            </ScrollView>
          ) : (
            <>
              <WebView
                key={`pdf-${webViewKey}-${selectedServerIdx}`}
                source={{ uri: activePdfViewerUrl }}
                style={[styles.pdfWebView, { backgroundColor: colors.bg }]}
                javaScriptEnabled
                domStorageEnabled
                mixedContentMode="compatibility"
                scalesPageToFit
                setBuiltInZoomControls
                setDisplayZoomControls={false}
                setSupportMultipleWindows={false}
                injectedJavaScript={PDF_SCROLL_BRIDGE_JS}
                injectedJavaScriptForMainFrameOnly={false}
                onMessage={handleWebViewMessage}
                onLoadEnd={() => setLoading(false)}
                onError={() => {
                  setLoading(false);
                  setPdfLoadError(true);
                }}
              />

              {loading && (
                <View style={[styles.pdfLoadingOverlay, { backgroundColor: colors.bg }]}>
                  <ActivityIndicator size="large" color={colors.accent} />
                  <Text style={[styles.pdfLoadingTitle, { color: colors.text }]}>
                    Opening PDF Document...
                  </Text>
                </View>
              )}

              {pdfLoadError && !loading && (
                <View
                  style={[
                    styles.pdfErrorBanner,
                    { backgroundColor: colors.bgCard, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.pdfErrorText, { color: colors.text }]}>
                    PDF preview load nahi ho paaya. Reload try karein.
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    <TouchableOpacity
                      style={[styles.pdfFallbackBtn, { backgroundColor: colors.accent }]}
                      onPress={() => {
                        setPdfLoadError(false);
                        setLoading(true);
                        setWebViewKey((k) => k + 1);
                      }}
                    >
                      <Text style={styles.pdfFallbackBtnText}>Reload PDF</Text>
                    </TouchableOpacity>
                    {Boolean(lecture.downloadUrl || pdfDirectUrl) && (
                      <TouchableOpacity
                        style={[styles.pdfFallbackBtn, { backgroundColor: '#1f2937' }]}
                        onPress={() => {
                          const dl = lecture.downloadUrl || pdfDirectUrl;
                          if (dl) Linking.openURL(dl).catch(() => {});
                        }}
                      >
                        <Text style={styles.pdfFallbackBtnText}>Download PDF</Text>
                      </TouchableOpacity>
                    )}
                    {Boolean(lecture.fileStoreUrl) && (
                      <TouchableOpacity
                        style={[styles.pdfFallbackBtn, { backgroundColor: '#0088cc' }]}
                        onPress={() => {
                          if (lecture.fileStoreUrl) Linking.openURL(lecture.fileStoreUrl).catch(() => {});
                        }}
                      >
                        <Text style={styles.pdfFallbackBtnText}>Get File on Filetosed</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}
            </>
          )}
        </Animated.View>

        {/* Collapsible PDF Reader Header + Toolbar (GPU translateY, zero overlap with 1st page) */}
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 20,
            transform: [
              {
                translateY: pdfHeaderAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-pdfChromeHeight, 0],
                }),
              },
            ],
            opacity: pdfHeaderAnim,
          }}
          pointerEvents={pdfChromeVisible ? 'auto' : 'none'}
        >
          <View
            onLayout={(e) => {
              const h = Math.ceil(e.nativeEvent.layout.height);
              if (h > 40 && Math.abs(h - pdfChromeHeight) > 2) {
                setPdfChromeHeight(h);
              }
            }}
          >
            {/* Dedicated PDF Reader Header */}
        <View
          style={[
            styles.topBar,
            { backgroundColor: colors.bgCard, borderBottomColor: colors.borderSubtle },
          ]}
        >
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <ArrowLeft size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.headerInfo}>
            <View style={styles.pdfTitleRow}>
              <View
                style={[
                  styles.pdfBadgeChip,
                  {
                    backgroundColor: 'rgba(217, 119, 6, 0.14)',
                    borderColor: 'rgba(217, 119, 6, 0.35)',
                  },
                ]}
              >
                <FileText size={10} color="#d97706" />
                <Text style={styles.pdfBadgeText}>PDF</Text>
              </View>
              <Text style={[styles.lectureTitle, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                {lecture.label}
              </Text>
            </View>
            <Text style={[styles.courseSubtitle, { color: colors.textDim }]} numberOfLines={1}>
              {courseTitle}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.pdfHeaderIconBtn,
              { backgroundColor: colors.bgCardSubtle, borderColor: colors.borderSubtle },
            ]}
            onPress={() => {
              setPdfLoadError(false);
              setLoading(true);
              setWebViewKey((k) => k + 1);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <RefreshCw size={15} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* PDF Source Switcher & Quick Action Buttons (Download + Filetosed Bot + Stream Bot) */}
        <View
          style={[
            styles.pdfToolbar,
            { backgroundColor: colors.bgCardSubtle, borderBottomColor: colors.borderSubtle },
          ]}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pdfToolbarScroll}
          >
            {!isPdfImageNote &&
              servers.length > 1 &&
              servers.map((srv, idx) => {
                const active = idx === selectedServerIdx;
                return (
                  <TouchableOpacity
                    key={`pdf-srv-${idx}`}
                    style={[
                      styles.pdfEngineChip,
                      {
                        backgroundColor: active ? `${colors.accent}20` : colors.bgCard,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                    onPress={() => {
                      setSelectedServerIdx(idx);
                      setPdfLoadError(false);
                      setLoading(true);
                      setWebViewKey((k) => k + 1);
                    }}
                  >
                    <Text
                      style={[
                        styles.pdfEngineText,
                        { color: active ? colors.accent : colors.textMuted },
                      ]}
                    >
                      {srv.name || `Source ${idx + 1}`}
                    </Text>
                  </TouchableOpacity>
                );
              })}

            <TouchableOpacity
              style={[
                styles.pdfEngineChip,
                {
                  backgroundColor: isExpandedPlayer ? `${colors.accent}20` : colors.bgCard,
                  borderColor: isExpandedPlayer ? colors.accent : colors.border,
                },
              ]}
              onPress={toggleManualFullscreen}
              activeOpacity={0.8}
            >
              {isExpandedPlayer ? (
                <Minimize2 size={12} color={colors.accent} />
              ) : (
                <Maximize2 size={12} color={colors.textMuted} />
              )}
              <Text
                style={[
                  styles.pdfEngineText,
                  { color: isExpandedPlayer ? colors.accent : colors.text },
                ]}
              >
                {isExpandedPlayer ? 'Portrait' : 'Landscape'}
              </Text>
            </TouchableOpacity>

            {Boolean(lecture.downloadUrl || pdfDirectUrl || pdfProxiedUrl) && (
              <TouchableOpacity
                style={[
                  styles.pdfEngineChip,
                  {
                    backgroundColor: colors.accent,
                    borderColor: colors.accent,
                  },
                ]}
                onPress={() => {
                  const dl = lecture.downloadUrl || pdfDirectUrl || pdfProxiedUrl;
                  if (dl) Linking.openURL(dl).catch(() => {});
                }}
              >
                <Download size={12} color="#ffffff" />
                <Text style={[styles.pdfEngineText, { color: '#ffffff' }]}>
                  Download PDF
                </Text>
              </TouchableOpacity>
            )}

            {Boolean(lecture.fileStoreUrl) && (
              <TouchableOpacity
                style={[
                  styles.pdfEngineChip,
                  {
                    backgroundColor: 'rgba(0, 136, 204, 0.14)',
                    borderColor: 'rgba(0, 136, 204, 0.38)',
                  },
                ]}
                onPress={() => {
                  if (lecture.fileStoreUrl) Linking.openURL(lecture.fileStoreUrl).catch(() => {});
                }}
              >
                <Send size={12} color="#0088cc" />
                <Text style={[styles.pdfEngineText, { color: '#0088cc' }]}>
                  Get File on Filetosed
                </Text>
              </TouchableOpacity>
            )}

            {Boolean(lecture.streamBotUrl) && (
              <TouchableOpacity
                style={[
                  styles.pdfEngineChip,
                  {
                    backgroundColor: colors.bgCard,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => {
                  if (lecture.streamBotUrl) Linking.openURL(lecture.streamBotUrl).catch(() => {});
                }}
              >
                <ExternalLink size={12} color={colors.textMuted} />
                <Text style={[styles.pdfEngineText, { color: colors.text }]}>
                  File Stream Bot
                </Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
          </View>
        </Animated.View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: isExpandedPlayer ? '#000000' : colors.bg }]}
      edges={isExpandedPlayer ? [] : ['top']}
    >
      <StatusBar hidden={isExpandedPlayer} animated />
      {!isExpandedPlayer && <HomeHaloBackground />}

      {/* Top Header (Hidden in Landscape / Fullscreen) */}
      {!isExpandedPlayer && (
        <View
          style={[
            styles.topBar,
            { backgroundColor: colors.bgCard, borderBottomColor: colors.borderSubtle },
          ]}
        >
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <ArrowLeft size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={[styles.lectureTitle, { color: colors.text }]} numberOfLines={1}>
              {lecture.label}
            </Text>
            <Text style={[styles.courseSubtitle, { color: colors.textDim }]} numberOfLines={1}>
              {courseTitle}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.reloadBtn}
            onPress={toggleManualFullscreen}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Maximize2 size={17} color={colors.textMuted} />
          </TouchableOpacity>
          {!isNativeVideoActive && (
            <TouchableOpacity
              style={styles.reloadBtn}
              onPress={() => {
                setLoading(true);
                setWebViewKey((k) => k + 1);
              }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <RefreshCw size={17} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Player Container */}
      <View style={[styles.playerContainer, playerBoxStyle]}>
        {isNativeVideoActive && finalNativeStreamUrl ? (
          <VideoView
            key={`${finalNativeStreamUrl}-${selectedServerIdx}-${currentIdx}`}
            player={videoPlayer}
            style={styles.webView}
            allowsPictureInPicture
            contentFit="contain"
            nativeControls
          />
        ) : mediaConfig.needsApiResolution && !nativeFallbackToWebView ? (
          <View style={styles.webView} />
        ) : (
          <>
            <WebView
              ref={webViewRef}
              key={`${webViewKey}-${selectedServerIdx}-${currentIdx}-${embedFallbackToInlineHtml ? 'html' : 'url'}`}
              source={webViewSource}
              style={styles.webView}
              userAgent={webViewUserAgent}
              allowsFullscreenVideo
              javaScriptEnabled
              domStorageEnabled
              thirdPartyCookiesEnabled
              sharedCookiesEnabled
              allowsProtectedMedia
              cacheEnabled
              mixedContentMode="always"
              mediaPlaybackRequiresUserAction={false}
              originWhitelist={['*']}
              injectedJavaScriptBeforeContentLoaded={AD_BLOCK_BEFORE_LOAD_JS}
              injectedJavaScriptBeforeContentLoadedForMainFrameOnly={false}
              injectedJavaScript={FULLSCREEN_BRIDGE_JS}
              injectedJavaScriptForMainFrameOnly={false}
              onMessage={handleWebViewMessage}
              onLoadEnd={() => setLoading(false)}
              onHttpError={({ nativeEvent }) => {
                if (useIframeWrapper && !embedFallbackToInlineHtml && nativeEvent.statusCode >= 400) {
                  setEmbedFallbackToInlineHtml(true);
                  setLoading(true);
                  setWebViewKey((k) => k + 1);
                }
              }}
              onShouldStartLoadWithRequest={handleShouldStartLoad}
              allowsInlineMediaPlayback
              setSupportMultipleWindows={false}
              javaScriptCanOpenWindowsAutomatically={false}
            />

            {isManualFullscreen && (
              <TouchableOpacity
                style={styles.exitFsPillWrap}
                onPress={exitLandscapeFullscreen}
                activeOpacity={0.82}
              >
                <BlurView
                  intensity={52}
                  tint="dark"
                  blurMethod="dimezisBlurViewSdk31Plus"
                  style={styles.exitFsPill}
                >
                  <Minimize2 size={14} color="#ffffff" />
                  <Text style={styles.exitFsText}>Exit Fullscreen</Text>
                </BlurView>
              </TouchableOpacity>
            )}
          </>
        )}

        {/* Native Player Fullscreen Exit Pill */}
        {isNativeVideoActive && isManualFullscreen && (
          <TouchableOpacity
            style={styles.exitFsPillWrap}
            onPress={exitLandscapeFullscreen}
            activeOpacity={0.82}
          >
            <BlurView
              intensity={52}
              tint="dark"
              blurMethod="dimezisBlurViewSdk31Plus"
              style={styles.exitFsPill}
            >
              <Minimize2 size={14} color="#ffffff" />
              <Text style={styles.exitFsText}>Exit Fullscreen</Text>
            </BlurView>
          </TouchableOpacity>
        )}
      </View>

      {/* Details, Action Dock & Batch Lecture Queue (Hidden in Landscape / Fullscreen) */}
      {!isExpandedPlayer && (
        <ScrollView
          style={styles.detailsContainer}
          contentContainerStyle={{ paddingBottom: spacing.xxl, gap: 14 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Info & Action Buttons Card (Matching Web Mobile Player) */}
          <View
            style={[
              styles.detailCard,
              { backgroundColor: colors.bgCard, borderColor: colors.border },
            ]}
          >
            {/* Meta Chips Row */}
            <View style={styles.metaChipsRow}>
              <View
                style={[
                  styles.metaChip,
                  { backgroundColor: 'rgba(204,120,92,0.14)', borderColor: 'rgba(204,120,92,0.3)' },
                ]}
              >
                <Text style={[styles.metaChipText, { color: colors.accent }]} numberOfLines={1}>
                  {courseTitle}
                </Text>
              </View>
              {lecture.subject ? (
                <View
                  style={[
                    styles.metaChip,
                    { backgroundColor: colors.bgCardSubtle, borderColor: colors.borderSubtle },
                  ]}
                >
                  <Text style={[styles.metaChipText, { color: colors.textMuted }]} numberOfLines={1}>
                    {lecture.subject}
                  </Text>
                </View>
              ) : null}
              <View
                style={[
                  styles.metaChip,
                  { backgroundColor: colors.bgCardSubtle, borderColor: colors.borderSubtle },
                ]}
              >
                <Text style={[styles.metaChipText, { color: colors.textDim }]}>
                  Lecture {currentIdx + 1} of {playlist.length}
                </Text>
              </View>
            </View>

            <Text style={[styles.cardLectureLabel, { color: colors.text }]}>{lecture.label}</Text>

            {/* Server Switcher (Backup Server 1 / Server 2 only on Watch Screen) */}
            {servers.length > 1 && (
              <View style={[styles.serverRow, { marginBottom: 12, alignItems: 'center' }]}>
                <Text style={[styles.serverPillText, { color: colors.textDim }]}>Server:</Text>
                {servers.map((srv, idx) => {
                  const active = idx === selectedServerIdx;
                  return (
                    <TouchableOpacity
                      key={`vid-srv-${idx}`}
                      style={[
                        styles.serverPill,
                        {
                          backgroundColor: active ? 'rgba(204,120,92,0.18)' : colors.bgCardSubtle,
                          borderColor: active ? colors.accent : colors.border,
                        },
                      ]}
                      onPress={() => {
                        setSelectedServerIdx(idx);
                        setLoading(true);
                        setWebViewKey((k) => k + 1);
                      }}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.serverPillText,
                          { color: active ? colors.accent : colors.textMuted },
                        ]}
                      >
                        {srv.name || `Server ${idx + 1}`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* YouTube-Style Clean Single-Row Action Bar (plain View so no ScrollView swallows taps) */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                paddingTop: 4,
              }}
            >
              {/* Segmented Like / Dislike Pill (Universal Real-Time DB Synced) */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderRadius: radii.pill,
                  backgroundColor: colors.bgCardSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                  overflow: 'hidden',
                }}
              >
                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 13,
                    paddingVertical: 8,
                    backgroundColor: userReaction === 'like' ? 'rgba(204,120,92,0.16)' : 'transparent',
                  }}
                  onPress={() => handleToggleReaction('like')}
                  activeOpacity={0.78}
                >
                  <ThumbsUp
                    size={15}
                    color={userReaction === 'like' ? colors.accent : colors.text}
                    fill={userReaction === 'like' ? colors.accent : 'transparent'}
                  />
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: '700',
                      color: userReaction === 'like' ? colors.accent : colors.text,
                    }}
                  >
                    {likesCount}
                  </Text>
                </TouchableOpacity>

                <View style={{ width: 1, height: 18, backgroundColor: colors.border }} />

                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    backgroundColor: userReaction === 'dislike' ? 'rgba(204,120,92,0.16)' : 'transparent',
                  }}
                  onPress={() => handleToggleReaction('dislike')}
                  activeOpacity={0.78}
                >
                  <ThumbsDown
                    size={15}
                    color={userReaction === 'dislike' ? colors.accent : colors.text}
                    fill={userReaction === 'dislike' ? colors.accent : 'transparent'}
                  />
                  {dislikesCount > 0 && (
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: userReaction === 'dislike' ? colors.accent : colors.textMuted,
                      }}
                    >
                      {dislikesCount}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>

              {/* Share */}
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  { backgroundColor: colors.bgCardSubtle, borderColor: colors.border },
                ]}
                onPress={handleShareLecture}
                activeOpacity={0.8}
              >
                <Share2 size={14} color={colors.text} />
                <Text style={[styles.actionBtnText, { color: colors.text }]}>Share</Text>
              </TouchableOpacity>

              {/* Save */}
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: isSaved ? 'rgba(204,120,92,0.16)' : colors.bgCardSubtle,
                    borderColor: isSaved ? colors.accent : colors.border,
                  },
                ]}
                onPress={() => toggleSaveVideo(lecture, courseId, courseTitle)}
                activeOpacity={0.8}
              >
                {isSaved ? (
                  <FolderHeart size={14} color={colors.accent} />
                ) : (
                  <Bookmark size={14} color={colors.text} />
                )}
                <Text
                  style={[
                    styles.actionBtnText,
                    { color: isSaved ? colors.accent : colors.text },
                  ]}
                >
                  {isSaved ? 'Saved' : 'Save'}
                </Text>
              </TouchableOpacity>

              {/* 3-Dot More Menu Trigger */}
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  {
                    minWidth: 42,
                    minHeight: 36,
                    paddingHorizontal: 10,
                    justifyContent: 'center',
                    backgroundColor: colors.bgCardSubtle,
                    borderColor: colors.border,
                  },
                ]}
                onPress={openMoreMenu}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                activeOpacity={0.7}
                accessibilityLabel="More options"
              >
                <MoreHorizontal size={18} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* YouTube-Style Bottom Sheet Modal for Secondary Actions */}
            <Modal
              visible={moreMenuOpen}
              transparent
              animationType="none"
              statusBarTranslucent
              navigationBarTranslucent
              onRequestClose={() => closeMoreMenu()}
            >
              <View style={{ flex: 1, justifyContent: 'flex-end' }}>
                <Animated.View
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(0, 0, 0, 0.55)',
                    opacity: sheetBackdropAnim,
                  }}
                >
                  <Pressable style={{ flex: 1 }} onPress={() => closeMoreMenu()} />
                </Animated.View>

                <Animated.View
                  style={{
                    backgroundColor: colors.bgCard,
                    borderTopLeftRadius: 22,
                    borderTopRightRadius: 22,
                    borderTopWidth: 1,
                    borderColor: colors.border,
                    paddingHorizontal: 18,
                    paddingTop: 10,
                    paddingBottom: Math.max(insets.bottom, 20) + 12,
                    gap: 4,
                    transform: [{ translateY: sheetSlideAnim }],
                  }}
                >
                  <View
                    style={{
                      width: 38,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: colors.border,
                      alignSelf: 'center',
                      marginBottom: 14,
                    }}
                  />

                  {courseId ? (
                    <TouchableOpacity
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 }}
                      onPress={() => {
                        toggleCourseBookmark(courseId);
                        setMoreMenuOpen(false);
                      }}
                    >
                      {isBookmarked ? (
                        <BookmarkCheck size={20} color={colors.accent} />
                      ) : (
                        <Bookmark size={20} color={colors.text} />
                      )}
                      <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>
                        {isBookmarked ? 'Remove Batch Bookmark' : 'Bookmark Batch'}
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  {lecture.fileStoreUrl ? (
                    <TouchableOpacity
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 }}
                      onPress={() => {
                        setMoreMenuOpen(false);
                        Linking.openURL(lecture.fileStoreUrl!).catch(() => {});
                      }}
                    >
                      <Send size={20} color="#38bdf8" />
                      <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>
                        Get File on Filetosed
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  {lecture.streamBotUrl ? (
                    <TouchableOpacity
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 }}
                      onPress={() => {
                        setMoreMenuOpen(false);
                        Linking.openURL(lecture.streamBotUrl!).catch(() => {});
                      }}
                    >
                      <ExternalLink size={20} color={colors.accent} />
                      <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>
                        File Stream Bot
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  <TouchableOpacity
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 }}
                    onPress={() => {
                      setMoreMenuOpen(false);
                      const target =
                        embedPageUrl ||
                        `${API_BASE_URL.replace(/\/+$/, '')}/watch?course=${encodeURIComponent(courseId)}&index=${currentIdx}`;
                      Linking.openURL(target).catch(() => {});
                    }}
                  >
                    <ExternalLink size={20} color={colors.text} />
                    <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>
                      Open in Browser
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 }}
                    onPress={() => {
                      setMoreMenuOpen(false);
                      Linking.openURL('https://t.me/chatstubot').catch(() => {});
                    }}
                  >
                    <Flag size={20} color={colors.textMuted} />
                    <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>
                      Report Issue
                    </Text>
                  </TouchableOpacity>
                </Animated.View>
              </View>
            </Modal>
          </View>

          {/* Batch Lecture Queue / Playlist */}
          {playlist.length > 0 && (
            <View
              style={[
                styles.playlistCard,
                { backgroundColor: colors.bgCard, borderColor: colors.border },
              ]}
            >
              <View style={[styles.playlistHeader, { borderBottomColor: colors.borderSubtle }]}>
                <ListVideo size={18} color={colors.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.playlistTitle, { color: colors.text }]}>
                    Batch Lecture Queue
                  </Text>
                  <Text style={[styles.playlistSub, { color: colors.textDim }]} numberOfLines={1}>
                    {playlist.length} Lectures • {courseTitle}
                  </Text>
                </View>
              </View>

              <View style={styles.playlistItems}>
                {playlist.map((item, idx) => {
                  const isCurrent = idx === currentIdx;

                  return (
                    <View
                      key={item.id || `pl-${idx}`}
                      style={[
                        isCurrent && {
                          borderRadius: radii.lg,
                          borderWidth: 1.5,
                          borderColor: colors.accent,
                          backgroundColor: 'rgba(204,120,92,0.08)',
                        },
                      ]}
                    >
                      <LectureRow
                        item={item}
                        index={idx}
                        isWatched={false}
                        variant="list"
                        onPress={() => handleSelectPlaylistLecture(idx)}
                      />
                    </View>
                  );
                })}
              </View>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    gap: spacing.md,
  },
  backBtn: {
    padding: 4,
  },
  headerInfo: {
    flex: 1,
  },
  lectureTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  courseSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  reloadBtn: {
    padding: 4,
  },
  playerContainer: {
    backgroundColor: '#000000',
    position: 'relative',
  },
  webView: {
    flex: 1,
    backgroundColor: '#000000',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    gap: spacing.md,
  },
  loadingText: {
    fontSize: 12,
  },
  upperLayerWrap: {
    position: 'absolute',
    top: 8,
    left: 10,
    right: 10,
    zIndex: 30,
  },
  upperCollapsedRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
  },
  upperTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    overflow: 'hidden',
    backgroundColor: 'rgba(18, 17, 16, 0.54)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
  },
  upperToggleText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  upperBarExpanded: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: 'rgba(18, 17, 16, 0.62)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  upperCourseText: {
    color: '#f3b59f',
    fontSize: 9.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  upperTitleText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 1,
  },
  upperActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  upperIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exitFsPillWrap: {
    position: 'absolute',
    top: 12,
    right: 14,
    zIndex: 35,
  },
  exitFsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radii.pill,
    overflow: 'hidden',
    backgroundColor: 'rgba(20, 20, 22, 0.56)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  exitFsText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  detailsContainer: {
    flex: 1,
    padding: spacing.base,
  },
  detailCard: {
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing.base,
  },
  metaChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  metaChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    maxWidth: '100%',
  },
  metaChipText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  cardLectureLabel: {
    fontSize: 16.5,
    fontWeight: '700',
    lineHeight: 22.5,
    marginBottom: 12,
  },
  serverRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  serverPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  serverPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  actionDock: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  playlistCard: {
    borderWidth: 1,
    borderRadius: radii.xl,
    overflow: 'hidden',
  },
  playlistHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.base,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  playlistTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  playlistSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  playlistItems: {
    padding: spacing.sm,
    gap: 8,
  },
  pdfTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pdfBadgeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  pdfBadgeText: {
    color: '#d97706',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  pdfHeaderIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pdfToolbar: {
    borderBottomWidth: 1,
    paddingVertical: 8,
  },
  pdfToolbarScroll: {
    paddingHorizontal: spacing.base,
    gap: 8,
    alignItems: 'center',
  },
  pdfEngineChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  pdfEngineText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  pdfCanvas: {
    flex: 1,
    position: 'relative',
  },
  pdfWebView: {
    flex: 1,
    backgroundColor: '#000000',
  },
  pdfImageScroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  pdfLoadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
    zIndex: 10,
  },
  pdfLoadingTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  pdfErrorBanner: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 16,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 12,
    gap: 10,
    zIndex: 20,
  },
  pdfErrorText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  pdfFallbackBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.md,
  },
  pdfFallbackBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});
