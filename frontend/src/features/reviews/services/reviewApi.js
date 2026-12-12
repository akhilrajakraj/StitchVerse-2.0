import apiClient from '../../../shared/services/apiClient';

const data = (p) => p.then((r) => r.data);

export const reviewApi = {
    create: (payload) => data(apiClient.post('/reviews/create/', payload)),
    forTailor: (tailorUserId) => data(apiClient.get(`/reviews/tailor/${tailorUserId}/`)),
    mine: () => data(apiClient.get('/reviews/tailor/me/')),
    adminList: (rating) => data(apiClient.get('/reviews/admin/', { params: { rating } })),
    setVisible: (id, visible) => data(apiClient.post(`/reviews/admin/${id}/visibility/`, { visible })),
};

export const notificationApi = {
    list: () => data(apiClient.get('/notifications/')),
    markRead: (id) => data(apiClient.post('/notifications/read/', id ? { id } : {})),
};
