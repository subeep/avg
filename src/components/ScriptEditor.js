'use client';

import { useState } from 'react';
import { generateScript, optimizeScript } from '@/lib/api';

export default function ScriptEditor({ script, onScriptChange, onScenesGenerated }) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [numScenes, setNumScenes] = useState(5);
  const [error, setError] = useState(null);

  async function handleGenerate() {
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const result = await generateScript(prompt.trim(), null, numScenes);
      onScriptChange(result.script);
      if (result.scenes?.length > 0) {
        onScenesGenerated(result.scenes);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleOptimize() {
    if (!script?.trim()) return;
    setOptimizing(true);
    setError(null);
    try {
      const result = await optimizeScript(script);
      onScriptChange(result.script);
      if (result.scenes?.length > 0) {
        onScenesGenerated(result.scenes);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setOptimizing(false);
    }
  }

  return (
    <div style={styles.container}>
      {/* AI Generation Section */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <span style={styles.sectionIcon}>✨</span>
          <h3 style={styles.sectionTitle}>AI Script Generator</h3>
        </div>

        <textarea
          className="textarea"
          placeholder="Describe your video concept... e.g. 'A product launch video for a futuristic smartwatch with sleek animations and modern typography'"
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          style={{ minHeight: 80 }}
        />

        <div style={styles.row}>
          <div style={styles.scenesControl}>
            <label style={styles.label}>Scenes:</label>
            <select
              value={numScenes}
              onChange={e => setNumScenes(Number(e.target.value))}
              style={styles.select}
            >
              {[3, 4, 5, 6, 7, 8].map(n => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          <button
            className="btn btn-primary btn-sm"
            onClick={handleGenerate}
            disabled={loading || !prompt.trim()}
          >
            {loading ? (
              <><span className="spinner spinner-sm" /> Generating...</>
            ) : (
              '⚡ Generate Script'
            )}
          </button>
        </div>
      </div>

      {/* Script Editor */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <span style={styles.sectionIcon}>📝</span>
          <h3 style={styles.sectionTitle}>Script</h3>
          {script && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={handleOptimize}
              disabled={optimizing}
              style={{ marginLeft: 'auto' }}
            >
              {optimizing ? (
                <><span className="spinner spinner-sm" /> Optimizing...</>
              ) : (
                '🔧 Optimize'
              )}
            </button>
          )}
        </div>

        <textarea
          className="textarea"
          placeholder="Your script will appear here after generation, or you can write one manually..."
          value={script || ''}
          onChange={e => onScriptChange(e.target.value)}
          style={{ minHeight: 200, flex: 1 }}
        />
      </div>

      {error && (
        <div style={styles.error}>
          <strong>Error:</strong> {error}
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    height: '100%',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  sectionIcon: {
    fontSize: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--text-secondary)',
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  scenesControl: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontSize: 12,
    color: 'var(--text-muted)',
  },
  select: {
    padding: '4px 8px',
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    fontSize: 13,
  },
  error: {
    padding: '10px 14px',
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: 'var(--radius-md)',
    color: 'var(--error)',
    fontSize: 13,
  },
};
