const API_BASE = '/api';

const getHeaders = (extra = {}) => {
  const token = localStorage.getItem('sentri_token');
  const headers = {
    'Content-Type': 'application/json',
    ...extra,
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

const handleResponse = async (res) => {
  if (res.status === 401) {
    localStorage.removeItem('sentri_token');
    localStorage.removeItem('sentri_user');
    if (!window.location.pathname.includes('/login')) {
      window.location.href = '/login';
    }
    throw new Error('Session expired. Please log in again.');
  }

  if (res.status === 204) {
    return null;
  }

  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || 'An error occurred with the request');
    }
    return data;
  } else {
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || 'Request failed');
    }
    return res;
  }
};

export const api = {
  // Auth
  async login(username, password) {
    const formData = new URLSearchParams();
    formData.append('username', username);
    formData.append('password', password);

    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData,
    });
    return handleResponse(res);
  },

  async register(userData) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
    });
    return handleResponse(res);
  },

  async getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async logout() {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: getHeaders(),
      });
    } finally {
      localStorage.removeItem('sentri_token');
      localStorage.removeItem('sentri_user');
    }
  },

  // Persons
  async getPersons() {
    const res = await fetch(`${API_BASE}/persons`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async registerPerson(data) {
    const res = await fetch(`${API_BASE}/persons`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(res);
  },

  async updatePerson(id, data) {
    const res = await fetch(`${API_BASE}/persons/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(res);
  },

  async togglePersonAccess(id) {
    const res = await fetch(`${API_BASE}/persons/${id}/toggle-access`, {
      method: 'PATCH',
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async deletePerson(id) {
    const res = await fetch(`${API_BASE}/persons/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  // Recognition
  async analyzeFrame(imageBase64) {
    const res = await fetch(`${API_BASE}/recognition/analyze-frame`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ image_base64: imageBase64 }),
    });
    return handleResponse(res);
  },

  async sampleCheck(imageBase64) {
    const res = await fetch(`${API_BASE}/recognition/sample-check`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ image_base64: imageBase64 }),
    });
    return handleResponse(res);
  },

  // Gate
  async getGateStatus() {
    const res = await fetch(`${API_BASE}/gate/status`);
    return handleResponse(res);
  },

  async performGateAction(action, reason = '') {
    const res = await fetch(`${API_BASE}/gate/action`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ action, reason }),
    });
    return handleResponse(res);
  },

  // Visitors
  async getPendingVisitors() {
    const res = await fetch(`${API_BASE}/visitors/pending`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async approveVisitor(id, notes = '') {
    const res = await fetch(`${API_BASE}/visitors/${id}/approve`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ notes }),
    });
    return handleResponse(res);
  },

  async rejectVisitor(id, notes = '') {
    const res = await fetch(`${API_BASE}/visitors/${id}/reject`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ notes }),
    });
    return handleResponse(res);
  },

  // History & CSV
  async getHistory(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/history?${query}`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  getHistoryExportCsvUrl(params = {}) {
    const query = new URLSearchParams(params).toString();
    return `${API_BASE}/history/export-csv?${query}`;
  },

  async exportHistoryCsv(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/history/export-csv?${query}`, {
      headers: getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'CSV export failed' }));
      throw new Error(err.detail || 'CSV export failed');
    }
    return res.blob();
  },

  // Dashboard
  async getDashboardStats() {
    const res = await fetch(`${API_BASE}/dashboard/stats`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  // Settings
  async getSettings() {
    const res = await fetch(`${API_BASE}/settings`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async updateSettings(data) {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(res);
  },
};
