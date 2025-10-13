import api from './api';

const masterSurveiAPI = {
  list: (params = {}) => api.get('/master_survei', { params }).then((r) => r.data ?? r),
  get: (id) => api.get(`/master_survei/${id}`).then((r) => r.data ?? r)
  // create: (payload) => api.post('/master_survei', payload).then((r) => r.data ?? r),
  // update: (id, payload) => api.put(`/master_survei/${id}`, payload).then((r) => r.data ?? r),
  // remove: (id) => api.delete(`/master_survei/${id}`).then((r) => r.data ?? r)
};

export default masterSurveiAPI;
