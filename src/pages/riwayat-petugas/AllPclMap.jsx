import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import rtAPI from '../../api/rt';

import Box from '@mui/material/Box';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';

import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';

// Leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png'
});

// Helpers
const safe = (v) => (v === null || v === undefined || v === '' ? '-' : v);
const toNumSmart = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const s = String(v).trim().replace(',', '.');
  const n = Number(s);
  return Number.isNaN(n) ? null : n;
};
const withinIndonesia = (lat, lng) => lat >= -11 && lat <= 6 && lng >= 95 && lng <= 141;
const fmtDateTime = (v) => {
  if (!v) return '-';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString('id-ID');
};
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

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points || !points.length) return;
    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
    map.fitBounds(bounds, { padding: [30, 30] });
  }, [points, map]);
  return null;
}

export default function AllPclMap() {
  const nav = useNavigate();
  const { search, state } = useLocation();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('sm'));
  const appBarHeight = isDesktop ? 64 : 56;

  // Survei aktif
  const activeSurveiId = useMemo(() => {
    const v = localStorage.getItem('activeSurveiId');
    return v ? Number(v) : null;
  }, []);
  const activeSurveiName = useMemo(() => localStorage.getItem('activeSurveiName') || '', []);

  // Baca filter dari query
  const q = useMemo(() => new URLSearchParams(search), [search]);
  const qEmail = q.get('email') || '';
  const qFrom = q.get('date_from') || '';
  const qTo = q.get('date_to') || '';

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const mapRow = (d, idx) => ({
    id: d.id ?? `${d.id_petugas}-${d.id_bs}-${idx}`,
    id_petugas: d.id_petugas,
    nama_petugas: safe(d.nama_petugas),
    no_hp: safe(d.no_hp), // <-- penting
    id_bs: d.id_bs,
    kecamatan: safe(d.kecamatan),
    desa: safe(d.desa),
    lat: safe(d.lat),
    long: safe(d.long),
    started_at: d.started_at || null,
    finished_at: d.finished_at || null
  });

  const loadData = async () => {
    if (!activeSurveiId) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const params = { id_survei: activeSurveiId };
      if (qEmail) params.email = qEmail;
      if (qFrom) params.date_from = qFrom;
      if (qTo) params.date_to = qTo;

      const resp = await rtAPI.pclRiwayat(params);
      const arr = Array.isArray(resp?.data) ? resp.data : [];

      if (arr.length > 0) {
        setRows(arr.map(mapRow));
      } else {
        const stateRows = Array.isArray(state?.rows) ? state.rows : [];
        setRows(stateRows.map(mapRow));
      }
    } catch (e) {
      console.error(e);
      const stateRows = Array.isArray(state?.rows) ? state.rows : [];
      setRows(stateRows.map(mapRow));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSurveiId, search]);

  const markersAll = useMemo(() => {
    return rows
      .map((r) => {
        const lat = toNumSmart(r.lat);
        const lng = toNumSmart(r.long);
        if (lat === null || lng === null) return null;
        if (!withinIndonesia(lat, lng)) return null;

        const waUrl = r.no_hp && r.no_hp !== '-' ? `https://wa.me//${normPhone(r.no_hp)}` : null;

        return {
          lat,
          lng,
          title: `${r.nama_petugas} (PCL)`,
          tooltip:
            `${r.kecamatan}, ${r.desa}\n` +
            `Mulai: ${fmtDateTime(r.started_at)}\n` +
            `Selesai: ${fmtDateTime(r.finished_at)}\n` +
            `Durasi: ${durationStr(r.started_at, r.finished_at)}` +
            (r.no_hp && r.no_hp !== '-' ? `\nHP: ${r.no_hp}` : ''),
          popup:
            `<strong>${r.nama_petugas} (PCL)</strong><br/>` +
            `BS #${r.id_bs} • ${r.kecamatan}, ${r.desa}` +
            `<br/>Mulai: ${fmtDateTime(r.started_at)}` +
            `<br/>Selesai: ${fmtDateTime(r.finished_at)}` +
            `<br/>Durasi: ${durationStr(r.started_at, r.finished_at)}` +
            (r.no_hp && r.no_hp !== '-'
              ? `<br/>HP: ${r.no_hp}${waUrl ? ` • <a href="${waUrl}" target="_blank" rel="noreferrer">Chat via WhatsApp</a>` : ''}`
              : '')
        };
      })
      .filter(Boolean);
  }, [rows]);

  return (
    <Box sx={{ height: '100vh', width: '100vw', overflow: 'hidden', bgcolor: 'background.default' }}>
      <AppBar position="static" color="primary" elevation={1}>
        <Toolbar variant={isDesktop ? 'regular' : 'dense'}>
          <IconButton edge="start" color="inherit" onClick={() => nav(-1)} aria-label="Kembali">
            <ArrowBackIosNewIcon />
          </IconButton>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Peta Riwayat PCL {activeSurveiName ? `• ${activeSurveiName}` : ''}
          </Typography>
          <Button color="inherit" onClick={loadData} disabled={loading}>
            {loading ? 'Memuat...' : 'Refresh'}
          </Button>
        </Toolbar>
      </AppBar>

      <Box
        sx={{
          height: `calc(100vh - ${appBarHeight}px)`,
          width: '100%',
          '& .leaflet-container': { fontSize: 12 }
        }}
      >
        {loading ? (
          <Box sx={{ height: '100%', display: 'grid', placeItems: 'center' }}>
            <CircularProgress />
          </Box>
        ) : markersAll.length === 0 ? (
          <Box sx={{ height: '100%', display: 'grid', placeItems: 'center', p: 2, textAlign: 'center' }}>
            <Typography variant="body1">Tidak ada koordinat valid untuk ditampilkan.</Typography>
            <Typography variant="body2" sx={{ mt: 1, opacity: 0.7 }}>
              Cek filter tanggal/email atau buka dari halaman list (data akan ikut dibawa).
            </Typography>
          </Box>
        ) : (
          <MapContainer
            center={markersAll.length ? [markersAll[0].lat, markersAll[0].lng] : [-2, 118]}
            zoom={isDesktop ? 6 : 5}
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FitBounds points={markersAll} />
            {markersAll.map((m, i) => (
              <Marker key={i} position={[m.lat, m.lng]}>
                <Tooltip direction="top" offset={[0, -12]}>
                  <span style={{ whiteSpace: 'pre-line' }}>{m.tooltip}</span>
                </Tooltip>
                <Popup>
                  <div dangerouslySetInnerHTML={{ __html: m.popup }} />
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </Box>
    </Box>
  );
}
