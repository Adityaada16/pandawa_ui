import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import api from '../../api/api';
import petugasAPI from '../../api/petugas';
import rolesAPI from '../../api/role';
import PenggunaPageHeader from './PenggunaPageHeader';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import { DataGrid } from '@mui/x-data-grid';
import EditOutlined from '@ant-design/icons/EditOutlined';
import DeleteOutlined from '@ant-design/icons/DeleteOutlined';
import PlusOutlined from '@ant-design/icons/PlusOutlined';
import UploadOutlined from '@ant-design/icons/UploadOutlined';
import MainCard from 'components/MainCard';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

// Utils
const safe = (v) => (v === null || v === undefined || v === '' ? '-' : v);

// Normalizer roles API → [{id, name}]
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

export default function PetugasList() {
  const nav = useNavigate();
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('sm')); // <600px

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  // Map nama role untuk tampilan tabel
  const [roleMap, setRoleMap] = useState({});

  const onlyDigits = (s) => (s || '').replace(/\D+/g, '');

  // Flag izin write (create/update/delete)
  const [canWrite, setCanWrite] = useState(false);
  const [checkingWrite, setCheckingWrite] = useState(true);

  // Cek izin write via POST dummy (422 = boleh, 403 = tidak boleh)
  const checkWriteAccess = async () => {
    setCheckingWrite(true);
    try {
      await api.post('/petugas', {});
      setCanWrite(true);
    } catch (e) {
      const status = e?.response?.status;
      if (status === 422) setCanWrite(true);
      else if (status === 403) setCanWrite(false);
      else {
        console.warn('Gagal cek izin /petugas:', status, e?.response?.data);
        setCanWrite(false);
      }
    } finally {
      setCheckingWrite(false);
    }
  };

  // Ambil data petugas + roles
  const loadData = async () => {
    setLoading(true);
    try {
      const [petugasRes, rolesRes] = await Promise.all([petugasAPI.list(), rolesAPI.list()]);

      const roles = normalizeRoles(rolesRes);
      const map = roles.reduce((acc, r) => {
        acc[Number(r.id)] = r.name;
        return acc;
      }, {});
      setRoleMap(map);

      const data = petugasRes?.data ?? petugasRes;
      const listSrc = Array.isArray(data) ? data : data?.data || [];

      const list = listSrc.map((d) => ({
        id: d.id_petugas ?? d.id ?? d.user_id,
        nama: safe(d.nama ?? d.name),
        email: safe(d.email),
        username: safe(d.username),
        nip_pegawai: safe(d.nip_pegawai ?? d.nip),
        fp: safe(d.fp),
        no_hp: safe(d.no_hp),
        id_role: Number(d.id_role ?? d.role_id ?? 0),
        role: safe(d.role_name ?? map[Number(d.id_role ?? d.role_id ?? 0)])
      }));

      setRows(list);
    } catch (error) {
      console.error('Gagal memuat data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    checkWriteAccess();
  }, []);

  const handleDelete = async (id) => {
    if (!canWrite) return;
    if (!confirm('Hapus petugas ini?')) return;
    try {
      await petugasAPI.remove(id);
      loadData();
    } catch (error) {
      console.error(error);
      alert('Gagal menghapus');
    }
  };

  const columns = useMemo(() => {
    const base = [
      { field: 'nama', headerName: 'Nama', flex: 1, minWidth: 160, columnHeaderClassName: 'hdr' },
      { field: 'email', headerName: 'Email', flex: 1, minWidth: 200, columnHeaderClassName: 'hdr' },
      { field: 'username', headerName: 'Username', width: 150, columnHeaderClassName: 'hdr' },
      { field: 'nip_pegawai', headerName: 'NIP', width: 140, columnHeaderClassName: 'hdr' },
      { field: 'fp', headerName: 'FP', width: 90, columnHeaderClassName: 'hdr' },
      {
        field: 'no_hp',
        headerName: 'No HP',
        width: 200,
        columnHeaderClassName: 'hdr',
        renderCell: (params) => {
          const d = onlyDigits(params.value);
          if (!d) return <span>-</span>;
          const href = `https://wa.me/${d}`;
          return (
            <a href={href} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
              {params.value}
            </a>
          );
        }
      },
      { field: 'role', headerName: 'Role', width: 170, columnHeaderClassName: 'hdr' }
    ];

    if (canWrite) {
      base.push({
        field: 'aksi',
        headerName: 'Aksi',
        width: 140,
        sortable: false,
        columnHeaderClassName: 'hdr',
        renderCell: (params) => (
          <Stack direction="row" spacing={1}>
            <IconButton size="small" color="primary" onClick={() => nav(`/pengguna/${params.row.id}/edit`)}>
              <EditOutlined />
            </IconButton>
            <IconButton size="small" color="error" onClick={() => handleDelete(params.row.id)}>
              <DeleteOutlined />
            </IconButton>
          </Stack>
        )
      });
    }

    return base;
  }, [canWrite, nav]);

  return (
    <>
      <PenggunaPageHeader />
      {/* spacer supaya konten tidak tertutup header fixed */}
      <Box sx={(t) => ({ height: t.mixins.toolbar.minHeight || 64, mb: 2 })} />

      <MainCard title={<span>Daftar Petugas</span>} contentSX={{ p: { xs: 2, sm: 3 } }}>
        {/* === BAR AKSI === */}
        {canWrite && !checkingWrite && (
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={{ xs: 1.25, sm: 2 }}
            alignItems={{ xs: 'stretch', sm: 'center' }}
            justifyContent="space-between"
            sx={{ mb: { xs: 1.5, sm: 2 } }}
          >
            {/* kiri dibiarkan kosong/placeholder agar layout konsisten */}
            <Box sx={{ minHeight: 32 }} />

            {/* tombol di kanan; full width di mobile */}
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              sx={{ width: { xs: '100%', sm: 'auto' }, '& > *': { flex: { xs: '1 1 100%', sm: '0 0 auto' } } }}
            >
              <Button
                variant="outlined"
                startIcon={<UploadOutlined />}
                onClick={() => nav('/pengguna/import')}
                fullWidth={isXs}
                size={isXs ? 'medium' : 'small'}
              >
                Import Bulk
              </Button>
              <Button
                variant="contained"
                startIcon={<PlusOutlined />}
                onClick={() => nav('/pengguna/new')}
                fullWidth={isXs}
                size={isXs ? 'medium' : 'small'}
              >
                Tambah Petugas
              </Button>
            </Stack>
          </Stack>
        )}

        <Box
          sx={{
            height: 520,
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
            pageSizeOptions={[10, 25, 50]}
            initialState={{ pagination: { paginationModel: { pageSize: 10, page: 0 } } }}
            disableRowSelectionOnClick
          />
        </Box>

        {/* tombol kembali (read selalu diizinkan) */}
        <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
          <Button variant="outlined" onClick={() => nav('/survei')}>
            Kembali
          </Button>
        </Stack>
      </MainCard>
    </>
  );
}
