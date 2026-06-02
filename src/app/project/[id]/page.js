'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  getProject,
  updateProject,
  removeSceneFromProject,
  uploadMedia,
  trimVideo,
  changeVideoSpeed,
  addTextOverlay,
} from '@/lib/api';
import Sidebar from '@/components/Sidebar';
import VideoPreview from '@/components/VideoPreview';
import Timeline from '@/components/Timeline';
import ScriptEditor from '@/components/ScriptEditor';
import SceneEditor from '@/components/SceneEditor';
import ExportModal from '@/components/ExportModal';

export default function ProjectEditor() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id;
  const videoPreviewRef = useRef(null);

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedScene, setSelectedScene] = useState(null);
  const [seekTime, setSeekTime] = useState(null);
  const [sidebarPanel, setSidebarPanel] = useState('scenes');
  const [showExport, setShowExport] = useState(false);
  const [toast, setToast] = useState(null);

  // Editing state
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(5);
  const [speedFactor, setSpeedFactor] = useState(1.0);
  const [overlayText, setOverlayText] = useState('');
  const [overlayPosition, setOverlayPosition] = useState('center');
  const [editLoading, setEditLoading] = useState(false);

  useEffect(() => {
    loadProject();
  }, [projectId]);

  async function loadProject() {
    try {
      const data = await getProject(projectId);
      setProject(data);
      if (data.scenes?.length > 0 && !selectedScene) {
        setSelectedScene(data.scenes[0]);
      }
    } catch (err) {
      console.error('Failed to load project:', err);
      showToast('Failed to load project', 'error');
    } finally {
      setLoading(false);
    }
  }

  function showToast(message, type = 'info') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function handleScriptChange(script) {
    setProject(prev => ({ ...prev, script }));
    try {
      await updateProject(projectId, { script });
    } catch (err) {
      console.error('Failed to save script:', err);
    }
  }

  async function handleScenesGenerated(aiScenes) {
    showToast(`Generated ${aiScenes.length} scene descriptions. Use the Create tab to turn them into HTML scenes.`, 'info');
  }

  async function handleSceneRecorded(result) {
    showToast('Scene recorded successfully!', 'success');
    await loadProject();
    setSidebarPanel('scenes');
  }

  async function handleDeleteScene(sceneId) {
    try {
      await removeSceneFromProject(projectId, sceneId);
      if (selectedScene?.id === sceneId) {
        setSelectedScene(null);
        setSeekTime(null);
      }
      await loadProject();
      showToast('Scene deleted', 'info');
    } catch (err) {
      showToast('Failed to delete scene', 'error');
    }
  }

  async function handleUploadMedia(file) {
    try {
      await uploadMedia(projectId, file);
      await loadProject();
      showToast(`Uploaded ${file.name}`, 'success');
    } catch (err) {
      showToast('Upload failed', 'error');
    }
  }

  async function handleReorderScenes(newScenes) {
    const reordered = newScenes.map((s, i) => ({ ...s, order: i }));
    setProject(prev => ({ ...prev, scenes: reordered }));
    try {
      await updateProject(projectId, { scenes: reordered });
    } catch (err) {
      console.error('Failed to reorder:', err);
    }
  }

  // Called when timeline playhead moves over a scene
  function handlePlayheadChange(scene, localTime) {
    // Only switch scene if it's actually different
    if (!selectedScene || selectedScene.id !== scene.id) {
      setSelectedScene(scene);
    }
    // Set seek time — use a unique object so React detects changes even for same time
    setSeekTime(localTime);
  }

  // Video editing operations
  async function handleTrim() {
    if (!selectedScene?.video_path) return;
    setEditLoading(true);
    try {
      const result = await trimVideo(selectedScene.video_path, trimStart, trimEnd);
      showToast('Video trimmed successfully', 'success');
      await loadProject();
    } catch (err) {
      showToast(`Trim failed: ${err.message}`, 'error');
    } finally {
      setEditLoading(false);
    }
  }

  async function handleSpeed() {
    if (!selectedScene?.video_path) return;
    setEditLoading(true);
    try {
      const result = await changeVideoSpeed(selectedScene.video_path, speedFactor);
      showToast(`Speed changed to ${speedFactor}x`, 'success');
      await loadProject();
    } catch (err) {
      showToast(`Speed change failed: ${err.message}`, 'error');
    } finally {
      setEditLoading(false);
    }
  }

  async function handleAddOverlay() {
    if (!selectedScene?.video_path || !overlayText.trim()) return;
    setEditLoading(true);
    try {
      const result = await addTextOverlay(selectedScene.video_path, overlayText, {
        position: overlayPosition,
      });
      showToast('Text overlay added', 'success');
      await loadProject();
    } catch (err) {
      showToast(`Overlay failed: ${err.message}`, 'error');
    } finally {
      setEditLoading(false);
    }
  }

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (!project) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
        <h2>Project not found</h2>
        <button className="btn btn-primary" onClick={() => router.push('/')}>Go Home</button>
      </div>
    );
  }

  const videoScenes = project.scenes?.filter(s => s.video_path) || [];

  return (
    <div className="editor-layout">
      {/* Top Bar */}
      <div className="editor-topbar">
        <div className="editor-topbar-left">
          <button className="back-btn" onClick={() => router.push('/')}>
            ← Back
          </button>
          <span style={{ width: 1, height: 24, background: 'var(--border-color)' }} />
          <span className="editor-topbar-title">{project.name}</span>
          <span className="badge badge-accent">{project.scenes?.length || 0} scenes</span>
        </div>
        <div className="editor-topbar-right">
          <button
            className="btn btn-primary"
            onClick={() => setShowExport(true)}
            disabled={videoScenes.length === 0}
          >
            🎬 Export
          </button>
        </div>
      </div>

      {/* Sidebar */}
      <Sidebar
        scenes={project.scenes || []}
        selectedScene={selectedScene}
        onSelectScene={(scene) => {
          setSelectedScene(scene);
          setSeekTime(0); // seek to beginning of newly selected scene
        }}
        onDeleteScene={handleDeleteScene}
        onUploadMedia={handleUploadMedia}
        activePanel={sidebarPanel}
        onPanelChange={setSidebarPanel}
      >
        {sidebarPanel === 'script' && (
          <ScriptEditor
            script={project.script}
            onScriptChange={handleScriptChange}
            onScenesGenerated={handleScenesGenerated}
          />
        )}
        {sidebarPanel === 'create' && (
          <SceneEditor
            projectId={projectId}
            onSceneRecorded={handleSceneRecorded}
          />
        )}
      </Sidebar>

      {/* Main Preview */}
      <div className="editor-main">
        <VideoPreview
          ref={videoPreviewRef}
          scene={selectedScene}
          allScenes={project.scenes}
          seekTime={seekTime}
        />
      </div>

      {/* Properties Panel */}
      <div className="editor-properties">
        <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Properties</h3>

        {selectedScene ? (
          <>
            {/* Scene Info */}
            <div className="prop-section">
              <div className="prop-section-title">Scene Info</div>
              <div className="prop-row">
                <span className="prop-label">Name</span>
                <span className="prop-value">{selectedScene.name}</span>
              </div>
              <div className="prop-row">
                <span className="prop-label">Type</span>
                <span className="badge badge-accent">{selectedScene.type}</span>
              </div>
              <div className="prop-row">
                <span className="prop-label">Duration</span>
                <span className="prop-value">{selectedScene.duration}s</span>
              </div>
              <div className="prop-row">
                <span className="prop-label">Has Video</span>
                <span className={`badge ${selectedScene.video_path ? 'badge-success' : 'badge-warning'}`}>
                  {selectedScene.video_path ? 'Yes' : 'No'}
                </span>
              </div>
            </div>

            {/* Trim Tool */}
            {selectedScene.video_path && (
              <>
                <div className="prop-section">
                  <div className="prop-section-title">✂️ Trim</div>
                  <div className="prop-row">
                    <span className="prop-label">Start (s)</span>
                    <input
                      type="number"
                      className="prop-input"
                      value={trimStart}
                      onChange={e => setTrimStart(parseFloat(e.target.value) || 0)}
                      min={0}
                      step={0.1}
                    />
                  </div>
                  <div className="prop-row">
                    <span className="prop-label">End (s)</span>
                    <input
                      type="number"
                      className="prop-input"
                      value={trimEnd}
                      onChange={e => setTrimEnd(parseFloat(e.target.value) || 0)}
                      min={0}
                      step={0.1}
                    />
                  </div>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={handleTrim}
                    disabled={editLoading}
                    style={{ width: '100%', marginTop: 4 }}
                  >
                    {editLoading ? 'Processing...' : 'Apply Trim'}
                  </button>
                </div>

                {/* Speed Tool */}
                <div className="prop-section">
                  <div className="prop-section-title">⚡ Speed</div>
                  <div className="prop-row">
                    <span className="prop-label">Factor</span>
                    <select
                      className="prop-input"
                      value={speedFactor}
                      onChange={e => setSpeedFactor(parseFloat(e.target.value))}
                      style={{ width: 80 }}
                    >
                      <option value={0.25}>0.25x</option>
                      <option value={0.5}>0.5x</option>
                      <option value={0.75}>0.75x</option>
                      <option value={1}>1x</option>
                      <option value={1.25}>1.25x</option>
                      <option value={1.5}>1.5x</option>
                      <option value={2}>2x</option>
                      <option value={3}>3x</option>
                    </select>
                  </div>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={handleSpeed}
                    disabled={editLoading}
                    style={{ width: '100%', marginTop: 4 }}
                  >
                    {editLoading ? 'Processing...' : 'Apply Speed'}
                  </button>
                </div>

                {/* Text Overlay Tool */}
                <div className="prop-section">
                  <div className="prop-section-title">Aa Text Overlay</div>
                  <input
                    className="input"
                    placeholder="Enter text..."
                    value={overlayText}
                    onChange={e => setOverlayText(e.target.value)}
                    style={{ fontSize: 13, marginBottom: 8 }}
                  />
                  <div className="prop-row">
                    <span className="prop-label">Position</span>
                    <select
                      className="prop-input"
                      value={overlayPosition}
                      onChange={e => setOverlayPosition(e.target.value)}
                      style={{ width: 100 }}
                    >
                      <option value="center">Center</option>
                      <option value="top">Top</option>
                      <option value="bottom">Bottom</option>
                      <option value="top-left">Top Left</option>
                      <option value="top-right">Top Right</option>
                      <option value="bottom-left">Bottom Left</option>
                      <option value="bottom-right">Bottom Right</option>
                    </select>
                  </div>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={handleAddOverlay}
                    disabled={editLoading || !overlayText.trim()}
                    style={{ width: '100%', marginTop: 4 }}
                  >
                    {editLoading ? 'Processing...' : 'Add Text'}
                  </button>
                </div>
              </>
            )}
          </>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">🎯</div>
            <h3>No scene selected</h3>
            <p>Select a scene to view its properties and editing tools</p>
          </div>
        )}
      </div>

      {/* Timeline */}
      <div className="editor-timeline">
        <Timeline
          scenes={project.scenes || []}
          selectedScene={selectedScene}
          onSelectScene={setSelectedScene}
          onReorderScenes={handleReorderScenes}
          onPlayheadChange={handlePlayheadChange}
        />
      </div>

      {/* Export Modal */}
      {showExport && (
        <ExportModal
          projectId={projectId}
          scenesCount={videoScenes.length}
          onClose={() => setShowExport(false)}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}
