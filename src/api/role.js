import api from './api';

const rolesAPI = {
  list: (params = {}) => api.get('/role', { params }).then((r) => r.data ?? r)
};

export default rolesAPI;
