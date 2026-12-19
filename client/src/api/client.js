async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    ...options,
  });

  if (res.status === 204) return null;

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(body.errors?.[0]?.message || body.message || 'Request failed');
    error.status = res.status;
    error.details = body.errors;
    throw error;
  }
  return body;
}

const json = (method, data) => ({ method, body: JSON.stringify(data) });

export const api = {
  getCurrentUser: () => request('/auth/me').then((r) => r.data),
  register: (data) => request('/auth/register', json('POST', data)).then((r) => r.data),
  login: (data) => request('/auth/login', json('POST', data)).then((r) => r.data),
  logout: () => request('/auth/logout', { method: 'POST' }),
  listPipelines: () => request('/pipelines').then((r) => r.data),
  getPipeline: (id) => request(`/pipelines/${id}`).then((r) => r.data),
  createPipeline: (data) => request('/pipelines', json('POST', data)).then((r) => r.data),
  updatePipeline: (id, data) => request(`/pipelines/${id}`, json('PUT', data)).then((r) => r.data),
  deletePipeline: (id) => request(`/pipelines/${id}`, { method: 'DELETE' }),
  getStats: (id) => request(`/pipelines/${id}/stats`).then((r) => r.data),
  getWebhookInfo: (id) => request(`/pipelines/${id}/webhook`).then((r) => r.data),
  rotateWebhookSecret: (id) => request(`/pipelines/${id}/webhook/rotate`, { method: 'POST' }).then((r) => r.data),
  simulateBuild: (id) => request(`/pipelines/${id}/simulate`, { method: 'POST' }).then((r) => r.data),

  listBuilds: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== '' && value != null) query.set(key, value);
    });
    return request(`/builds?${query}`);
  },
  getBuild: (id) => request(`/builds/${id}`).then((r) => r.data),
};
