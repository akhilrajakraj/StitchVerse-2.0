import axios from 'axios';

/** Shared axios instance: base URL + JWT header on every call. */
export const API_ROOT = import.meta.env.VITE_API_URL || 'http://localhost:8000';
export const API_V1 = `${API_ROOT}/api/v1`;

const apiClient = axios.create({ baseURL: API_V1 });

apiClient.interceptors.request.use((config) => {
    const token = localStorage.getItem('access_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

/** Pulls a human-readable message out of a DRF error response. */
export function apiError(err, fallback = 'Something went wrong.') {
    const d = err?.response?.data;
    if (!d) return fallback;
    if (typeof d === 'string') return d;
    if (d.message) return d.message;
    if (d.detail) return d.detail;
    const first = Object.values(d).flat()[0];
    if (typeof first === 'string') return first;
    if (first && typeof first === 'object') return Object.values(first).flat().join(' ');
    return fallback;
}

export default apiClient;
