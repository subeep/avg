'use client';

import { useState, useRef } from 'react';

export default function Sidebar({
  scenes,
  selectedScene,
  onSelectScene,
  onDeleteScene,
  onUploadMedia,
  activePanel,
  onPanelChange,
  children,
}) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await onUploadMedia(file);
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  return (
    <div className="editor-sidebar">
      {/* Tabs */}
      <div className="sidebar-tabs">
        <button
          className={`sidebar-tab ${activePanel === 'scenes' ? 'active' : ''}`}
          onClick={() => onPanelChange('scenes')}
        >
          Scenes
        </button>
        <button
          className={`sidebar-tab ${activePanel === 'script' ? 'active' : ''}`}
          onClick={() => onPanelChange('script')}
        >
          Script
        </button>
        <button
          className={`sidebar-tab ${activePanel === 'create' ? 'active' : ''}`}
          onClick={() => onPanelChange('create')}
        >
          Create
        </button>
      </div>

      {/* Content */}
      <div className="sidebar-content">
        {activePanel === 'scenes' && (
          <>
            {/* Add buttons */}
            <div style={styles.addRow}>
              <button
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                onClick={() => onPanelChange('create')}
              >
                + HTML Scene
              </button>
              <button
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? '...' : '↑ Upload'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*,image/*"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </div>

            {/* Scene List */}
            {scenes.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">🎞</div>
                <h3>No scenes yet</h3>
                <p>Create an HTML scene or upload media to get started</p>
              </div>
            ) : (
              <div className="scene-list">
                {scenes.map((scene, index) => (
                  <div
                    key={scene.id || index}
                    className={`scene-item ${selectedScene?.id === scene.id ? 'active' : ''}`}
                    onClick={() => onSelectScene(scene)}
                  >
                    <div className="scene-item-thumb">
                      {scene.type === 'html' ? '🎨' : scene.type === 'video' ? '🎬' : '🖼'}
                    </div>
                    <div className="scene-item-info">
                      <h4>{scene.name || `Scene ${index + 1}`}</h4>
                      <span>{scene.duration || 5}s · {scene.type}</span>
                    </div>
                    <div className="scene-item-actions">
                      <button
                        className="btn btn-ghost btn-icon"
                        style={{ width: 28, height: 28, fontSize: 14 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteScene(scene.id);
                        }}
                        title="Delete scene"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Script and Create tabs render children */}
        {(activePanel === 'script' || activePanel === 'create') && children}
      </div>
    </div>
  );
}

const styles = {
  addRow: {
    display: 'flex',
    gap: 8,
    marginBottom: 16,
  },
};
