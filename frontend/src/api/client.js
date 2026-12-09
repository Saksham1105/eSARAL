const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

const TOKEN_KEY = 'esaral_token';
const GUEST_TOKEN_KEY = 'esaral_guest_token';

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getGuestToken() {
  return localStorage.getItem(GUEST_TOKEN_KEY);
}

export function setGuestToken(token) {
  if (token) localStorage.setItem(GUEST_TOKEN_KEY, token);
}

export function clearGuestToken() {
  localStorage.removeItem(GUEST_TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getToken();
  const guestToken = getGuestToken();
  const headers = {
    ...(options.headers || {}),
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (guestToken) {
    headers['X-Guest-Token'] = guestToken;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const issuedGuestToken = response.headers.get('X-Guest-Token');
  if (issuedGuestToken) {
    setGuestToken(issuedGuestToken);
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      localStorage.removeItem(TOKEN_KEY);
    }
    let message = `Request failed (${response.status})`;
    let payload = {};
    try {
      payload = await response.json();
      if (payload?.message) message = payload.message;
    } catch {
      // keep default message
    }
    const err = new Error(message);
    err.status = response.status;
    err.data = payload;
    throw err;
  }

  if (response.status === 204) return null;
  const data = await response.json();
  if (data?.guestToken) {
    setGuestToken(data.guestToken);
  }
  return data;
}

function xhrUpload(path, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}${path}`);
    const token = getToken();
    const guestToken = getGuestToken();
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    } else if (guestToken) {
      xhr.setRequestHeader('X-Guest-Token', guestToken);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      const issuedGuestToken = xhr.getResponseHeader('X-Guest-Token');
      if (issuedGuestToken) {
        setGuestToken(issuedGuestToken);
      }
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data);
        } else {
          reject(new Error(data.message || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error('Unexpected response from server during upload.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading file.'));
    xhr.send(formData);
  });
}

async function downloadPdfFromPath(path, fileName = 'eSaral-Report.pdf') {
  const token = getToken();
  const guestToken = getGuestToken();
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (guestToken) {
    headers['X-Guest-Token'] = guestToken;
  }

  const response = await fetch(`${API_BASE}${path}`, { headers });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || 'Failed to generate PDF download.');
  }
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `eSaral-Analysis-${fileName.replace(/\.[^/.]+$/, '')}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export const api = {
  // Auth & Profile
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  registerHospital: (formData) => xhrUpload('/auth/hospital/register', formData),
  loginHospital: (payload) =>
    request('/auth/hospital/login', { method: 'POST', body: JSON.stringify(payload) }),
  loginAdmin: (payload) =>
    request('/auth/admin/login', { method: 'POST', body: JSON.stringify(payload) }),
  startGuestSession: (role) =>
    request('/auth/guest', { method: 'POST', body: JSON.stringify({ role }) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  getProfile: () => request('/auth/profile'),
  updateProfile: (payload) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  acceptPrivacyConsent: () => request('/auth/privacy-consent', { method: 'POST' }),
  getPrivacyData: () => request('/auth/privacy-data'),
  deleteAccount: () => request('/auth/account', { method: 'DELETE' }),

  // Patient Reports
  getDashboard: () => request('/reports/dashboard'),
  listReports: () => request('/reports'),
  getReport: (id) => request(`/reports/${id}`),
  confirmReport: (id, payload) =>
    request(`/reports/${id}/confirm`, { method: 'POST', body: JSON.stringify(payload) }),
  compareReports: (ids) => request(`/reports/compare?reportIds=${ids.join(',')}`),
  deleteReportAnalysis: (id) => request(`/reports/${id}/analysis`, { method: 'DELETE' }),
  deleteReport: (id) => request(`/reports/${id}`, { method: 'DELETE' }),
  uploadReport: (formData, onProgress) => xhrUpload('/reports/upload', formData, onProgress),
  downloadReportPdf: (id, fileName) => downloadPdfFromPath(`/reports/${id}/pdf`, fileName),

  // Patient AI Chat
  getChatHistory: (reportId) => request(`/chat/${reportId}`),
  sendChatMessage: (reportId, payload) =>
    request(`/chat/${reportId}`, { method: 'POST', body: JSON.stringify(payload) }),
  clearChatHistory: (reportId) => request(`/chat/${reportId}`, { method: 'DELETE' }),
  clearAllChats: () => request('/chat/all', { method: 'DELETE' }),

  // Hospital APIs
  getHospitalOverview: () => request('/hospital/overview'),
  getHospitalProfile: () => request('/hospital/profile'),
  updateHospitalProfile: (payload) =>
    request('/hospital/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  listHospitalPatients: (q = '') =>
    request(`/hospital/patients${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  createHospitalPatient: (payload) =>
    request('/hospital/patients', { method: 'POST', body: JSON.stringify(payload) }),
  getHospitalPatientDetail: (patientId) => request(`/hospital/patients/${patientId}`),
  updateHospitalPatientConsent: (patientId, action) =>
    request(`/hospital/patients/${patientId}/consent/${action}`, { method: 'POST' }),
  uploadHospitalPatientReport: (patientId, formData, onProgress) =>
    xhrUpload(`/hospital/patients/${patientId}/reports/upload`, formData, onProgress),
  compareHospitalReports: (patientId, ids) =>
    request(`/hospital/patients/${patientId}/reports/compare?reportIds=${ids.join(',')}`),
  listHospitalReports: () => request('/hospital/reports'),
  getHospitalReport: (reportId) => request(`/hospital/reports/${reportId}`),
  confirmHospitalReport: (reportId, payload) =>
    request(`/hospital/reports/${reportId}/confirm`, { method: 'POST', body: JSON.stringify(payload) }),
  downloadHospitalReportPdf: (reportId, fileName) =>
    downloadPdfFromPath(`/hospital/reports/${reportId}/pdf`, fileName),
  getHospitalChat: (reportId) => request(`/hospital/chat/${reportId}`),
  sendHospitalChat: (reportId, payload) =>
    request(`/hospital/chat/${reportId}`, { method: 'POST', body: JSON.stringify(payload) }),
  clearHospitalChat: (reportId) => request(`/hospital/chat/${reportId}`, { method: 'DELETE' }),
  getHospitalAuditLogs: () => request('/hospital/audit-logs'),

  // Super Admin APIs
  getAdminOverview: () => request('/admin/overview'),
  listAdminHospitals: (status = '') =>
    request(`/admin/hospitals${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  approveHospital: (id, reason = '') =>
    request(`/admin/hospitals/${id}/approve`, { method: 'POST', body: JSON.stringify({ reason }) }),
  rejectHospital: (id, reason) =>
    request(`/admin/hospitals/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) }),
  suspendHospital: (id, reason = '') =>
    request(`/admin/hospitals/${id}/suspend`, { method: 'POST', body: JSON.stringify({ reason }) }),
  reactivateHospital: (id, reason = '') =>
    request(`/admin/hospitals/${id}/reactivate`, { method: 'POST', body: JSON.stringify({ reason }) }),
  listAdminUsers: (q = '') =>
    request(`/admin/users${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  toggleAdminUserStatus: (id, action) =>
    request(`/admin/users/${id}/${action}`, { method: 'POST' }),
  getAdminAuditLogs: () => request('/admin/audit-logs'),
  getAdminReports: () => request('/admin/reports'),
};
