import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSurvey } from 'contexts/SurveyContext';
import surveiAPI from '../../api/survei';
import api from '../../api/api';
import SurveiPageHeader from './SurveiPageHeader';

import MainCard from 'components/MainCard';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardActions from '@mui/material/CardActions';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Box from '@mui/material/Box';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import EditOutlined from '@ant-design/icons/EditOutlined';
import DeleteOutlined from '@ant-design/icons/DeleteOutlined';
import PlusOutlined from '@ant-design/icons/PlusOutlined';
import TeamOutlined from '@ant-design/icons/TeamOutlined';
import Pagination from '@mui/material/Pagination';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

const safe = (v, fallback = '-') => (v === null || v === undefined || v === '' ? fallback : v);
const caps = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const formatStatusLabel = (s) => {
  const low = String(s || '').toLowerCase();
  return ['draft', 'aktif', 'selesai'].includes(low) ? caps(low) : '-';
};
const formatDate = (d) => {
  if (!d) return '-';
  const dt = new Date(d);
  if (isNaN(dt)) return '-';
  return dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};
const statusColor = (s) => {
  const low = String(s || '').toLowerCase();
  if (low === 'aktif') return 'success';
  if (low === 'draft') return 'warning';
  if (low === 'selesai') return 'default';
  return 'default';
};

