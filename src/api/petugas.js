import api from './api';

export const petugasAPI = {
  list: (params = {}) => api.get('/petugas', { params }).then((r) => r.data ?? r),
  get: (id) => api.get(`/petugas/${id}`).then((r) => r.data ?? r),
  create: (payload) => api.post('/register', payload).then((r) => r.data ?? r),
  update: (id, payload) => api.put(`/petugas/${id}`, payload).then((r) => r.data ?? r),
  remove: (id) => api.delete(`/petugas/${id}`).then((r) => r.data ?? r),

  // Endpoint for importing bulk data (Excel)
  import: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post('/petugas/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      .then((r) => r.data ?? r);
  },

  // Template for import (for downloading the template)
  template: () => api.get('/templates/petugas', { responseType: 'blob' }).then((r) => r.data ?? r)
};
export default petugasAPI;
