// pages/rt/RumahTanggaList.jsx
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import rtAPI from '../../api/rt';
import bsAPI from '../../api/bs';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { DataGrid } from '@mui/x-data-grid';
import EditOutlined from '@ant-design/icons/EditOutlined';
import DeleteOutlined from '@ant-design/icons/DeleteOutlined';
import PlusOutlined from '@ant-design/icons/PlusOutlined';
import UploadOutlined from '@ant-design/icons/UploadOutlined';
import MainCard from 'components/MainCard';

// Helpers
const handleEmpty = (v) => (v === null || v === undefined || v === '' ? '-' : v);
const fmtDateTime = (v) => {
  if (!v) return '-';
  const d = new Date(v);
  return isNaN(d.getTime()) ? String(v) : d.toLocaleString('id-ID');
};
const fmtPengawasan = (v) => (v === null || v === undefined ? '-' : String(v));

// Ambil detail BS batch (prefer list?ids=, fallback get by id)
async function fetchBsMapByIds(ids) {
  const idSet = new Set(ids.map(Number));
  try {
    const res = await bsAPI.list({ ids: ids.join(',') });
    const arr = res?.data ?? res ?? [];
    if (Array.isArray(arr) && arr.length) {
      const map = {};
      arr.forEach((b) => {
        const id = Number(b.id_bs ?? b.id);
        if (!Number.isNaN(id)) {
          map[id] = {
            id_bs: id,
            id_survei: Number(b.id_survei),
            kode: b.kode,
            nks: b.nks
          };
        }
      });
      return map;
    }
  } catch {}
  const results = await Promise.all(
    ids.map(async (id) => {
      try {
        const r = await bsAPI.get(id);
        const b = r?.data?.blok_sensus ?? r?.blok_sensus ?? r?.data ?? r;
        if (!b) return null;
        return {
          id_bs: Number(b.id_bs ?? b.id),
          id_survei: Number(b.id_survei),
          kode: b.kode,
          nks: b.nks
        };
      } catch {
        return null;
      }
    })
  );
  const map = {};
  results.filter(Boolean).forEach((b) => (map[b.id_bs] = b));
  return map;
}

