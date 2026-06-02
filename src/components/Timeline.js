'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { getMediaUrl } from '@/lib/api';

export default function Timeline({
  scenes,
  selectedScene,
  onSelectScene,
  onReorderScenes,
  onPlayheadChange,
}) {
  const [zoom, setZoom] = useState(1);
  const [playheadPos, setPlayheadPos] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isScrubbingPlayhead, setIsScrubbingPlayhead] = useState(false);
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [hoverTime, setHoverTime] = useState(null);
  const timelineRef = useRef(null);
  const trackRef = useRef(null);

  const PX_PER_SECOND = 60 * zoom;
  const totalDuration = scenes.reduce((sum, s) => sum + (s.duration || 5), 0);

  // Compute scene start times
  const sceneStartTimes = [];
  let accum = 0;
  for (const s of scenes) {
    sceneStartTimes.push(accum);
    accum += s.duration || 5;
  }

  function getSceneColor(type, index) {
    const colors = [
      'linear-gradient(135deg, #7c3aed, #a855f7)',
      'linear-gradient(135deg, #3b82f6, #60a5fa)',
      'linear-gradient(135deg, #22c55e, #4ade80)',
      'linear-gradient(135deg, #f59e0b, #fbbf24)',
      'linear-gradient(135deg, #ef4444, #f87171)',
      'linear-gradient(135deg, #ec4899, #f472b6)',
      'linear-gradient(135deg, #06b6d4, #22d3ee)',
    ];
    return colors[index % colors.length];
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 10);
    return `${m}:${s.toString().padStart(2, '0')}.${ms}`;
  }

  // Given a global time position, find which scene it falls in
  function getSceneAtTime(time) {
    let elapsed = 0;
    for (let i = 0; i < scenes.length; i++) {
      const dur = scenes[i].duration || 5;
      if (time >= elapsed && time < elapsed + dur) {
        return { scene: scenes[i], localTime: time - elapsed, index: i };
      }
      elapsed += dur;
    }
    // Past the end — return last scene
    if (scenes.length > 0) {
      const last = scenes[scenes.length - 1];
      return { scene: last, localTime: last.duration || 5, index: scenes.length - 1 };
    }
    return null;
  }

  function getTimeFromMouseEvent(e) {
    if (!timelineRef.current) return 0;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left + timelineRef.current.scrollLeft;
    return Math.max(0, Math.min(x / PX_PER_SECOND, totalDuration));
  }

  function handleTimelineClick(e) {
    // Don't handle if we were dragging a clip
    if (isDragging) return;
    const time = getTimeFromMouseEvent(e);
    setPlayheadPos(time);

    // Find which scene is at this time and select it + seek
    const hit = getSceneAtTime(time);
    if (hit && onPlayheadChange) {
      onSelectScene(hit.scene);
      onPlayheadChange(hit.scene, hit.localTime);
    }
  }

  // Scrub: mouse down on timeline track starts continuous scrubbing
  function handleTrackMouseDown(e) {
    if (e.button !== 0) return; // only left click
    setIsScrubbingPlayhead(true);
    const time = getTimeFromMouseEvent(e);
    setPlayheadPos(time);

    const hit = getSceneAtTime(time);
    if (hit && onPlayheadChange) {
      onSelectScene(hit.scene);
      onPlayheadChange(hit.scene, hit.localTime);
    }
  }

  // Scrub: while mouse is held down, keep seeking
  useEffect(() => {
    if (!isScrubbingPlayhead) return;

    function handleMouseMove(e) {
      const time = getTimeFromMouseEvent(e);
      setPlayheadPos(time);
      const hit = getSceneAtTime(time);
      if (hit && onPlayheadChange) {
        onSelectScene(hit.scene);
        onPlayheadChange(hit.scene, hit.localTime);
      }
    }

    function handleMouseUp() {
      setIsScrubbingPlayhead(false);
    }

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isScrubbingPlayhead, scenes, totalDuration, zoom]);

  // Hover preview: show which scene the cursor is over
  function handleTrackMouseMove(e) {
    if (isScrubbingPlayhead) return; // already handled above
    const time = getTimeFromMouseEvent(e);
    setHoverTime(time);
  }

  function handleTrackMouseLeave() {
    setHoverTime(null);
  }

  // Drag and drop reordering
  function handleDragStart(e, index) {
    e.stopPropagation();
    setDragIndex(index);
    setIsDragging(true);
  }

  function handleDragOver(e, index) {
    e.preventDefault();
    setDragOverIndex(index);
  }

  function handleDrop(index) {
    if (dragIndex !== null && dragIndex !== index && onReorderScenes) {
      const newScenes = [...scenes];
      const [moved] = newScenes.splice(dragIndex, 1);
      newScenes.splice(index, 0, moved);
      onReorderScenes(newScenes);
    }
    setDragIndex(null);
    setDragOverIndex(null);
    setIsDragging(false);
  }

  function handleDragEnd() {
    setDragIndex(null);
    setDragOverIndex(null);
    setIsDragging(false);
  }

  // Click on a clip: select it and seek to its start
  function handleClipClick(e, scene, index) {
    e.stopPropagation();
    onSelectScene(scene);
    const startTime = sceneStartTimes[index];
    setPlayheadPos(startTime);
    if (onPlayheadChange) {
      onPlayheadChange(scene, 0); // seek to beginning of this scene
    }
  }

  // Generate time ruler marks
  function renderRuler() {
    const marks = [];
    const step = zoom >= 2 ? 0.5 : zoom >= 1 ? 1 : 2;
    for (let t = 0; t <= totalDuration + step; t += step) {
      marks.push(
        <div key={t} style={{ ...styles.rulerMark, left: t * PX_PER_SECOND }}>
          <div style={styles.rulerTick} />
          <span style={styles.rulerLabel}>{formatTime(t)}</span>
        </div>
      );
    }
    return marks;
  }

  const trackWidth = Math.max(totalDuration * PX_PER_SECOND + 100, 800);

  return (
    <div style={styles.container}>
      {/* Timeline Header */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <span style={styles.headerTitle}>Timeline</span>
          <span style={styles.headerInfo}>
            {scenes.length} scene{scenes.length !== 1 ? 's' : ''} · {formatTime(totalDuration)}
          </span>
          {hoverTime !== null && (
            <span style={styles.hoverTimeLabel}>
              🕐 {formatTime(hoverTime)}
            </span>
          )}
        </div>
        <div style={styles.headerRight}>
          <span style={styles.zoomLabel}>Zoom</span>
          <button
            style={styles.zoomBtn}
            onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
          >
            −
          </button>
          <span style={styles.zoomValue}>{Math.round(zoom * 100)}%</span>
          <button
            style={styles.zoomBtn}
            onClick={() => setZoom(Math.min(4, zoom + 0.25))}
          >
            +
          </button>
        </div>
      </div>

      {/* Timeline Body */}
      <div
        style={styles.body}
        ref={timelineRef}
        onMouseDown={handleTrackMouseDown}
        onMouseMove={handleTrackMouseMove}
        onMouseLeave={handleTrackMouseLeave}
      >
        {/* Ruler */}
        <div style={{ ...styles.ruler, width: trackWidth }}>
          {renderRuler()}
        </div>

        {/* Track */}
        <div ref={trackRef} style={{ ...styles.track, width: trackWidth }}>
          {scenes.length === 0 ? (
            <div style={styles.emptyTrack}>
              <span>Add scenes to build your timeline</span>
            </div>
          ) : (
            scenes.map((scene, index) => {
              const startTime = sceneStartTimes[index];
              const width = (scene.duration || 5) * PX_PER_SECOND;
              const hasVideo = !!scene.video_path;

              return (
                <div
                  key={scene.id || index}
                  style={{
                    ...styles.clip,
                    width,
                    left: startTime * PX_PER_SECOND,
                    background: getSceneColor(scene.type, index),
                    opacity: dragIndex === index ? 0.5 : 1,
                    border: selectedScene?.id === scene.id
                      ? '2px solid white'
                      : dragOverIndex === index
                        ? '2px solid var(--accent-secondary)'
                        : '2px solid transparent',
                    boxShadow: selectedScene?.id === scene.id
                      ? '0 0 12px rgba(124,58,237,0.5)'
                      : 'none',
                  }}
                  onClick={(e) => handleClipClick(e, scene, index)}
                  draggable
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={() => handleDrop(index)}
                  onDragEnd={handleDragEnd}
                >
                  {/* Video status indicator */}
                  <div style={styles.clipStatusRow}>
                    <span style={{
                      ...styles.clipStatusDot,
                      background: hasVideo ? 'var(--success)' : 'var(--warning)',
                    }} />
                  </div>

                  <div style={styles.clipContent}>
                    <span style={styles.clipIcon}>
                      {scene.type === 'html' ? '🎨' : scene.type === 'video' ? '🎬' : '🖼'}
                    </span>
                    <span style={styles.clipName}>{scene.name || `Scene ${index + 1}`}</span>
                  </div>
                  <span style={styles.clipDuration}>{scene.duration || 5}s</span>

                  {/* Trim handles */}
                  <div style={styles.trimHandleLeft} />
                  <div style={styles.trimHandleRight} />
                </div>
              );
            })
          )}

          {/* Hover indicator */}
          {hoverTime !== null && !isScrubbingPlayhead && (
            <div
              style={{
                ...styles.hoverIndicator,
                left: hoverTime * PX_PER_SECOND,
              }}
            />
          )}

          {/* Playhead */}
          <div
            style={{
              ...styles.playhead,
              left: playheadPos * PX_PER_SECOND,
            }}
          >
            <div style={styles.playheadHead} />
            <div style={styles.playheadLine} />
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 16px',
    borderBottom: '1px solid var(--border-color)',
    flexShrink: 0,
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--text-primary)',
  },
  headerInfo: {
    fontSize: 12,
    color: 'var(--text-muted)',
  },
  hoverTimeLabel: {
    fontSize: 11,
    color: 'var(--accent-secondary)',
    fontVariantNumeric: 'tabular-nums',
    padding: '2px 8px',
    background: 'rgba(124,58,237,0.1)',
    borderRadius: 'var(--radius-sm)',
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  zoomLabel: {
    fontSize: 11,
    color: 'var(--text-muted)',
  },
  zoomBtn: {
    width: 24,
    height: 24,
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    fontSize: 14,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  zoomValue: {
    fontSize: 12,
    color: 'var(--text-secondary)',
    width: 36,
    textAlign: 'center',
    fontVariantNumeric: 'tabular-nums',
  },
  body: {
    flex: 1,
    overflowX: 'auto',
    overflowY: 'hidden',
    position: 'relative',
    cursor: 'crosshair',
    userSelect: 'none',
  },
  ruler: {
    height: 28,
    position: 'relative',
    borderBottom: '1px solid var(--border-color)',
    background: 'var(--bg-tertiary)',
  },
  rulerMark: {
    position: 'absolute',
    top: 0,
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  rulerTick: {
    width: 1,
    height: 8,
    background: 'var(--text-muted)',
  },
  rulerLabel: {
    fontSize: 9,
    color: 'var(--text-muted)',
    marginTop: 2,
    fontVariantNumeric: 'tabular-nums',
  },
  track: {
    position: 'relative',
    height: 'calc(100% - 28px)',
    padding: '12px 0',
    minHeight: 80,
  },
  emptyTrack: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-muted)',
    fontSize: 13,
  },
  clip: {
    position: 'absolute',
    top: 12,
    height: 'calc(100% - 24px)',
    borderRadius: 'var(--radius-md)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 12px',
    transition: 'opacity 150ms, border 150ms, box-shadow 150ms',
    overflow: 'hidden',
    minWidth: 40,
  },
  clipStatusRow: {
    position: 'absolute',
    top: 4,
    right: 6,
  },
  clipStatusDot: {
    display: 'block',
    width: 6,
    height: 6,
    borderRadius: '50%',
    boxShadow: '0 0 4px rgba(0,0,0,0.3)',
  },
  clipContent: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    overflow: 'hidden',
  },
  clipIcon: {
    fontSize: 14,
    flexShrink: 0,
  },
  clipName: {
    fontSize: 12,
    fontWeight: 500,
    color: 'white',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    textShadow: '0 1px 2px rgba(0,0,0,0.3)',
  },
  clipDuration: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.7)',
    flexShrink: 0,
    fontVariantNumeric: 'tabular-nums',
  },
  trimHandleLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 6,
    background: 'rgba(255,255,255,0.3)',
    cursor: 'ew-resize',
    borderRadius: '6px 0 0 6px',
    opacity: 0,
    transition: 'opacity 150ms',
  },
  trimHandleRight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 6,
    background: 'rgba(255,255,255,0.3)',
    cursor: 'ew-resize',
    borderRadius: '0 6px 6px 0',
    opacity: 0,
    transition: 'opacity 150ms',
  },
  hoverIndicator: {
    position: 'absolute',
    top: 0,
    width: 1,
    height: '100%',
    background: 'rgba(168,85,247,0.4)',
    pointerEvents: 'none',
    zIndex: 5,
  },
  playhead: {
    position: 'absolute',
    top: 0,
    height: '100%',
    zIndex: 10,
    pointerEvents: 'none',
  },
  playheadHead: {
    width: 12,
    height: 12,
    background: '#ef4444',
    borderRadius: '2px 2px 50% 50%',
    transform: 'translateX(-50%)',
    marginLeft: '0.5px',
  },
  playheadLine: {
    width: 2,
    height: 'calc(100% - 12px)',
    background: '#ef4444',
    boxShadow: '0 0 6px rgba(239,68,68,0.5)',
  },
};
