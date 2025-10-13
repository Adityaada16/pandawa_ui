import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import rtAPI from '../../api/rt';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField';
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

// Marker merah untuk PML
const redIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
  iconRetinaUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// ===== Helpers =====
const safe = (v) => (v === null || v === undefined || v === '' ? '-' : v);
const fmtDateTime = (v) => {
  if (!v) return '-';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString('id-ID');
};
const toNum = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
const withinIndonesia = (lat, lng) => lat >= -11 && lat <= 6 && lng >= 95 && lng <= 141;
const durationStr = (start, finish) => {
  const s = start ? new Date(start).getTime() : NaN;
  const f = finish ? new Date(finish).getTime() : NaN;
  if (Number.isNaN(s) || Number.isNaN(f) || f < s) return '-';
  const m = Math.floor((f - s) / 60000);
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

  // Filter
  const [email, setEmail] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Meta dari backend
  const [meta, setMeta] = useState(null);

  // Dialog peta 1 marker
  const [mapOpen, setMapOpen] = useState(false);
  const [mapPoint, setMapPoint] = useState(null); // { lat, lng, title, subtitle, waUrl }

  // === Ambil data RIWAYAT PML ===
  const loadData = async (withFilters = true) => {
    setLoading(true);
    try {
      if (!activeSurveiId) {
        setRows([]);
        setMeta(null);
        return;
      }
      const params = { id_survei: activeSurveiId };
      if (withFilters) {
        if (email) params.email = email.trim();
        if (dateFrom) params.date_from = dateFrom;
        if (dateTo) params.date_to = dateTo;
      }
      const resp = await rtAPI.pmlRiwayat(params);
      const arr = Array.isArray(resp?.data) ? resp.data : [];
      setMeta(resp?.meta ?? null);

      const list = arr.map((d, idx) => ({
        id: `${d.id_petugas}-${d.id_bs}-${idx}`,
        id_petugas: d.id_petugas,
        nama_petugas: safe(d.nama_petugas),
        email: safe(d.email),
        no_hp: safe(d.no_hp),
        id_bs: d.id_bs,
        kecamatan: safe(d.kecamatan),
        desa: safe(d.desa),
        kab_kota: safe(d.kab_kota),
        nks: safe(d.nks),
        lat: safe(d.lat),
        long: safe(d.long),
        started_at: d.started_at || null,
        finished_at: d.finished_at || null,
        started_at_fmt: fmtDateTime(d.started_at),
        finished_at_fmt: fmtDateTime(d.finished_at),
        duration:
          d.duration_minutes !== undefined && d.duration_minutes !== null
            ? Number.isFinite(+d.duration_minutes)
              ? +d.duration_minutes >= 60
                ? `${Math.floor(+d.duration_minutes / 60)}j ${+d.duration_minutes % 60}m`
                : `${+d.duration_minutes}m`
              : '-'
            : durationStr(d.started_at, d.finished_at)
      }));
      setRows(list);
    } catch (e) {
      console.error(e);
      setRows([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(); /* eslint-disable-next-line */
  }, [activeSurveiId]);

  // Marker valid?
  const hasValidMarkers = useMemo(
    () =>
      rows.some((r) => {
        const lat = toNum(r.lat);
        const lng = toNum(r.long);
        return lat !== null && !Number.isNaN(lat) && lng !== null && !Number.isNaN(lng) && withinIndonesia(lat, lng);
      }),
    [rows]
  );

  // Peta satu marker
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
        `${alamat}` +
        (row.nks && row.nks !== '-' ? `\nNKS: ${row.nks}` : '') +
        `\nMulai: ${fmtDateTime(row.started_at)}\nSelesai: ${fmtDateTime(row.finished_at)}\nDurasi: ${durationStr(row.started_at, row.finished_at)}` +
        (row.no_hp && row.no_hp !== '-' ? `\nHP: ${row.no_hp}` : ''),
      waUrl: wa
    });
    setMapOpen(true);
  };

  // Ke halaman peta penuh (bawa filter + fallback rows)
  const gotoAllMap = () => {
    if (!hasValidMarkers) {
      alert('Tidak ada koordinat valid untuk ditampilkan.');
      return;
    }
    const qs = new URLSearchParams();
    if (email) qs.set('email', email.trim());
    if (dateFrom) qs.set('date_from', dateFrom);
    if (dateTo) qs.set('date_to', dateTo);
    nav(`/riwayat/pml/peta?${qs.toString()}`, { replace: false, state: { rows } });
  };

  // === Kolom tabel (termasuk HP -> link WA) ===
  const columns = [
    { field: 'nama_petugas', headerName: 'Petugas PML', flex: 1, minWidth: 160, headerClassName: 'hdr' },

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

    { field: 'email', headerName: 'Email', width: 220, headerClassName: 'hdr' },
    { field: 'kecamatan', headerName: 'Kecamatan', width: 160, headerClassName: 'hdr' },
    { field: 'desa', headerName: 'Desa', width: 160, headerClassName: 'hdr' },
    { field: 'started_at_fmt', headerName: 'Mulai (Pengawasan)', width: 190, headerClassName: 'hdr' },
    { field: 'finished_at_fmt', headerName: 'Selesai', width: 190, headerClassName: 'hdr' },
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

  // === Belum pilih survei
  if (!activeSurveiId) {
    return (
      <MainCard title="Riwayat Petugas PML">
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

  return (
    <>
      <MainCard
        title={
          <Stack direction="row" spacing={1} alignItems="center">
            <span>Riwayat Petugas PML</span>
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
        secondary={
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" onClick={() => loadData()}>
              Refresh
            </Button>
            <Button variant="contained" onClick={gotoAllMap} disabled={!hasValidMarkers}>
              Lihat semua di peta
            </Button>
          </Stack>
        }
      >
        {/* Filter bar */}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
          <TextField
            label="Tanggal Awal"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 190 }}
          />
          <TextField
            label="Tanggal Akhir"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 190 }}
          />
          <TextField label="Email Petugas" value={email} onChange={(e) => setEmail(e.target.value)} sx={{ minWidth: 260 }} />
          <Stack direction="row" spacing={1} alignItems="center">
            <Button variant="contained" onClick={() => loadData(true)}>
              Cari
            </Button>
            <Button
              variant="text"
              onClick={() => {
                setEmail('');
                setDateFrom('');
                setDateTo('');
                loadData(false);
              }}
            >
              Reset
            </Button>
          </Stack>
        </Stack>

        {/* Info meta */}
        {meta ? (
          <Typography variant="body2" sx={{ mb: 1 }}>
            Menampilkan data mulai <strong>{fmtDateTime(meta.date_from)}</strong> s.d. <strong>{fmtDateTime(meta.date_to)}</strong>
            {meta.filtered_by_email ? (
              <>
                {' '}
                • Email: <strong>{meta.filtered_by_email}</strong>
              </>
            ) : null}
          </Typography>
        ) : null}

        <Box
          sx={{
            height: 560,
            width: '100%',
            '& .hdr': { backgroundColor: (t) => t.palette.primary.light, color: 'black', fontWeight: 600 }
          }}
        >
          <DataGrid
            rows={rows}
            columns={columns}
            loading={loading}
            pageSizeOptions={[10]}
            initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
            disableRowSelectionOnClick
          />
        </Box>
      </MainCard>

      {/* Dialog Peta — SATU marker */}
      <Dialog open={mapOpen} onClose={() => setMapOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Peta Lokasi (Riwayat PML)</DialogTitle>
        <DialogContent dividers>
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
      </Dialog>
    </>
  );
}
