import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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

const safe = (v) => (v === null || v === undefined || v === '' ? '-' : v);
const toNum = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
const withinIndonesia = (lat, lng) => lat >= -11 && lat <= 6 && lng >= 95 && lng <= 141;
const fmtDateTime = (v) => {
  if (!v) return '-';
  const d = new Date(v);
  return isNaN(d.getTime()) ? String(v) : d.toLocaleString('id-ID');
};
const humanDuration = (started) => {
  if (!started) return '-';
  const s = new Date(started).getTime();
  if (isNaN(s)) return '-';
  const diffMs = Date.now() - s;
  const m = Math.floor(diffMs / 60000);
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

export default function AllPmlMap() {
  const nav = useNavigate();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('sm'));
  const appBarHeight = isDesktop ? 64 : 56;

  // Survei aktif
  const activeSurveiId = useMemo(() => {
    const v = localStorage.getItem('activeSurveiId');
    return v ? Number(v) : null;
  }, []);
  const activeSurveiName = useMemo(() => localStorage.getItem('activeSurveiName') || '', []);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    if (!activeSurveiId) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const resp = await rtAPI.pmlLapangan(activeSurveiId);
      const arr = Array.isArray(resp) ? resp : (resp?.data ?? []);
      const list = arr.map((d, idx) => ({
        id: `${d.id_petugas}-${d.id_bs}-${idx}`,
        nama_petugas: safe(d.nama_petugas),
        no_hp: safe(d.no_hp),
        desa: safe(d.desa),
        kecamatan: safe(d.kecamatan),
        kab_kota: safe(d.kab_kota),
        nks: safe(d.nks),
        lat: safe(d.lat),
        long: safe(d.long),
        started_at: d.started_at || null
      }));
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

  const markersAll = useMemo(() => {
    return rows
      .map((r) => {
        const lat = toNum(r.lat);
        const lng = toNum(r.long);
        if (lat === null || Number.isNaN(lat) || lng === null || Number.isNaN(lng)) return null;
        if (!withinIndonesia(lat, lng)) return null;

        const alamat = [r.desa, r.kecamatan, r.kab_kota && r.kab_kota !== '-' ? r.kab_kota : null].filter(Boolean).join(', ');
        const waUrl = r.no_hp && r.no_hp !== '-' ? `https://wa.me//${normPhone(r.no_hp)}` : null;

        return {
          lat,
          lng,
          tooltip:
            `${alamat}\nMulai: ${fmtDateTime(r.started_at)} • Durasi: ${humanDuration(r.started_at)}` +
            (r.no_hp && r.no_hp !== '-' ? `\nHP: ${r.no_hp}` : ''),
          popup:
            `<strong>${r.nama_petugas} (PML)</strong><br/>` +
            `${alamat}` +
            (r.nks && r.nks !== '-' ? `<br/>NKS: ${r.nks}` : '') +
            `<br/>Mulai: ${fmtDateTime(r.started_at)}<br/>Durasi: ${humanDuration(r.started_at)}` +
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
            Peta PML {activeSurveiName ? `• ${activeSurveiName}` : ''}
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
              Pastikan petugas mengirimkan lokasi yang valid (dalam wilayah Indonesia).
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
              <Marker key={i} position={[m.lat, m.lng]} icon={redIcon}>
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
