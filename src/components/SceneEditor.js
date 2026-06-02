'use client';

import { useState, useRef, useEffect } from 'react';
import { generateHTMLScene, recordHTMLScene } from '@/lib/api';

export default function SceneEditor({ projectId, onSceneRecorded }) {
  const [description, setDescription] = useState('');
  const [style, setStyle] = useState('modern');
  const [duration, setDuration] = useState(5);
  const [htmlContent, setHtmlContent] = useState('');
  const [generating, setGenerating] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('generate'); // generate, code, preview
  const previewRef = useRef(null);

  // Templates
  const templates = [
    { name: 'Gradient Wave', desc: 'Animated gradient background with wave motion', style: 'modern' },
    { name: 'Text Reveal', desc: 'Typography animation with character-by-character reveal', style: 'cinematic' },
    { name: 'Particle System', desc: 'Floating particles with glow effects', style: 'modern' },
    { name: 'Counter Animation', desc: 'Animated numbers counting up with stats', style: 'minimal' },
    { name: 'Logo Intro', desc: 'Brand logo reveal with light effects', style: 'cinematic' },
  ];

  async function handleGenerate() {
    if (!description.trim()) return;
    setGenerating(true);
    setError(null);
    try {
      const result = await generateHTMLScene(description.trim(), style, duration);
      setHtmlContent(result.combined || result.html);
      setActiveTab('code');
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleRecord() {
    if (!htmlContent.trim() || !projectId) return;
    setRecording(true);
    setError(null);
    try {
      const result = await recordHTMLScene(projectId, htmlContent, duration);
      if (onSceneRecorded) {
        onSceneRecorded(result);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setRecording(false);
    }
  }

  function handleTemplateClick(template) {
    setDescription(template.desc);
    setStyle(template.style);
  }

  function updatePreview() {
    if (previewRef.current && htmlContent) {
      const doc = previewRef.current.contentDocument;
      doc.open();
      doc.write(htmlContent);
      doc.close();
    }
  }

  useEffect(() => {
    if (activeTab === 'preview') {
      updatePreview();
    }
  }, [activeTab, htmlContent]);

  return (
    <div style={styles.container}>
      {/* Tabs */}
      <div style={styles.tabs}>
        {[
          { key: 'generate', label: '✨ Generate' },
          { key: 'code', label: '{ } Code' },
          { key: 'preview', label: '👁 Preview' },
        ].map(tab => (
          <button
            key={tab.key}
            style={{
              ...styles.tab,
              ...(activeTab === tab.key ? styles.tabActive : {}),
            }}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Generate Tab */}
      {activeTab === 'generate' && (
        <div style={styles.tabContent}>
          <textarea
            className="textarea"
            placeholder="Describe the scene you want to create... e.g. 'A dark background with glowing text that fades in saying HELLO WORLD with particle effects'"
            value={description}
            onChange={e => setDescription(e.target.value)}
            style={{ minHeight: 80 }}
          />

          <div style={styles.options}>
            <div style={styles.optionGroup}>
              <label style={styles.label}>Style</label>
              <select value={style} onChange={e => setStyle(e.target.value)} style={styles.select}>
                <option value="modern">Modern</option>
                <option value="minimal">Minimal</option>
                <option value="cinematic">Cinematic</option>
                <option value="retro">Retro</option>
              </select>
            </div>
            <div style={styles.optionGroup}>
              <label style={styles.label}>Duration</label>
              <select value={duration} onChange={e => setDuration(Number(e.target.value))} style={styles.select}>
                {[3, 4, 5, 6, 7, 8, 10].map(d => (
                  <option key={d} value={d}>{d}s</option>
                ))}
              </select>
            </div>
          </div>

          <button
            className="btn btn-primary"
            onClick={handleGenerate}
            disabled={generating || !description.trim()}
            style={{ width: '100%' }}
          >
            {generating ? (
              <><span className="spinner spinner-sm" /> Generating HTML Scene...</>
            ) : (
              '⚡ Generate Scene'
            )}
          </button>

          {/* Templates */}
          <div style={{ marginTop: 16 }}>
            <h4 style={styles.sectionTitle}>Quick Templates</h4>
            <div style={styles.templateGrid}>
              {templates.map((t, i) => (
                <button key={i} style={styles.templateCard} onClick={() => handleTemplateClick(t)}>
                  <span style={styles.templateName}>{t.name}</span>
                  <span style={styles.templateDesc}>{t.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Code Tab */}
      {activeTab === 'code' && (
        <div style={styles.tabContent}>
          <textarea
            className="code-editor"
            value={htmlContent}
            onChange={e => setHtmlContent(e.target.value)}
            placeholder="<!-- Paste or edit HTML/CSS/JS here -->"
            style={{ flex: 1, minHeight: 250 }}
          />
          <div style={styles.codeActions}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setActiveTab('preview')}
              disabled={!htmlContent.trim()}
            >
              👁 Preview
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={handleRecord}
              disabled={recording || !htmlContent.trim()}
            >
              {recording ? (
                <><span className="spinner spinner-sm" /> Recording...</>
              ) : (
                '🔴 Record Scene'
              )}
            </button>
          </div>
        </div>
      )}

      {/* Preview Tab */}
      {activeTab === 'preview' && (
        <div style={styles.tabContent}>
          <div style={styles.previewContainer}>
            {htmlContent ? (
              <iframe
                ref={previewRef}
                style={styles.previewFrame}
                sandbox="allow-scripts allow-same-origin"
                title="Scene Preview"
              />
            ) : (
              <div style={styles.previewEmpty}>
                <p>Generate or write HTML to see a preview</p>
              </div>
            )}
          </div>
          <div style={styles.codeActions}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setActiveTab('code')}
            >
              { } Edit Code
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={handleRecord}
              disabled={recording || !htmlContent.trim()}
            >
              {recording ? (
                <><span className="spinner spinner-sm" /> Recording...</>
              ) : (
                '🔴 Record Scene'
              )}
            </button>
          </div>
        </div>
      )}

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
    height: '100%',
    overflow: 'hidden',
  },
  tabs: {
    display: 'flex',
    borderBottom: '1px solid var(--border-color)',
    flexShrink: 0,
  },
  tab: {
    flex: 1,
    padding: '10px 12px',
    background: 'transparent',
    color: 'var(--text-muted)',
    fontSize: 12,
    fontWeight: 600,
    border: 'none',
    borderBottom: '2px solid transparent',
    cursor: 'pointer',
    transition: 'all 150ms',
    textAlign: 'center',
  },
  tabActive: {
    color: 'var(--accent-secondary)',
    borderBottomColor: 'var(--accent-primary)',
  },
  tabContent: {
    flex: 1,
    padding: 16,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    overflow: 'auto',
  },
  options: {
    display: 'flex',
    gap: 12,
  },
  optionGroup: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  select: {
    padding: '6px 10px',
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  templateGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  templateCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 2,
    padding: '8px 12px',
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    cursor: 'pointer',
    transition: 'all 150ms',
    textAlign: 'left',
    width: '100%',
  },
  templateName: {
    fontSize: 13,
    fontWeight: 500,
    color: 'var(--text-primary)',
  },
  templateDesc: {
    fontSize: 11,
    color: 'var(--text-muted)',
  },
  codeActions: {
    display: 'flex',
    gap: 8,
    justifyContent: 'flex-end',
    flexShrink: 0,
  },
  previewContainer: {
    flex: 1,
    borderRadius: 'var(--radius-md)',
    overflow: 'hidden',
    border: '1px solid var(--border-color)',
    minHeight: 200,
  },
  previewFrame: {
    width: '100%',
    height: '100%',
    border: 'none',
    background: '#000',
  },
  previewEmpty: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-muted)',
    fontSize: 13,
    minHeight: 200,
  },
  error: {
    padding: '10px 14px',
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: 'var(--radius-md)',
    color: 'var(--error)',
    fontSize: 13,
    margin: '0 16px 16px',
    flexShrink: 0,
  },
};
