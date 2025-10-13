import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import rtAPI from '../../api/rt';
import bsAPI from '../../api/bs';

import MainCard from 'components/MainCard';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Autocomplete from '@mui/material/Autocomplete';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';

export default function RumahTanggaForm() {
  const nav = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  // Survei aktif
  const activeSurveiId = useMemo(() => {
    const v = localStorage.getItem('activeSurveiId');
    return v ? Number(v) : null;
  }, []);
  const activeSurveiName = useMemo(() => localStorage.getItem('activeSurveiName') || '', []);

  const [errorMessages, setErrorMessages] = useState({});
  const [loading, setLoading] = useState(false);
  const [initialLoaded, setInitialLoaded] = useState(!isEdit);

  // Form state
  const [form, setForm] = useState({
    id_bs: '',
    nurt: '',
    krt: ''
  });

  // Autocomplete BS
  const [bsOptions, setBsOptions] = useState([]); // [{id_bs, kode, nks?}]
  const [bsLoading, setBsLoading] = useState(false);
  const [bsValue, setBsValue] = useState(null);

  // Load daftar BS untuk survei aktif
  useEffect(() => {
    const loadBs = async () => {
      setBsLoading(true);
      try {
        if (!activeSurveiId) {
          setBsOptions([]);
          return;
        }
        const res = await bsAPI.list({ id_survei: activeSurveiId });
        const raw = res?.data ?? res ?? [];
        const arr = Array.isArray(raw)
          ? raw
              .filter((b) => Number(b.id_survei) === Number(activeSurveiId))
              .map((b) => ({
                id_bs: b.id_bs, // harus cocok dengan rule exists('blok_sensuses','id_bs')
                kode: b.kode ?? '',
                nks: b.nks ?? ''
              }))
          : [];
        arr.sort((a, b) => String(a.kode).localeCompare(String(b.kode), 'id'));
        setBsOptions(arr);
      } catch (e) {
        console.error('Gagal memuat daftar BS:', e);
        setBsOptions([]);
      } finally {
        setBsLoading(false);
      }
    };
    loadBs();
  }, [activeSurveiId]);

  // Load data RT saat edit
  useEffect(() => {
    if (!isEdit) return;
    const loadDetail = async () => {
      try {
        setLoading(true);
        const res = await rtAPI.get(id);
        // Response struktur: { rumah_tangga: {...} }
        const data = res?.data?.rumah_tangga ?? res?.rumah_tangga;

        setForm({
          id_bs: data?.id_bs ?? '',
          nurt: data?.nurt != null ? String(data.nurt) : '',
          krt: data?.krt ?? ''
        });
      } catch (e) {
        console.error('Gagal memuat data RT:', e);
        alert('Gagal memuat data RT');
        nav('/rt');
      } finally {
        setLoading(false);
        setInitialLoaded(true);
      }
    };
    loadDetail();
  }, [isEdit, id, nav]);

  // Sinkronkan nilai pilihan BS ketika options atau form.id_bs berubah
  useEffect(() => {
    // Jangan set null jika sedang loading BS atau belum initial load selesai
    if (!initialLoaded || bsLoading) return;

    if (!form.id_bs || !bsOptions.length) {
      setBsValue(null);
      return;
    }
    const found = bsOptions.find((o) => String(o.id_bs) === String(form.id_bs));
    setBsValue(found || null);
  }, [form.id_bs, bsOptions, initialLoaded, bsLoading]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errorMessages[name]) setErrorMessages((p) => ({ ...p, [name]: '' }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessages({});

    try {
      // Validasi ringan
      if (!form.id_bs || !form.nurt || !form.krt?.trim()) {
        setErrorMessages({
          id_bs: !form.id_bs ? ['Blok Sensus (Kode) wajib dipilih'] : [],
          nurt: !form.nurt ? ['NURT wajib diisi'] : [],
          krt: !form.krt?.trim() ? ['Nama KRT wajib diisi'] : []
        });
        setLoading(false);
        return;
      }

      // Payload minimal (tidak menimpa field lain di DB)
      const payload = {
        id_survei: activeSurveiId,
        id_bs: parseInt(form.id_bs, 10),
        nurt: parseInt(form.nurt, 10),
        krt: String(form.krt).trim()
      };

      let res;
      if (isEdit) res = await rtAPI.update(id, payload);
      else res = await rtAPI.create(payload);

      const data = res?.data ?? res;

      if (data?.status === 'success') {
        alert(isEdit ? 'Data rumah tangga berhasil diperbarui' : 'Data rumah tangga berhasil disimpan');
        nav('/rt');
      } else if (data?.status === 'error') {
        const errors = data.message || {};
        setErrorMessages(errors);
      } else {
        // fallback: asumsi sukses
        alert(isEdit ? 'Data rumah tangga berhasil diperbarui' : 'Data rumah tangga berhasil disimpan');
        nav('/rt');
      }
    } catch (error) {
      if (error.response) {
        const ed = error.response.data;
        if (error.response.status === 400 && ed?.message) {
          setErrorMessages(ed.message);
        } else if (error.response.status === 422 && (ed.errors || ed.message)) {
          setErrorMessages(ed.errors || ed.message);
        } else if (error.response.status === 401) {
          alert('Sesi habis. Silakan login lagi.');
        } else {
          alert(`Error: ${ed?.message || 'Unknown server error'}`);
        }
      } else if (error.request) {
        alert('Network error: tidak bisa terhubung ke server');
      } else {
        alert('Error: ' + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!activeSurveiId) {
    return (
      <MainCard title={isEdit ? 'Edit Rumah Tangga' : 'Tambah Rumah Tangga'}>
        <Stack spacing={2} alignItems="flex-start">
          <Typography variant="body1">
            Kamu belum memilih <strong>Survei Aktif</strong>. Silakan pilih survei terlebih dahulu.
          </Typography>
          <Button variant="contained" onClick={() => nav('/survei')}>
            Pilih Survei
          </Button>
        </Stack>
      </MainCard>
    );
  }

  if (!initialLoaded) {
    return (
      <MainCard title="Memuat data...">
        <Typography variant="body2">Harap tunggu, data sedang dimuat.</Typography>
      </MainCard>
    );
  }

  return (
    <MainCard
      title={
        <Stack direction="row" spacing={1} alignItems="center">
          <span>{isEdit ? 'Edit Rumah Tangga' : 'Tambah Rumah Tangga'}</span>
          {activeSurveiName ? (
            <Box
              component="span"
              sx={{ ml: 1, px: 1, py: 0.25, borderRadius: 1, bgcolor: (t) => t.palette.primary.light, color: 'white', fontSize: 12 }}
            >
              Survei Aktif: {activeSurveiName}
            </Box>
          ) : null}
        </Stack>
      }
    >
      <form onSubmit={onSubmit}>
        <Grid container spacing={2} direction="column">
          {/* ID BS → Autocomplete tampil KODE, simpan id_bs */}
          <Grid item xs={12}>
            <Autocomplete
              fullWidth
              options={bsOptions}
              loading={bsLoading}
              value={bsValue}
              onChange={(_, newVal) => {
                setBsValue(newVal);
                setForm((prev) => ({ ...prev, id_bs: newVal ? newVal.id_bs : '' }));
                if (errorMessages.id_bs) setErrorMessages((p) => ({ ...p, id_bs: '' }));
              }}
              getOptionLabel={(opt) => (opt?.kode ? String(opt.kode) : '')}
              isOptionEqualToValue={(opt, val) => String(opt.id_bs) === String(val?.id_bs)}
              renderOption={(props, option) => {
                // Hindari spread key → pasang key sendiri
                const { key: _omit, ...liProps } = props;
                return (
                  <li key={option.id_bs} {...liProps}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                      <span>{option.kode}</span>
                      {option.nks ? <small style={{ opacity: 0.7 }}>NKS: {option.nks}</small> : null}
                    </div>
                  </li>
                );
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Blok Sensus (Kode)"
                  required
                  error={Boolean(errorMessages.id_bs)}
                  helperText={Array.isArray(errorMessages.id_bs) ? errorMessages.id_bs[0] : errorMessages.id_bs || ''}
                />
              )}
              noOptionsText={bsLoading ? 'Memuat...' : 'Tidak ada BS untuk survei ini'}
            />
          </Grid>

          <Grid item xs={12}>
            <TextField
              fullWidth
              label="NURT"
              name="nurt"
              type="number"
              value={form.nurt}
              onChange={onChange}
              required
              disabled={loading}
              error={Boolean(errorMessages.nurt)}
              helperText={Array.isArray(errorMessages.nurt) ? errorMessages.nurt[0] : errorMessages.nurt || ''}
              InputProps={{ inputProps: { min: 1, step: 1 } }}
            />
          </Grid>

          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Nama KRT"
              name="krt"
              value={form.krt}
              onChange={onChange}
              required
              disabled={loading}
              error={Boolean(errorMessages.krt)}
              helperText={Array.isArray(errorMessages.krt) ? errorMessages.krt[0] : errorMessages.krt || ''}
            />
          </Grid>

          <Grid item xs={12}>
            <Stack direction="row" spacing={1}>
              <Button type="submit" variant="contained" disabled={loading}>
                {loading ? 'Processing...' : isEdit ? 'Perbarui' : 'Simpan'}
              </Button>
              <Button variant="outlined" onClick={() => nav('/rt')} disabled={loading}>
                Batal
              </Button>
            </Stack>
          </Grid>
        </Grid>
      </form>
    </MainCard>
  );
}
