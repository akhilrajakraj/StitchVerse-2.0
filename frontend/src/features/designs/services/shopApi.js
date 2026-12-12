import apiClient from '../../../shared/services/apiClient';

const data = (p) => p.then((r) => r.data);

export const shopApi = {
    browse: (params) => data(apiClient.get('/designs/browse/', { params })),
    design: (id) => data(apiClient.get(`/designs/browse/${id}/`)),
    categories: () => data(apiClient.get('/designs/categories/')),

    wishlist: () => data(apiClient.get('/orders/wishlist/')),
    addWishlist: (design) => data(apiClient.post('/orders/wishlist/', { design })),
    removeWishlist: (design) => data(apiClient.delete(`/orders/wishlist/${design}/`)),

    cart: () => data(apiClient.get('/orders/cart/')),
    addToCart: (design, quantity = 1) => data(apiClient.post('/orders/cart/', { design, quantity })),
    setQuantity: (design, quantity) => data(apiClient.patch(`/orders/cart/${design}/`, { quantity })),
    removeFromCart: (design) => data(apiClient.delete(`/orders/cart/${design}/`)),
    checkout: () => data(apiClient.post('/orders/cart/checkout/')),

    myOrders: () => data(apiClient.get('/orders/design-orders/')),
    order: (id) => data(apiClient.get(`/orders/design-orders/${id}/`)),
    cancelOrder: (id) => data(apiClient.post(`/orders/design-orders/${id}/cancel/`)),
    confirmDelivery: (id) => data(apiClient.post(`/orders/design-orders/${id}/confirm-delivery/`)),

    tailorOrders: (status) => data(apiClient.get('/orders/tailor/design-orders/', { params: { status } })),
    shipOrder: (id, body = {}) => data(apiClient.post(`/orders/tailor/design-orders/${id}/ship/`, body)),
    tailorCancelOrder: (id, reason) => data(apiClient.post(`/orders/tailor/design-orders/${id}/cancel/`, { reason })),
    adminCancelOrder: (id, reason) => data(apiClient.post(`/orders/admin/design-orders/${id}/cancel/`, { reason })),
    adminOrders: (status) => data(apiClient.get('/orders/admin/design-orders/', { params: { status } })),
};
