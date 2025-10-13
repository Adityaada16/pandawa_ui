import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import rtAPI from '../../api/rt';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { DataGrid } from '@mui/x-data-grid';
import EnvironmentOutlined from '@ant-design/icons/EnvironmentOutlined';
import MainCard from 'components/MainCard';
import 'leaflet/dist/leaflet.css';

import { MapContainer, TileLayer, Marker, Popup, Tooltip } from 'react-leaflet';
import L from 'leaflet';

// ===== Leaflet icon CDN =====
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png'
});

// ===== Helpers =====
const safe = (v) => (v === null || v === undefined || v === '' ? '-' : v);
const fmtDateTime = (v) => {
  if (!v) return '-';
  const d = new Date(v);
  return isNaN(d.getTime()) ? String(v) : d.toLocaleString('id-ID');
};
const toNum = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
const withinIndonesia = (lat, lng) => lat >= -11 && lat <= 6 && lng >= 95 && lng <= 141;
const humanDuration = (started) => {
  if (!started) return '-';
  const s = new Date(started).getTime();
  if (isNaN(s)) return '-';
  const diffMs = Date.now() - s;
  if (diffMs < 0) return '0m';
  const m = Math.floor(diffMs / 60000);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return h > 0 ? `${h}j ${mm}m` : `${mm}m`;
};
const normPhone = (hp) => (hp ? String(hp).replace(/[^\d]/g, '') : '');