export default function SurveiList() {
  const nav = useNavigate();
  const { selectSurvey } = useSurvey();
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('sm')); // <600px

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('aktif');

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const [canWriteSurvei, setCanWriteSurvei] = useState(false);
  const [canWritePetugas, setCanWritePetugas] = useState(false);
  const [checkingPerms, setCheckingPerms] = useState(true);

  const checkWriteAccess = async (endpoint) => {
    try {
      await api.post(endpoint, {});
      return true;
    } catch (e) {
      const status = e?.response?.status;
      if (status === 422) return true;
      if (status === 403) return false;
      console.warn(`Probe izin gagal ${endpoint}:`, status, e?.response?.data);
      return false;
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      setCheckingPerms(true);
      const [s, p] = await Promise.all([checkWriteAccess('/survei'), checkWriteAccess('/petugas')]);
      if (mounted) {
        setCanWriteSurvei(s);
        setCanWritePetugas(p);
        setCheckingPerms(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await surveiAPI.list();
      const arr = (res.data ?? res ?? []).map((d) => {
        const baseStatus = String(d.status || '').toLowerCase();
        const mulai = d.survei_mulai ?? d.waktu_mulai ?? d.mulai ?? null;
        const selesai = d.survei_selesai ?? d.waktu_selesai ?? d.selesai ?? null;
        return {
          id: d.id_survei ?? d.id,
          nama: safe(d.nama),
          tahun: safe(d.tahun),
          periode: safe(d.periode),
          status: baseStatus,
          statusLabel: formatStatusLabel(baseStatus),
          laporan: d.laporan,
          survei_mulai: mulai,
          survei_selesai: selesai
        };
      });
      setItems(arr);
    } catch (e) {
      console.error(e);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    if (statusFilter === 'semua') return items;
    return items.filter((i) => i.status === statusFilter);
  }, [items, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const handleDelete = async (id) => {
    if (!canWriteSurvei) return;
    if (!confirm('Hapus data survei ini?')) return;
    try {
      await surveiAPI.remove(id);
      loadData();
    } catch {
      alert('Gagal menghapus');
    }
  };

  const setActiveSurvey = (s) => {
    selectSurvey(s.id, s.nama || s.name || '');
  };

  return (
    <>
      <SurveiPageHeader />
      <Box sx={(t) => ({ height: t.mixins.toolbar.minHeight || 64, mb: 2 })} />

      <MainCard title={<Typography variant={isXs ? 'h6' : 'h5'}>Daftar Survei</Typography>} contentSX={{ p: { xs: 2, sm: 3 } }}>
        {/* === BAR AKSI (responsive seperti List PML/PCL) === */}
        {!checkingPerms && (canWritePetugas || canWriteSurvei) && (
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={{ xs: 1.25, sm: 2 }}
            alignItems={{ xs: 'stretch', sm: 'center' }}
            justifyContent="space-between"
            sx={{ mb: { xs: 1.5, sm: 2 } }}
          >
            {/* kiri bisa dikosongkan / pakai info singkat */}
            <Box sx={{ minHeight: 32 }} />

            {/* tombol di kanan, full width di mobile */}
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              sx={{ width: { xs: '100%', sm: 'auto' }, '& > *': { flex: { xs: '1 1 100%', sm: '0 0 auto' } } }}
            >
              {canWritePetugas && (
                <Button
                  variant="outlined"
                  startIcon={<TeamOutlined />}
                  onClick={() => nav('/pengguna')}
                  fullWidth={isXs}
                  size={isXs ? 'medium' : 'small'}
                >
                  Manajemen Pengguna
                </Button>
              )}
              {canWriteSurvei && (
                <Button
                  variant="contained"
                  startIcon={<PlusOutlined />}
                  onClick={() => nav('/survei/new')}
                  fullWidth={isXs}
                  size={isXs ? 'medium' : 'small'}
                >
                  Tambah Periode
                </Button>
              )}
            </Stack>
          </Stack>
        )}

        {/* Filter status + info jumlah + kontrol page size */}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
          <ToggleButtonGroup value={statusFilter} exclusive onChange={(_, v) => v && (setStatusFilter(v), setPage(1))} size="small">
            <ToggleButton value="aktif">Aktif</ToggleButton>
            <ToggleButton value="draft">Draft</ToggleButton>
            <ToggleButton value="selesai">Selesai</ToggleButton>
            <ToggleButton value="semua">Semua</ToggleButton>
          </ToggleButtonGroup>

          <Stack direction="row" spacing={2} alignItems="center">
            <Typography variant="body2" color="text.secondary">
              {loading ? 'Memuat...' : `${filtered.length} survei`}
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="body2" color="text.secondary">
                Per halaman:
              </Typography>
              <Select
                size="small"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                {[8, 12, 16, 24, 32].map((n) => (
                  <MenuItem key={n} value={n}>
                    {n}
                  </MenuItem>
                ))}
              </Select>
            </Stack>
          </Stack>
        </Stack>

        {/* Grid kartu survei */}
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
          {loading && (
            <Box sx={{ gridColumn: '1 / -1' }}>
              <Typography>Memuat data...</Typography>
            </Box>
          )}

          {!loading && filtered.length === 0 && (
            <Box sx={{ gridColumn: '1 / -1' }}>
              <Typography color="text.secondary">Tidak ada survei.</Typography>
            </Box>
          )}

          {!loading &&
            paged.map((s) => {
              const isSelesai = s.status === 'selesai';
              return (
                <Card
                  key={s.id}
                  variant="outlined"
                  onClick={() => {
                    setActiveSurvey(s);
                    nav(`/dashboard/default`);
                  }}
                  sx={(t) => ({
                    height: 240,
                    display: 'flex',
                    flexDirection: 'column',
                    cursor: 'pointer',
                    opacity: isSelesai ? 0.85 : 1,
                    bgcolor: isSelesai ? t.palette.action.disabledBackground : 'background.paper',
                    borderColor: isSelesai ? t.palette.divider : undefined,
                    '&:hover': isSelesai ? {} : { boxShadow: 4 }
                  })}
                >
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1, gap: 1 }}>
                      <Typography
                        variant="h6"
                        title={s.nama}
                        sx={{
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden'
                        }}
                      >
                        {s.nama}
                      </Typography>
                      <Chip size="small" color={statusColor(s.status)} label={s.statusLabel} />
                    </Stack>

                    <Stack spacing={0.5}>
                      <Typography variant="body2">
                        <strong>Tahun:</strong> {s.tahun}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Periode:</strong> {s.periode}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Mulai:</strong> {formatDate(s.survei_mulai)}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Selesai:</strong> {formatDate(s.survei_selesai)}
                      </Typography>
                    </Stack>
                  </CardContent>

                  {canWriteSurvei && (
                    <CardActions sx={{ pt: 0 }}>
                      <Box sx={{ flex: 1 }} />
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          nav(`/survei/${s.id}/edit`);
                        }}
                      >
                        <EditOutlined />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(s.id);
                        }}
                      >
                        <DeleteOutlined />
                      </IconButton>
                    </CardActions>
                  )}
                </Card>
              );
            })}
        </Box>

        {!loading && filtered.length > pageSize && (
          <Stack alignItems="center" sx={{ mt: 2 }}>
            <Pagination count={pageCount} page={page} onChange={(_, v) => setPage(v)} color="primary" />
          </Stack>
        )}
      </MainCard>
    </>
  );
}
