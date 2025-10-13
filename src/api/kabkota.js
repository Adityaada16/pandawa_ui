import api from './api';

const kabkotaAPI = {
  list: (params = {}) => api.get('/kabkota', { params }).then((r) => r.data ?? r),
  get: (id) => api.get(`/kabkota/${id}`).then((r) => r.data ?? r)
};

export default kabkotaAPI;
