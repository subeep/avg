'use client';

import { useState, useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import { getMediaUrl } from '@/lib/api';

const VideoPreview = forwardRef(function VideoPreview({ scene, allScenes, seekTime }, ref) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const containerRef = useRef(null);

  const videoSrc = scene?.video_path ? getMediaUrl(scene.video_path) : null;

  // Expose seekTo method via ref
  useImperativeHandle(ref, () => ({
    seekTo(time) {
      if (videoRef.current && !isNaN(time)) {
        videoRef.current.currentTime = time;
        setCurrentTime(time);
      }
    },
    pause() {
      if (videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  }));

  useEffect(() => {
    if (videoRef.current) {
      setVideoError(false);
      videoRef.current.load();
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [videoSrc]);

  // External seek from timeline
  useEffect(() => {
    if (seekTime !== undefined && seekTime !== null && videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
      videoRef.current.currentTime = seekTime;
      setCurrentTime(seekTime);
    }
  }, [seekTime]);

  function togglePlay() {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  }

  function handleTimeUpdate() {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  }

  function handleLoadedMetadata() {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      setVideoError(false);
    }
  }

  function handleError() {
    setVideoError(true);
  }

  function handleSeek(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    const time = pct * duration;
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }

  function handleVolumeChange(e) {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
    }
    setIsMuted(val === 0);
  }

  function toggleMute() {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  }

  function toggleFullscreen() {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }

  function formatTime(seconds) {
    if (isNaN(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  const showPlayer = videoSrc && !videoError;

  return (
    <div ref={containerRef} style={styles.container}>
      {showPlayer ? (
        <>
          <video
            ref={videoRef}
            src={videoSrc}
            style={styles.video}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={() => setIsPlaying(false)}
            onError={handleError}
            onClick={togglePlay}
            preload="auto"
            crossOrigin="anonymous"
          />

          {/* Play overlay when paused */}
          {!isPlaying && (
            <div style={styles.playOverlay} onClick={togglePlay}>
              <div style={styles.playButton}>▶</div>
            </div>
          )}

          {/* Scene indicator */}
          <div style={styles.sceneIndicator}>
            <span style={styles.sceneIndicatorDot} />
            <span style={styles.sceneIndicatorText}>{scene?.name || 'Untitled'}</span>
          </div>

          {/* Controls */}
          <div style={styles.controls}>
            {/* Progress bar */}
            <div style={styles.progressBar} onClick={handleSeek}>
              <div style={{ ...styles.progressFill, width: `${duration ? (currentTime / duration) * 100 : 0}%` }} />
              <div
                style={{
                  ...styles.progressHandle,
                  left: `${duration ? (currentTime / duration) * 100 : 0}%`,
                }}
              />
            </div>

            <div style={styles.controlsRow}>
              <div style={styles.controlsLeft}>
                <button style={styles.controlBtn} onClick={togglePlay}>
                  {isPlaying ? '⏸' : '▶'}
                </button>
                <span style={styles.timeDisplay}>
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div style={styles.controlsRight}>
                <button style={styles.controlBtn} onClick={toggleMute}>
                  {isMuted ? '🔇' : '🔊'}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  style={styles.volumeSlider}
                />
                <button style={styles.controlBtn} onClick={toggleFullscreen}>
                  {isFullscreen ? '⊡' : '⛶'}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div style={styles.emptyState}>
          {videoError ? (
            <>
              <div style={{ fontSize: 48, opacity: 0.3 }}>⚠️</div>
              <h3 style={{ color: 'var(--text-secondary)', fontSize: 15, marginTop: 12 }}>
                Cannot load video
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4, maxWidth: 280, textAlign: 'center' }}>
                The video file may be missing or in an unsupported format. Try re-recording the scene.
              </p>
            </>
          ) : (
            <>
              <div style={{ fontSize: 64, opacity: 0.15 }}>🎬</div>
              <h3 style={{ color: 'var(--text-secondary)', fontSize: 16, marginTop: 12 }}>
                {scene ? 'Scene not yet recorded' : 'Select a scene to preview'}
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4, maxWidth: 280, textAlign: 'center' }}>
                {scene
                  ? 'Go to the Create tab, generate or write HTML, then click "Record Scene" to capture it as video'
                  : 'Choose a scene from the sidebar, or click a clip on the timeline'}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
});

export default VideoPreview;

const styles = {
  container: {
    position: 'relative',
    width: '100%',
    maxWidth: '960px',
    aspectRatio: '16 / 9',
    background: '#000',
    borderRadius: 'var(--radius-lg)',
    overflow: 'hidden',
    boxShadow: '0 0 60px rgba(0,0,0,0.5)',
  },
  video: {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    cursor: 'pointer',
    background: '#000',
  },
  playOverlay: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'rgba(0,0,0,0.3)',
    cursor: 'pointer',
  },
  playButton: {
    width: 72,
    height: 72,
    background: 'rgba(124, 58, 237, 0.9)',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 28,
    color: 'white',
    paddingLeft: 4,
    transition: 'transform 200ms ease',
  },
  sceneIndicator: {
    position: 'absolute',
    top: 12,
    left: 12,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '4px 10px',
    background: 'rgba(0,0,0,0.6)',
    borderRadius: 'var(--radius-sm)',
    backdropFilter: 'blur(8px)',
  },
  sceneIndicatorDot: {
    width: 6,
    height: 6,
    borderRadius: '50%',
    background: 'var(--accent-secondary)',
  },
  sceneIndicatorText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: 500,
  },
  controls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: '20px 12px 8px',
    background: 'linear-gradient(transparent, rgba(0,0,0,0.85))',
  },
  progressBar: {
    width: '100%',
    height: 4,
    background: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
    cursor: 'pointer',
    position: 'relative',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    background: 'var(--accent-primary)',
    borderRadius: 2,
    transition: 'width 100ms linear',
  },
  progressHandle: {
    position: 'absolute',
    top: -4,
    width: 12,
    height: 12,
    background: 'white',
    borderRadius: '50%',
    transform: 'translateX(-50%)',
    boxShadow: '0 0 4px rgba(0,0,0,0.5)',
  },
  controlsRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  controlsLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  controlsRight: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  controlBtn: {
    background: 'none',
    border: 'none',
    color: 'white',
    fontSize: 16,
    cursor: 'pointer',
    padding: '4px 6px',
    opacity: 0.8,
    transition: 'opacity 150ms',
  },
  timeDisplay: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    fontVariantNumeric: 'tabular-nums',
  },
  volumeSlider: {
    width: 60,
    accentColor: 'var(--accent-primary)',
    cursor: 'pointer',
  },
  emptyState: {
    width: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg-primary)',
    borderRadius: 'var(--radius-lg)',
  },
};