export default function RumahTanggaList() {
  const nav = useNavigate();
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('sm')); // <600px

  const activeSurveiId = useMemo(() => {
    const v = localStorage.getItem('activeSurveiId');
    return v ? Number(v) : null;
  }, []);
  const activeSurveiName = useMemo(() => localStorage.getItem('activeSurveiName') || '', []);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const resp = await rtAPI.list();
      const rtArr = (resp?.data ?? resp ?? []).map((d) => ({
        raw: d,
        id: d.id ?? d.id_rt,
        id_bs: Number(d.id_bs)
      }));

      if (!activeSurveiId) {
        setRows([]);
        return;
      }

      const bsIds = Array.from(new Set(rtArr.map((r) => r.id_bs).filter((x) => !Number.isNaN(x))));
      if (bsIds.length === 0) {
        setRows([]);
        return;
      }

      const bsMap = await fetchBsMapByIds(bsIds);
      const filtered = rtArr.filter((r) => Number(bsMap[r.id_bs]?.id_survei) === Number(activeSurveiId));

      const list = filtered.map(({ raw }) => ({
        id: raw.id ?? raw.id_rt,
        id_bs: handleEmpty(raw.id_bs),
        nurt: handleEmpty(raw.nurt),
        krt: handleEmpty(raw.krt),
        keterangan: handleEmpty(raw.keterangan),
        waktu_mulai: fmtDateTime(raw.waktu_mulai),
        waktu_selesai: fmtDateTime(raw.waktu_selesai),
        ladt: handleEmpty(raw.ladt),
        longt: handleEmpty(raw.longt),
        ladt_pml: handleEmpty(raw.ladt_pml),
        longt_pml: handleEmpty(raw.longt_pml),
        status_proses_pengawasan: fmtPengawasan(raw.status_proses_pengawasan),
        waktu_pengawasan: fmtDateTime(raw.waktu_pengawasan)
      }));

      setRows(list);
    } catch (err) {
      console.error(err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSurveiId]);

  const handleDelete = async (id) => {
    if (!confirm('Hapus data rumah tangga ini?')) return;
    try {
      await rtAPI.remove(id);
      loadData();
    } catch (err) {
      alert('Gagal menghapus');
    }
  };

  const columns = [
    { field: 'id_bs', headerName: 'ID BS', width: 110, columnHeaderClassName: 'hdr' },
    { field: 'nurt', headerName: 'NURT', width: 110, columnHeaderClassName: 'hdr' },
    { field: 'krt', headerName: 'Nama KRT', flex: 1, minWidth: 200, columnHeaderClassName: 'hdr' },
    { field: 'keterangan', headerName: 'Keterangan', flex: 1, minWidth: 200, columnHeaderClassName: 'hdr' },
    { field: 'waktu_mulai', headerName: 'Waktu Mulai', width: 180, columnHeaderClassName: 'hdr' },
    { field: 'waktu_selesai', headerName: 'Waktu Selesai', width: 180, columnHeaderClassName: 'hdr' },
    { field: 'ladt', headerName: 'Lat (PCL)', width: 130, columnHeaderClassName: 'hdr' },
    { field: 'longt', headerName: 'Long (PCL)', width: 130, columnHeaderClassName: 'hdr' },
    { field: 'ladt_pml', headerName: 'Lat (PML)', width: 130, columnHeaderClassName: 'hdr' },
    { field: 'longt_pml', headerName: 'Long (PML)', width: 130, columnHeaderClassName: 'hdr' },
    { field: 'status_proses_pengawasan', headerName: 'Status Pengawasan', width: 170, columnHeaderClassName: 'hdr' },
    { field: 'waktu_pengawasan', headerName: 'Waktu Pengawasan', width: 180, columnHeaderClassName: 'hdr' },
    {
      field: 'aksi',
      headerName: 'Aksi',
      width: 140,
      sortable: false,
      columnHeaderClassName: 'hdr',
      renderCell: (params) => (
        <Stack direction="row" spacing={1}>
          <IconButton size="small" color="primary" onClick={() => nav(`/rt/${params.row.id}/edit`)}>
            <EditOutlined />
          </IconButton>
          <IconButton size="small" color="error" onClick={() => handleDelete(params.row.id)}>
            <DeleteOutlined />
          </IconButton>
        </Stack>
      )
    }
  ];

  // CTA kalau belum pilih survei
  if (!activeSurveiId) {
    return (
      <MainCard title="Daftar Rumah Tangga" sx={{ mb: { xs: 2, sm: 3 } }} contentSX={{ p: { xs: 2, sm: 3 } }}>
        <Stack spacing={2} alignItems="flex-start" sx={{ width: '100%' }}>
          <Typography variant="body1">
            Kamu belum memilih <strong>Survei Aktif</strong>. Silakan pilih survei terlebih dahulu.
          </Typography>
          <Button variant="contained" onClick={() => nav('/survei')} fullWidth={isXs} size={isXs ? 'medium' : 'large'}>
            Pilih Survei
          </Button>
        </Stack>
      </MainCard>
    );
  }

  return (
    <MainCard
      title={<Typography variant={isXs ? 'h6' : 'h5'}>Daftar Rumah Tangga</Typography>}
      sx={{ mb: { xs: 2, sm: 3 } }}
      contentSX={{ p: { xs: 2, sm: 3 } }}
    >
      {/* Header kustom: badge + tombol (match layout PML/PCL) */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={{ xs: 1.25, sm: 2 }}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        justifyContent="space-between"
        sx={{ mb: { xs: 1.5, sm: 2 } }}
      >
        {/* Badge Survei Aktif */}
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            px: 1,
            py: 0.5,
            borderRadius: 1,
            bgcolor: (t) => t.palette.primary.light,
            color: 'white',
            fontSize: 12,
            minHeight: 32,
            maxWidth: { xs: '100%', sm: 'unset' }
          }}
        >
          {activeSurveiName ? `Survei Aktif: ${activeSurveiName}` : 'Survei Aktif belum dipilih'}
        </Box>

        {/* Tombol aksi */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{ width: { xs: '100%', sm: 'auto' }, '& > *': { flex: { xs: '1 1 100%', sm: '0 0 auto' } } }}
        >
          <Button
            variant="outlined"
            startIcon={<UploadOutlined />}
            onClick={() => nav('/rt/import')}
            fullWidth={isXs}
            size={isXs ? 'medium' : 'small'}
          >
            Import Bulk
          </Button>
          <Button
            variant="contained"
            startIcon={<PlusOutlined />}
            onClick={() => nav('/rt/new')}
            fullWidth={isXs}
            size={isXs ? 'medium' : 'small'}
          >
            Tambah Rumah Tangga
          </Button>
        </Stack>
      </Stack>

      {/* Tabel */}
      <Box
        sx={{
          height: { xs: 520, sm: 560 },
          width: '100%',
          '& .hdr': {
            backgroundColor: (theme) => theme.palette.primary.light,
            color: 'white',
            fontWeight: 600
          }
        }}
      >
        <DataGrid
          rows={rows}
          columns={columns}
          loading={loading}
          density={isXs ? 'compact' : 'standard'}
          pageSizeOptions={[10]}
          initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
          disableRowSelectionOnClick
        />
      </Box>
    </MainCard>
  );
}
