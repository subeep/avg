const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  // Remove Content-Type for FormData
  if (options.body instanceof FormData) {
    delete config.headers['Content-Type'];
  }

  const res = await fetch(url, config);

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(error.detail || 'API request failed');
  }

  return res.json();
}

// ─── Projects ───

export async function listProjects() {
  return request('/api/projects/');
}

export async function createProject(name) {
  return request('/api/projects/', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export async function getProject(id) {
  return request(`/api/projects/${id}`);
}

export async function updateProject(id, data) {
  return request(`/api/projects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteProject(id) {
  return request(`/api/projects/${id}`, {
    method: 'DELETE',
  });
}

export async function addSceneToProject(projectId, scene) {
  return request(`/api/projects/${projectId}/scenes`, {
    method: 'POST',
    body: JSON.stringify(scene),
  });
}

export async function updateSceneInProject(projectId, sceneId, data) {
  return request(`/api/projects/${projectId}/scenes/${sceneId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function removeSceneFromProject(projectId, sceneId) {
  return request(`/api/projects/${projectId}/scenes/${sceneId}`, {
    method: 'DELETE',
  });
}

// ─── Scripts ───

export async function generateScript(prompt, context = null, numScenes = 5) {
  return request('/api/scripts/generate', {
    method: 'POST',
    body: JSON.stringify({ prompt, context, num_scenes: numScenes }),
  });
}

export async function optimizeScript(script, instructions = null) {
  return request('/api/scripts/optimize', {
    method: 'POST',
    body: JSON.stringify({ script, instructions }),
  });
}

// ─── Scenes ───

export async function generateHTMLScene(description, style = 'modern', duration = 5.0, aspectRatio = '16:9') {
  return request('/api/scenes/html/generate', {
    method: 'POST',
    body: JSON.stringify({
      description,
      style,
      duration,
      aspect_ratio: aspectRatio,
    }),
  });
}

export async function recordHTMLScene(projectId, htmlContent, duration = 5.0, width = 1920, height = 1080) {
  return request(`/api/scenes/${projectId}/html/record`, {
    method: 'POST',
    body: JSON.stringify({
      html_content: htmlContent,
      duration,
      width,
      height,
      fps: 30,
    }),
  });
}

export async function uploadMedia(projectId, file) {
  const formData = new FormData();
  formData.append('file', file);

  return request(`/api/scenes/${projectId}/upload`, {
    method: 'POST',
    body: formData,
  });
}

// ─── Video Editing ───

export async function trimVideo(videoPath, startTime, endTime) {
  return request('/api/video/trim', {
    method: 'POST',
    body: JSON.stringify({
      video_path: videoPath,
      start_time: startTime,
      end_time: endTime,
    }),
  });
}

export async function changeVideoSpeed(videoPath, factor) {
  return request('/api/video/speed', {
    method: 'POST',
    body: JSON.stringify({
      video_path: videoPath,
      factor,
    }),
  });
}

export async function concatenateVideos(videoPaths) {
  return request('/api/video/concat', {
    method: 'POST',
    body: JSON.stringify({ video_paths: videoPaths }),
  });
}

export async function addTextOverlay(videoPath, text, options = {}) {
  return request('/api/video/text-overlay', {
    method: 'POST',
    body: JSON.stringify({
      video_path: videoPath,
      text,
      font_size: options.fontSize || 48,
      color: options.color || 'white',
      position: options.position || 'center',
      start_time: options.startTime || 0,
      end_time: options.endTime || null,
    }),
  });
}

export async function getVideoInfo(videoPath) {
  return request(`/api/video/info?video_path=${encodeURIComponent(videoPath)}`);
}

// ─── Export ───

export async function startExport(projectId, format = 'mp4', resolution = '1080p', fps = 30) {
  return request(`/api/export/${projectId}`, {
    method: 'POST',
    body: JSON.stringify({
      project_id: projectId,
      format,
      resolution,
      fps,
    }),
  });
}

export async function getExportStatus(projectId) {
  return request(`/api/export/${projectId}/status`);
}

export function getExportDownloadUrl(projectId) {
  return `${API_BASE}/api/export/${projectId}/download`;
}

// ─── Health ───

export async function checkHealth() {
  return request('/api/health');
}

// ─── Media URL helper ───

export function getMediaUrl(path) {
  if (!path) return null;
  // Convert absolute path to relative media URL
  // The path from backend is like /home/.../projects/abc123/scenes/xyz.mp4
  // We need to extract from the project ID onwards
  const match = path.match(/projects\/(.+)/);
  if (match) {
    return `${API_BASE}/media/${match[1]}`;
  }
  return path;
}
