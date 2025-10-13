// src/api/rt.js
import api from './api';

const cleanParams = (obj = {}) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''));

export const rtAPI = {
  list: (params = {}) => api.get('/rumah_tangga', { params }).then((r) => r.data ?? r),
  get: (id) => api.get(`/rumah_tangga/${id}`).then((r) => r.data ?? r),
  create: (payload) => api.post('/rumah_tangga', payload).then((r) => r.data ?? r),
  update: (id, payload) => api.put(`/rumah_tangga/${id}`, payload).then((r) => r.data ?? r),
  remove: (id) => api.delete(`/rumah_tangga/${id}`).then((r) => r.data ?? r),

  pclLapangan: (id_survei) => api.get('/rumah_tangga/pcl_lap', { params: { id_survei } }).then((r) => r.data?.data ?? r.data ?? []),
  pmlLapangan: (id_survei) => api.get('/rumah_tangga/pml_lap', { params: { id_survei } }).then((r) => r.data?.data ?? r.data ?? []),
  pclRiwayat: (params = {}) =>
    api.get('/rumah_tangga/riwayat_pcl', { params: cleanParams(params) }).then((r) => ({
      data: r.data?.data ?? [],
      meta: r.data?.meta ?? null
    })),

  pmlRiwayat: (params = {}) =>
    api.get('/rumah_tangga/riwayat_pml', { params: cleanParams(params) }).then((r) => ({
      data: r.data?.data ?? [],
      meta: r.data?.meta ?? null
    })),

  // Endpoint for importing bulk data (Excel)
  import: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post('/rumah_tangga/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      .then((r) => r.data ?? r);
  },

  template: (id_survei, rt_per_bs = 10) =>
    api
      .get('/templates/rumah_tangga', {
        params: { id_survei, rt_per_bs },
        responseType: 'blob'
      })
      .then((r) => r.data ?? r)
};

export default rtAPI;
