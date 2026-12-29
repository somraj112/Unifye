import api from './api';

const marketService = {
  getItems: async (filter, { signal } = {}) => {
    const category = filter === 'All' ? undefined : filter;
    const { data } = await api.get('/market', { params: { category }, signal });
    const items = Array.isArray(data) ? data : (data.items ?? []);
    return category ? items.filter(item => item.category === category) : items;
  },

  getItemById: async (id) => {
    const response = await api.get(`/market/${id}`);
    return response.data;
  },

  listItem: async (itemData) => {
    let payload = itemData;
    if (!(itemData instanceof FormData)) {
        payload = new FormData();
        Object.keys(itemData).forEach(key => {
            if (itemData[key] !== null && itemData[key] !== undefined) {
                // If it's an array of files, append each one
                if (Array.isArray(itemData[key])) {
                    itemData[key].forEach(val => payload.append(key, val));
                } else {
                    payload.append(key, itemData[key]);
                }
            }
        });
    }

    const response = await api.post('/market', payload, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
  },

  deleteItem: async (id) => {
     const response = await api.delete(`/market/${id}`);
     return response.data;
  },
};

export default marketService;
