import apiClient from '../../../shared/services/apiClient';

export const paymentApi = {
    pay: (payload) => apiClient.post('/payments/pay/', payload).then((r) => r.data),
    mine: () => apiClient.get('/payments/my/').then((r) => r.data),
    receipt: (id) => apiClient.get(`/payments/receipt/${id}/`).then((r) => r.data),
    cancelRequest: (id, reason = '') => apiClient.post(`/orders/stitchreq/${id}/cancel/`, { reason }).then((r) => r.data),
    confirmDelivery: (id) => apiClient.post(`/orders/stitchreq/${id}/confirm-delivery/`).then((r) => r.data),
};
