import api from './api';

export const bsAPI = {
  list: (params = {}) => api.get('/blok_sensus', { params }).then((r) => r.data ?? r),
  get: (id) => api.get(`/blok_sensus/${id}`).then((r) => r.data ?? r),
  create: (payload) => api.post('/blok_sensus', payload).then((r) => r.data ?? r),
  update: (id, payload) => api.put(`/blok_sensus/${id}`, payload).then((r) => r.data ?? r),
  remove: (id) => api.delete(`/blok_sensus/${id}`).then((r) => r.data ?? r),

  import: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post('/blok_sensus/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      .then((r) => r.data ?? r);
  },

  template: (id_survei, rows = 1000) =>
    api
      .get('/templates/blok_sensus', {
        params: { id_survei, rows },
        responseType: 'blob'
      })
      .then((r) => r.data ?? r)
};

export default bsAPI;
