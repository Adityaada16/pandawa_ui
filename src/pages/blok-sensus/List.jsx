// pages/bs/BlokSensusList.jsx
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import bsAPI from '../../api/bs';
import kabkotaAPI from '../../api/kabkota';
import petugasAPI from '../../api/petugas';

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

const safe = (v) => (v === null || v === undefined || v === '' ? '-' : v);

export default function BlokSensusList() {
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

  // ===== Helpers untuk mapping nama =====
  const buildKabKotaMap = async () => {
    try {
      const res = await kabkotaAPI.list();
      const arr = res?.data ?? res ?? [];
      const map = {};
      (Array.isArray(arr) ? arr : []).forEach((k) => {
        const id = Number(k.id_kab_kota ?? k.id);
        if (!Number.isNaN(id)) map[id] = k.nama ?? k.name ?? `Kab/Kota ${id}`;
      });
      return map;
    } catch {
      return {};
    }
  };

  const fetchPetugasBatch = async (ids) => {
    const idSet = new Set(ids.map(Number));
    try {
      const res = await petugasAPI.list({ ids: ids.join(',') });
      const raw = res?.data ?? res ?? [];
      const arr = Array.isArray(raw) ? raw.filter((d) => idSet.has(Number(d?.id_petugas ?? d?.id))) : [];
      if (arr.length) return arr;
    } catch {}
    const results = await Promise.all(
      ids.map(async (id) => {
        try {
          const r = await petugasAPI.get(id);
          return r?.data ?? r ?? null;
        } catch {
          return null;
        }
      })
    );
    return results.filter(Boolean);
  };

  const buildPetugasMap = async (neededIds) => {
    if (!neededIds.length) return {};
    const list = await fetchPetugasBatch(neededIds);
    const map = {};
    list.forEach((p) => {
      const id = Number(p.id_petugas ?? p.id);
      if (!Number.isNaN(id)) map[id] = p.nama ?? p.name ?? `Petugas ${id}`;
    });
    return map;
  };

  // ===== Load data utama =====
  const loadData = async () => {
    setLoading(true);
    try {
      const resp = await bsAPI.list(activeSurveiId ? { id_survei: activeSurveiId } : {});
      const raw = (resp?.data ?? resp ?? []).filter((d) => (activeSurveiId ? Number(d.id_survei) === Number(activeSurveiId) : true));

      const kabIds = Array.from(new Set(raw.map((d) => Number(d.id_kab_kota)).filter((x) => !Number.isNaN(x))));
      const pclIds = Array.from(new Set(raw.map((d) => Number(d.id_petugas_pcl)).filter((x) => !Number.isNaN(x))));
      const pmlIds = Array.from(new Set(raw.map((d) => Number(d.id_petugas_pml)).filter((x) => !Number.isNaN(x))));
      const petugasNeeded = Array.from(new Set([...pclIds, ...pmlIds]));

      const [kabMap, petugasMap] = await Promise.all([buildKabKotaMap(kabIds), buildPetugasMap(petugasNeeded)]);

      const list = raw.map((d) => {
        const idKab = Number(d.id_kab_kota);
        const idPcl = Number(d.id_petugas_pcl);
        const idPml = Number(d.id_petugas_pml);
        return {
          id: d.id_bs,
          kode: safe(d.kode),
          nks: safe(d.nks),
          kabkota: kabMap[idKab] ? kabMap[idKab] : safe(d.id_kab_kota),
          kecamatan: safe(d.kecamatan),
          desa: safe(d.desa),
          sls: safe(d.sls),
          pcl_nama: petugasMap[idPcl] ? petugasMap[idPcl] : safe(d.id_petugas_pcl),
          pml_nama: petugasMap[idPml] ? petugasMap[idPml] : safe(d.id_petugas_pml)
        };
      });

      setRows(list);
    } catch (e) {
      console.error(e);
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
    if (!confirm('Hapus blok sensus ini?')) return;
    try {
      await bsAPI.remove(id);
      loadData();
    } catch {
      alert('Gagal menghapus');
    }
  };

  const columns = [
    { field: 'kode', headerName: 'Kode', width: 110, columnHeaderClassName: 'hdr' },
    { field: 'nks', headerName: 'NKS', width: 150, columnHeaderClassName: 'hdr' },
    { field: 'kabkota', headerName: 'Kab/Kota', width: 180, columnHeaderClassName: 'hdr' },
    { field: 'kecamatan', headerName: 'Kecamatan', flex: 1, minWidth: 160, columnHeaderClassName: 'hdr' },
    { field: 'desa', headerName: 'Desa/Kelurahan', flex: 1, minWidth: 160, columnHeaderClassName: 'hdr' },
    { field: 'sls', headerName: 'SLS', width: 140, columnHeaderClassName: 'hdr' },
    { field: 'pcl_nama', headerName: 'PCL', width: 180, columnHeaderClassName: 'hdr' },
    { field: 'pml_nama', headerName: 'PML', width: 180, columnHeaderClassName: 'hdr' },
    {
      field: 'aksi',
      headerName: 'Aksi',
      width: 140,
      sortable: false,
      columnHeaderClassName: 'hdr',
      renderCell: (params) => (
        <Stack direction="row" spacing={1}>
          <IconButton size="small" color="primary" onClick={() => nav(`/bs/${params.row.id}/edit`)}>
            <EditOutlined />
          </IconButton>
          <IconButton size="small" color="error" onClick={() => handleDelete(params.row.id)}>
            <DeleteOutlined />
          </IconButton>
        </Stack>
      )
    }
  ];

  if (!activeSurveiId) {
    return (
      <MainCard title="Daftar Blok Sensus" sx={{ mb: { xs: 2, sm: 3 } }} contentSX={{ p: { xs: 2, sm: 3 } }}>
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
      title={<Typography variant={isXs ? 'h6' : 'h5'}>Daftar Blok Sensus</Typography>}
      sx={{ mb: { xs: 2, sm: 3 } }}
      contentSX={{ p: { xs: 2, sm: 3 } }}
    >
      {/* ===== HEADER KUSTOM: badge + tombol, responsif seperti PML/PCL ===== */}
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

        {/* Tombol aksi — full width di mobile, horisontal di desktop */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{ width: { xs: '100%', sm: 'auto' }, '& > *': { flex: { xs: '1 1 100%', sm: '0 0 auto' } } }}
        >
          <Button
            variant="outlined"
            startIcon={<UploadOutlined />}
            onClick={() => nav('/bs/import')}
            fullWidth={isXs}
            size={isXs ? 'medium' : 'small'}
          >
            Import Bulk
          </Button>
          <Button
            variant="contained"
            startIcon={<PlusOutlined />}
            onClick={() => nav('/bs/new')}
            fullWidth={isXs}
            size={isXs ? 'medium' : 'small'}
          >
            Tambah Blok Sensus
          </Button>
        </Stack>
      </Stack>

      {/* ===== TABEL ===== */}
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
