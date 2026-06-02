'use client';

import { useState, useEffect, useRef } from 'react';
import { startExport, getExportStatus, getExportDownloadUrl } from '@/lib/api';

export default function ExportModal({ projectId, scenesCount, onClose }) {
  const [format, setFormat] = useState('mp4');
  const [resolution, setResolution] = useState('1080p');
  const [fps, setFps] = useState(30);
  const [status, setStatus] = useState('idle'); // idle, processing, complete, error
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const pollingRef = useRef(null);

  async function handleExport() {
    setStatus('processing');
    setProgress(0);
    setError(null);
    try {
      await startExport(projectId, format, resolution, fps);
      // Start polling for status
      pollingRef.current = setInterval(async () => {
        try {
          const result = await getExportStatus(projectId);
          setProgress(result.progress);
          if (result.status === 'complete') {
            setStatus('complete');
            clearInterval(pollingRef.current);
          } else if (result.status === 'error') {
            setStatus('error');
            setError(result.error);
            clearInterval(pollingRef.current);
          }
        } catch (err) {
          // Keep polling
        }
      }, 1000);
    } catch (err) {
      setStatus('error');
      setError(err.message);
    }
  }

  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  function handleDownload() {
    const url = getExportDownloadUrl(projectId);
    window.open(url, '_blank');
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
        <h2 className="modal-title">Export Video</h2>
        <p className="modal-subtitle">
          Export {scenesCount} scene{scenesCount !== 1 ? 's' : ''} as a final video
        </p>

        {status === 'idle' && (
          <>
            <div style={styles.optionsGrid}>
              <div style={styles.option}>
                <label style={styles.label}>Format</label>
                <div style={styles.radioGroup}>
                  {['mp4', 'webm'].map(f => (
                    <button
                      key={f}
                      style={{
                        ...styles.radioBtn,
                        ...(format === f ? styles.radioBtnActive : {}),
                      }}
                      onClick={() => setFormat(f)}
                    >
                      {f.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div style={styles.option}>
                <label style={styles.label}>Resolution</label>
                <div style={styles.radioGroup}>
                  {[
                    { value: '720p', label: '720p' },
                    { value: '1080p', label: '1080p' },
                    { value: '4k', label: '4K' },
                  ].map(r => (
                    <button
                      key={r.value}
                      style={{
                        ...styles.radioBtn,
                        ...(resolution === r.value ? styles.radioBtnActive : {}),
                      }}
                      onClick={() => setResolution(r.value)}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={styles.option}>
                <label style={styles.label}>Frame Rate</label>
                <div style={styles.radioGroup}>
                  {[24, 30, 60].map(f => (
                    <button
                      key={f}
                      style={{
                        ...styles.radioBtn,
                        ...(fps === f ? styles.radioBtnActive : {}),
                      }}
                      onClick={() => setFps(f)}
                    >
                      {f} fps
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div style={styles.actions}>
              <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button className="btn btn-primary" onClick={handleExport}>
                🎬 Start Export
              </button>
            </div>
          </>
        )}

        {status === 'processing' && (
          <div style={styles.progressSection}>
            <div style={styles.progressIcon}>
              <span className="spinner" />
            </div>
            <h3 style={styles.progressTitle}>Exporting video...</h3>
            <p style={styles.progressSubtitle}>
              Rendering {resolution} {format.toUpperCase()} at {fps}fps
            </p>
            <div className="progress-bar" style={{ marginTop: 16 }}>
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <span style={styles.progressPercent}>{Math.round(progress)}%</span>
          </div>
        )}

        {status === 'complete' && (
          <div style={styles.progressSection}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
            <h3 style={styles.progressTitle}>Export Complete!</h3>
            <p style={styles.progressSubtitle}>Your video is ready to download</p>
            <div style={styles.actions}>
              <button className="btn btn-secondary" onClick={onClose}>Close</button>
              <button className="btn btn-primary btn-lg" onClick={handleDownload}>
                ⬇ Download Video
              </button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div style={styles.progressSection}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>❌</div>
            <h3 style={styles.progressTitle}>Export Failed</h3>
            <p style={{ ...styles.progressSubtitle, color: 'var(--error)' }}>
              {error || 'An unknown error occurred'}
            </p>
            <div style={styles.actions}>
              <button className="btn btn-secondary" onClick={onClose}>Close</button>
              <button className="btn btn-primary" onClick={() => setStatus('idle')}>
                Try Again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  optionsGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
    marginBottom: 24,
  },
  option: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: 600,
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  radioGroup: {
    display: 'flex',
    gap: 8,
  },
  radioBtn: {
    flex: 1,
    padding: '10px 16px',
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-md)',
    color: 'var(--text-secondary)',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 150ms',
    textAlign: 'center',
  },
  radioBtnActive: {
    borderColor: 'var(--accent-primary)',
    background: 'rgba(124, 58, 237, 0.15)',
    color: 'var(--accent-secondary)',
  },
  actions: {
    display: 'flex',
    gap: 10,
    justifyContent: 'flex-end',
    marginTop: 20,
  },
  progressSection: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    padding: '20px 0',
  },
  progressIcon: {
    marginBottom: 16,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: 600,
    marginBottom: 4,
  },
  progressSubtitle: {
    fontSize: 13,
    color: 'var(--text-muted)',
  },
  progressPercent: {
    fontSize: 12,
    color: 'var(--text-muted)',
    marginTop: 8,
    fontVariantNumeric: 'tabular-nums',
  },
};
