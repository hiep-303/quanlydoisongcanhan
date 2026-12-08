import { Capacitor } from '@capacitor/core';

export function getApiBase() {
  const customUrl = typeof window !== 'undefined' ? localStorage.getItem('lifehub_custom_api_url') : null;
  if (customUrl) {
    return `${customUrl.replace(/\/+$/, '')}/api`;
  }
  if (import.meta.env.VITE_API_BASE_URL) {
    return `${import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, '')}/api`;
  }
  // Tự động nhận diện nếu đang chạy trong App Native (Android/iOS)
  // Mặc định trỏ về máy chủ host của máy ảo Android (10.0.2.2)
  if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
    return 'http://10.0.2.2:5000/api';
  }
  return '/api';
}

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('lifehub_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers
  };

  let response;
  try {
    response = await fetch(`${getApiBase()}${endpoint}`, {
      ...options,
      headers
    });
  } catch (err) {
    console.error('[API Fetch Error]', err);
    throw new Error(`Không thể kết nối đến máy chủ (${getApiBase()}). Vui lòng đảm bảo server backend (cổng 5000) đang chạy.`);
  }

  // Handle file downloads (CSV, JSON)
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('text/csv') || contentType.includes('application/octet-stream')) {
    if (!response.ok) throw new Error('Không thể tải tệp.');
    return response.blob();
  }

  // Kiểm tra nếu phản hồi là HTML (ví dụ máy chủ trả về 404/index.html của WebView)
  if (!contentType.includes('application/json')) {
    throw new Error(`Máy chủ không phản hồi JSON (Mã HTTP ${response.status}). Vui lòng kiểm tra địa chỉ API backend: ${getApiBase()}`);
  }

  const data = await response.json();
  if (!response.ok) {
    const isLockedError =
      response.status === 403 &&
      (data?.code === 'ACCOUNT_LOCKED' ||
        (typeof data?.message === 'string' && data.message.toLowerCase().includes('bị khóa')));

    if (isLockedError && typeof window !== 'undefined' && token) {
      window.dispatchEvent(
        new CustomEvent('lifehub_account_locked', {
          detail: {
            message:
              data.message ||
              'Tài khoản của bạn đã bị khóa bởi Quản trị viên. Vui lòng liên hệ hỗ trợ.'
          }
        })
      );
    }

    throw new Error(data.message || 'Yêu cầu không thành công.');
  }

  return data;
}

export const api = {
  get: (endpoint) => apiRequest(endpoint, { method: 'GET' }),
  post: (endpoint, body) => apiRequest(endpoint, { method: 'POST', body: JSON.stringify(body) }),
  patch: (endpoint, body) => apiRequest(endpoint, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (endpoint) => apiRequest(endpoint, { method: 'DELETE' }),
  downloadCsv: async (endpoint, filename) => {
    const blob = await apiRequest(endpoint, { method: 'GET' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  }
};
