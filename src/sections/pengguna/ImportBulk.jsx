import { useState } from 'react';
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

import petugasAPI from '../../api/petugas';
import PenggunaPageHeader from './PenggunaPageHeader';

export default function ImportBulk() {
  const nav = useNavigate();

  const [file, setFile] = useState(null);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info'); // 'success' | 'error' | 'warning' | 'info'
  const [loading, setLoading] = useState(false);
  const [previewData, setPreviewData] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState(false);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'info'
  });

  const showSnackbar = (msg, severity = 'info') => {
    setSnackbar({ open: true, message: msg, severity });
  };
  const handleCloseSnackbar = () => setSnackbar((s) => ({ ...s, open: false }));

  const validateFile = (file) => {
    const allowedExtensions = ['.xlsx', '.xls'];
    const fileExtension = file.name.split('.').pop().toLowerCase();
    const maxSize = 20 * 1024 * 1024; // 20MB
    if (!allowedExtensions.includes(`.${fileExtension}`)) {
      return { valid: false, message: 'File tidak valid. Pilih file .xlsx atau .xls' };
    }
    if (file.size > maxSize) {
      return { valid: false, message: 'Ukuran file terlalu besar. Maksimal 20MB' };
    }
    return { valid: true };
  };

  const renderCellValue = (cell) => {
    if (cell === null || cell === undefined) {
      return (
        <Typography variant="body2" color="text.disabled" fontStyle="italic">
          null
        </Typography>
      );
    }
    if (cell === '') {
      return (
        <Typography variant="body2" color="text.disabled" fontStyle="italic">
          kosong
        </Typography>
      );
    }
    return String(cell);
  };

  // Preview Excel (10 baris + header)
  const previewExcel = async (file) => {
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: null });

      const filteredData = jsonData.filter((row) => row && row.some((cell) => cell !== null && cell !== undefined && cell !== ''));

      const preview = filteredData.slice(0, 11);
      const headerLength = preview[0]?.length || 0;
      const normalizedPreview = preview.map((row) => {
        const r = [...row];
        while (r.length < headerLength) r.push(null);
        return r;
      });

      setPreviewData(normalizedPreview);
      setShowPreview(true);

      showSnackbar(`File terbaca: ${filteredData.length - 1} baris data`, 'success');
    } catch (err) {
      console.error('Error reading Excel file:', err);
      setMessage('Gagal membaca file Excel');
      setMessageType('error');
      showSnackbar('Gagal membaca file Excel', 'error');
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0] || null;
    setFile(selectedFile);

    setMessage('');
    setPreviewData([]);
    setShowPreview(false);
    setImportResult(null);

    if (selectedFile) {
      const validation = validateFile(selectedFile);
      if (validation.valid) {
        previewExcel(selectedFile);
      } else {
        setMessage(validation.message);
        setMessageType('error');
        showSnackbar(validation.message, 'error');
      }
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      const msg = 'Pilih file Excel terlebih dahulu.';
      setMessage(msg);
      setMessageType('warning');
      showSnackbar(msg, 'warning');
      return;
    }
    const validation = validateFile(file);
    if (!validation.valid) {
      setMessage(validation.message);
      setMessageType('error');
      showSnackbar(validation.message, 'error');
      return;
    }

    try {
      setLoading(true);
      setMessage('');
      setImportResult(null);
      showSnackbar('Memproses import data petugas...', 'info');

      const res = await petugasAPI.import(file);
      const data = res; // petugasAPI.import sudah mengembalikan response.data

      console.log('Import response:', data);

      if (data && data.status === 'success') {
        const totalSuccess = data.success ?? 0;
        const totalFailed = data.failed ?? 0;

        const successMessage = data.message || `Import petugas berhasil! ${totalSuccess} berhasil, ${totalFailed} gagal.`;

        setMessage(successMessage);
        setMessageType('success');
        showSnackbar(`✅ ${successMessage}`, 'success');

        setImportResult({
          success: true,
          totalSuccess,
          failed: totalFailed,
          errors: data.errors || []
        });

        // Optional reset jika semua sukses
        setTimeout(() => {
          if (totalFailed === 0) {
            resetForm();
            showSnackbar('Form direset otomatis karena import berhasil sempurna', 'info');
          }
        }, 2000);
      } else if (data && data.status === 'error') {
        const errMsg = data.message || 'Import petugas gagal';
        setMessage(errMsg);
        setMessageType('error');
        showSnackbar(`❌ ${errMsg}`, 'error');

        setImportResult({
          success: false,
          failed: data.failed ?? 0,
          errors: data.errors || []
        });
      } else {
        // Fallback bila backend tidak pakai {status}
        setMessage('Import petugas selesai diproses.');
        setMessageType('info');
        showSnackbar('Import petugas selesai diproses.', 'info');
      }
    } catch (error) {
      console.error('Import error:', error);
      if (error.response) {
        const errorData = error.response.data;
        if (errorData?.status === 'error') {
          const errMsg = errorData.message || 'Import petugas gagal';
          setMessage(errMsg);
          setMessageType('error');
          showSnackbar(`❌ ${errMsg}`, 'error');

          setImportResult({
            success: false,
            failed: errorData.failed ?? 0,
            errors: errorData.errors || []
          });
        } else if (error.response.status === 422) {
          const errors = errorData?.errors || {};
          const flat = Object.values(errors).flat();
          const errMsg = flat.join(', ') || 'Validasi gagal';
          setMessage(errMsg);
          setMessageType('error');
          showSnackbar(`❌ Validasi gagal: ${errMsg}`, 'error');
        } else {
          const errMsg = `Import petugas gagal: ${errorData?.message || 'Server error'}`;
          setMessage(errMsg);
          setMessageType('error');
          showSnackbar(`❌ ${errMsg}`, 'error');
        }
      } else if (error.request) {
        const errMsg = 'Import petugas gagal: Tidak dapat terhubung ke server';
        setMessage(errMsg);
        setMessageType('error');
        showSnackbar(`❌ ${errMsg}`, 'error');
      } else {
        const errMsg = `Import petugas gagal: ${error.message}`;
        setMessage(errMsg);
        setMessageType('error');
        showSnackbar(`❌ ${errMsg}`, 'error');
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
    const confirmed = window.confirm('Apakah Anda yakin ingin mengunduh template Excel untuk import petugas?');
    if (!confirmed) return;

    try {
      setDownloadLoading(true);
      setMessage('Sedang mengunduh template petugas...');
      setMessageType('info');
      showSnackbar('Memulai unduhan template petugas...', 'info');

      const blob = await petugasAPI.template(); // langsung dapat Blob dari API helper
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'template_import_petugas_excel.xlsx';
      link.click();

      const successMessage = 'Template petugas berhasil diunduh!';
      setMessage(successMessage);
      setMessageType('success');
      showSnackbar(`✅ ${successMessage} File: template_import_petugas_excel.xlsx`, 'success');

      setTimeout(() => setMessage(''), 2500);
    } catch (error) {
      console.error('Download template error:', error);
      const errMsg = 'Gagal mengunduh template petugas';
      setMessage(errMsg);
      setMessageType('error');
      showSnackbar(`❌ ${errMsg}`, 'error');
    } finally {
      setDownloadLoading(false);
    }
  };

  return (
    <>
      <PenggunaPageHeader />
      {/* spacer setinggi toolbar supaya konten tidak tertutup header fixed */}
      <Box sx={(t) => ({ height: t.mixins.toolbar.minHeight || 64, mb: 2 })} />
      <MainCard
        title="Import Data Petugas (Excel)"
        secondary={
          <Button
            variant="contained"
            startIcon={downloadLoading ? <CircularProgress size={16} /> : <DownloadIcon />}
            onClick={downloadTemplate}
            disabled={loading || downloadLoading}
            size="small"
          >
            {downloadLoading ? 'Mengunduh...' : 'Unduh Template'}
          </Button>
        }
      >
        <form onSubmit={onSubmit}>
          <Stack spacing={3}>
            <Typography variant="body2" color="text.secondary">
              Unggah file .xlsx / .xls sesuai template untuk import data petugas.
            </Typography>

            <Box>
              <input type="file" accept=".xlsx,.xls" onChange={handleFileChange} disabled={loading} style={{ marginBottom: '10px' }} />
              {file && (
                <Typography variant="body2" color="text.secondary">
                  File dipilih: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                </Typography>
              )}
            </Box>

            {/* Preview Data */}
            {showPreview && previewData.length > 0 && (
              <Box>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                  <Typography variant="h6">Preview Data Petugas Excel</Typography>
                  <Chip label={`${previewData.length - 1} baris data petugas`} size="small" color="primary" />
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
                    Menampilkan 10 baris pertama dari total data petugas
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
                {loading ? 'Mengimpor...' : 'Import Petugas'}
              </Button>

              <Button variant="outlined" onClick={resetForm} disabled={loading}>
                Reset
              </Button>
            </Stack>

            {/* Pesan ringkas */}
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

            {/* Hasil Import */}
            {importResult && (
              <Box>
                <Stack spacing={2}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Typography variant="h6">Hasil Import Petugas</Typography>
                    {importResult.success ? <CheckCircleIcon color="success" /> : <ErrorIcon color="error" />}
                  </Stack>

                  <Stack direction="row" spacing={2} flexWrap="wrap">
                    <Chip
                      label={`Status: ${importResult.success ? 'Berhasil' : 'Gagal'}`}
                      color={importResult.success ? 'success' : 'error'}
                      icon={importResult.success ? <CheckCircleIcon /> : <ErrorIcon />}
                    />
                    {importResult.totalSuccess > 0 && (
                      <Chip label={`${importResult.totalSuccess} petugas berhasil`} color="success" variant="outlined" />
                    )}
                    {importResult.failed > 0 && <Chip label={`${importResult.failed} petugas gagal`} color="warning" />}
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
                                <TableCell>Data Petugas</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {importResult.errors.map((error, index) => (
                                <TableRow key={index}>
                                  <TableCell>{error.row}</TableCell>
                                  <TableCell>{Array.isArray(error.errors) ? error.errors.join(', ') : `${error.errors}`}</TableCell>
                                  <TableCell sx={{ fontSize: '0.875rem' }}>{JSON.stringify(error.values)}</TableCell>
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

        {/* Button Kembali */}
        <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
          <Button variant="outlined" onClick={() => nav('/pengguna')}>
            Kembali
          </Button>
        </Stack>
      </MainCard>

      {/* Snackbar Notifications */}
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
