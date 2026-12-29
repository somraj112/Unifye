import api from './api';

const lostFoundService = {
  getItems: async (filter = 'all', { signal } = {}) => {
    const type = filter.toLowerCase() === 'all' ? undefined : filter.toLowerCase();
    const { data } = await api.get('/lost-found', { params: { type }, signal });
    const items = Array.isArray(data) ? data : (data.items ?? []);
    return type ? items.filter(item => item.type === type) : items;
  },

  reportItem: async (itemData) => {
    let payload = itemData;
    if (!(itemData instanceof FormData)) {
        payload = new FormData();
        Object.keys(itemData).forEach(key => {
            if (itemData[key] !== null && itemData[key] !== undefined) {
                payload.append(key, itemData[key]);
            }
        });
    }

    const response = await api.post('/lost-found', payload, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
  },

  resolveItem: async (id) => {
    const response = await api.patch(`/lost-found/${id}/status`, { status: 'resolved' });
    return response.data;
  },

  deleteItem: async (id) => {
    const response = await api.delete(`/lost-found/${id}`);
    return response.data;
  },
};

export default lostFoundService;
