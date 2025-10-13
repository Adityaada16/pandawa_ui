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
import api from '../../api/api';
import petugasAPI from '../../api/petugas';

export default function ImportBulk() {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info'); // 'success', 'error', 'warning', 'info'
  const [loading, setLoading] = useState(false);
  const [previewData, setPreviewData] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState(false);
  const nav = useNavigate();

  // New state for enhanced notifications
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'info'
  });

  // Show snackbar notification
  const showSnackbar = (message, severity = 'info') => {
    setSnackbar({
      open: true,
      message,
      severity
    });
  };

  // Close snackbar
  const handleCloseSnackbar = () => {
    setSnackbar({
      ...snackbar,
      open: false
    });
  };

  // Validasi file sebelum upload
  const validateFile = (file) => {
    const allowedExtensions = ['.xlsx', '.xls'];
    const fileExtension = file.name.split('.').pop().toLowerCase();
    const maxSize = 20 * 1024 * 1024; // 20MB

    if (!allowedExtensions.includes(`.${fileExtension}`)) {
      return { valid: false, message: 'File tidak valid. Harap pilih file dengan format .xlsx atau .xls' };
    }

    if (file.size > maxSize) {
      return { valid: false, message: 'Ukuran file terlalu besar. Maksimal 20MB' };
    }

    return { valid: true };
  };

  // Preview Excel data dengan handling null values - FIXED
  const previewExcel = async (file) => {
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: null });

      // Filter out empty rows (rows that are completely null/undefined/empty)
      const filteredData = jsonData.filter((row) => {
        // Check if row has any non-null, non-undefined, non-empty values
        return row && row.some((cell) => cell !== null && cell !== undefined && cell !== '');
      });

      // Ambil maksimal 10 baris untuk preview (termasuk header)
      const preview = filteredData.slice(0, 11);

      // Pastikan setiap row memiliki panjang yang sama dengan header
      const headerLength = preview[0]?.length || 0;
      const normalizedPreview = preview.map((row) => {
        const normalizedRow = [...row];
        // Pad dengan null jika row lebih pendek dari header
        while (normalizedRow.length < headerLength) {
          normalizedRow.push(null);
        }
        return normalizedRow;
      });

      setPreviewData(normalizedPreview);
      setShowPreview(true);

      // Show success notification for file preview
      showSnackbar(`File berhasil dibaca: ${filteredData.length - 1} baris data petugas ditemukan`, 'success');
    } catch (error) {
      console.error('Error reading Excel file:', error);
      setMessage('Gagal membaca file Excel');
      setMessageType('error');
      showSnackbar('Gagal membaca file Excel', 'error');
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0] || null;
    setFile(selectedFile);

    // Reset states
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
      setMessage('Pilih file Excel terlebih dahulu.');
      setMessageType('warning');
      showSnackbar('Pilih file Excel terlebih dahulu.', 'warning');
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

      // Show loading notification
      showSnackbar('Memproses import data petugas...', 'info');

      const response = await petugasAPI.import(file);

      console.log('Import response:', response.data);

      // Handle response berdasarkan struktur dari backend
      if (response.data && response.data.status === 'success') {
        const successMessage = `Import petugas berhasil! ${response.data.message || 'Data petugas berhasil diimport'}`;
        setMessage(successMessage);
        setMessageType('success');

        // Enhanced success notification with more details
        const totalSuccess = response.data.success || 0;
        const totalFailed = response.data.failed || 0;
        let detailMessage = `✅ Import petugas berhasil! `;

        if (totalSuccess > 0) {
          detailMessage += `${totalSuccess} data petugas berhasil diimport`;
        }
        if (totalFailed > 0) {
          detailMessage += `, ${totalFailed} data petugas gagal`;
        }

        showSnackbar(detailMessage, 'success');

        setImportResult({
          success: true,
          totalSuccess: totalSuccess,
          failed: totalFailed,
          errors: response.data.errors || []
        });

        // Auto-clear form after successful import (optional)
        setTimeout(() => {
          if (totalFailed === 0) {
            resetForm();
            showSnackbar('Form direset otomatis karena import berhasil sempurna', 'info');
          }
        }, 3000);
      } else if (response.data && response.data.status === 'error') {
        const errorMessage = response.data.message || 'Import petugas gagal';
        setMessage(errorMessage);
        setMessageType('error');
        showSnackbar(`❌ ${errorMessage}`, 'error');

        setImportResult({
          success: false,
          failed: response.data.failed || 0,
          errors: response.data.errors || []
        });
      } else if (response.status === 200) {
        // Fallback jika struktur response berbeda
        const successMessage = 'Import petugas berhasil!';
        setMessage(successMessage);
        setMessageType('success');
        showSnackbar(`✅ ${successMessage}`, 'success');
      }
    } catch (error) {
      console.error('Import error:', error);

      if (error.response) {
        const errorData = error.response.data;

        if (errorData && errorData.status === 'error') {
          const errorMessage = errorData.message || 'Import petugas gagal';
          setMessage(errorMessage);
          setMessageType('error');
          showSnackbar(`❌ ${errorMessage}`, 'error');

          setImportResult({
            success: false,
            failed: errorData.failed || 0,
            errors: errorData.errors || []
          });
        } else if (error.response.status === 422) {
          // Laravel validation error
          const errors = errorData.errors || {};
          const errorMessages = Object.values(errors).flat();
          const errorMessage = errorMessages.join(', ') || 'Validasi gagal';
          setMessage(errorMessage);
          setMessageType('error');
          showSnackbar(`❌ Validasi gagal: ${errorMessage}`, 'error');
        } else {
          const errorMessage = `Import petugas gagal: ${errorData.message || 'Server error'}`;
          setMessage(errorMessage);
          setMessageType('error');
          showSnackbar(`❌ ${errorMessage}`, 'error');
        }
      } else if (error.request) {
        const errorMessage = 'Import petugas gagal: Tidak dapat terhubung ke server';
        setMessage(errorMessage);
        setMessageType('error');
        showSnackbar(`❌ ${errorMessage}`, 'error');
      } else {
        const errorMessage = `Import petugas gagal: ${error.message}`;
        setMessage(errorMessage);
        setMessageType('error');
        showSnackbar(`❌ ${errorMessage}`, 'error');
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

    // Clear file input
    const fileInput = document.querySelector('input[type="file"]');
    if (fileInput) {
      fileInput.value = '';
    }

    showSnackbar('Form berhasil direset', 'info');
  };

  // Enhanced download template with better notifications
  const downloadTemplate = async () => {
    // Konfirmasi sebelum unduh
    const confirmed = window.confirm('Apakah Anda yakin ingin mengunduh template Excel untuk import petugas?');
    if (!confirmed) {
      return;
    }

    try {
      setDownloadLoading(true);
      setMessage('Sedang mengunduh template petugas...');
      setMessageType('info');
      showSnackbar('Memulai unduhan template petugas...', 'info');

      const response = await petugasAPI.template();
      const blob = response;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'template_import_petugas_excel.xlsx';
      link.click();

      // Enhanced success notification
      const successMessage = 'Template petugas berhasil diunduh!';
      setMessage(successMessage);
      setMessageType('success');
      showSnackbar(`✅ ${successMessage} File disimpan sebagai: template_import_petugas_excel.xlsx`, 'success');

      // Clear success message after 3 seconds
      setTimeout(() => {
        setMessage('');
      }, 3000);
    } catch (error) {
      console.error('Download template error:', error);
      const errorMessage = 'Gagal mengunduh template petugas';
      setMessage(errorMessage);
      setMessageType('error');
      showSnackbar(`❌ ${errorMessage}`, 'error');
    } finally {
      setDownloadLoading(false);
    }
  };

  // Render cell value with proper handling for null/undefined/empty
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

  return (
    <>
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

            {/* Enhanced Message Alert with Icons */}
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

            {/* Enhanced Import Results */}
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

                  {/* Error Details */}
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
                                  <TableCell>{Array.isArray(error.errors) ? error.errors.join(', ') : error.errors}</TableCell>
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
      </MainCard>

      {/* Enhanced Snackbar Notifications */}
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
