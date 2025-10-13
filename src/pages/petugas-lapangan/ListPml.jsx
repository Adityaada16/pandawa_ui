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

// Marker merah
const redIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
  iconRetinaUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Helpers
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

export default function ListPml() {
  const nav = useNavigate();
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('sm'));

  // Survei aktif
  const activeSurveiId = useMemo(() => {
    const v = localStorage.getItem('activeSurveiId');
    return v ? Number(v) : null;
  }, []);
  const activeSurveiName = useMemo(() => localStorage.getItem('activeSurveiName') || '', []);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  // Dialog peta 1 marker
  const [mapOpen, setMapOpen] = useState(false);
  const [mapPoint, setMapPoint] = useState(null);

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
    const alamat = [row.desa, row.kecamatan, row.kab_kota && row.kab_kota !== '-' ? row.kab_kota : null].filter(Boolean).join(', ');

    setMapPoint({
      lat,
      lng,
      title: `${row.nama_petugas} (PML)`,
      subtitle:
        `${alamat}` + (row.nks && row.nks !== '-' ? `\nNKS: ${row.nks}` : '') + `\nMulai: ${row.started_at_fmt} • Durasi: ${row.duration}`,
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
      const resp = await rtAPI.pmlLapangan(activeSurveiId);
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

  const columns = [
    { field: 'nama_petugas', headerName: 'Petugas PML', flex: 1, minWidth: 160, headerClassName: 'hdr' },

    // HP sebagai teks link wa.me
    {
      field: 'no_hp',
      headerName: 'HP',
      width: 200,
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
            onClick={(e) => e.stopPropagation()}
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

  if (!activeSurveiId) {
    return (
      <MainCard title="Petugas PML di Lapangan" sx={{ mb: { xs: 2, sm: 3 } }} contentSX={{ p: { xs: 2, sm: 3 } }}>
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
    <>
      <MainCard
        title={<Typography variant={isXs ? 'h6' : 'h5'}>PML Sedang di Lapangan</Typography>}
        sx={{ mb: { xs: 2, sm: 3 } }}
        contentSX={{ p: { xs: 2, sm: 3 } }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={{ xs: 1.25, sm: 2 }}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          justifyContent="space-between"
          sx={{ mb: { xs: 1.5, sm: 2 } }}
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
              onClick={() => nav('/lapangan/pml/peta', { replace: false })}
              fullWidth={isXs}
              size={isXs ? 'medium' : 'small'}
              disabled={loading || rows.length === 0}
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
              columns: { columnVisibilityModel: { desa: !isXs } }
            }}
            disableRowSelectionOnClick
          />
        </Box>
      </MainCard>

      {/* Dialog peta — SATU marker */}
      <Dialog open={mapOpen} onClose={() => setMapOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ pb: 1.5 }}>Peta Lokasi Petugas (PML)</DialogTitle>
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
                <Marker position={[mapPoint.lat, mapPoint.lng]} icon={redIcon}>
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
        <Stack direction={{ xs: 'column-reverse', sm: 'row' }} spacing={1} justifyContent="flex-end" sx={{ p: { xs: 2, sm: 3 } }}>
          <Button onClick={() => setMapOpen(false)} variant="contained" fullWidth={isXs}>
            Tutup
          </Button>
          <Button
            variant="outlined"
            color="primary"
            onClick={() => {
              if (mapPoint) window.open(`https://www.google.com/maps?q=${mapPoint.lat},${mapPoint.lng}`, '_blank');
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
