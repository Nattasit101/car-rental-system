import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  TextField,
  Typography,
} from '@mui/material';

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import AttachMoneyOutlinedIcon from '@mui/icons-material/AttachMoneyOutlined';

import {
  fetchPricingPolicyById,
  createPricingPolicy,
  updatePricingPolicy,
  type CreatePricingPolicyPayload,
} from '../services/https/PricingPolicy';
import { fetchCarModels, type CarModel } from '../services/https/Car';
import { getUserRole } from '../services/https/menuConfig';

// =====================================================
// Helpers
// =====================================================

function getManagerID(): string {
  try {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      const parsed = JSON.parse(userStr);
      return parsed.employee_id || parsed.manager_id || parsed.custom_user_id || parsed.user_id || '';
    }
  } catch {
    // ignore
  }
  return '';
}

// =====================================================
// Form State
// =====================================================

interface FormState {
  policy_name: string;
  category: string;
  rental_rate: string;
  deposit_rate: string;
  start_date: string;
  end_date: string;
  status: string;
  note: string;
}

const emptyForm: FormState = {
  policy_name: '',
  category: '',
  rental_rate: '',
  deposit_rate: '',
  start_date: '',
  end_date: '',
  status: 'Active',
  note: '',
};

// =====================================================
// Component
// =====================================================

