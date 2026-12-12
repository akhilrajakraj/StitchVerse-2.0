import apiClient from '../../../shared/services/apiClient';

export const apiClientGet = () => apiClient.get('/support/admin/contact/').then((r) => r.data);
