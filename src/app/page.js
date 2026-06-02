'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { listProjects, createProject, deleteProject, checkHealth } from '@/lib/api';

export default function Dashboard() {
  const router = useRouter();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    loadProjects();
    checkHealth().then(setHealth).catch(() => setHealth({ status: 'error', ollama: 'disconnected' }));
  }, []);

  async function loadProjects() {
    try {
      const data = await listProjects();
      setProjects(data);
    } catch (err) {
      console.error('Failed to load projects:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate() {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const project = await createProject(newName.trim());
      router.push(`/project/${project.id}`);
    } catch (err) {
      console.error('Failed to create project:', err);
      setCreating(false);
    }
  }

  async function handleDelete(e, id) {
    e.stopPropagation();
    if (confirm('Delete this project? This cannot be undone.')) {
      try {
        await deleteProject(id);
        setProjects(projects.filter(p => p.id !== id));
      } catch (err) {
        console.error('Failed to delete project:', err);
      }
    }
  }

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="dashboard-logo">
          <div className="dashboard-logo-icon">A</div>
          <div>
            <h1>AVG Studio</h1>
            <p>AI Video Generation Platform</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {health && (
            <span className={`badge ${health.ollama === 'connected' ? 'badge-success' : 'badge-warning'}`}>
              {health.ollama === 'connected' ? '● Ollama Connected' : '○ Ollama Offline'}
            </span>
          )}
          <button className="btn btn-primary" onClick={() => setShowNewModal(true)}>
            + New Project
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        <h2 className="dashboard-section-title">Your Projects</h2>

        {loading ? (
          <div className="projects-grid">
            {[1, 2, 3].map(i => (
              <div key={i} className="skeleton" style={{ height: 224, borderRadius: 'var(--radius-lg)' }} />
            ))}
          </div>
        ) : (
          <div className="projects-grid">
            <div className="new-project-card card" onClick={() => setShowNewModal(true)}>
              <div className="new-project-icon">+</div>
              <span className="new-project-label">Create New Project</span>
            </div>

            {projects.map(project => (
              <div key={project.id} className="project-card card" onClick={() => router.push(`/project/${project.id}`)}>
                <div className="project-card-thumb">
                  <span className="project-card-icon">🎬</span>
                </div>
                <div className="project-card-body">
                  <h3>{project.name}</h3>
                  <div className="project-card-meta">
                    <span>{project.scenes?.length || 0} scenes</span>
                    <span>{formatDate(project.updated_at)}</span>
                  </div>
                  <div style={{ marginTop: '8px', display: 'flex', gap: '6px' }}>
                    <button className="btn btn-danger btn-sm" onClick={(e) => handleDelete(e, project.id)}>
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && projects.length === 0 && (
          <div className="empty-state" style={{ marginTop: 40 }}>
            <div className="empty-state-icon">🎥</div>
            <h3>No projects yet</h3>
            <p>Create your first AI-powered video project to get started</p>
          </div>
        )}
      </main>

      {/* New Project Modal */}
      {showNewModal && (
        <div className="modal-overlay" onClick={() => setShowNewModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">New Project</h2>
            <p className="modal-subtitle">Give your video project a name to get started</p>
            <input
              className="input"
              placeholder="e.g. Product Launch Video"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleCreate()}
              autoFocus
            />
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setShowNewModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={creating || !newName.trim()}>
                {creating ? <><span className="spinner spinner-sm" /> Creating...</> : 'Create Project'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
