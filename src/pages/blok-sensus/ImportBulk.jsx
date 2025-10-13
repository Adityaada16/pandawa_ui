import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import MainCard from 'components/MainCard';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import DownloadIcon from '@mui/icons-material/Download';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';
import Snackbar from '@mui/material/Snackbar';
import * as XLSX from 'xlsx';
import bsAPI from '../../api/bs';

export default function ImportBulk() {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');
  const [loading, setLoading] = useState(false);
  const [previewData, setPreviewData] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState(false);

  // rows ditentukan user (default 10, dibatasi 1–5000)
  const [rows, setRows] = useState(10);

  const nav = useNavigate();

  // Ambil survei aktif dari localStorage → ini harus menyimpan nilai id_survei (bukan PK lain)
  const activeSurveiId = useMemo(() => {
    const v = localStorage.getItem('activeSurveiId'); // pastikan ini menyimpan nilai surveis.id_survei
    return v ? Number(v) : null;
  }, []);
  const activeSurveiName = useMemo(() => localStorage.getItem('activeSurveiName') || '', []);

  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });
  const showSnackbar = (m, s = 'info') => setSnackbar({ open: true, message: m, severity: s });
  const handleCloseSnackbar = () => setSnackbar((s) => ({ ...s, open: false }));

  const validateFile = (file) => {
    const ext = file.name.split('.').pop().toLowerCase();
    const ok = ['xlsx', 'xls'].includes(ext);
    if (!ok) return { valid: false, message: 'File tidak valid. Harap pilih file .xlsx atau .xls' };
    if (file.size > 20 * 1024 * 1024) return { valid: false, message: 'Ukuran file terlalu besar. Maksimal 20MB' };
    return { valid: true };
  };

  const previewExcel = async (file) => {
    try {
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data);
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rowsArr = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });
      const filtered = rowsArr.filter((r) => r && r.some((c) => c !== null && c !== undefined && c !== ''));
      const preview = filtered.slice(0, 11);
      const headerLen = preview[0]?.length || 0;
      const normalized = preview.map((r) => {
        const n = [...r];
        while (n.length < headerLen) n.push(null);
        return n;
      });
      setPreviewData(normalized);
      setShowPreview(true);
      showSnackbar(`File berhasil dibaca: ${filtered.length - 1} baris data ditemukan`, 'success');
    } catch (e) {
      console.error(e);
      setMessage('Gagal membaca file Excel');
      setMessageType('error');
      showSnackbar('Gagal membaca file Excel', 'error');
    }
  };

  const handleFileChange = (e) => {
    const f = e.target.files?.[0] || null;
    setFile(f);
    setMessage('');
    setPreviewData([]);
    setShowPreview(false);
    setImportResult(null);
    if (f) {
      const v = validateFile(f);
      if (v.valid) previewExcel(f);
      else {
        setMessage(v.message);
        setMessageType('error');
        showSnackbar(v.message, 'error');
      }
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      const m = 'Pilih file Excel terlebih dahulu.';
      setMessage(m);
      setMessageType('warning');
      showSnackbar(m, 'warning');
      return;
    }
    const v = validateFile(file);
    if (!v.valid) {
      setMessage(v.message);
      setMessageType('error');
      showSnackbar(v.message, 'error');
      return;
    }

    try {
      setLoading(true);
      setMessage('');
      setImportResult(null);
      showSnackbar('Memproses import data...', 'info');

      const response = await bsAPI.import(file);
      const data = response?.data ?? response;

      if (data && data.status === 'success') {
        const totalSuccess = data.success ?? 0;
        const totalFailed = data.failed ?? 0;
        const successMsg = data.message || `Import berhasil! ${totalSuccess} berhasil, ${totalFailed} gagal.`;
        setMessage(successMsg);
        setMessageType('success');
        showSnackbar(`✅ ${successMsg}`, 'success');

        setImportResult({
          success: true,
          totalSuccess,
          failed: totalFailed,
          errors: data.errors || []
        });

        setTimeout(() => {
          if (totalFailed === 0) {
            resetForm();
            showSnackbar('Form direset otomatis karena import berhasil sempurna', 'info');
          }
        }, 2000);
      } else if (data && data.status === 'error') {
        const errMsg = data.message || 'Import gagal';
        setMessage(errMsg);
        setMessageType('error');
        showSnackbar(`❌ ${errMsg}`, 'error');
        setImportResult({
          success: false,
          failed: data.failed ?? 0,
          errors: data.errors || []
        });
      } else {
        setMessage('Import selesai diproses.');
        setMessageType('info');
        showSnackbar('Import selesai diproses.', 'info');
      }
    } catch (error) {
      console.error('Import error:', error);
      if (error.response) {
        const ed = error.response.data;
        if (ed?.status === 'error') {
          const m = ed.message || 'Import gagal';
          setMessage(m);
          setMessageType('error');
          showSnackbar(`❌ ${m}`, 'error');
          setImportResult({
            success: false,
            failed: ed.failed ?? 0,
            errors: ed.errors || []
          });
        } else if (error.response.status === 422) {
          const errs = ed?.errors || {};
          const flat = Object.values(errs).flat();
          const m = flat.join(', ') || 'Validasi gagal';
          setMessage(m);
          setMessageType('error');
          showSnackbar(`❌ Validasi gagal: ${m}`, 'error');
        } else {
          const m = `Import gagal: ${ed?.message || 'Server error'}`;
          setMessage(m);
          setMessageType('error');
          showSnackbar(`❌ ${m}`, 'error');
        }
      } else if (error.request) {
        const m = 'Import gagal: Tidak dapat terhubung ke server';
        setMessage(m);
        setMessageType('error');
        showSnackbar(`❌ ${m}`, 'error');
      } else {
        const m = `Import gagal: ${error.message}`;
        setMessage(m);
        setMessageType('error');
        showSnackbar(`❌ ${m}`, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setMessage('');
    setPreviewData([]);
    setShowPreview(false);
    setImportResult(null);
    const fileInput = document.querySelector('input[type="file"]');
    if (fileInput) fileInput.value = '';
    showSnackbar('Form berhasil direset', 'info');
  };

  const downloadTemplate = async () => {
    if (!activeSurveiId) {
      showSnackbar('Pilih survei aktif terlebih dahulu.', 'warning');
      return;
    }

    const boundedRows = Math.max(1, Math.min(5000, Number(rows) || 1000));
    const ok = window.confirm(`Unduh template untuk survei "${activeSurveiName || activeSurveiId}" dengan ${boundedRows} baris?`);
    if (!ok) return;

    try {
      setDownloadLoading(true);
      setMessage('Sedang mengunduh template...');
      setMessageType('info');
      showSnackbar('Memulai unduhan template...', 'info');

      const blob = await bsAPI.template(activeSurveiId, boundedRows);

      // Jika server balas JSON (error), jangan paksa download
      if (blob?.type && blob.type.includes('application/json')) {
        const text = await blob.text();
        const j = JSON.parse(text);
        throw new Error(j?.message || 'Server mengembalikan error saat membuat template');
      }

      const fname = `template_blok_sensus_survei_${activeSurveiId}_${boundedRows}rows.xlsx`;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = fname;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 0);

      const successMsg = `Template berhasil diunduh (${fname}).`;
      setMessage(successMsg);
      setMessageType('success');
      showSnackbar(`✅ ${successMsg}`, 'success');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Download template error:', error);
      let m = 'Gagal mengunduh template';
      const st = error?.response?.status;
      if (st === 404) m = 'Endpoint template tidak ditemukan (404). Cek path API di backend.';
      else if (st === 422) m = 'Validasi gagal (422). Pastikan id_survei valid dan rows 1–5000.';
      else if (st === 500) m = `Server error (500). Cek log di storage/logs/laravel.log.`;
      else if (error?.message) m = `Gagal mengunduh template: ${error.message}`;
      setMessage(m);
      setMessageType('error');
      showSnackbar(`❌ ${m}`, 'error');
    } finally {
      setDownloadLoading(false);
    }
  };

  const renderCellValue = (cell) => {
    if (cell === null || cell === undefined)
      return (
        <Typography variant="body2" color="text.disabled" fontStyle="italic">
          null
        </Typography>
      );
    if (cell === '')
      return (
        <Typography variant="body2" color="text.disabled" fontStyle="italic">
          kosong
        </Typography>
      );
    return String(cell);
  };

  return (
    <>
      <MainCard
        title="Import Blok Sensus (Excel)"
        secondary={
          <Button
            variant="contained"
            startIcon={downloadLoading ? <CircularProgress size={16} /> : <DownloadIcon />}
            onClick={downloadTemplate}
            disabled={loading || downloadLoading || !activeSurveiId}
            size="small"
            title={!activeSurveiId ? 'Pilih survei aktif dulu' : undefined}
          >
            {downloadLoading ? 'Mengunduh...' : 'Unduh Template'}
          </Button>
        }
      >
        <form onSubmit={onSubmit}>
          <Stack spacing={3}>
            {/* Info survei aktif (id_survei) */}
            <Alert severity={activeSurveiId ? 'info' : 'warning'}>
              {activeSurveiId ? (
                <>
                  Survei aktif: <b>{activeSurveiName || activeSurveiId}</b> (id_survei: {activeSurveiId})
                </>
              ) : (
                <>
                  Belum ada survei aktif. Pilih survei terlebih dahulu agar kolom <i>id_survei</i> otomatis terisi.
                </>
              )}
            </Alert>

            {/* Input jumlah baris template */}
            <Box sx={{ maxWidth: 280 }}>
              <Typography variant="body2" sx={{ mb: 0.5 }}>
                Jumlah baris template
              </Typography>
              <input
                type="number"
                min={1}
                max={5000}
                value={rows}
                onChange={(e) => setRows(e.target.value)}
                disabled={downloadLoading || loading}
                style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #ccc' }}
              />
              <Typography variant="caption" color="text.secondary">
                Batas 1–5000 baris
              </Typography>
            </Box>

            <Typography variant="body2" color="text.secondary">
              Unggah file .xlsx / .xls sesuai template.
            </Typography>

            <Box>
              <input type="file" accept=".xlsx,.xls" onChange={handleFileChange} disabled={loading} style={{ marginBottom: '10px' }} />
              {file && (
                <Typography variant="body2" color="text.secondary">
                  File dipilih: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                </Typography>
              )}
            </Box>

            {showPreview && previewData.length > 0 && (
              <Box>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                  <Typography variant="h6">Preview Data Excel</Typography>
                  <Chip label={`${previewData.length - 1} baris data`} size="small" color="primary" />
                </Stack>

                <TableContainer component={Paper} sx={{ maxHeight: 400 }}>
                  <Table stickyHeader size="small">
                    <TableHead>
                      <TableRow>
                        {previewData[0]?.map((header, index) => (
                          <TableCell key={index} sx={{ fontWeight: 'bold', backgroundColor: '#f5f5f5', minWidth: 120 }}>
                            {renderCellValue(header)}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {previewData.slice(1).map((row, rowIndex) => (
                        <TableRow key={rowIndex}>
                          {row.map((cell, cellIndex) => (
                            <TableCell key={cellIndex} sx={{ minWidth: 120 }}>
                              {renderCellValue(cell)}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>

                {previewData.length > 11 && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Menampilkan 10 baris pertama dari total data
                  </Typography>
                )}
              </Box>
            )}

            <Stack direction="row" spacing={2}>
              <Button
                type="submit"
                variant="contained"
                disabled={loading || !file}
                startIcon={loading ? <CircularProgress size={20} /> : null}
              >
                {loading ? 'Mengimpor...' : 'Import'}
              </Button>

              <Button variant="outlined" onClick={resetForm} disabled={loading}>
                Reset
              </Button>
            </Stack>

            {message && (
              <Alert
                severity={messageType}
                icon={
                  messageType === 'success' ? (
                    <CheckCircleIcon />
                  ) : messageType === 'error' ? (
                    <ErrorIcon />
                  ) : messageType === 'warning' ? (
                    <WarningIcon />
                  ) : undefined
                }
                sx={{ fontSize: '1rem' }}
              >
                {message}
              </Alert>
            )}

            {importResult && (
              <Box>
                <Stack spacing={2}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Typography variant="h6">Hasil Import</Typography>
                    {importResult.success ? <CheckCircleIcon color="success" /> : <ErrorIcon color="error" />}
                  </Stack>

                  <Stack direction="row" spacing={2} flexWrap="wrap">
                    <Chip
                      label={`Status: ${importResult.success ? 'Berhasil' : 'Gagal'}`}
                      color={importResult.success ? 'success' : 'error'}
                      icon={importResult.success ? <CheckCircleIcon /> : <ErrorIcon />}
                    />
                    {importResult.totalSuccess > 0 && (
                      <Chip label={`${importResult.totalSuccess} data berhasil`} color="success" variant="outlined" />
                    )}
                    {importResult.failed > 0 && <Chip label={`${importResult.failed} data gagal`} color="warning" />}
                  </Stack>

                  {importResult.errors && importResult.errors.length > 0 && (
                    <Box>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Typography variant="subtitle2">Detail Error ({importResult.errors.length} baris)</Typography>
                        <IconButton size="small" onClick={() => setShowErrors(!showErrors)}>
                          {showErrors ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                        </IconButton>
                      </Stack>

                      <Collapse in={showErrors}>
                        <TableContainer component={Paper} sx={{ mt: 1, maxHeight: 300 }}>
                          <Table size="small">
                            <TableHead>
                              <TableRow>
                                <TableCell>Baris</TableCell>
                                <TableCell>Error</TableCell>
                                <TableCell>Data</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {importResult.errors.map((error, index) => (
                                <TableRow key={index}>
                                  <TableCell>{error.row}</TableCell>
                                  <TableCell>{Array.isArray(error.errors) ? error.errors.join(', ') : error.errors}</TableCell>
                                  <TableCell sx={{ fontSize: '0.875rem' }}>
                                    {typeof error.values === 'string' ? error.values : JSON.stringify(error.values)}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      </Collapse>
                    </Box>
                  )}
                </Stack>
              </Box>
            )}
          </Stack>
        </form>

        <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
          <Button variant="outlined" onClick={() => nav('/bs')}>
            Kembali
          </Button>
        </Stack>
      </MainCard>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%', minWidth: '300px' }} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}
