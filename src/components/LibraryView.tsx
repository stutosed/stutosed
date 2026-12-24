'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Course, LectureItem } from '@/types';
import {
  INITIAL_COURSES,
  resolveWatchedLecturesMap,
  WatchedLectureMatch,
} from '@/lib/coursesData';
import { getSubjectThumbnail } from '@/lib/subjectThumbnails';
import { LectureThumb } from '@/components/LectureThumb';
import {
  isLectureWatched,
  getWatchedLecturesMap,
  pullCloudUserData,
  syncLectureWatched,
} from '@/lib/progressSync';
import {
  getBookmarkedCourseIds,
  toggleCourseBookmark,
  getSavedVideosGroupedByBatch,
  removeSavedVideo,
  CourseVideoFolder,
  SavedVideoItem,
} from '@/lib/libraryStorage';
import {
  BookmarkCheck,
  FolderHeart,
  Play,
  Trash2,
  BookOpen,
  ArrowLeft,
  ChevronRight,
  Folder,
  Layers,
  GraduationCap,
  Sparkles,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';

interface LibraryViewProps {
  onSelectCourse: (course: Course) => void;
  onPlayVideo: (playlist: LectureItem[], index: number, courseName: string) => void;
  onBackHome: () => void;
  onExploreCourses: () => void;
  theme?: 'light' | 'dark';
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  onSelectCourse,
  onPlayVideo,
  onBackHome,
  onExploreCourses,
  theme,
}) => {
  const [activeTab, setActiveTab] = useState<'history' | 'bookmarks' | 'saved-videos'>('history');
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [batchFolders, setBatchFolders] = useState<CourseVideoFolder[]>([]);
  const [expandedFolderId, setExpandedFolderId] = useState<string | null>(null);
  const [watchedMap, setWatchedMap] = useState<Record<string, number>>({});
  const [watchedLookup, setWatchedLookup] = useState<Record<string, WatchedLectureMatch>>({});

  // Sync state from in-memory Turso store and listen to real-time updates
  const reloadLibrary = () => {
    const bIds = getBookmarkedCourseIds();
    setBookmarkedIds(bIds);

    const folders = getSavedVideosGroupedByBatch();
    setBatchFolders(folders);

    setWatchedMap(getWatchedLecturesMap());

    // Auto-expand first folder if none expanded
    if (folders.length > 0 && !expandedFolderId) {
      setExpandedFolderId(folders[0].courseId);
    }
  };

  useEffect(() => {
    reloadLibrary();
    pullCloudUserData().catch(() => {});

    const handleUpdate = () => reloadLibrary();
    const handleFocusSync = () => {
      pullCloudUserData().then(() => reloadLibrary()).catch(() => {});
    };
    window.addEventListener('stutosed_library_updated', handleUpdate);
    window.addEventListener('stutosed_progress_updated', handleUpdate);
    window.addEventListener('focus', handleFocusSync);
    return () => {
      window.removeEventListener('stutosed_library_updated', handleUpdate);
      window.removeEventListener('stutosed_progress_updated', handleUpdate);
      window.removeEventListener('focus', handleFocusSync);
    };
  }, []);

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

  const [liveCourses, setLiveCourses] = useState<Course[]>(INITIAL_COURSES);

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/courses?_ts=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const list = json?.data?.courses || json?.courses;
        if (active && Array.isArray(list) && list.length > 0) {
          setLiveCourses(list);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const suggestedCourses = useMemo(() => {
    const withRealThumb = (c: Course) =>
      /\.(jpe?g|png|webp)(\?|$)/i.test(c.thumb || '') ? 1 : 0;
    const rank = (c: Course) => {
      const hasAdded = (c as Course & { addedAt?: string }).addedAt ? 2 : 0;
      return hasAdded + withRealThumb(c);
    };
    return [...liveCourses]
      .sort((a, b) => {
        const aTime = Date.parse((a as Course & { addedAt?: string }).addedAt || '') || 0;
        const bTime = Date.parse((b as Course & { addedAt?: string }).addedAt || '') || 0;
        if (bTime !== aTime) return bTime - aTime;
        return rank(b) - rank(a);
      })
      .slice(0, 4);
  }, [liveCourses]);

  const renderSuggestedBatches = () => (
    <div style={{ marginTop: '28px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 700, margin: 0, color: 'var(--text)' }}>
          Latest Batches to Explore
        </h3>
        <button
          onClick={onExploreCourses}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--accent)',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          <span>View All</span>
          <ArrowRight width={14} height={14} />
        </button>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap: '14px',
        }}
      >
        {suggestedCourses.map((course) => (
          <div
            key={course.id}
            onClick={() => onSelectCourse(course)}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-xl)',
              padding: '18px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
              boxShadow: 'var(--sh-card)',
              transition: 'transform 0.2s ease',
            }}
          >
            <div>
              <span
                style={{
                  display: 'inline-block',
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: 'var(--r-pill)',
                  background: 'rgba(204, 120, 92, 0.12)',
                  color: 'var(--accent)',
                  marginBottom: '10px',
                }}
              >
                {course.subject || 'Batch'}
              </span>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 700, color: 'var(--text)', lineHeight: 1.3 }}>
                {course.name}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
                {course.teacher || course.subname}
              </div>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12.5px', fontWeight: 700, color: 'var(--accent)' }}>
              <span>Start Learning</span>
              <ArrowRight width={14} height={14} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const bookmarkedCourses = INITIAL_COURSES.filter((c) => bookmarkedIds.includes(c.id));
  const totalSavedVideos = batchFolders.reduce((acc, f) => acc + f.videos.length, 0);

  const handlePlaySavedLecture = (folder: CourseVideoFolder, videoIdx: number) => {
    const playlist: LectureItem[] = folder.videos.map((v) => ({
      id: v.id,
      label: v.label,
      url: v.url,
      type: (v.type as any) || 'stream',
      fileStoreUrl: v.fileStoreUrl,
      streamBotUrl: v.streamBotUrl,
      servers: v.servers,
      links: v.links,
    }));
    onPlayVideo(playlist, videoIdx, folder.courseName);
  };

  return (
    <div className="library-view-container animate-fade-in">
      {/* Top Header */}
      <div className="library-header-bar" style={{ marginBottom: '16px' }}>
        <div className="library-header-title-box">
          <h1 className="library-main-title">My Study Library</h1>
        </div>
      </div>

      {/* Primary Tab Switcher */}
      <div className="library-tabs-dock">
        <button
          className={`library-tab-pill ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <CheckCircle2 width={16} height={16} />
          <span>Watched Activity</span>
          <span className="tab-count-tag">{watchedEntries.length}</span>
        </button>

        <button
          className={`library-tab-pill ${activeTab === 'saved-videos' ? 'active' : ''}`}
          onClick={() => setActiveTab('saved-videos')}
        >
          <FolderHeart width={16} height={16} />
          <span>Saved Videos by Batch</span>
          <span className="tab-count-tag">{totalSavedVideos}</span>
        </button>

        <button
          className={`library-tab-pill ${activeTab === 'bookmarks' ? 'active' : ''}`}
          onClick={() => setActiveTab('bookmarks')}
        >
          <BookmarkCheck width={16} height={16} />
          <span>Bookmarked Batches</span>
          <span className="tab-count-tag">{bookmarkedCourses.length}</span>
        </button>
      </div>

      {/* =========================================================================
          TAB 0: WATCHED ACTIVITY
          ========================================================================= */}
      {activeTab === 'history' && (
        <div className="library-section">
          {watchedEntries.length === 0 ? (
            <>
              <div className="library-empty-state">
                <div className="empty-icon-wrap">
                  <CheckCircle2 width={36} height={36} color="var(--accent)" />
                </div>
                <h3>No Watched Lectures Yet</h3>
                <p>
                  Sign in and watch any lecture or PDF across web or mobile — your progress syncs
                  automatically here.
                </p>
                <button className="library-action-btn" onClick={onExploreCourses}>
                  <BookOpen width={16} height={16} />
                  <span>Explore All Batches</span>
                </button>
              </div>
              {renderSuggestedBatches()}
            </>
          ) : (
            <div className="batch-folders-list">
              {watchedEntries.map(([watchKey, timestamp], idx) => {
                const match = watchedLookup[watchKey];
                const title = match?.label || 'Watched Lecture';
                const itemObj: Partial<LectureItem> = match?.lecture || {
                  label: title,
                  url: watchKey,
                  type: watchKey.toLowerCase().includes('.pdf') ? 'pdf' : 'external',
                };
                return (
                  <div key={watchKey} className="saved-video-row">
                    <div className="saved-video-left">
                      <LectureThumb
                        item={itemObj}
                        index={idx}
                        isWatched={true}
                        variant="compact"
                      />
                      <div className="saved-video-info">
                        <div className="saved-video-title">{title}</div>
                        <span className="saved-video-subject-pill">
                          {match?.courseName ? `${match.courseName} • ` : ''}
                          Completed {new Date(timestamp).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="saved-video-actions">
                      {match && (
                        <button
                          className="saved-video-play-btn"
                          onClick={() => {
                            if (itemObj.type === 'pdf') {
                              window.open(
                                match.lecture.downloadUrl || match.lecture.url,
                                '_blank',
                                'noopener,noreferrer'
                              );
                            } else {
                              onPlayVideo([match.lecture], 0, match.courseName);
                            }
                          }}
                        >
                          <Play width={14} height={14} fill="currentColor" />
                          <span>Open</span>
                        </button>
                      )}
                      <button
                        className="saved-video-remove-btn"
                        onClick={() =>
                          syncLectureWatched(match?.courseId || '', watchKey, title, false)
                        }
                        title="Remove from watched history"
                      >
                        <Trash2 width={15} height={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 1: SAVED VIDEOS (ORGANIZED INTO AUTOMATIC BATCH FOLDERS)
          ========================================================================= */}
      {activeTab === 'saved-videos' && (
        <div className="library-section">
          {batchFolders.length === 0 ? (
            <>
              <div className="library-empty-state">
                <div className="empty-icon-wrap">
                  <FolderHeart width={36} height={36} color="var(--accent)" />
                </div>
                <h3>No Saved Videos Yet</h3>
                <p>
                  When you click <b>Save Video</b> while watching any lecture,
                  it will automatically be saved into its batch folder here.
                </p>
                <button className="library-action-btn" onClick={onExploreCourses}>
                  <BookOpen width={16} height={16} />
                  <span>Explore All Batches</span>
                </button>
              </div>
              {renderSuggestedBatches()}
            </>
          ) : (
            <div className="batch-folders-list">
              {batchFolders.map((folder) => {
                const isExpanded = expandedFolderId === folder.courseId;
                const matchedCourse = INITIAL_COURSES.find((c) => c.id === folder.courseId);

                return (
                  <div key={folder.courseId} className="batch-folder-card">
                    {/* Folder Header Banner */}
                    <div
                      className={`folder-card-header ${isExpanded ? 'expanded' : ''}`}
                      onClick={() => setExpandedFolderId(isExpanded ? null : folder.courseId)}
                    >
                      <div className="folder-meta-left">
                        <div className="folder-icon-box">
                          <Folder width={22} height={22} color="var(--accent)" />
                        </div>
                        <div>
                          <div className="folder-batch-name">{folder.courseName}</div>
                          <div className="folder-stats-sub">
                            <span>{folder.videos.length} Saved Lectures</span>
                            {folder.category && (
                              <>
                                <span className="dot">•</span>
                                <span style={{ textTransform: 'capitalize' }}>{folder.category}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="folder-toggle-right">
                        {matchedCourse && (
                          <button
                            className="folder-open-batch-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectCourse(matchedCourse);
                            }}
                            title="Open Full Batch Course"
                          >
                            <span>Open Full Batch</span>
                            <ChevronRight width={14} height={14} />
                          </button>
                        )}
                        <div className={`folder-arrow ${isExpanded ? 'open' : ''}`}>▼</div>
                      </div>
                    </div>

                    {/* Folder Videos Drawer */}
                    {isExpanded && (
                      <div className="folder-videos-drawer animate-fade-in">
                        {folder.videos.map((vid, idx) => (
                          <div key={vid.id || idx} className="saved-video-row">
                            <div className="saved-video-left">
                              <span className="saved-video-idx">#{idx + 1}</span>
                              <LectureThumb
                                item={{
                                  id: vid.id,
                                  label: vid.label,
                                  url: vid.url,
                                  type: (vid.type as any) || 'stream',
                                  servers: vid.servers,
                                  links: vid.links,
                                }}
                                index={idx}
                                isWatched={isLectureWatched(vid.url)}
                                variant="compact"
                              />
                              <div className="saved-video-info">
                                <div className="saved-video-title">{vid.label}</div>
                                {vid.subject && (
                                  <span className="saved-video-subject-pill">{vid.subject}</span>
                                )}
                              </div>
                            </div>

                            <div className="saved-video-actions">
                              <button
                                className="saved-video-play-btn"
                                onClick={() => handlePlaySavedLecture(folder, idx)}
                              >
                                <Play width={14} height={14} fill="currentColor" />
                                <span>Play Now</span>
                              </button>
                              <button
                                className="saved-video-remove-btn"
                                onClick={() => removeSavedVideo(vid.id || vid.url)}
                                title="Remove from saved"
                              >
                                <Trash2 width={15} height={15} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 2: BOOKMARKED BATCHES (COURSES)
          ========================================================================= */}
      {activeTab === 'bookmarks' && (
        <div className="library-section">
          {bookmarkedCourses.length === 0 ? (
            <>
              <div className="library-empty-state">
                <div className="empty-icon-wrap">
                  <BookmarkCheck width={36} height={36} color="var(--accent)" />
                </div>
                <h3>No Bookmarked Batches Yet</h3>
                <p>
                  Click <b>Bookmark Batch</b> on any course card or video page to pin it here for quick access.
                </p>
                <button className="library-action-btn" onClick={onExploreCourses}>
                  <BookOpen width={16} height={16} />
                  <span>Explore All Batches</span>
                </button>
              </div>
              {renderSuggestedBatches()}
            </>
          ) : (
            <div className="bookmarked-courses-grid">
              {bookmarkedCourses.map((course) => (
                <div key={course.id} className="bookmarked-course-card">
                  <div
                    className="bookmarked-course-click"
                    onClick={() => onSelectCourse(course)}
                  >
                    <div
                      style={{
                        padding: '16px 18px',
                        background: 'linear-gradient(135deg, rgba(204, 120, 92, 0.12) 0%, rgba(204, 120, 92, 0.02) 100%)',
                        borderBottom: '1px solid var(--border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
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
                        }}
                      >
                        <BookOpen width={18} height={18} />
                      </div>
                      <span className="bookmarked-category-chip" style={{ position: 'static' }}>
                        {(course.category === 'beu' || course.id.startsWith('beu')) ? 'BEU Engineering' : 'Govt Exams'}
                      </span>
                    </div>

                    <div className="bookmarked-card-body">
                      <h3 className="bookmarked-card-title">{course.name}</h3>
                      <p className="bookmarked-card-desc">
                        {course.desc || course.subname || 'Comprehensive structured academic batch.'}
                      </p>
                    </div>
                  </div>

                  <div className="bookmarked-card-footer">
                    <button
                      className="bookmarked-open-btn"
                      onClick={() => onSelectCourse(course)}
                    >
                      <BookOpen width={14} height={14} />
                      <span>Open Batch</span>
                    </button>
                    <button
                      className="bookmarked-remove-btn"
                      onClick={() => toggleCourseBookmark(course.id)}
                      title="Remove Bookmark"
                    >
                      <Trash2 width={15} height={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
