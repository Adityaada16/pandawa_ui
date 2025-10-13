import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import bsAPI from '../../api/bs';
import petugasAPI from '../../api/petugas';
import kabkotaAPI from '../../api/kabkota';
import MainCard from 'components/MainCard';

import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import MenuItem from '@mui/material/MenuItem';
import Autocomplete, { createFilterOptions } from '@mui/material/Autocomplete';

const filterAny = createFilterOptions({
  matchFrom: 'any',
  stringify: (option) => {
    if (typeof option === 'string') return option;
    const name = option?.nama ?? '';
    const idp = option?.id_petugas ?? option?.id_kab_kota ?? '';
    return `${name} ${idp}`;
  }
});

export default function BlokSensusForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const location = useLocation();
  const isEdit = Boolean(id);

  const [errorMessages, setErrorMessages] = useState({});
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    id_survei: '',
    kode: '',
    id_kab_kota: '',
    kecamatan: '',
    desa: '',
    nks: '',
    sls: '',
    id_petugas_pcl: '',
    id_petugas_pml: ''
  });

  // options
  const [kabkotaOptions, setKabkotaOptions] = useState([]); // {id_kab_kota, nama}
  const [pclOptions, setPclOptions] = useState([]); // {id_petugas, nama}
  const [pmlOptions, setPmlOptions] = useState([]); // {id_petugas, nama}

  // Ambil id_survei aktif dari state atau localStorage saat create
  const activeSurveiId = useMemo(() => {
    const fromState = location?.state?.id_survei;
    const fromStorage = localStorage.getItem('activeSurveiId');
    return fromState ?? (fromStorage ? Number(fromStorage) : '');
  }, [location?.state?.id_survei]);

  // ---- Load Kab/Kota dari DB ----
  useEffect(() => {
    const loadKabKota = async () => {
      try {
        const res = await kabkotaAPI.list({ active: 1 });
        const arr = (res?.data ?? res ?? []).map((k) => ({
          id_kab_kota: k.id_kab_kota ?? k.id ?? '',
          nama: k.nama ?? k.name ?? ''
        }));
        arr.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
        setKabkotaOptions(arr);
      } catch (e) {
        console.error('Gagal memuat kab/kota:', e);
        setKabkotaOptions([]);
      }
    };
    loadKabKota();
  }, []);

  // ---- Load Petugas PCL & PML ----
  useEffect(() => {
    const fetchPetugas = async () => {
      try {
        const [pclRes, pmlRes] = await Promise.all([petugasAPI.list({ role: 'pcl' }), petugasAPI.list({ role: 'pml' })]);

        const pclData = pclRes?.data ?? pclRes ?? [];
        const pmlData = pmlRes?.data ?? pmlRes ?? [];

        const pcl = Array.isArray(pclData)
          ? pclData.map((p) => ({
              id_petugas: p.id_petugas ?? p.id ?? '',
              nama: p.nama ?? p.name ?? ''
            }))
          : [];
        const pml = Array.isArray(pmlData)
          ? pmlData.map((p) => ({
              id_petugas: p.id_petugas ?? p.id ?? '',
              nama: p.nama ?? p.name ?? ''
            }))
          : [];

        pcl.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
        pml.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));

        setPclOptions(pcl);
        setPmlOptions(pml);
      } catch (e) {
        console.error('Gagal memuat daftar petugas:', e);
        setPclOptions([]);
        setPmlOptions([]);
      }
    };
    fetchPetugas();
  }, []);

  // ---- Fetch data untuk edit / set survei default ----
  useEffect(() => {
    if (!isEdit) {
      setForm((prev) => ({ ...prev, id_survei: activeSurveiId || '' }));
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await bsAPI.get(id);
        const data = response?.data?.blok_sensus ?? response?.blok_sensus ?? response?.data ?? response;

        if (data) {
          setForm({
            id_survei: data.id_survei ?? '',
            kode: data.kode ?? '',
            id_kab_kota: data.id_kab_kota ?? '',
            kecamatan: data.kecamatan ?? '',
            desa: data.desa ?? '',
            nks: data.nks ?? '',
            sls: data.sls ?? '',
            id_petugas_pcl: data.id_petugas_pcl ?? '',
            id_petugas_pml: data.id_petugas_pml ?? ''
          });
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        alert('Gagal mengambil data blok sensus');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, isEdit, activeSurveiId]);

  // ---- Change handlers ----
  const onChange = (e) => {
    const { name, value } = e.target;

    // Batasan frontend:
    if (name === 'kode' && value.length > 4) return;
    if (name === 'kecamatan' && value.length > 50) return;
    if (name === 'desa' && value.length > 50) return;
    if (name === 'nks' && value.length > 12) return;
    if (name === 'sls' && value.length > 50) return;

    setForm((prev) => ({ ...prev, [name]: value }));

    // bersihkan error pada field yang sedang diubah
    if (errorMessages[name]) {
      setErrorMessages((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const onSelectKabKota = (_, option) => {
    const newId = option?.id_kab_kota || '';
    setForm((prev) => ({
      ...prev,
      id_kab_kota: newId
    }));
    if (errorMessages.id_kab_kota) {
      setErrorMessages((prev) => ({ ...prev, id_kab_kota: '' }));
    }
  };

  const onSelectPCL = (_, option) => {
    const newId = option?.id_petugas || '';
    // jaga validasi different dengan PML
    setForm((prev) => ({
      ...prev,
      id_petugas_pcl: newId,
      id_petugas_pml: newId && newId === prev.id_petugas_pml ? '' : prev.id_petugas_pml
    }));
    if (errorMessages.id_petugas_pcl) {
      setErrorMessages((prev) => ({ ...prev, id_petugas_pcl: '' }));
    }
  };

  const onSelectPML = (_, option) => {
    const newId = option?.id_petugas || '';
    setForm((prev) => ({
      ...prev,
      id_petugas_pml: newId,
      id_petugas_pcl: newId && newId === prev.id_petugas_pcl ? '' : prev.id_petugas_pcl
    }));
    if (errorMessages.id_petugas_pml) {
      setErrorMessages((prev) => ({ ...prev, id_petugas_pml: '' }));
    }
  };

  // ---- Submit ----
  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessages({});

    try {
      const payload = {
        id_survei: form.id_survei ? Number(form.id_survei) : null, // required, exists
        kode: form.kode, // required, size:4
        id_kab_kota: form.id_kab_kota ? Number(form.id_kab_kota) : null, // required, exists
        kecamatan: form.kecamatan, // required, max:50
        desa: form.desa, // required, max:50
        nks: form.nks, // required, max:12 (unik dgn kode → backend)
        sls: form.sls || null, // nullable, max:50
        id_petugas_pcl: form.id_petugas_pcl ? Number(form.id_petugas_pcl) : null, // required, role PCL
        id_petugas_pml: form.id_petugas_pml ? Number(form.id_petugas_pml) : null // required, role PML
      };

      let response;
      if (isEdit) response = await bsAPI.update(id, payload);
      else response = await bsAPI.create(payload);

      const res = response?.data ?? response;
      if (res?.status === 'success') {
        alert(`Data blok sensus berhasil ${isEdit ? 'diupdate' : 'disimpan'}`);
        nav('/bs');
      } else if (res?.status === 'error') {
        const errors = res.message || {};
        setErrorMessages(errors);
        console.log('Validation errors:', errors);
      } else {
        alert(`Data blok sensus berhasil ${isEdit ? 'diupdate' : 'disimpan'}`);
        nav('/bs');
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      if (error.response) {
        const errorData = error.response.data;
        if (errorData?.status === 'error' && errorData.message) {
          setErrorMessages(errorData.message);
        } else if (error.response.status === 422 && errorData.errors) {
          setErrorMessages(errorData.errors);
        } else {
          alert(`Gagal menyimpan data: ${errorData.message || 'Server error'}`);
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

  if (loading && isEdit) {
    return (
      <MainCard title="Loading...">
        <div>Memuat data blok sensus...</div>
      </MainCard>
    );
  }

  // helper
  const errText = (key) => (errorMessages[key] ? (Array.isArray(errorMessages[key]) ? errorMessages[key][0] : errorMessages[key]) : '');

  const kabkotaValue = kabkotaOptions.find((k) => String(k.id_kab_kota) === String(form.id_kab_kota)) || null;
  const pclValue = pclOptions.find((p) => String(p.id_petugas) === String(form.id_petugas_pcl)) || null;
  const pmlValue = pmlOptions.find((p) => String(p.id_petugas) === String(form.id_petugas_pml)) || null;

  return (
    <MainCard title={isEdit ? 'Ubah Blok Sensus' : 'Tambah Blok Sensus'}>
      <form onSubmit={onSubmit}>
        <Grid container spacing={2} direction="column">
          {/* ID Survei (auto, read-only) */}
          <Grid>
            <TextField
              fullWidth
              label="ID Survei"
              name="id_survei"
              type="number"
              value={form.id_survei}
              disabled
              helperText={form.id_survei ? 'Diisi otomatis dari survei yang dipilih' : 'Pilih survei dulu di halaman sebelumnya'}
              error={Boolean(errorMessages.id_survei)}
            />
          </Grid>

          <Grid>
            <TextField
              fullWidth
              label="Kode"
              name="kode"
              value={form.kode}
              onChange={onChange}
              required
              disabled={loading}
              inputProps={{ maxLength: 4 }}
              error={Boolean(errorMessages.kode)}
              helperText={errText('kode') || (form.kode && form.kode.length !== 4 ? 'Kode harus tepat 4 karakter' : '')}
            />
          </Grid>

          {/* KAB/KOTA: Autocomplete (searchable) menampilkan nama */}
          <Grid>
            <Autocomplete
              options={kabkotaOptions}
              value={kabkotaValue}
              onChange={onSelectKabKota}
              filterOptions={filterAny}
              getOptionLabel={(opt) => (opt?.nama ? `${opt.nama}` : '')}
              isOptionEqualToValue={(opt, val) => String(opt.id_kab_kota) === String(val.id_kab_kota)}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Kabupaten/Kota"
                  required
                  error={Boolean(errorMessages.id_kab_kota)}
                  helperText={errText('id_kab_kota')}
                />
              )}
              disabled={loading}
            />
          </Grid>

          <Grid>
            <TextField
              fullWidth
              label="Kecamatan"
              name="kecamatan"
              value={form.kecamatan}
              onChange={onChange}
              required
              disabled={loading}
              error={Boolean(errorMessages.kecamatan)}
              helperText={errText('kecamatan')}
            />
          </Grid>

          <Grid>
            <TextField
              fullWidth
              label="Desa/Kelurahan"
              name="desa"
              value={form.desa}
              onChange={onChange}
              required
              disabled={loading}
              error={Boolean(errorMessages.desa)}
              helperText={errText('desa')}
            />
          </Grid>

          <Grid>
            <TextField
              fullWidth
              label="NKS"
              name="nks"
              value={form.nks}
              onChange={onChange}
              required
              disabled={loading}
              inputProps={{ maxLength: 12 }}
              error={Boolean(errorMessages.nks)}
              helperText={errText('nks')}
            />
          </Grid>

          <Grid>
            <TextField
              fullWidth
              label="SLS"
              name="sls"
              value={form.sls}
              onChange={onChange}
              disabled={loading}
              error={Boolean(errorMessages.sls)}
              helperText={errText('sls')}
            />
          </Grid>

          {/* PCL: Autocomplete searchable */}
          <Grid>
            <Autocomplete
              options={pclOptions}
              value={pclValue}
              onChange={onSelectPCL}
              filterOptions={filterAny}
              getOptionLabel={(opt) => (opt?.nama ? `${opt.nama} — ${opt.id_petugas}` : '')}
              isOptionEqualToValue={(opt, val) => String(opt.id_petugas) === String(val.id_petugas)}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Petugas PCL"
                  required
                  error={Boolean(errorMessages.id_petugas_pcl)}
                  helperText={errText('id_petugas_pcl')}
                />
              )}
              disabled={loading}
            />
          </Grid>

          {/* PML: Autocomplete searchable */}
          <Grid>
            <Autocomplete
              options={pmlOptions}
              value={pmlValue}
              onChange={onSelectPML}
              filterOptions={filterAny}
              getOptionLabel={(opt) => (opt?.nama ? `${opt.nama} — ${opt.id_petugas}` : '')}
              isOptionEqualToValue={(opt, val) => String(opt.id_petugas) === String(val.id_petugas)}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Petugas PML"
                  required
                  error={Boolean(errorMessages.id_petugas_pml)}
                  helperText={errText('id_petugas_pml')}
                />
              )}
              disabled={loading}
            />
          </Grid>

          <Grid>
            <Stack direction="row" spacing={1}>
              <Button type="submit" variant="contained" disabled={loading || !form.id_survei || String(form.kode).length !== 4}>
                {loading ? 'Processing...' : isEdit ? 'Update' : 'Simpan'}
              </Button>
              <Button variant="outlined" onClick={() => nav('/bs')} disabled={loading}>
                Batal
              </Button>
            </Stack>
          </Grid>
        </Grid>
      </form>
    </MainCard>
  );
}
