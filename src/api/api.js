import axios from 'axios';
//console.log('API URL:', api);
const RAW_URL = import.meta.env.VITE_API_URL;
const API_URL = RAW_URL?.replace(/\/+$/, '');
// Buat instance axios dengan konfigurasi default
const axiosInstance = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' }
});

const activeRequests = {}; // Objek untuk menyimpan request yang aktif

// Tambahkan interceptor untuk menyisipkan Bearer token secara dinamis
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token'); // Ambil token dari localStorage
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Cek apakah permintaan dengan URL dan metode yang sama sedang aktif
    const requestKey = `${config.method}:${config.url}`;
    // if (activeRequests[requestKey]) {
    //   // Jika ada permintaan aktif yang sama, batalkan yang sebelumnya
    //   activeRequests[requestKey].cancel("Duplicate request canceled");
    // }

    // Buat cancel token baru
    const cancelToken = axios.CancelToken.source();
    config.cancelToken = cancelToken.token;

    // Simpan token pembatalan permintaan aktif
    activeRequests[requestKey] = cancelToken;

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Cleanup active request ketika response diterima atau error terjadi
axiosInstance.interceptors.response.use(
  (response) => {
    const requestKey = `${response.config.method}:${response.config.url}`;
    delete activeRequests[requestKey]; // Hapus request dari daftar aktif setelah berhasil
    return response;
  },
  (error) => {
    if (error.response) {
      const requestKey = `${error.config.method}:${error.config.url}`;
      delete activeRequests[requestKey]; // Hapus request dari daftar aktif setelah error
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
