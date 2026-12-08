import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import AttachMoneyOutlinedIcon from '@mui/icons-material/AttachMoneyOutlined';
import SearchIcon from '@mui/icons-material/Search';

import {
  fetchPricingPolicies,
  deletePricingPolicy,
  type PricingPolicy,
} from '../services/https/PricingPolicy';

// =====================================================
// Component
// =====================================================

export default function PricingPolicyList() {
  const navigate = useNavigate();

  const [policies, setPolicies] = useState<PricingPolicy[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState<PricingPolicy | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState<'success' | 'error'>('success');

  // =====================================================
  // GET
  // =====================================================

  const loadPolicies = async () => {
    try {
      setLoading(true);
      const data = await fetchPricingPolicies();
      setPolicies(data);
    } catch (error) {
      console.error('Fetch pricing policies error:', error);
      showSnackbar('ไม่สามารถโหลดข้อมูลนโยบายราคาได้', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPolicies();
  }, []);

  // =====================================================
  // DELETE
  // =====================================================

  const handleOpenDelete = (policy: PricingPolicy) => {
    setSelectedPolicy(policy);
    setDeleteDialogOpen(true);
  };

  const handleCloseDelete = () => {
    if (deleting) return;
    setDeleteDialogOpen(false);
    setSelectedPolicy(null);
  };

  const handleDelete = async () => {
    if (!selectedPolicy) return;
    try {
      setDeleting(true);
      await deletePricingPolicy(selectedPolicy.policy_id);
      showSnackbar('ลบนโยบายราคาสำเร็จ', 'success');
      setDeleteDialogOpen(false);
      setSelectedPolicy(null);
      await loadPolicies();
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'ไม่สามารถลบนโยบายราคาได้';
      showSnackbar(msg, 'error');
    } finally {
      setDeleting(false);
    }
  };

  // =====================================================
  // Helpers
  // =====================================================

  const showSnackbar = (message: string, severity: 'success' | 'error') => {
    setSnackbarMessage(message);
    setSnackbarSeverity(severity);
    setSnackbarOpen(true);
  };

  const formatDate = (date: string) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('th-TH', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const getStatusChip = (status: string) => {
    const isActive = status === 'Active';
    return (
      <Chip
        label={isActive ? 'ใช้งาน' : 'ไม่ใช้งาน'}
        size="small"
        sx={{
          bgcolor: isActive ? '#ecfdf5' : '#f1f5f9',
          color: isActive ? '#16a34a' : '#64748b',
          fontWeight: 600,
          fontFamily: 'Kanit, sans-serif',
        }}
      />
    );
  };

  const getCarModelText = (policy: PricingPolicy) => {
    return policy.category || '-';
  };

  // =====================================================
  // Filter
  // =====================================================

  const filteredPolicies = policies.filter((p) => {
    const q = search.toLowerCase();
    if (!q) return true;
    const carText = getCarModelText(p).toLowerCase();
    return (
      p.policy_name.toLowerCase().includes(q) ||
      carText.includes(q) ||
      p.status.toLowerCase().includes(q)
    );
  });

  // =====================================================
  // UI
  // =====================================================

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: '#f8fafc',
        px: { xs: 2, md: 4 },
        py: 4,
        fontFamily: 'Kanit, Inter, sans-serif',
      }}
    >
      <Box sx={{ maxWidth: 1450, mx: 'auto' }}>
        {/* ===== Header ===== */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 3,
            flexWrap: 'wrap',
            gap: 2,
          }}
        >
          <Box>
            <Typography
              variant="h5"
              sx={{
                fontFamily: 'Kanit, sans-serif',
                fontWeight: 700,
                color: '#0f172a',
              }}
            >
              นโยบายราคา
            </Typography>
            <Typography
              variant="body2"
              sx={{ color: '#64748b', fontFamily: 'Kanit, sans-serif' }}
            >
              จัดการราคาเช่ารถตามช่วงเวลาและประเภทรถ
            </Typography>
          </Box>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/pricing-policies/create')}
            sx={{
              bgcolor: '#e11d48',
              color: '#ffffff',
              fontFamily: 'Kanit, sans-serif',
              fontWeight: 600,
              borderRadius: 2.5,
              px: 2.8,
              py: 1.2,
              textTransform: 'none',
              boxShadow: '0 8px 20px rgba(225, 29, 72, 0.25)',
              '&:hover': { bgcolor: '#be123c' },
            }}
          >
            เพิ่มนโยบายราคา
          </Button>
        </Box>

        {/* ===== Search ===== */}
        <Box sx={{ mb: 3 }}>
          <TextField
            placeholder="ค้นหาชื่อนโยบาย / ประเภทรถ / สถานะ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            size="small"
            sx={{
              width: { xs: '100%', sm: 360 },
              bgcolor: '#fff',
              borderRadius: 2.5,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2.5,
                '&.Mui-focused fieldset': { borderColor: '#e11d48' },
              },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <SearchIcon sx={{ color: '#94a3b8', mr: 1, fontSize: 20 }} />
                ),
              },
            }}
          />
        </Box>

        {/* ===== Loading ===== */}
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress sx={{ color: '#e11d48' }} />
          </Box>
        )}

        {/* ===== Empty ===== */}
        {!loading && filteredPolicies.length === 0 && (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <AttachMoneyOutlinedIcon sx={{ fontSize: 64, color: '#cbd5e1', mb: 2 }} />
            <Typography
              variant="h6"
              sx={{ color: '#94a3b8', fontFamily: 'Kanit, sans-serif' }}
            >
              {search ? 'ไม่พบนโยบายราคาที่ค้นหา' : 'ยังไม่มีนโยบายราคา'}
            </Typography>
          </Box>
        )}

        {/* ===== Table ===== */}
        {!loading && filteredPolicies.length > 0 && (
          <Paper
            elevation={0}
            sx={{
              border: '1px solid #e2e8f0',
              borderRadius: 3,
              overflow: 'hidden',
            }}
          >
            {/* Table header */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '1.5fr 1.5fr 1fr 1fr 2fr 1.5fr 1fr auto',
                bgcolor: '#f8fafc',
                borderBottom: '1px solid #e2e8f0',
                px: 3,
                py: 1.5,
              }}
            >
              {['ชื่อนโยบาย', 'ประเภทรถ', 'ราคา/วัน', 'มัดจำ', 'ช่วงเวลา', 'หมายเหตุ', 'สถานะ', 'จัดการ'].map((h) => (
                <Typography
                  key={h}
                  variant="caption"
                  sx={{
                    color: '#64748b',
                    fontFamily: 'Kanit, sans-serif',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}
                >
                  {h}
                </Typography>
              ))}
            </Box>

            {/* Rows */}
            {filteredPolicies.map((policy, idx) => (
              <Box key={policy.policy_id}>
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: '1.5fr 1.5fr 1fr 1fr 2fr 1.5fr 1fr auto',
                    px: 3,
                    py: 2,
                    alignItems: 'center',
                    '&:hover': { bgcolor: '#fff7f8' },
                  }}
                >
                  {/* Policy Name */}
                  <Box>
                    <Typography
                      variant="body2"
                      sx={{ fontFamily: 'Kanit, sans-serif', fontWeight: 600, color: '#1e293b' }}
                    >
                      {policy.policy_name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#94a3b8', fontFamily: 'Kanit, sans-serif' }}>
                      {policy.policy_id}
                    </Typography>
                  </Box>

                  {/* Car Model */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <DirectionsCarOutlinedIcon sx={{ fontSize: 16, color: '#94a3b8' }} />
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit, sans-serif', color: '#374151' }}>
                      {getCarModelText(policy)}
                    </Typography>
                  </Box>

                  {/* Rental Rate */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <AttachMoneyOutlinedIcon sx={{ fontSize: 16, color: '#94a3b8' }} />
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit, sans-serif', fontWeight: 700, color: '#e11d48' }}>
                      {policy.rental_rate.toLocaleString('th-TH')} ฿
                    </Typography>
                  </Box>

                  {/* Deposit Rate */}
                  <Typography variant="body2" sx={{ fontFamily: 'Kanit, sans-serif', color: '#374151', fontWeight: 500 }}>
                    {policy.deposit_rate}%
                  </Typography>

                  {/* Date Range */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <CalendarMonthOutlinedIcon sx={{ fontSize: 16, color: '#94a3b8' }} />
                    <Typography variant="body2" sx={{ fontFamily: 'Kanit, sans-serif', color: '#374151' }}>
                      {formatDate(policy.start_date)} – {formatDate(policy.end_date)}
                    </Typography>
                  </Box>

                  {/* Note */}
                  <Typography
                    variant="body2"
                    sx={{
                      fontFamily: 'Kanit, sans-serif',
                      color: '#64748b',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: 160,
                    }}
                    title={policy.note}
                  >
                    {policy.note || '-'}
                  </Typography>

                  {/* Status */}
                  {getStatusChip(policy.status)}

                  {/* Actions */}
                  <Stack direction="row" sx={{ gap: 0.5 }}>
                    <IconButton
                      size="small"
                      onClick={() => navigate(`/pricing-policies/${policy.policy_id}/edit`)}
                      sx={{
                        width: 38,
                        height: 38,
                        border: '1px solid #dbe4ee',
                        borderRadius: 2.5,
                        color: '#334155',
                        '&:hover': { bgcolor: '#f8fafc', borderColor: '#94a3b8' },
                      }}
                      title="แก้ไข"
                    >
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleOpenDelete(policy)}
                      sx={{
                        width: 38,
                        height: 38,
                        border: '1px solid #fecdd3',
                        borderRadius: 2.5,
                        color: '#e11d48',
                        '&:hover': { bgcolor: '#fff1f2' },
                      }}
                      title="ลบ"
                    >
                      <DeleteOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                </Box>

                {idx < filteredPolicies.length - 1 && (
                  <Divider sx={{ mx: 3, borderColor: '#f1f5f9' }} />
                )}
              </Box>
            ))}
          </Paper>
        )}
      </Box>

      {/* ===== Delete Dialog ===== */}
      <Dialog open={deleteDialogOpen} onClose={handleCloseDelete} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontFamily: 'Kanit, sans-serif', fontWeight: 700 }}>
          ยืนยันการลบนโยบายราคา
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ fontFamily: 'Kanit, sans-serif', color: '#374151' }}>
            คุณต้องการลบนโยบายราคา{' '}
            <strong>&ldquo;{selectedPolicy?.policy_name}&rdquo;</strong> ใช่หรือไม่?
          </Typography>
          <Typography variant="body2" sx={{ color: '#ef4444', mt: 1, fontFamily: 'Kanit, sans-serif' }}>
            การลบไม่สามารถย้อนกลับได้
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={handleCloseDelete}
            disabled={deleting}
            sx={{ fontFamily: 'Kanit, sans-serif' }}
          >
            ยกเลิก
          </Button>
          <Button
            variant="contained"
            onClick={handleDelete}
            disabled={deleting}
            startIcon={deleting ? <CircularProgress size={16} color="inherit" /> : undefined}
            sx={{
              bgcolor: '#e11d48',
              fontFamily: 'Kanit, sans-serif',
              fontWeight: 700,
              textTransform: 'none',
              '&:hover': { bgcolor: '#be123c' },
            }}
          >
            {deleting ? 'กำลังลบ...' : 'ลบ'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ===== Snackbar ===== */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbarOpen(false)}
          severity={snackbarSeverity}
          variant="filled"
          sx={{ fontFamily: 'Kanit, sans-serif', borderRadius: 2 }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
}
