import { useEffect, useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import petugasAPI from '../../api/petugas';
import rolesAPI from '../../api/role';
import MainCard from 'components/MainCard';

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import EyeOutlined from '@ant-design/icons/EyeOutlined';
import EyeInvisibleOutlined from '@ant-design/icons/EyeInvisibleOutlined';

const onlyDigits = (s) => (s || '').replace(/\D+/g, '');
const isValid628 = (s) => /^628\d{6,14}$/.test(s || '');

export default function PetugasForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const isEdit = Boolean(id);

  const [errorMessages, setErrorMessages] = useState({});
  const [form, setForm] = useState({
    nama: '',
    email: '',
    username: '',
    nip_pegawai: '',
    fp: '',
    id_role: 5,
    password: '123456',
    no_hp: '' // digit only, wajib 628...
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // ---- Roles state (from API)
  const [roles, setRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(false);
  const [rolesError, setRolesError] = useState('');

  // Normalizer untuk berbagai bentuk data roles dari backend
  const normalizeRoles = (raw) => {
    if (!raw) return [];
    const arr = Array.isArray(raw) ? raw : raw.data || raw.items || [];
    return (arr || [])
      .map((r) => {
        const id = r.id_role ?? r.role_id ?? r.id ?? r.value ?? r.key;
        const name = r.name ?? r.nama ?? r.label ?? r.title ?? String(id ?? '');
        return { id: Number(id), name };
      })
      .filter((r) => r.id != null && !Number.isNaN(r.id));
  };

  // Fetch roles on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      setRolesLoading(true);
      setRolesError('');
      try {
        const res = await rolesAPI.list(); // contoh path: GET /role
        const normalized = normalizeRoles(res);
        if (mounted) setRoles(normalized);
      } catch (e) {
        console.error('Gagal memuat roles:', e);
        if (mounted) setRolesError('Gagal memuat daftar role.');
      } finally {
        if (mounted) setRolesLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Keep selected role valid jika daftar roles sudah datang
  const roleIds = useMemo(() => new Set(roles.map((r) => Number(r.id))), [roles]);
  useEffect(() => {
    if (!rolesLoading && roles.length > 0) {
      setForm((prev) => {
        const asNum = Number(prev.id_role || 0);
        if (!roleIds.has(asNum)) {
          // fallback ke role pertama jika id_role tidak ada di pilihan
          return { ...prev, id_role: roles[0].id };
        }
        return prev;
      });
    }
  }, [rolesLoading, roles, roleIds]);

  // Fetch data untuk edit
  useEffect(() => {
    if (!isEdit) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await petugasAPI.get(id);
        let data = null;
        if (response?.data) {
          if (response.data.petugas) data = response.data.petugas;
          else if (response.data.data) data = response.data.data;
          else data = response.data;
        } else if (response?.petugas) {
          data = response.petugas;
        } else {
          data = response;
        }

        if (data) {
          setForm((prevForm) => ({
            ...prevForm,
            nama: data.nama || data.name || '',
            email: data.email || '',
            username: data.username || '',
            nip_pegawai: data.nip_pegawai || data.nip || '',
            fp: data.fp || '',
            id_role: data.id_role ?? data.role_id ?? prevForm.id_role,
            no_hp: onlyDigits(data.no_hp) || '', // pastikan digit-only saat prefilling
            password: '' // Kosongkan password untuk edit
          }));
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        alert('Gagal mengambil data petugas');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, isEdit]);

  // Handle perubahan form input
  const onChange = (e) => {
    const { name, value } = e.target;

    // khusus no_hp: simpan hanya digit
    if (name === 'no_hp') {
      const digits = onlyDigits(value);
      setForm((prevForm) => ({ ...prevForm, no_hp: digits }));
      if (errorMessages.no_hp) setErrorMessages((prev) => ({ ...prev, no_hp: '' }));
      return;
    }

    setForm((prevForm) => ({
      ...prevForm,
      [name]: name === 'id_role' ? Number(value) : value
    }));

    // Clear error message saat user mulai mengetik
    if (errorMessages[name]) {
      setErrorMessages((prev) => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  // Submit form
  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessages({});

    try {
      // FE validation ringan untuk no_hp
      if (!isValid628(form.no_hp)) {
        setErrorMessages((prev) => ({ ...prev, no_hp: 'No HP harus diawali 628 dan hanya digit (contoh: 62812xxxxxxx).' }));
        setLoading(false);
        return;
      }

      const payload = {
        nama: form.nama,
        email: form.email,
        username: form.username,
        nip_pegawai: form.nip_pegawai || null,
        fp: form.fp || null,
        id_role: Number(form.id_role),
        no_hp: form.no_hp // sudah digit-only & valid 628...
      };

      if (!isEdit || (form.password ?? '').trim() !== '') {
        payload.password = form.password || '123456';
      }

      let response;
      if (isEdit) {
        response = await petugasAPI.update(id, payload);
      } else {
        response = await petugasAPI.create(payload);
      }

      if (response?.data?.status === 'success') {
        alert(`Data petugas berhasil ${isEdit ? 'diupdate' : 'disimpan'}`);
        nav('/petugas');
      } else if (response?.data?.status === 'error') {
        const errors = response.data.message || {};
        setErrorMessages(errors);
        console.log('Validation errors:', errors);
      } else {
        alert(`Data petugas berhasil ${isEdit ? 'diupdate' : 'disimpan'}`);
        nav('/petugas');
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      if (error.response) {
        const errorData = error.response.data;
        if (errorData?.status === 'error' && errorData.message) {
          setErrorMessages(errorData.message);
        } else if (error.response.status === 422 && errorData?.errors) {
          setErrorMessages(errorData.errors);
        } else {
          alert(`Gagal menyimpan data: ${errorData?.message || 'Server error'}`);
        }
      } else if (error.request) {
        alert('Gagal menyimpan data: Tidak dapat terhubung ke server');
      } else {
        alert('Gagal menyimpan data: ' + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClickShowPassword = () => setShowPassword((prev) => !prev);

  if (loading && isEdit) {
    return (
      <MainCard title="Loading...">
        <div>Memuat data petugas...</div>
      </MainCard>
    );
  }

  return (
    <>
      <MainCard title={isEdit ? 'Ubah Petugas' : 'Tambah Petugas'}>
        <form onSubmit={onSubmit}>
          <Grid container spacing={2} direction="column">
            <Grid>
              <TextField
                fullWidth
                label="Nama"
                name="nama"
                value={form.nama}
                onChange={onChange}
                required
                disabled={loading}
                error={Boolean(errorMessages.nama)}
                helperText={errorMessages.nama ? (Array.isArray(errorMessages.nama) ? errorMessages.nama[0] : errorMessages.nama) : ''}
              />
            </Grid>

            <Grid>
              <TextField
                fullWidth
                label="Email"
                name="email"
                type="email"
                value={form.email}
                onChange={onChange}
                required
                disabled={loading}
                error={Boolean(errorMessages.email)}
                helperText={errorMessages.email ? (Array.isArray(errorMessages.email) ? errorMessages.email[0] : errorMessages.email) : ''}
              />
            </Grid>

            <Grid>
              <TextField
                fullWidth
                label="Username"
                name="username"
                value={form.username}
                onChange={onChange}
                required
                disabled={loading}
                error={Boolean(errorMessages.username)}
                helperText={
                  errorMessages.username ? (Array.isArray(errorMessages.username) ? errorMessages.username[0] : errorMessages.username) : ''
                }
              />
            </Grid>

            <Grid>
              <TextField
                fullWidth
                label="NIP Pegawai"
                name="nip_pegawai"
                value={form.nip_pegawai}
                onChange={onChange}
                disabled={loading}
                error={Boolean(errorMessages.nip_pegawai)}
                helperText={
                  errorMessages.nip_pegawai
                    ? Array.isArray(errorMessages.nip_pegawai)
                      ? errorMessages.nip_pegawai[0]
                      : errorMessages.nip_pegawai
                    : ''
                }
              />
            </Grid>

            <Grid>
              <TextField
                fullWidth
                label="FP"
                name="fp"
                value={form.fp}
                onChange={onChange}
                disabled={loading}
                error={Boolean(errorMessages.fp)}
                helperText={errorMessages.fp ? (Array.isArray(errorMessages.fp) ? errorMessages.fp[0] : errorMessages.fp) : ''}
              />
            </Grid>

            <Grid>
              <TextField
                fullWidth
                label="No HP"
                name="no_hp"
                value={form.no_hp}
                onChange={onChange}
                disabled={loading}
                error={Boolean(errorMessages.no_hp)}
                helperText={
                  errorMessages.no_hp
                    ? Array.isArray(errorMessages.no_hp)
                      ? errorMessages.no_hp[0]
                      : errorMessages.no_hp
                    : 'Hanya digit, diawali 628'
                }
                InputProps={{
                  startAdornment: <InputAdornment position="start">+</InputAdornment>
                }}
                placeholder="62812xxxxxxx"
              />
            </Grid>

            <Grid>
              <TextField
                fullWidth
                label={isEdit ? 'Password (kosongkan jika tidak ingin mengubah)' : 'Password'}
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={onChange}
                required={!isEdit}
                disabled={loading}
                error={Boolean(errorMessages.password)}
                helperText={
                  errorMessages.password ? (Array.isArray(errorMessages.password) ? errorMessages.password[0] : errorMessages.password) : ''
                }
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={handleClickShowPassword} edge="end">
                        {showPassword ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                      </IconButton>
                    </InputAdornment>
                  )
                }}
              />
            </Grid>

            {/* Role from API */}
            <Grid>
              <TextField
                select
                fullWidth
                label="Role"
                name="id_role"
                value={form.id_role ?? ''}
                onChange={onChange}
                disabled={loading || rolesLoading}
                error={Boolean(errorMessages.id_role) || Boolean(rolesError)}
                helperText={
                  rolesError
                    ? rolesError
                    : errorMessages.id_role
                      ? Array.isArray(errorMessages.id_role)
                        ? errorMessages.id_role[0]
                        : errorMessages.id_role
                      : rolesLoading
                        ? 'Memuat daftar role...'
                        : ''
                }
              >
                {!rolesLoading && roles.length === 0 && (
                  <MenuItem disabled value="">
                    (Tidak ada data role)
                  </MenuItem>
                )}
                {roles.map((r) => (
                  <MenuItem key={r.id} value={Number(r.id)}>
                    {r.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid>
              <Stack direction="row" spacing={1}>
                <Button type="submit" variant="contained" disabled={loading}>
                  {loading ? 'Processing...' : isEdit ? 'Update' : 'Simpan'}
                </Button>
                <Button variant="outlined" onClick={() => nav('/petugas')} disabled={loading}>
                  Batal
                </Button>
              </Stack>
            </Grid>
          </Grid>
        </form>
      </MainCard>

      {/* spacer setinggi toolbar supaya konten tidak tertutup header fixed */}
      <Box sx={(t) => ({ height: t.mixins?.toolbar?.minHeight || 64, mb: 2 })} />
    </>
  );
}
