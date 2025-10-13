import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import bsAPI from '../../api/bs';
import petugasAPI from '../../api/petugas';
import rolesAPI from '../../api/role';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import { DataGrid } from '@mui/x-data-grid';
import EditOutlined from '@ant-design/icons/EditOutlined';
import MainCard from 'components/MainCard';

const safe = (v) => (v === null || v === undefined || v === '' ? '-' : v);

export default function PetugasList() {
  const nav = useNavigate();

  const onlyDigits = (s) => (s || '').replace(/\D+/g, '');

  const activeSurveiId = useMemo(() => {
    const v = localStorage.getItem('activeSurveiId');
    return v ? Number(v) : null;
  }, []);
  const activeSurveiName = useMemo(() => localStorage.getItem('activeSurveiName') || '', []);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleMap, setRoleMap] = useState({}); // { [id_role]: nama_role }

  // Ambil referensi role sekali di awal
  useEffect(() => {
    const loadRoles = async () => {
      try {
        const res = await rolesAPI.list();
        const arr = res?.data ?? res ?? [];
        const map = {};
        (Array.isArray(arr) ? arr : []).forEach((r) => {
          const id = Number(r.id_role ?? r.id);
          const nama = r.nama ?? r.name ?? `Role ${id}`;
          if (!Number.isNaN(id)) map[id] = nama;
        });
        setRoleMap(map);
      } catch (e) {
        console.error('Gagal memuat roles:', e);
        setRoleMap({});
      }
    };
    loadRoles();
  }, []);

  // Tetap filter by IDs di frontend (jaga-jaga kalau backend abaikan ?ids=)
  const fetchPetugasBatch = async (ids) => {
    const idSet = new Set(ids.map((x) => Number(x)));

    try {
      const res = await petugasAPI.list({ ids: ids.join(',') });
      const raw = res?.data ?? res ?? [];
      const arr = Array.isArray(raw) ? raw.filter((d) => idSet.has(Number(d?.id_petugas ?? d?.id))) : [];
      if (arr.length) return arr;
    } catch (_) {}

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

  const loadData = async () => {
    setLoading(true);
    try {
      const bsResp = await bsAPI.list(activeSurveiId ? { id_survei: activeSurveiId } : {});
      const bsArr = (bsResp?.data ?? bsResp ?? []).filter((b) => (activeSurveiId ? Number(b.id_survei) === Number(activeSurveiId) : true));

      const ids = Array.from(
        new Set(
          bsArr
            .flatMap((b) => [b.id_petugas_pcl, b.id_petugas_pml])
            .filter((x) => x !== null && x !== undefined && x !== '')
            .map((x) => Number(x))
        )
      );

      if (ids.length === 0) {
        setRows([]);
        return;
      }

      const petugasArr = await fetchPetugasBatch(ids);

      const list = petugasArr.map((d) => {
        const idRole = Number(d.id_role);
        return {
          id: d.id_petugas ?? d.id,
          nama: safe(d.nama ?? d.name),
          email: safe(d.email),
          username: safe(d.username),
          nip_pegawai: safe(d.nip_pegawai),
          fp: safe(d.fp),
          no_hp: safe(d.no_hp),
          id_role: idRole,
          role: safe(roleMap[idRole]) // <- tampilkan nama role dari referensi
        };
      });

      list.sort((a, b) => String(a.nama).localeCompare(String(b.nama), 'id'));
      setRows(list);
    } catch (error) {
      console.error(error);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // reload data ketika survei aktif / roleMap berubah
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSurveiId, JSON.stringify(roleMap)]);

  const columns = [
    { field: 'nama', headerName: 'Nama', flex: 1, minWidth: 180, columnHeaderClassName: 'hdr' },
    { field: 'email', headerName: 'Email', flex: 1, minWidth: 220, columnHeaderClassName: 'hdr' },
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
    { field: 'role', headerName: 'Role', width: 180, columnHeaderClassName: 'hdr' },
    {
      field: 'aksi',
      headerName: 'Aksi',
      width: 100,
      sortable: false,
      columnHeaderClassName: 'hdr',
      renderCell: (params) => (
        <Stack direction="row" spacing={1}>
          <IconButton size="small" color="primary" onClick={() => nav(`/petugas/${params.row.id}/edit`)}>
            <EditOutlined />
          </IconButton>
        </Stack>
      )
    }
  ];

  if (!activeSurveiId) {
    return (
      <MainCard title="Daftar Petugas">
        <Stack spacing={2} alignItems="flex-start">
          <Typography variant="body1">
            Kamu belum memilih <strong>Survei Aktif</strong>. Silakan pilih survei terlebih dahulu.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Buka menu Survei, pilih salah satu, lalu kembali ke halaman ini.
          </Typography>
        </Stack>
      </MainCard>
    );
  }

  return (
    <MainCard
      title={
        <Stack direction="row" spacing={1} alignItems="center">
          <span>Daftar Petugas</span>
          {activeSurveiName ? (
            <Box
              component="span"
              sx={{ ml: 1, px: 1, py: 0.25, borderRadius: 1, bgcolor: (t) => t.palette.primary.light, color: 'white', fontSize: 12 }}
            >
              Survei Aktif:{activeSurveiName}
            </Box>
          ) : null}
        </Stack>
      }
    >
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
        <DataGrid rows={rows} columns={columns} loading={loading} pageSize={10} disableRowSelectionOnClick />
      </Box>
    </MainCard>
  );
}
