import apiClient from '../../../shared/services/apiClient';

export const tailorRequestApi = {
    list: (scope = 'all', status) =>
        apiClient.get('/orders/tailor/requests/', { params: { scope, status } }).then((r) => r.data),
    stats: () => apiClient.get('/orders/tailor/stats/').then((r) => r.data),
    detail: (id) => apiClient.get(`/orders/tailor/requests/${id}/`).then((r) => r.data),
    accept: (id, price, note = '') =>
        apiClient.post(`/orders/tailor/requests/${id}/accept/`, { price, note }).then((r) => r.data),
    reject: (id, reason) =>
        apiClient.post(`/orders/tailor/requests/${id}/reject/`, { reason }).then((r) => r.data),
    advance: (id, status, note = '', extra = {}) =>
        apiClient.post(`/orders/tailor/requests/${id}/status/`, { status, note, ...extra }).then((r) => r.data),
    cancel: (id, reason) =>
        apiClient.post(`/orders/tailor/requests/${id}/cancel/`, { reason }).then((r) => r.data),
    earnings: () => apiClient.get('/payments/earnings/').then((r) => r.data),
};
