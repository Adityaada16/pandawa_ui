import api from './api';

export const surveiAPI = {
  list: (params = {}) => api.get('/survei', { params }).then((r) => r.data ?? r),
  get: (id) => api.get(`/survei/${id}`).then((r) => r.data ?? r),
  create: (payload) => api.post('/survei', payload).then((r) => r.data ?? r),
  update: (id, payload) => api.put(`/survei/${id}`, payload).then((r) => r.data ?? r),
  remove: (id) => api.delete(`/survei/${id}`).then((r) => r.data ?? r)
};

export default surveiAPI;
