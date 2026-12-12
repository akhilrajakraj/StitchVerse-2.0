import apiClient from '../../../shared/services/apiClient';

const get = (url, params) => apiClient.get(url, { params }).then((r) => r.data);
const act = (url, action, reason = '') => apiClient.post(url, { action, reason }).then((r) => r.data);

export const adminApi = {
    stats: () => get('/admin/stats/'),
    tailors: (status) => get('/admin/tailors/', { status }),
    tailorAction: (id, action, reason) => act(`/admin/tailors/${id}/action/`, action, reason),
    customers: (status) => get('/admin/customers/', { status }),
    customerAction: (id, action, reason) => act(`/admin/customers/${id}/action/`, action, reason),
    requests: (status) => get('/admin/requests/', { status }),
    payments: () => get('/admin/payments/'),
    designs: () => get('/admin/designs/'),
    tailorDetail: (id) => get(`/admin/tailors/${id}/`),
    customerDetail: (id) => get(`/admin/customers/${id}/`),
    cancelRequest: (id, reason) => apiClient.post(`/orders/admin/requests/${id}/cancel/`, { reason }).then((r) => r.data),
    designAction: (id, action, reason) => act(`/admin/designs/${id}/action/`, action, reason),
};