export default function ListPcl() {
  const nav = useNavigate();
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('sm')); // <600px

  // Survei aktif dari localStorage
  const activeSurveiId = useMemo(() => {
    const v = localStorage.getItem('activeSurveiId');
    return v ? Number(v) : null;
  }, []);
  const activeSurveiName = useMemo(() => localStorage.getItem('activeSurveiName') || '', []);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  // ===== Peta 1 marker (dialog) =====
  const [mapOpen, setMapOpen] = useState(false);
  const [mapPoint, setMapPoint] = useState(null); // { lat, lng, title, subtitle, waUrl }

  const openMap = (row) => {
    const lat = toNum(row.lat);
    const lng = toNum(row.long);
    if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) {
      alert(`Koordinat tidak tersedia atau tidak valid.\nLat: ${row.lat}, Long: ${row.long}`);
      return;
    }
    if (!withinIndonesia(lat, lng)) {
      alert(`Koordinat di luar jangkauan Indonesia.\nLat: ${lat}, Long: ${lng}`);
      return;
    }
    const wa = row.no_hp ? `https://wa.me//${normPhone(row.no_hp)}` : null;

    setMapPoint({
      lat,
      lng,
      title: `${row.nama_petugas} (PCL)`,
      subtitle:
        `BS #${row.id_bs} • ${row.kecamatan}, ${row.desa}` +
        (row.nks ? `\nNKS: ${row.nks}` : '') +
        `\nMulai: ${row.started_at} • Durasi: ${humanDuration(row.started_at)}`,
      waUrl: wa
    });
    setMapOpen(true);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      if (!activeSurveiId) {
        setRows([]);
        return;
      }
      const resp = await rtAPI.pclLapangan(activeSurveiId);
      const arr = Array.isArray(resp) ? resp : (resp?.data ?? []);
      const list = arr.map((d, idx) => {
        const startedRaw = d.started_at || null;
        return {
          id: `${d.id_petugas}-${d.id_bs}-${idx}`,
          id_petugas: d.id_petugas,
          nama_petugas: safe(d.nama_petugas),
          no_hp: safe(d.no_hp),
          id_bs: d.id_bs,
          kecamatan: safe(d.kecamatan),
          desa: safe(d.desa),
          kab_kota: safe(d.kab_kota),
          id_kab_kota: d.id_kab_kota ?? null,
          nks: safe(d.nks),
          lat: safe(d.lat),
          long: safe(d.long),
          started_at: startedRaw,
          started_at_fmt: fmtDateTime(startedRaw),
          duration: humanDuration(startedRaw)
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

  // Marker valid (untuk “Lihat Semua di Peta”)
  const markersAll = useMemo(() => {
    return rows
      .map((r) => {
        const lat = toNum(r.lat);
        const lng = toNum(r.long);
        if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) return null;
        if (!withinIndonesia(lat, lng)) return null;
        return { lat, lng };
      })
      .filter(Boolean);
  }, [rows]);

  const gotoAllMap = () => {
    if (!markersAll.length) {
      alert('Tidak ada koordinat valid untuk ditampilkan.');
      return;
    }
    nav('/lapangan/pcl/peta', { replace: false });
  };

  // ====== DataGrid: kolom ======
  const columns = [
    { field: 'nama_petugas', headerName: 'Petugas PCL', flex: 1, minWidth: 160, headerClassName: 'hdr' },
    // === Kolom HP + link wa.me
    {
      field: 'no_hp',
      headerName: 'HP',
      width: 200, // boleh disesuaikan
      headerClassName: 'hdr',
      renderCell: (params) => {
        const hp = params?.row?.no_hp;
        if (!hp || hp === '-') return <Typography variant="caption">-</Typography>;

        const wa = `https://wa.me//${normPhone(hp)}`;

        return (
          <Typography
            component="a"
            href={wa}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()} // biar gak trigger select row
            title={`Chat WA: ${hp}`}
            sx={{
              color: 'primary.main',
              textDecoration: 'none',
              '&:hover': { textDecoration: 'underline' },
              fontSize: 13,
              maxWidth: '100%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {hp}
          </Typography>
        );
      }
    },
    { field: 'kecamatan', headerName: 'Kecamatan', width: 160, headerClassName: 'hdr' },
    { field: 'desa', headerName: 'Desa', width: 160, headerClassName: 'hdr' },
    { field: 'started_at_fmt', headerName: 'Mulai', width: 190, headerClassName: 'hdr' },
    { field: 'duration', headerName: 'Durasi', width: 110, headerClassName: 'hdr' },
    {
      field: 'lokasi',
      headerName: 'Lokasi',
      width: 260,
      sortable: false,
      headerClassName: 'hdr',
      renderCell: (params) => {
        const row = params?.row;
        if (!row) return null;
        return (
          <Stack direction="row" spacing={1} alignItems="center" sx={{ height: '100%' }}>
            <IconButton size="small" color="primary" onClick={() => openMap(row)} title="Lihat peta">
              <EnvironmentOutlined />
            </IconButton>
            <Typography variant="caption" sx={{ textAlign: 'left' }}>
              {row.lat !== '-' && row.long !== '-' ? `${row.lat}, ${row.long}` : '-'}
            </Typography>
          </Stack>
        );
      }
    }
  ];

  // ===== Belum pilih survei =====
  if (!activeSurveiId) {
    return (
      <MainCard title="Petugas PCL di Lapangan" sx={{ mb: { xs: 2, sm: 3 } }} contentSX={{ p: { xs: 2, sm: 3 } }}>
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

  // ===== Halaman utama =====
  return (
    <>
      <MainCard
        title={<Typography variant={isXs ? 'h6' : 'h5'}>PCL Sedang di Lapangan</Typography>}
        sx={{ mb: { xs: 2, sm: 3 } }}
        contentSX={{ p: { xs: 2, sm: 3 } }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={{ xs: 1.25, sm: 2 }}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          justifyContent="space-between"
          sx={{ mb: { xs: 1.5, sm: 2 }, gap: { xs: 1.25, sm: 2 } }}
        >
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

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            sx={{ width: { xs: '100%', sm: 'auto' }, '& > *': { flex: { xs: '1 1 100%', sm: '0 0 auto' } } }}
          >
            <Button variant="outlined" onClick={loadData} fullWidth={isXs} size={isXs ? 'medium' : 'small'}>
              Refresh
            </Button>
            <Button
              variant="contained"
              onClick={() => nav('/lapangan/pcl/peta', { replace: false })}
              disabled={!markersAll.length}
              fullWidth={isXs}
              size={isXs ? 'medium' : 'small'}
            >
              Lihat Semua Di Peta
            </Button>
          </Stack>
        </Stack>

        <Box
          sx={{
            mt: { xs: 0.5, sm: 1 },
            px: { xs: 0.5, sm: 0 },
            height: { xs: 520, sm: 560 },
            width: '100%',
            '& .hdr': {
              backgroundColor: (theme) => theme.palette.primary.light,
              color: 'black',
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
            initialState={{
              pagination: { paginationModel: { pageSize: 10 } },
              columns: {
                columnVisibilityModel: {
                  // Sembunyikan kolom tertentu di mobile kalau perlu
                  desa: !isXs
                }
              }
            }}
            disableRowSelectionOnClick
          />
        </Box>
      </MainCard>

      {/* ===== Dialog Peta — SATU marker ===== */}
      <Dialog open={mapOpen} onClose={() => setMapOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ pb: 1.5 }}>Peta Lokasi Petugas (PCL)</DialogTitle>
        <DialogContent dividers sx={{ pt: 0 }}>
          {mapPoint ? (
            <Box sx={{ height: 420, width: '100%' }}>
              <MapContainer
                center={[mapPoint.lat, mapPoint.lng]}
                zoom={16}
                style={{ height: '100%', width: '100%', borderRadius: 8 }}
                scrollWheelZoom
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={[mapPoint.lat, mapPoint.lng]}>
                  <Tooltip direction="top" offset={[0, -12]}>
                    <span style={{ whiteSpace: 'pre-line' }}>{mapPoint.subtitle}</span>
                  </Tooltip>
                  <Popup>
                    <strong>{mapPoint.title}</strong>
                    <br />
                    <span style={{ whiteSpace: 'pre-line' }}>{mapPoint.subtitle}</span>
                    {mapPoint.waUrl ? (
                      <>
                        <br />
                        <a href={mapPoint.waUrl} target="_blank" rel="noreferrer">
                          Chat via WhatsApp
                        </a>
                      </>
                    ) : null}
                  </Popup>
                </Marker>
              </MapContainer>
            </Box>
          ) : (
            <Typography>Koordinat tidak tersedia.</Typography>
          )}
        </DialogContent>
        <Stack
          direction={{ xs: 'column-reverse', sm: 'row' }}
          spacing={1}
          justifyContent="flex-end"
          sx={{ p: { xs: 2, sm: 3 }, pt: { xs: 1.5, sm: 2 } }}
        >
          <Button onClick={() => setMapOpen(false)} variant="contained" fullWidth={isXs}>
            Tutup
          </Button>
          <Button
            variant="outlined"
            color="primary"
            onClick={() => {
              if (mapPoint) {
                const gmapsUrl = `https://www.google.com/maps?q=${mapPoint.lat},${mapPoint.lng}`;
                window.open(gmapsUrl, '_blank');
              }
            }}
            fullWidth={isXs}
          >
            Buka di Google Maps
          </Button>
        </Stack>
      </Dialog>
    </>
  );
}