export default function PricingPolicyForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [carModels, setCarModels] = useState<CarModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEditMode);
  const [formData, setFormData] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState('');

  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState<'success' | 'error'>('success');

  // =====================================================
  // Load car models / categories
  // =====================================================

  useEffect(() => {
    fetchCarModels()
      .then((data) => setCarModels(data))
      .catch(() => {
        showSnackbar('ไม่สามารถโหลดรายการประเภทรถได้', 'error');
      });
  }, []);

  const categories = Array.from(
    new Set(
      carModels
        .map((cm) => (cm as CarModel & { category?: string }).category)
        .filter((category): category is string => Boolean(category))
    )
  );

  // =====================================================
  // Load existing data (edit mode)
  // =====================================================

  useEffect(() => {
    if (!isEditMode || !id) return;

    setLoadingData(true);
    fetchPricingPolicyById(id)
      .then((policy) => {
        setFormData({
          policy_name: policy.policy_name,
          category: (policy as typeof policy & { category?: string }).category || '',
          rental_rate: String(policy.rental_rate),
          deposit_rate: String(policy.deposit_rate || 0),
          start_date: policy.start_date ? policy.start_date.substring(0, 10) : '',
          end_date: policy.end_date ? policy.end_date.substring(0, 10) : '',
          status: policy.status || 'Active',
          note: policy.note || '',
        });
      })
      .catch(() => {
        showSnackbar('ไม่สามารถโหลดข้อมูลนโยบายราคาได้', 'error');
      })
      .finally(() => {
        setLoadingData(false);
      });
  }, [isEditMode, id]);

  // =====================================================
  // Helpers
  // =====================================================

  const showSnackbar = (message: string, severity: 'success' | 'error') => {
    setSnackbarMessage(message);
    setSnackbarSeverity(severity);
    setSnackbarOpen(true);
  };

  const handleChange = (field: keyof FormState, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setFormError('');
  };

  // =====================================================
  // Submit
  // =====================================================

  const handleSubmit = async () => {
    setFormError('');

    // Client-side validation
    if (!formData.policy_name.trim()) {
      setFormError('กรุณากรอกชื่อนโยบาย');
      return;
    }
    if (!formData.category) {
    setFormError('กรุณาเลือกประเภทรถ');
    return;
    }
    const rentalRateNum = parseFloat(formData.rental_rate);
    if (isNaN(rentalRateNum) || rentalRateNum <= 0) {
      setFormError('ราคาเช่าต้องมากกว่า 0');
      return;
    }
    const depositRateNum = parseFloat(formData.deposit_rate);
    if (isNaN(depositRateNum) || depositRateNum < 0 || depositRateNum > 100) {
      setFormError('อัตราค่ามัดจำต้องอยู่ระหว่าง 0 ถึง 100 เปอร์เซ็นต์');
      return;
    }
    if (!formData.start_date) {
      setFormError('กรุณาเลือกวันที่เริ่มต้น');
      return;
    }
    if (!formData.end_date) {
      setFormError('กรุณาเลือกวันที่สิ้นสุด');
      return;
    }
    if (formData.end_date < formData.start_date) {
      setFormError('วันที่สิ้นสุดต้องไม่น้อยกว่าวันที่เริ่มต้น');
      return;
    }

    const managerID = getManagerID();

    const payload = {
      policy_name: formData.policy_name.trim(),
      category: formData.category,
      rental_rate: rentalRateNum,
      deposit_rate: depositRateNum,
      start_date: formData.start_date,
      end_date: formData.end_date,
      status: formData.status,
      note: formData.note.trim(),
      manager_id: managerID,
    } as CreatePricingPolicyPayload;

    try {
      setLoading(true);
      if (isEditMode && id) {
        await updatePricingPolicy(id, payload);
        showSnackbar('แก้ไขนโยบายราคาสำเร็จ', 'success');
      } else {
        await createPricingPolicy(payload);
        showSnackbar('สร้างนโยบายราคาสำเร็จ', 'success');
      }
      setTimeout(() => navigate('/pricing-policies'), 1200);
    } catch (error: any) {
      const msg =
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        'ไม่สามารถบันทึกนโยบายราคาได้';

      setFormError(msg);
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // Render: Loading
  // =====================================================

  if (loadingData) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress sx={{ color: '#e11d48' }} />
      </Box>
    );
  }

  // =====================================================
  // Render: Permission check
  // =====================================================

  const role = getUserRole();
  if (role !== 'Manager' && role !== 'Admin') {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="error" sx={{ fontFamily: 'Kanit, sans-serif' }}>
          คุณไม่มีสิทธิ์เข้าถึงหน้านี้
        </Alert>
      </Box>
    );
  }

  // =====================================================
  // Render: Form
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
      <Box sx={{ maxWidth: 720, mx: 'auto' }}>
        {/* ===== Back Button ===== */}
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/pricing-policies')}
          sx={{
            mb: 3,
            fontFamily: 'Kanit, sans-serif',
            color: '#64748b',
            textTransform: 'none',
            '&:hover': {
              color: '#e11d48',
              bgcolor: '#fff1f2',
            },
          }}
        >
          กลับ
        </Button>

        {/* ===== Title ===== */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
          <AttachMoneyOutlinedIcon sx={{ color: '#e11d48', fontSize: 28 }} />
          <Typography
            variant="h5"
            sx={{ fontFamily: 'Kanit, sans-serif', fontWeight: 700, color: '#1e293b' }}
          >
            {isEditMode ? 'แก้ไขนโยบายราคา' : 'สร้างนโยบายราคาใหม่'}
          </Typography>
        </Box>

        <Paper
          elevation={0}
          sx={{
            border: '1px solid #e2e8f0',
            borderRadius: 4,
            p: 4,
            boxShadow: '0 6px 24px rgba(15, 23, 42, 0.05)',
          }}
        >
          {/* ===== Error Banner ===== */}
          {formError && (
            <Alert severity="error" sx={{ mb: 3, fontFamily: 'Kanit, sans-serif' }}>
              {formError}
            </Alert>
          )}

          {/* ===== Section: ข้อมูลนโยบาย ===== */}
          <Typography
            variant="subtitle1"
            sx={{ fontFamily: 'Kanit, sans-serif', fontWeight: 700, color: '#374151', mb: 2 }}
          >
            ข้อมูลนโยบาย
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, mb: 3 }}>
            <TextField
              label="ชื่อนโยบาย *"
              value={formData.policy_name}
              onChange={(e) => handleChange('policy_name', e.target.value)}
              fullWidth
              size="small"
              placeholder="เช่น ราคาช่วงไฮซีซัน 2026"
            />

            <FormControl fullWidth size="small">
              <InputLabel sx={{ fontFamily: 'Kanit, sans-serif' }}>ประเภทรถ *</InputLabel>
              <Select
                value={formData.category}
                label="ประเภทรถ *"
                onChange={(e) => handleChange('category', e.target.value)}
                sx={{ fontFamily: 'Kanit, sans-serif' }}
              >
                {categories.map((category) => (
                  <MenuItem
                    key={category}
                    value={category}
                    sx={{ fontFamily: 'Kanit, sans-serif' }}
                  >
                    {category}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="ราคาเช่าต่อวัน (บาท) *"
              type="number"
              value={formData.rental_rate}
              onChange={(e) => handleChange('rental_rate', e.target.value)}
              fullWidth
              size="small"
              placeholder="เช่น 1500"
            />
            <TextField
              label="อัตราค่ามัดจำ (%) *"
              type="number"
              slotProps={{ htmlInput: { min: 0, max: 100 } }}
              value={formData.deposit_rate}
              onChange={(e) => handleChange('deposit_rate', e.target.value)}
              fullWidth
              size="small"
              placeholder="เช่น 30"
              helperText="เช่น 30 หมายถึงค่ามัดจำ 30% ของค่าเช่าพื้นฐาน"
            />
          </Box>

          <Divider sx={{ my: 3 }} />

          {/* ===== Section: ช่วงเวลา ===== */}
          <Typography
            variant="subtitle1"
            sx={{ fontFamily: 'Kanit, sans-serif', fontWeight: 700, color: '#374151', mb: 2 }}
          >
            ช่วงเวลา
          </Typography>

          <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
            <TextField
              label="วันที่เริ่มต้น *"
              type="date"
              value={formData.start_date}
              onChange={(e) => handleChange('start_date', e.target.value)}
              sx={{ flex: 1, minWidth: 180 }}
              size="small"
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              label="วันที่สิ้นสุด *"
              type="date"
              value={formData.end_date}
              onChange={(e) => handleChange('end_date', e.target.value)}
              sx={{ flex: 1, minWidth: 180 }}
              size="small"
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Box>

          <Divider sx={{ my: 3 }} />

          {/* ===== Section: สถานะ & หมายเหตุ ===== */}
          <Typography
            variant="subtitle1"
            sx={{ fontFamily: 'Kanit, sans-serif', fontWeight: 700, color: '#374151', mb: 2 }}
          >
            รายละเอียดเพิ่มเติม
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
            <FormControl fullWidth size="small">
              <InputLabel sx={{ fontFamily: 'Kanit, sans-serif' }}>สถานะ</InputLabel>
              <Select
                value={formData.status}
                label="สถานะ"
                onChange={(e) => handleChange('status', e.target.value)}
                sx={{ fontFamily: 'Kanit, sans-serif' }}
              >
                <MenuItem value="Active" sx={{ fontFamily: 'Kanit, sans-serif' }}>ใช้งาน (Active)</MenuItem>
                <MenuItem value="Inactive" sx={{ fontFamily: 'Kanit, sans-serif' }}>ไม่ใช้งาน (Inactive)</MenuItem>
              </Select>
            </FormControl>

            <TextField
              label="หมายเหตุ / เหตุผลการปรับราคา"
              value={formData.note}
              onChange={(e) => handleChange('note', e.target.value)}
              fullWidth
              multiline
              rows={3}
              size="small"
              placeholder="เช่น ราคาช่วงเทศกาลสงกรานต์ เพื่อรองรับความต้องการที่เพิ่มขึ้น"
            />
          </Box>

          {/* ===== Actions ===== */}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 4 }}>
            <Button
              onClick={() => navigate('/pricing-policies')}
              disabled={loading}
              sx={{
                fontFamily: 'Kanit, sans-serif',
                color: '#475569',
                textTransform: 'none',
                borderRadius: 2.5,
                px: 3,
                '&:hover': {
                  bgcolor: '#f8fafc',
                  color: '#334155',
                },
              }}
            >
              ยกเลิก
            </Button>
            <Button
              variant="contained"
              startIcon={
                loading
                  ? <CircularProgress size={16} color="inherit" />
                  : <SaveOutlinedIcon />
              }
              onClick={handleSubmit}
              disabled={loading}
              sx={{
                bgcolor: '#e11d48',
                color: '#ffffff',
                fontFamily: 'Kanit, sans-serif',
                fontWeight: 700,
                px: 4,
                py: 1.1,
                borderRadius: 2.5,
                textTransform: 'none',
                boxShadow: '0 8px 20px rgba(225, 29, 72, 0.25)',
                '&:hover': { bgcolor: '#be123c' },
              }}
            >
              {loading ? 'กำลังบันทึก...' : 'บันทึก'}
            </Button>
          </Box>
        </Paper>
      </Box>

      {/* ===== Snackbar ===== */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={4000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbarOpen(false)}
          severity={snackbarSeverity}
          variant="filled"
          sx={{
            borderRadius: 2,
            fontFamily: 'Kanit, sans-serif',
          }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
}
