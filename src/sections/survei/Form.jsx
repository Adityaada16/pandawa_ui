import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import surveiAPI from '../../api/survei';
import masterSurveiAPI from '../../api/masterSurvei';
import SurveiPageHeader from './SurveiPageHeader';

import MainCard from 'components/MainCard';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';

// Opsi status
const STATUS_OPTIONS = [
  { value: '', label: '-' },
  { value: 'draft', label: 'Draft' },
  { value: 'aktif', label: 'Aktif' },
  { value: 'selesai', label: 'Selesai' }
];

// helper: normalisasi ke 'YYYY-MM-DD' untuk input type="date"
const toDateInput = (val) => {
  if (!val) return '';
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)) return val; // sudah OK
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val).slice(0, 10); // fallback ambil yyyy-mm-dd
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export default function SurveiForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [errorMessages, setErrorMessages] = useState({});
  const [masterOptions, setMasterOptions] = useState([]); // [{id_master_survei, nama}, ...]

  const [form, setForm] = useState({
    id_master_survei: '',
    nama: '',
    tahun: '',
    periode: '',
    status: '',
    survei_mulai: '',
    survei_selesai: '',
    laporan: false
  });

  // ---- Ambil daftar master survei untuk dropdown ----
  useEffect(() => {
    const fetchMasters = async () => {
      try {
        const res = await masterSurveiAPI.list();
        const payload = res?.data ?? res; // dukung {data:[...]} atau langsung array
        const mapped = Array.isArray(payload)
          ? payload.map((m) => ({
              id_master_survei: m.id_master_survei ?? m.id ?? '',
              nama: m.nama ?? m.name ?? ''
            }))
          : [];
        setMasterOptions(mapped);
      } catch (e) {
        console.error('Gagal memuat master survei:', e);
        setMasterOptions([]);
      }
    };
    fetchMasters();
  }, []);

  // ---- Fetch data jika edit ----
  useEffect(() => {
    if (!isEdit) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await surveiAPI.get(id);
        let data = null;
        if (response?.data) {
          data = response.data.survei ?? response.data.data ?? response.data;
        } else if (response?.survei) {
          data = response.survei;
        } else {
          data = response;
        }

        if (data) {
          setForm((prev) => ({
            ...prev,
            id_master_survei: String(data.id_master_survei ?? ''),
            nama: data.nama ?? '',
            tahun: data.tahun != null ? String(data.tahun) : '',
            periode: data.periode ?? '',
            status: data.status ?? '',
            survei_mulai: toDateInput(data.survei_mulai),
            survei_selesai: toDateInput(data.survei_selesai),
            laporan: data.laporan === true || data.laporan === 1 || data.laporan === '1'
          }));
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        alert('Gagal mengambil data survei');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, isEdit]);

  // ---- Handler umum input teks/angka ----
  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errorMessages[name]) {
      setErrorMessages((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // ---- Toggle boolean laporan ----
  const onToggleLaporan = (e) => {
    const { checked } = e.target;
    setForm((prev) => ({ ...prev, laporan: checked }));
    if (errorMessages.laporan) {
      setErrorMessages((prev) => ({ ...prev, laporan: '' }));
    }
  };

  // ---- Saat pilih Master Survei: set id & nama otomatis ----
  const onSelectMaster = (e) => {
    const selectedId = e.target.value;
    const selected = masterOptions.find((m) => String(m.id_master_survei) === String(selectedId));
    setForm((prev) => ({
      ...prev,
      id_master_survei: selectedId,
      nama: selected?.nama ?? ''
    }));
    if (errorMessages.id_master_survei) {
      setErrorMessages((prev) => ({ ...prev, id_master_survei: '' }));
    }
    if (errorMessages.nama) {
      setErrorMessages((prev) => ({ ...prev, nama: '' }));
    }
  };

  // ---- Submit ----
  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessages({});

    try {
      const payload = {
        id_master_survei: form.id_master_survei ? Number(form.id_master_survei) : null,
        nama: form.nama || '',
        tahun: form.tahun ? Number(form.tahun) : null,
        periode: form.periode || '',
        status: form.status || '',
        laporan: Boolean(form.laporan),
        // field opsional tambahan kalau backend butuh (aman diabaikan jika tak dipakai)
        deskripsi: form.deskripsi || null,
        kode: form.kode || '',
        // pastikan format 'YYYY-MM-DD'
        survei_mulai: toDateInput(form.survei_mulai),
        survei_selesai: toDateInput(form.survei_selesai)
      };

      let response;
      if (isEdit) {
        response = await surveiAPI.update(id, payload);
      } else {
        response = await surveiAPI.create(payload);
      }

      const res = response?.data ?? response;
      if (res?.status === 'success') {
        alert(`Data survei berhasil ${isEdit ? 'diupdate' : 'disimpan'}`);
        nav('/survei');
      } else if (res?.status === 'error') {
        const errors = res.message || {};
        setErrorMessages(errors);
        console.log('Validation errors:', errors);
      } else {
        // fallback sukses
        alert(`Data survei berhasil ${isEdit ? 'diupdate' : 'disimpan'}`);
        nav('/survei');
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
        <div>Memuat data survei...</div>
      </MainCard>
    );
  }

  return (
    <>
      <SurveiPageHeader />
      {/* spacer setinggi toolbar supaya konten tidak tertutup header fixed */}
      <Box sx={(t) => ({ height: t.mixins.toolbar.minHeight || 64, mb: 2 })} />
      <MainCard title={isEdit ? 'Ubah Survei' : 'Tambah Survei'}>
        <form onSubmit={onSubmit}>
          <Grid container spacing={2} direction="column">
            {/* Master Survei (dropdown) */}
            <Grid>
              <TextField
                select
                fullWidth
                label="Master Survei"
                name="id_master_survei"
                value={form.id_master_survei}
                onChange={onSelectMaster}
                required
                disabled={loading || masterOptions.length === 0}
                error={Boolean(errorMessages.id_master_survei)}
                helperText={
                  Array.isArray(errorMessages.id_master_survei) ? errorMessages.id_master_survei[0] : errorMessages.id_master_survei || ''
                }
              >
                <MenuItem value="">-</MenuItem>
                {masterOptions.map((opt) => (
                  <MenuItem key={opt.id_master_survei} value={opt.id_master_survei}>
                    {opt.nama}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* Nama (auto dari master, read-only supaya konsisten) */}
            <Grid>
              <TextField
                fullWidth
                label="Nama"
                name="nama"
                value={form.nama}
                onChange={onChange}
                required
                disabled // read-only dari Master Survei
                error={Boolean(errorMessages.nama)}
                helperText={Array.isArray(errorMessages.nama) ? errorMessages.nama[0] : errorMessages.nama || ''}
              />
            </Grid>

            {/* Tahun */}
            <Grid>
              <TextField
                fullWidth
                label="Tahun"
                name="tahun"
                type="number"
                value={form.tahun}
                onChange={onChange}
                required
                disabled={loading}
                error={Boolean(errorMessages.tahun)}
                helperText={Array.isArray(errorMessages.tahun) ? errorMessages.tahun[0] : errorMessages.tahun || ''}
                InputProps={{ inputProps: { min: 1900, max: 9999, step: 1 } }}
              />
            </Grid>

            {/* Periode */}
            <Grid>
              <TextField
                fullWidth
                label="Periode"
                name="periode"
                value={form.periode}
                onChange={onChange}
                required
                disabled={loading}
                error={Boolean(errorMessages.periode)}
                helperText={Array.isArray(errorMessages.periode) ? errorMessages.periode[0] : errorMessages.periode || ''}
                inputProps={{ maxLength: 20 }}
              />
            </Grid>

            {/* Status */}
            <Grid>
              <TextField
                select
                fullWidth
                label="Status"
                name="status"
                value={form.status}
                onChange={onChange}
                required
                disabled={loading}
                error={Boolean(errorMessages.status)}
                helperText={Array.isArray(errorMessages.status) ? errorMessages.status[0] : errorMessages.status || ''}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* Tanggal Mulai & Selesai */}
            <Grid>
              <TextField
                fullWidth
                label="Survei Mulai"
                name="survei_mulai"
                type="date"
                value={form.survei_mulai}
                onChange={onChange}
                required
                disabled={loading}
                InputLabelProps={{ shrink: true }}
                error={Boolean(errorMessages.survei_mulai)}
                helperText={Array.isArray(errorMessages.survei_mulai) ? errorMessages.survei_mulai[0] : errorMessages.survei_mulai || ''}
              />
            </Grid>

            <Grid>
              <TextField
                fullWidth
                label="Survei Selesai"
                name="survei_selesai"
                type="date"
                value={form.survei_selesai}
                onChange={onChange}
                required
                disabled={loading}
                InputLabelProps={{ shrink: true }}
                inputProps={{ min: form.survei_mulai || undefined }}
                error={Boolean(errorMessages.survei_selesai)}
                helperText={
                  Array.isArray(errorMessages.survei_selesai) ? errorMessages.survei_selesai[0] : errorMessages.survei_selesai || ''
                }
              />
            </Grid>

            {/* Laporan */}
            <Grid>
              <FormControlLabel control={<Switch checked={Boolean(form.laporan)} onChange={onToggleLaporan} />} label="Ada Laporan" />
              {Boolean(errorMessages.laporan) && (
                <div style={{ color: '#d32f2f', fontSize: 12 }}>
                  {Array.isArray(errorMessages.laporan) ? errorMessages.laporan[0] : errorMessages.laporan}
                </div>
              )}
            </Grid>

            {/* Tombol Aksi */}
            <Grid>
              <Stack direction="row" spacing={1}>
                <Button type="submit" variant="contained" disabled={loading}>
                  {loading ? 'Processing...' : isEdit ? 'Update' : 'Simpan'}
                </Button>
                <Button variant="outlined" onClick={() => nav('/survei')} disabled={loading}>
                  Batal
                </Button>
              </Stack>
            </Grid>
          </Grid>
        </form>
      </MainCard>
    </>
  );
}
