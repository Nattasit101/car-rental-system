// frontend/src/pages/BookingRequestPage.tsx
import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Card,
  Paper,
  Button,
  IconButton,
  Chip,
  Grid,
  TextField,
  InputAdornment,
  Avatar,
  Stack,
  Divider,
  Dialog,
  DialogContent,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
  Snackbar,
  Alert,
  Tabs,
  Tab,
  CircularProgress,
  Tooltip,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import PendingActionsOutlinedIcon from '@mui/icons-material/PendingActionsOutlined';
import EventRepeatOutlinedIcon from '@mui/icons-material/EventRepeatOutlined';
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined';
import AttachFileOutlinedIcon from '@mui/icons-material/AttachFileOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import BookmarkBorderOutlinedIcon from '@mui/icons-material/BookmarkBorderOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import CheckIcon from '@mui/icons-material/Check';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import { createClient } from '@supabase/supabase-js';

interface RequestItem {
  request_id: string;
  booking_id: string;
  contract_id?: string;
  customer_name: string;
  phone: string;
  car_title: string;
  request_type: string;
  request_reason: string;
  original_start_date: string;
  original_end_date: string;
  req_new_start_date?: string;
  req_new_end_date?: string;
  request_date: string;
  approval_status: string;
  deposit_amount: number;
  documents: { file_name: string; file_url: string }[];
  decision_reason?: string;
  refund_amount?: number;
  orig_car_image?: string;
  new_car_image?: string;
}

interface ItemOption {
  booking_id: string;
  contract_id?: string;
  customer_name: string;
  phone: string;
  car_model: string;
  license_plate: string;
  start_date: string;
  end_date: string;
  total_amount: number;
  deposit_amount: number;
  daily_rate?: number;
  contract_status?: string;
  booking_status?: string;
}

const API_BASE_URL = 'http://localhost:8080';
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
const SUPABASE_BUCKET = 'car-rental';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const formatSupabaseImageUrl = (imgUrl?: string) => {
  if (!imgUrl) return 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=600';
  if (imgUrl.startsWith('http')) return imgUrl;
  return `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/${imgUrl.startsWith('/') ? imgUrl.substring(1) : imgUrl}`;
};

const fallbackOptions: ItemOption[] = [
  {
    booking_id: 'BK-2026-001',
    contract_id: 'RC-2026-001',
    customer_name: 'Somchai Deejai',
    phone: '0812345678',
    car_model: 'Honda Civic',
    license_plate: '1กข-9999',
    start_date: '2026-09-01',
    end_date: '2026-09-04',
    total_amount: 4500,
    deposit_amount: 2000,
    daily_rate: 1500,
  },
  {
    booking_id: 'BK-2026-002',
    contract_id: 'RC-2026-002',
    customer_name: 'Tony Stark',
    phone: '0899998888',
    car_model: 'Toyota Camry 2.5 HEV',
    license_plate: '2ขค-5555',
    start_date: '2026-09-05',
    end_date: '2026-09-08',
    total_amount: 7500,
    deposit_amount: 3000,
    daily_rate: 2500,
  },
];

export default function BookingRequestPage() {
  const navigate = useNavigate();
  const getCurrentRole = (): string => {
    let role = localStorage.getItem('role') || localStorage.getItem('user_role');
    if (!role) {
      try {
        const userObj = JSON.parse(localStorage.getItem('user') || '{}');
        role = userObj.role || userObj.Role || userObj.user_role;
      } catch {
        role = null;
      }
    }
    return (role || 'Customer').trim();
  };

  const currentRole = getCurrentRole();
  const isManagerOrAdmin = ['manager', 'admin'].includes(currentRole.toLowerCase());

  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [, setCarsMasterList] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedStatusTab, setSelectedStatusTab] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [openApprovalModal, setOpenApprovalModal] = useState<boolean>(false);
  const [selectedRequest, setSelectedRequest] = useState<RequestItem | null>(null);
  const [decision, setDecision] = useState<'Approved' | 'Rejected'>('Approved');
  const [decisionReason, setDecisionReason] = useState<string>('');
  const [refundAmount, setRefundAmount] = useState<string>('');
  const [isSubmittingApproval, setIsSubmittingApproval] = useState<boolean>(false);

  const [openNewRequestModal, setOpenNewRequestModal] = useState<boolean>(false);
  const [availableOptions, setAvailableOptions] = useState<ItemOption[]>(fallbackOptions);
  const [newRequestType, setNewRequestType] = useState<string>('Change');
  const [keywordInput, setKeywordInput] = useState<string>('');
  const [searchResults, setSearchResults] = useState<ItemOption[]>([]);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [selectedItem, setSelectedItem] = useState<ItemOption | null>(null);

  const [newStartDate, setNewStartDate] = useState<string>('');
  const [newEndDate, setNewEndDate] = useState<string>('');
  const [newReason, setNewReason] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCreatingRequest, setIsCreatingRequest] = useState<boolean>(false);

  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const formatDate = (dateStr?: string) => {
    if (!dateStr || dateStr === '-') return '-';
    try {
      const d = new Date(dateStr);
      return isNaN(d.getTime()) ? dateStr : d.toISOString().split('T')[0];
    } catch {
      return dateStr;
    }
  };

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, carsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/booking-requests`),
        fetch(`${API_BASE_URL}/api/v1/cars`).catch(() => null),
      ]);

      if (!reqRes.ok) throw new Error('Network response was not ok');
      const json = await reqRes.json();

      let allCars: any[] = [];
      if (carsRes && carsRes.ok) {
        const carJson = await carsRes.json();
        allCars = carJson.data || carJson || [];
        setCarsMasterList(allCars);
      }

      if (json.data && Array.isArray(json.data)) {
        const formatted: RequestItem[] = json.data.map((item: any) => {
          const user = item.booking?.customer?.user;
          const carModel = item.booking?.car_model;
          const assignedCarId = item.booking?.car_id;

          const originalCar = allCars.find((c: any) => String(c.car_id || c.ID) === String(assignedCarId));
          const origModel = originalCar?.car_model || originalCar?.CarModel || carModel;
          const origText = origModel ? `${origModel.brand || ''} ${origModel.model_name || ''} [ทะเบียน: ${originalCar?.license_plate || '-'}]` : 'รถยนต์เดิม';
          const origImg = formatSupabaseImageUrl(originalCar?.car_image || origModel?.car_image || origModel?.image);

          let newCarInfoText = '';
          let newImg = '';
          let reasonText = item.request_reason || '';
          
          if (reasonText.includes('ขอเปลี่ยนไปใช้รถรหัส:')) {
            const parts = reasonText.split('ขอเปลี่ยนไปใช้รถรหัส:');
            if (parts.length > 1) {
              const rawTarget = parts[1].trim();
              const reqCarId = rawTarget.split(/[\s(]/)[0].trim(); 

              const foundReqCar = allCars.find((c: any) => {
                const cId = String(c.car_id || c.ID || c.id || '').trim().toLowerCase();
                return cId === reqCarId.toLowerCase();
              });

              if (foundReqCar) {
                const newModel = foundReqCar.car_model || foundReqCar.CarModel || {};
                newCarInfoText = ` ➔ เปลี่ยนเป็น: ${newModel.brand || ''} ${newModel.model_name || ''} [ทะเบียน: ${foundReqCar.license_plate || '-'}]`;
                newImg = formatSupabaseImageUrl(foundReqCar.car_image || newModel.car_image || newModel.image);
              } else {
                newCarInfoText = ` ➔ เปลี่ยนเป็นรหัส: ${reqCarId}`;
              }
            }
          }

          const fullCarTitle = `${origText}${newCarInfoText}`;

          return {
            request_id: item.request_id,
            booking_id: item.booking_id,
            contract_id: item.booking?.rental_contract?.rental_contract_id,
            customer_name: user ? `${user.first_name} ${user.last_name || ''}`.trim() : 'ลูกค้าทั่วไป',
            phone: user?.phone_number || '-',
            car_title: fullCarTitle,
            request_type: item.request_type,
            request_reason: item.request_reason,
            original_start_date: formatDate(item.booking?.start_date_time),
            original_end_date: formatDate(item.booking?.end_date_time),
            req_new_start_date: item.req_new_start_date ? formatDate(item.req_new_start_date) : undefined,
            req_new_end_date: item.req_new_end_date ? formatDate(item.req_new_end_date) : undefined,
            request_date: formatDate(item.request_date),
            approval_status: item.approval_status || 'Pending',
            deposit_amount: item.booking?.total_amount ? Number(item.booking.total_amount) * 0.3 : 2000,
            documents: (item.supporting_documents || []).map((doc: any) => ({
              file_name: doc.file_name,
              file_url: formatSupabaseImageUrl(doc.file_path),
            })),
            decision_reason: item.approval_result?.decision_reason,
            refund_amount: item.approval_result?.refund_amount,
            orig_car_image: origImg,
            new_car_image: newImg,
          };
        });
        setRequests(formatted);
      }
    } catch (err) {
      console.error('Failed to fetch requests:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOptions = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/contracts`);
      const json = await res.json();

      const listData = Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];

      if (listData.length > 0) {
        const mapped: ItemOption[] = listData.map((item: any) => {
          const c = item.rental_contract || item;
          const b = item.booking || item;
          const customer = c.customer || b.customer;
          const user = customer?.user;
          const car = c.car || item.car || b.car;
          const carModel = car?.car_model || c.car_model || b.car_model;

          const carTitleStr = carModel
            ? `${carModel.brand || ''} ${carModel.model_name || ''}`.trim()
            : 'รถยนต์ในระบบ';

          const plateStr = car?.license_plate || '-';
          const ratePerDay = Number(car?.rental_rate_per_day || carModel?.rental_rate_per_day || 2500);

          const startDateStr = formatDate(
            c.rental_start_date || b.start_date_time || item.start_date_time
          );
          const endDateStr = formatDate(
            c.rental_end_date || b.end_date_time || item.end_date_time
          );

          return {
            booking_id: c.booking_id || b.booking_id || item.booking_id || 'BK-UNKNOWN',
            contract_id: c.rental_contract_id || item.rental_contract_id,
            customer_name: user ? `${user.first_name} ${user.last_name || ''}`.trim() : (customer?.driving_license?.full_name_on_license || 'ลูกค้าทั่วไป'),
            phone: user?.phone_number || '-',
            car_model: carTitleStr,
            license_plate: plateStr,
            start_date: startDateStr,
            end_date: endDateStr,
            total_amount: Number(c.base_rental_fee || b.total_amount || item.total_amount) || 4500,
            deposit_amount: Number(c.deposit_amount || b.deposit_amount || item.deposit_amount) || 2000,
            daily_rate: ratePerDay,
            contract_status: c.contract_status || item.contract_status,
            booking_status: b.booking_status || item.booking_status,
          };
        });

        const activeOnly = mapped.filter((opt) => {
          const cStatus = (opt.contract_status || '').toLowerCase();
          const bStatus = (opt.booking_status || '').toLowerCase();
          return cStatus !== 'cancelled' && bStatus !== 'cancelled';
        });

        setAvailableOptions(activeOnly);
      }
    } catch (err) {
      console.error('Failed to fetch contract/booking options:', err);
      setAvailableOptions(fallbackOptions);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
    fetchOptions();
  }, [fetchRequests, fetchOptions]);

  const handlePerformSearch = () => {
    const q = keywordInput.trim().toLowerCase();
    let baseList = availableOptions;

    if (newRequestType === 'Change') {
      baseList = availableOptions.filter((opt) => Boolean(opt.contract_id));
    }

    if (!q) {
      setSearchResults(baseList);
    } else {
      const filtered = baseList.filter(
        (opt) =>
          (opt.contract_id && opt.contract_id.toLowerCase().includes(q)) ||
          opt.booking_id.toLowerCase().includes(q) ||
          opt.customer_name.toLowerCase().includes(q) ||
          opt.car_model.toLowerCase().includes(q) ||
          opt.license_plate.toLowerCase().includes(q) ||
          opt.phone.includes(q)
      );
      setSearchResults(filtered);
    }
    setHasSearched(true);
  };

  const calculateDiffDays = (origEnd?: string, newEnd?: string) => {
    if (!origEnd || !newEnd) return 0;
    try {
      const diffTime = new Date(newEnd).getTime() - new Date(origEnd).getTime();
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    } catch {
      return 0;
    }
  };

  const diffDaysCount = selectedItem ? calculateDiffDays(selectedItem.end_date, newEndDate) : 0;
  const extraChargeAmount = diffDaysCount > 0 ? diffDaysCount * (selectedItem?.daily_rate || 2500) : 0;

  const filteredRequests = requests.filter((req) => {
    const statusUpper = req.approval_status.toUpperCase();
    let matchesTab = false;

    if (selectedStatusTab === 'ALL') {
      matchesTab = true;
    } else if (selectedStatusTab === 'PENDING') {
      matchesTab = statusUpper === 'PENDING';
    } else if (selectedStatusTab === 'APPROVED') {
      matchesTab = statusUpper === 'APPROVED';
    } else if (selectedStatusTab === 'COMPLETED') {
      matchesTab = statusUpper === 'COMPLETED' || statusUpper === 'COMPLETE';
    } else if (selectedStatusTab === 'REJECTED') {
      matchesTab = statusUpper === 'REJECTED';
    }

    const matchesSearch =
      req.request_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.booking_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (req.contract_id && req.contract_id.toLowerCase().includes(searchQuery.toLowerCase())) ||
      req.customer_name.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesTab && matchesSearch;
  });

  const totalCount = requests.length;
  const pendingCount = requests.filter((r) => r.approval_status === 'Pending').length;
  const approvedCount = requests.filter((r) => r.approval_status === 'Approved').length;
  const completedCount = requests.filter((r) => r.approval_status === 'Completed' || r.approval_status === 'Complete').length;
  const rejectedCount = requests.filter((r) => r.approval_status === 'Rejected').length;

  const handleOpenApproval = (item: RequestItem) => {
    setSelectedRequest(item);
    setDecision('Approved');
    setDecisionReason('');

    const isCancel = item.request_type === 'Cancel' || item.request_type === 'Cancellation';
    setRefundAmount(isCancel ? item.deposit_amount.toString() : '0');
    setOpenApprovalModal(true);
  };

  const handleSaveDecision = async () => {
    if (!selectedRequest) return;
    setIsSubmittingApproval(true);

    const isCancel = selectedRequest.request_type === 'Cancel' || selectedRequest.request_type === 'Cancellation';

    try {
      const payload = {
        decision: decision,
        decision_reason: decisionReason || '',
        refund_amount: decision === 'Approved' && isCancel ? Number(refundAmount) || 0 : 0,
        manager_id: 'EMP-MGR-001',
      };

      const res = await fetch(`${API_BASE_URL}/api/booking-requests/${selectedRequest.request_id}/approval`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const responseText = await res.text();
      let resJson;
      try {
        resJson = JSON.parse(responseText);
      } catch {
        resJson = { message: responseText };
      }

      if (!res.ok) {
        throw new Error(resJson.error || resJson.message || `Server error: ${res.status}`);
      }

      if (
        decision === 'Approved' &&
        isCancel &&
        Number(refundAmount) > 0
      ) {
        const refundRes = await fetch(
          `${API_BASE_URL}/api/v1/bookings/${selectedRequest.booking_id}/payment`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              payment_type: 'Refund',
              payment_status: 'Pending',
              payment_method: 'PendingRefund',
              total_amount: Number(refundAmount),
            }),
          }
        );

        if (!refundRes.ok) {
          throw new Error('สร้างรายการคืนเงินไม่สำเร็จ');
        }
      }

      setOpenApprovalModal(false);
      setSnackbar({
        open: true,
        message:
          decision === 'Approved'
            ? `อนุมัติคำร้อง ${selectedRequest.request_id} และอัปเดตข้อมูลรถในตาราง Booking เรียบร้อยแล้ว`
            : `ปฏิเสธคำร้อง ${selectedRequest.request_id} เรียบร้อยแล้ว`,
        severity: 'success',
      });
      
      fetchRequests();
      fetchOptions();

      if (
        decision === 'Approved' &&
        isCancel &&
        Number(refundAmount) > 0
      ) {
        setTimeout(() => {
          navigate(
            `/payment?booking_id=${selectedRequest.booking_id}&refund=true`
          );
        }, 1200);
      }

    } catch (err: any) {
      console.error(err);
      setSnackbar({
        open: true,
        message: err.message || 'เกิดข้อผิดพลาดในการบันทึกผลการพิจารณา',
        severity: 'error',
      });
    } finally {
      setIsSubmittingApproval(false);
    }
  };

  const handleCreateRequest = async () => {
    if (!selectedItem) {
      alert(
        newRequestType === 'Change'
          ? 'กรุณากดค้นหาและเลือกสัญญาเช่า (Contract) ก่อนบันทึก'
          : 'กรุณากดค้นหาและเลือกรายการจอง (Booking) ก่อนบันทึก'
      );
      return;
    }

    if (newRequestType === 'Cancel' && selectedItem.contract_id) {
      alert(`ไม่สามารถยกเลิกการจองได้ เนื่องจากรายการนี้ได้เปิดสัญญาเช่า #${selectedItem.contract_id} แล้ว`);
      return;
    }

    if (!newReason.trim()) {
      alert('กรุณากรอกเหตุผลประกอบคำร้อง');
      return;
    }

    setIsCreatingRequest(true);
    try {
      let uploadedFilePath = '';
      let uploadedFileName = '';

      if (selectedFile) {
        const fileExt = selectedFile.name.split('.').pop();
        const fileName = `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
        const filePath = `documents/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from(SUPABASE_BUCKET)
          .upload(filePath, selectedFile, { upsert: true });

        if (uploadError) {
          throw new Error('อัปโหลดไฟล์หลักฐานไม่สำเร็จ: ' + uploadError.message);
        }

        uploadedFilePath = filePath;
        uploadedFileName = selectedFile.name;
      }

      const payload: any = {
        booking_id: selectedItem.booking_id,
        request_type: newRequestType,
        request_reason: newReason.trim(),
        file_name: uploadedFileName,
        file_path: uploadedFilePath,
      };

      if (newRequestType === 'Change' && newStartDate && newEndDate) {
        payload.req_new_start_date = new Date(newStartDate).toISOString();
        payload.req_new_end_date = new Date(newEndDate).toISOString();
      }

      const res = await fetch(`${API_BASE_URL}/api/booking-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error('Create request failed');

      setOpenNewRequestModal(false);
      setSelectedItem(null);
      setKeywordInput('');
      setSearchResults([]);
      setHasSearched(false);
      setNewReason('');
      setNewStartDate('');
      setNewEndDate('');
      setSelectedFile(null);
      setSnackbar({
        open: true,
        message: 'ยื่นคำร้องสำเร็จ ข้อมูลและหลักฐานถูกบันทึกลงสู่ระบบเรียบร้อยแล้ว',
        severity: 'success',
      });
      fetchRequests();
      fetchOptions();
    } catch (err: any) {
      console.error(err);
      setSnackbar({
        open: true,
        message: err.message || 'เกิดข้อผิดพลาดในการบันทึกคำร้อง',
        severity: 'error',
      });
    } finally {
      setIsCreatingRequest(false);
    }
  };

  const renderRequestTypeBadge = (type: string) => {
    const t = String(type || '').trim().toLowerCase();
    if (t === 'changecar') {
      return (
        <Chip
          icon={<SwapHorizIcon sx={{ fontSize: '14px !important' }} />}
          label="ขอปรับเปลี่ยนรถ"
          size="small"
          sx={{ bgcolor: '#eff6ff', color: '#2563eb', fontWeight: 800, border: '1px solid #bfdbfe', borderRadius: '8px' }}
        />
      );
    }
    if (t === 'cancel' || t === 'cancellation') {
      return (
        <Chip
          label="ขอยกเลิกการจอง"
          size="small"
          sx={{ bgcolor: '#fee2e2', color: '#991b1b', fontWeight: 700, fontSize: '11px' }}
        />
      );
    }
    return (
      <Chip
        label="ขอเลื่อน/ปรับเวลาสัญญา"
        size="small"
        sx={{ bgcolor: '#dbeafe', color: '#1e40af', fontWeight: 700, fontSize: '11px' }}
      />
    );
  };

  const getStatusChip = (status: string) => {
    switch (status.toUpperCase()) {
      case 'PENDING':
        return (
          <Chip
            icon={<PendingActionsOutlinedIcon sx={{ fontSize: 16 }} />}
            label="รอพิจารณา"
            sx={{ bgcolor: '#fffbeb', color: '#b45309', fontWeight: 700, borderRadius: 2 }}
          />
        );
      case 'APPROVED':
        return (
          <Chip
            icon={<CheckCircleOutlinedIcon sx={{ fontSize: 16 }} />}
            label="อนุมัติแล้ว"
            sx={{ bgcolor: '#ecfdf5', color: '#047857', fontWeight: 700, borderRadius: 2 }}
          />
        );
      case 'COMPLETED':
      case 'COMPLETE':
        return (
          <Chip
            icon={<TaskAltOutlinedIcon sx={{ fontSize: 16 }} />}
            label="เสร็จสิ้น"
            sx={{ bgcolor: '#f1f5f9', color: '#475569', fontWeight: 700, borderRadius: 2 }}
          />
        );
      case 'REJECTED':
        return (
          <Chip
            icon={<CancelOutlinedIcon sx={{ fontSize: 16 }} />}
            label="ปฏิเสธคำร้อง"
            sx={{ bgcolor: '#fef2f2', color: '#b91c1c', fontWeight: 700, borderRadius: 2 }}
          />
        );
      default:
        return <Chip label={status} size="small" />;
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc', pb: 8, fontFamily: 'Kanit, Inter, sans-serif' }}>
      <Box sx={{ maxWidth: 1360, mx: 'auto', p: { xs: 2, md: 4 } }}>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 3 }}>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', fontSize: '24px' }}>
                ระบบบันทึกคำร้องและพิจารณาอนุมัติ
              </Typography>
              <Chip
                icon={<ShieldOutlinedIcon sx={{ fontSize: '16px !important' }} />}
                label={isManagerOrAdmin ? "สิทธิ์: ผู้จัดการสาขา (Approver)" : "สิทธิ์: พนักงานบริการ (Staff)"}
                color={isManagerOrAdmin ? "primary" : "default"}
                variant="outlined"
                sx={{ fontWeight: 700 }}
              />
            </Box>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              จัดการคำร้องขอยกเลิกการจอง ปรับเปลี่ยนรถ ปรับเปลี่ยนเวลาสัญญาเช่า และพิจารณาคืนเงินมัดจำ
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5}>
            <Tooltip title="รีเฟรชข้อมูล">
              <IconButton onClick={() => { fetchRequests(); fetchOptions(); }} sx={{ bgcolor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 2 }}>
                <RefreshOutlinedIcon sx={{ color: '#64748b' }} />
              </IconButton>
            </Tooltip>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                fetchOptions();
                setSelectedItem(null);
                setKeywordInput('');
                setSearchResults([]);
                setHasSearched(false);
                setNewStartDate('');
                setNewEndDate('');
                setSelectedFile(null);
                setOpenNewRequestModal(true);
              }}
              sx={{
                bgcolor: '#e11d48',
                fontWeight: 700,
                borderRadius: 2.5,
                px: 2.8,
                py: 1.2,
                textTransform: 'none',
                boxShadow: 'none',
                '&:hover': { bgcolor: '#be123c', boxShadow: 'none' },
              }}
            >
              ยื่นคำร้องใหม่
            </Button>
          </Stack>
        </Box>

        <Grid container spacing={2.5} sx={{ mb: 3.5 }}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card sx={{ p: 2.5, borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
              <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>คำร้องทั้งหมด</Typography>
              <Typography variant="h4" sx={{ fontWeight: 800, color: '#0f172a', mt: 0.5 }}>{totalCount}</Typography>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card sx={{ p: 2.5, borderRadius: 3, border: '1px solid #fed7aa', bgcolor: '#fffaf5', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
              <Typography variant="caption" sx={{ color: '#c2410c', fontWeight: 700 }}>รอพิจารณาอนุมัติ</Typography>
              <Typography variant="h4" sx={{ fontWeight: 800, color: '#ea580c', mt: 0.5 }}>{pendingCount}</Typography>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card sx={{ p: 2.5, borderRadius: 3, border: '1px solid #bbf7d0', bgcolor: '#f6fef9', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
              <Typography variant="caption" sx={{ color: '#15803d', fontWeight: 700 }}>อนุมัติเรียบร้อย</Typography>
              <Typography variant="h4" sx={{ fontWeight: 800, color: '#16a34a', mt: 0.5 }}>{approvedCount}</Typography>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card sx={{ p: 2.5, borderRadius: 3, border: '1px solid #fecdd3', bgcolor: '#fff5f6', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
              <Typography variant="caption" sx={{ color: '#be123c', fontWeight: 700 }}>ปฏิเสธคำร้อง</Typography>
              <Typography variant="h4" sx={{ fontWeight: 800, color: '#e11d48', mt: 0.5 }}>{rejectedCount}</Typography>
            </Card>
          </Grid>
        </Grid>

        <Card sx={{ p: 2.5, borderRadius: 3, border: '1px solid #e2e8f0', mb: 3 }}>
          <Grid container spacing={2} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, md: 5 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="ค้นหาตามรหัสคำร้อง, รหัสสัญญา (RC-), รหัสการจอง (BK-) หรือชื่อลูกค้า..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ color: '#94a3b8' }} />
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{ bgcolor: '#f8fafc', '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 7 }}>
              <Tabs
                value={selectedStatusTab}
                onChange={(_, val) => setSelectedStatusTab(val)}
                sx={{
                  minHeight: 'unset',
                  '& .MuiTab-root': { fontWeight: 700, fontSize: '13px', textTransform: 'none', borderRadius: 2, minHeight: 36, color: '#64748b' },
                  '& .Mui-selected': { color: '#ffffff !important', bgcolor: '#0f172a !important' },
                  '& .MuiTabs-indicator': { display: 'none' },
                }}
              >
                <Tab value="ALL" label="ทั้งหมด" />
                <Tab value="PENDING" label={`รอพิจารณา (${pendingCount})`} />
                <Tab value="APPROVED" label="อนุมัติแล้ว" />
                <Tab value="COMPLETED" label={`เสร็จสิ้น (${completedCount})`} />
                <Tab value="REJECTED" label="ปฏิเสธ" />
              </Tabs>
            </Grid>
          </Grid>
        </Card>

        {loading ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <CircularProgress color="inherit" />
            <Typography sx={{ mt: 1.5, color: '#64748b' }}>กำลังโหลดรายการคำร้องจากฐานข้อมูล...</Typography>
          </Box>
        ) : filteredRequests.length === 0 ? (
          <Card sx={{ p: 6, textAlign: 'center', borderRadius: 3, border: '1px dashed #cbd5e1' }}>
            <Typography variant="body1" sx={{ color: '#94a3b8', fontWeight: 600 }}>
              ไม่พบรายการคำร้องที่ตรงกับเงื่อนไข
            </Typography>
          </Card>
        ) : (
          <Stack spacing={2.5}>
            {filteredRequests.map((req) => (
              <Card
                key={req.request_id}
                sx={{
                  p: 3,
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  transition: 'all 0.2s',
                  '&:hover': { borderColor: '#cbd5e1', boxShadow: '0 4px 14px rgba(0,0,0,0.06)' },
                }}
              >
                <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar
                      sx={{
                        bgcolor: req.request_type.toLowerCase() === 'changecar' ? '#eff6ff' : req.request_type === 'Cancel' || req.request_type === 'Cancellation' ? '#fff1f2' : '#eff6ff',
                        color: req.request_type.toLowerCase() === 'changecar' ? '#2563eb' : req.request_type === 'Cancel' || req.request_type === 'Cancellation' ? '#e11d48' : '#2563eb',
                        width: 44,
                        height: 44,
                        borderRadius: 2.5,
                      }}
                    >
                      {req.request_type.toLowerCase() === 'changecar' ? <SwapHorizIcon /> : req.request_type === 'Cancel' || req.request_type === 'Cancellation' ? <EventBusyOutlinedIcon /> : <EventRepeatOutlinedIcon />}
                    </Avatar>
                    <Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', fontSize: '17px' }}>
                          {req.request_id}
                        </Typography>
                        {renderRequestTypeBadge(req.request_type)}
                      </Box>
                      <Typography variant="caption" sx={{ color: '#64748b' }}>
                        {req.contract_id ? (
                          <>
                            อ้างอิงสัญญา: <strong>#{req.contract_id}</strong> (รหัสการจอง: #{req.booking_id})
                          </>
                        ) : (
                          <>
                            อ้างอิงการจอง: <strong>#{req.booking_id}</strong>
                          </>
                        )}
                        {' • '}ยื่นคำร้องเมื่อ {req.request_date}
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    {getStatusChip(req.approval_status)}
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => handleOpenApproval(req)}
                      sx={{
                        borderRadius: 2,
                        fontWeight: 700,
                        borderColor: '#cbd5e1',
                        color: '#0f172a',
                        textTransform: 'none',
                        '&:hover': { bgcolor: '#f1f5f9', borderColor: '#94a3b8' },
                      }}
                    >
                      {isManagerOrAdmin && req.approval_status === 'Pending' ? 'พิจารณาอนุมัติ' : 'ดูรายละเอียด'}
                    </Button>
                  </Box>
                </Box>

                <Divider sx={{ my: 2, borderColor: '#f1f5f9' }} />

                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontWeight: 600 }}>ข้อมูลผู้เช่าและรถยนต์</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                      <PersonOutlinedIcon sx={{ fontSize: 18, color: '#64748b' }} />
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b' }}>
                        {req.customer_name} ({req.phone})
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                      <DirectionsCarOutlinedIcon sx={{ fontSize: 18, color: '#64748b' }} />
                      <Typography variant="body2" sx={{ color: '#475569' }}>
                        {req.car_title}
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontWeight: 600 }}>ช่วงเวลาที่ขอปรับเปลี่ยน</Typography>
                    {req.request_type === 'Cancel' || req.request_type === 'Cancellation' ? (
                      <Typography variant="body2" sx={{ color: '#e11d48', fontWeight: 600, mt: 0.5 }}>
                        ขอยกเลิกรอบเช่า: {req.original_start_date} ถึง {req.original_end_date}
                      </Typography>
                    ) : req.request_type.toLowerCase() === 'changecar' ? (
                      <Typography variant="body2" sx={{ color: '#2563eb', fontWeight: 600, mt: 0.5 }}>
                        กำหนดการเดิม: {req.original_start_date} ถึง {req.original_end_date}
                      </Typography>
                    ) : (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                        <Box sx={{ bgcolor: '#f1f5f9', px: 1, py: 0.3, borderRadius: 1.5, fontSize: '12px' }}>
                          {req.original_start_date}
                        </Box>
                        <ArrowForwardIcon sx={{ fontSize: 14, color: '#94a3b8' }} />
                        <Box sx={{ bgcolor: '#dbeafe', color: '#1e40af', fontWeight: 700, px: 1, py: 0.3, borderRadius: 1.5, fontSize: '12px' }}>
                          {req.req_new_start_date} ถึง {req.req_new_end_date}
                        </Box>
                      </Box>
                    )}
                    <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mt: 0.5 }}>
                      เงินมัดจำเดิม: ฿{req.deposit_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </Typography>
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontWeight: 600 }}>เหตุผลและเอกสารแนบ</Typography>
                    <Typography variant="body2" sx={{ color: '#334155', mt: 0.5, fontStyle: 'italic' }}>
                      "{req.request_reason}"
                    </Typography>
                    {req.documents && req.documents.length > 0 && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.8 }}>
                        <AttachFileOutlinedIcon sx={{ fontSize: 16, color: '#0284c7' }} />
                        <Typography
                          variant="caption"
                          component="a"
                          href={req.documents[0].file_url}
                          target="_blank"
                          rel="noreferrer"
                          sx={{ color: '#0284c7', fontWeight: 600, textDecoration: 'underline', cursor: 'pointer' }}
                        >
                          {req.documents[0].file_name}
                        </Typography>
                      </Box>
                    )}
                  </Grid>
                </Grid>
              </Card>
            ))}
          </Stack>
        )}
      </Box>

      {/* Modal 1: พิจารณาอนุมัติคำร้อง / ดูรายละเอียด */}
      <Dialog
        open={openApprovalModal}
        onClose={() => setOpenApprovalModal(false)}
        maxWidth="md"
        fullWidth
        sx={{ '& .MuiPaper-root': { borderRadius: '24px', p: 1, bgcolor: '#ffffff', color: '#0f172a', border: '1px solid #e2e8f0' } }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2, pb: 1, borderBottom: '1px solid #f1f5f9' }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a' }}>
            {isManagerOrAdmin && selectedRequest?.approval_status === 'Pending' ? `พิจารณาคำร้อง: ${selectedRequest?.request_id}` : `รายละเอียดคำร้อง: ${selectedRequest?.request_id}`}
          </Typography>
          <IconButton onClick={() => setOpenApprovalModal(false)} sx={{ color: '#64748b', '&:hover': { color: '#0f172a' } }}><CloseIcon /></IconButton>
        </Box>

        <DialogContent dividers sx={{ p: 3, borderColor: '#f1f5f9' }}>
          {selectedRequest && (
            <Stack spacing={2.5}>
              <Box sx={{ bgcolor: '#f8fafc', p: 2.5, borderRadius: 2.5, border: '1px solid #e2e8f0' }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700 }}>ผู้ยื่นคำร้อง</Typography>
                <Typography variant="body1" sx={{ fontWeight: 800, color: '#0f172a' }}>
                  {selectedRequest.customer_name} ({selectedRequest.phone})
                </Typography>
                <Typography variant="body2" sx={{ color: '#475569', mt: 0.5 }}>
                  รหัสการจอง #{selectedRequest.booking_id}
                </Typography>

                {selectedRequest.request_type.toLowerCase() === 'changecar' && (
                  <Box sx={{ mt: 2.5, p: 2, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #cbd5e1' }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 900, color: '#0f172a', mb: 1.5 }}>
                       เปรียบเทียบการขอปรับเปลี่ยนรถยนต์ (รถเดิม ➔ รถใหม่)
                    </Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 2, alignItems: 'center' }}>
                      <Paper elevation={0} sx={{ p: 1.5, textAlign: 'center', bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0' }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', display: 'block', mb: 1 }}>รถคันเดิม</Typography>
                        <Box component="img" src={selectedRequest.orig_car_image} alt="Original Car" sx={{ width: '100%', height: 110, objectFit: 'contain' }} />
                      </Paper>

                      <ArrowForwardIcon sx={{ color: '#2563eb', fontSize: 24 }} />

                      <Paper elevation={0} sx={{ p: 1.5, textAlign: 'center', bgcolor: '#ecfdf5', borderRadius: 2, border: '1px solid #a7f3d0' }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: '#059669', display: 'block', mb: 1 }}>รถคันใหม่ที่ขอเปลี่ยน</Typography>
                        <Box component="img" src={selectedRequest.new_car_image} alt="New Car" sx={{ width: '100%', height: 110, objectFit: 'contain' }} />
                      </Paper>
                    </Box>
                  </Box>
                )}

                {selectedRequest.documents && selectedRequest.documents.length > 0 && (
                  <Box sx={{ mt: 2, pt: 2, borderTop: '1px dashed #cbd5e1' }}>
                    <Typography variant="caption" sx={{ fontWeight: 800, color: '#0f172a', display: 'block', mb: 1 }}>
                      หลักฐานแนบคำร้อง:
                    </Typography>
                    <Stack spacing={1}>
                      {selectedRequest.documents.map((doc, idx) => (
                        <Box key={idx} sx={{ display: 'flex', flexDirection: 'column', gap: 1, bgcolor: '#fff', p: 1.5, borderRadius: 2, border: '1px solid #e2e8f0' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <AttachFileOutlinedIcon sx={{ fontSize: 18, color: '#0284c7' }} />
                            <Typography
                              variant="body2"
                              component="a"
                              href={doc.file_url}
                              target="_blank"
                              rel="noreferrer"
                              sx={{ color: '#0284c7', fontWeight: 600, textDecoration: 'underline', wordBreak: 'break-all' }}
                            >
                              {doc.file_name || `ไฟล์หลักฐาน #${idx + 1}`}
                            </Typography>
                          </Box>
                          {(doc.file_url.match(/\.(jpeg|jpg|png|gif|webp)$/i) || doc.file_url.includes('object/public')) && (
                            <Box component="img" src={doc.file_url} alt="Evidence" sx={{ maxWidth: '100%', maxHeight: 200, objectFit: 'contain', borderRadius: 1.5, mt: 1, border: '1px solid #f1f5f9' }} />
                          )}
                        </Box>
                      ))}
                    </Stack>
                  </Box>
                )}

                <Typography variant="body2" sx={{ color: '#e11d48', mt: 1.5, fontWeight: 600 }}>
                  เหตุผล: {selectedRequest.request_reason}
                </Typography>
              </Box>

              {isManagerOrAdmin && selectedRequest.approval_status === 'Pending' ? (
                <>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0f172a' }}>
                    ผลการพิจารณาของผู้จัดการ
                  </Typography>
                  <RadioGroup row value={decision} onChange={(e) => setDecision(e.target.value as any)}>
                    <FormControlLabel
                      value="Approved"
                      control={<Radio sx={{ color: '#64748b', '&.Mui-checked': { color: '#16a34a' } }} />}
                      label={<Typography sx={{ fontWeight: 700, color: '#16a34a' }}>อนุมัติคำร้อง (Approve)</Typography>}
                    />
                    <FormControlLabel
                      value="Rejected"
                      control={<Radio sx={{ color: '#64748b', '&.Mui-checked': { color: '#e11d48' } }} />}
                      label={<Typography sx={{ fontWeight: 700, color: '#e11d48' }}>ปฏิเสธคำร้อง (Reject)</Typography>}
                    />
                  </RadioGroup>

                  {decision === 'Approved' &&
                    (selectedRequest.request_type === 'Cancel' || selectedRequest.request_type === 'Cancellation') && (
                      <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2.5, border: '1px solid #e2e8f0' }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0f172a', mb: 1.2 }}>
                          จัดการคืนเงินมัดจำ (เงินมัดจำเดิม: ฿{selectedRequest.deposit_amount.toLocaleString()})
                        </Typography>

                        <Stack direction="row" spacing={1.5} sx={{ mb: 1.5 }}>
                          <Button
                            size="small"
                            variant="contained"
                            onClick={() => setRefundAmount(selectedRequest.deposit_amount.toString())}
                            sx={{
                              borderRadius: 2,
                              textTransform: 'none',
                              fontWeight: 700,
                              bgcolor: Number(refundAmount) === selectedRequest.deposit_amount ? '#CD0D13' : '#0f172a',
                              color: '#fff',
                              '&:hover': { bgcolor: Number(refundAmount) === selectedRequest.deposit_amount ? '#b91c1c' : '#334155' }
                            }}
                          >
                            คืนเต็มจำนวน (฿{selectedRequest.deposit_amount.toLocaleString()})
                          </Button>

                          <Button
                            size="small"
                            variant="contained"
                            onClick={() => setRefundAmount('0')}
                            sx={{
                              borderRadius: 2,
                              textTransform: 'none',
                              fontWeight: 700,
                              bgcolor: Number(refundAmount) === 0 ? '#CD0D13' : '#0f172a',
                              color: '#fff',
                              '&:hover': { bgcolor: Number(refundAmount) === 0 ? '#b91c1c' : '#334155' }
                            }}
                          >
                            ไม่คืนค่ามัดจำ (฿0)
                          </Button>
                        </Stack>

                        <TextField
                          fullWidth
                          size="small"
                          label="ระบุจำนวนเงินมัดจำที่ต้องการคืน (บาท)"
                          type="number"
                          value={refundAmount}
                          onChange={(e) => setRefundAmount(e.target.value)}
                          slotProps={{ input: { startAdornment: <InputAdornment position="start" sx={{ color: '#64748b' }}>฿</InputAdornment> } }}
                          sx={{
                            bgcolor: '#ffffff',
                            '& .MuiOutlinedInput-root': {
                              '& fieldset': { borderColor: '#cbd5e1' },
                              '&:hover fieldset': { borderColor: '#0f172a' },
                              '&.Mui-focused fieldset': { borderColor: '#CD0D13' },
                            },
                          }}
                        />
                      </Box>
                    )}

                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    size="small"
                    label="ความเห็น / เหตุผลประกอบการพิจารณา"
                    placeholder="ระบุเงื่อนไขเพิ่มเติม หรือเหตุผลในการปฏิเสธ..."
                    value={decisionReason}
                    onChange={(e) => setDecisionReason(e.target.value)}
                    sx={{
                      bgcolor: '#ffffff',
                      '& .MuiOutlinedInput-root': {
                        '& fieldset': { borderColor: '#cbd5e1' },
                        '&:hover fieldset': { borderColor: '#0f172a' },
                        '&.Mui-focused fieldset': { borderColor: '#CD0D13' },
                      },
                    }}
                  />

                  <Button
                    fullWidth
                    variant="contained"
                    disabled={isSubmittingApproval}
                    onClick={handleSaveDecision}
                    sx={{
                      py: 1.3,
                      borderRadius: 2.5,
                      fontWeight: 700,
                      bgcolor: '#CD0D13',
                      boxShadow: 'none',
                      '&:hover': { bgcolor: '#b91c1c', boxShadow: 'none' },
                    }}
                  >
                    {isSubmittingApproval ? <CircularProgress size={22} color="inherit" /> : 'ยืนยันผลการพิจารณา'}
                  </Button>
                </>
              ) : (
                <Box sx={{ bgcolor: '#f0fdf4', p: 2, borderRadius: 2.5, border: '1px solid #bbf7d0' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#166534' }}>
                    {selectedRequest.approval_status === 'Pending' ? 'สถานะคำร้อง: รอผู้จัดการพิจารณาอนุมัติ' : 'บันทึกผลการพิจารณาแล้ว'}
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#15803d', mt: 0.5 }}>
                    สถานะ: {selectedRequest.approval_status}
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#15803d' }}>
                    ความเห็น: {selectedRequest.decision_reason || '-'}
                  </Typography>

                  {(selectedRequest.request_type === 'Cancel' || selectedRequest.request_type === 'Cancellation') &&
                    selectedRequest.refund_amount !== undefined && (
                      <Typography variant="body2" sx={{ color: '#15803d', fontWeight: 700, mt: 0.5 }}>
                        ยอดคืนเงินมัดจำ: ฿{selectedRequest.refund_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} {selectedRequest.refund_amount === 0 ? '(ไม่คืนค่ามัดจำ)' : ''}
                      </Typography>
                    )}
                </Box>
              )}
            </Stack>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal 2: ยื่นคำร้องใหม่ */}
      <Dialog
        open={openNewRequestModal}
        onClose={() => setOpenNewRequestModal(false)}
        maxWidth="md"
        fullWidth
        sx={{ '& .MuiPaper-root': { borderRadius: '24px', p: 1 } }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2, pb: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a' }}>
            ยื่นคำร้องขอปรับเปลี่ยน / ยกเลิก
          </Typography>
          <IconButton onClick={() => setOpenNewRequestModal(false)}><CloseIcon /></IconButton>
        </Box>

        <DialogContent dividers sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            <FormControl fullWidth size="small">
              <InputLabel>ประเภทคำร้อง</InputLabel>
              <Select
                value={newRequestType}
                label="ประเภทคำร้อง"
                onChange={(e) => {
                  setNewRequestType(e.target.value);
                  setSelectedItem(null);
                  setSearchResults([]);
                  setHasSearched(false);
                  setKeywordInput('');
                  setNewStartDate('');
                  setNewEndDate('');
                }}
              >
                <MenuItem value="Change">ขอเลื่อน / ปรับเปลี่ยนเวลาสัญญาเช่า (ค้นหาตามสัญญา - Contract)</MenuItem>
                <MenuItem value="Cancel">ขอยกเลิกการจองและขอคืนเงินมัดจำ (ค้นหาตามการจอง - Booking)</MenuItem>
              </Select>
            </FormControl>

            {!selectedItem ? (
              <Box sx={{ p: 2.5, bgcolor: '#f8fafc', borderRadius: 3, border: '1px solid #e2e8f0' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a', mb: 1 }}>
                  {newRequestType === 'Change' ? '🔍 ค้นหาสัญญาเช่าที่ต้องการปรับเปลี่ยน' : '🔍 ค้นหารายการจองที่ต้องการยกเลิก'}
                </Typography>

                <Stack direction="row" spacing={1.5} sx={{ mb: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder={
                      newRequestType === 'Change'
                        ? 'ระบุรหัสสัญญา (RC-), รหัสการจอง (BK-), ชื่อลูกค้า หรือทะเบียนรถ...'
                        : 'ระบุรหัสการจอง (BK-), ชื่อลูกค้า หรือเบอร์โทร...'
                    }
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handlePerformSearch();
                    }}
                    sx={{ bgcolor: '#ffffff', '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                  />
                  <Button
                    variant="contained"
                    onClick={handlePerformSearch}
                    startIcon={<SearchIcon />}
                    sx={{
                      px: 3,
                      fontWeight: 700,
                      borderRadius: 2,
                      bgcolor: '#0f172a',
                      textTransform: 'none',
                      whiteSpace: 'nowrap',
                      '&:hover': { bgcolor: '#1e293b' },
                    }}
                  >
                    ค้นหา
                  </Button>
                </Stack>

                {hasSearched && (
                  <Box>
                    <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, mb: 1, display: 'block' }}>
                      ผลการค้นหา ({searchResults.length} รายการ):
                    </Typography>

                    {searchResults.length === 0 ? (
                      <Box sx={{ p: 3, textAlign: 'center', bgcolor: '#ffffff', borderRadius: 2, border: '1px dashed #cbd5e1' }}>
                        <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                          ไม่พบข้อมูลสัญญาหรือการจองที่ตรงกับ "{keywordInput}"
                        </Typography>
                      </Box>
                    ) : (
                      <Stack spacing={1.5} sx={{ maxHeight: 280, overflowY: 'auto', pr: 0.5 }}>
                        {searchResults.map((opt) => {
                          const isBlocked = newRequestType === 'Cancel' && Boolean(opt.contract_id);

                          return (
                            <Box
                              key={opt.booking_id}
                              sx={{
                                p: 2,
                                bgcolor: '#ffffff',
                                borderRadius: 2.5,
                                border: '1px solid #e2e8f0',
                                display: 'flex',
                                flexWrap: 'wrap',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 1.5,
                                opacity: isBlocked ? 0.6 : 1,
                                transition: 'all 0.2s',
                                '&:hover': { borderColor: isBlocked ? '#e2e8f0' : '#2563eb' },
                              }}
                            >
                              <Box sx={{ flex: 1, minWidth: 240 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                                  {newRequestType === 'Change' ? (
                                    <>
                                      <DescriptionOutlinedIcon sx={{ fontSize: 18, color: '#2563eb' }} />
                                      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a' }}>
                                        #{opt.contract_id}
                                      </Typography>
                                      <Chip label={`จอง: #${opt.booking_id}`} size="small" sx={{ fontSize: '11px', height: 20, bgcolor: '#eff6ff', color: '#1e40af' }} />
                                    </>
                                  ) : (
                                    <>
                                      <BookmarkBorderOutlinedIcon sx={{ fontSize: 18, color: '#e11d48' }} />
                                      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a' }}>
                                        #{opt.booking_id}
                                      </Typography>
                                      {opt.contract_id && (
                                        <Chip
                                          icon={<BlockOutlinedIcon sx={{ fontSize: '12px !important' }} />}
                                          label={`มีสัญญาแล้ว (${opt.contract_id}) - ห้ามยกเลิก`}
                                          size="small"
                                          sx={{ fontSize: '11px', height: 20, bgcolor: '#fee2e2', color: '#991b1b', fontWeight: 700 }}
                                        />
                                      )}
                                    </>
                                  )}
                                </Box>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#334155' }}>
                                  ผู้เช่า: {opt.customer_name} ({opt.phone})
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#0284c7' }}>
                                  🚗 {opt.car_model} ({opt.license_plate}) • กำหนดเช่า: {opt.start_date} ถึง {opt.end_date} (เรท ฿{(opt.daily_rate || 2500).toLocaleString()}/วัน)
                                </Typography>
                              </Box>

                              <Box sx={{ textAlign: 'right' }}>
                                <Typography variant="caption" sx={{ color: '#64748b', display: 'block' }}>
                                  เงินมัดจำ: <strong>฿{opt.deposit_amount.toLocaleString()}</strong>
                                </Typography>
                                <Button
                                  variant="contained"
                                  size="small"
                                  disabled={isBlocked}
                                  onClick={() => {
                                    setSelectedItem(opt);
                                    setNewStartDate(opt.start_date);
                                    setNewEndDate(opt.end_date);
                                  }}
                                  startIcon={<CheckIcon />}
                                  sx={{
                                    mt: 0.5,
                                    borderRadius: 1.5,
                                    fontWeight: 700,
                                    textTransform: 'none',
                                    bgcolor: '#2563eb',
                                    '&:hover': { bgcolor: '#1d4ed8' },
                                  }}
                                >
                                  {isBlocked ? 'ไม่สามารถเลือกได้' : 'เลือกรายการนี้'}
                                </Button>
                              </Box>
                            </Box>
                          );
                        })}
                      </Stack>
                    )}
                  </Box>
                )}
              </Box>
            ) : (
              <Box
                sx={{
                  p: 2.5,
                  borderRadius: '16px',
                  bgcolor: '#0f172a',
                  color: '#ffffff',
                  border: '1px solid #1e293b',
                  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.15)',
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5 }}>
                  <Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#ffffff', fontSize: '16px' }}>
                        {newRequestType === 'Change'
                          ? `สัญญาเช่า: #${selectedItem.contract_id}`
                          : `รหัสการจอง: #${selectedItem.booking_id}`}
                      </Typography>
                      {newRequestType === 'Change' && (
                        <Chip
                          label={`จอง: #${selectedItem.booking_id}`}
                          size="small"
                          sx={{
                            bgcolor: '#1e293b',
                            color: '#94a3b8',
                            fontSize: '11px',
                            height: 20,
                            border: '1px solid #334155',
                          }}
                        />
                      )}
                      <Chip
                        label="เลือกแล้ว"
                        size="small"
                        sx={{
                          bgcolor: 'rgba(34, 197, 94, 0.15)',
                          color: '#4ade80',
                          border: '1px solid rgba(74, 222, 128, 0.3)',
                          fontWeight: 700,
                          fontSize: '11px',
                          height: 20,
                        }}
                      />
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.2 }}>
                      <PersonOutlinedIcon sx={{ fontSize: 18, color: '#38bdf8' }} />
                      <Typography variant="body2" sx={{ color: '#e2e8f0', fontWeight: 600 }}>
                        {selectedItem.customer_name}{' '}
                        <Typography component="span" variant="body2" sx={{ color: '#94a3b8' }}>
                          ({selectedItem.phone})
                        </Typography>
                      </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                      <DirectionsCarOutlinedIcon sx={{ fontSize: 18, color: '#38bdf8' }} />
                      <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                        {selectedItem.car_model} ({selectedItem.license_plate}) • กำหนดปัจจุบัน: {selectedItem.start_date} ถึง {selectedItem.end_date} (เรท ฿{(selectedItem.daily_rate || 2500).toLocaleString()}/วัน)
                      </Typography>
                    </Box>
                  </Box>

                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<EditOutlinedIcon sx={{ fontSize: '15px !important' }} />}
                    onClick={() => {
                      setSelectedItem(null);
                      setNewStartDate('');
                      setNewEndDate('');
                    }}
                    sx={{
                      borderRadius: 2,
                      textTransform: 'none',
                      fontWeight: 700,
                      borderColor: '#334155',
                      color: '#cbd5e1',
                      bgcolor: '#1e293b',
                      fontSize: '12px',
                      whiteSpace: 'nowrap',
                      '&:hover': { bgcolor: '#334155', borderColor: '#475569', color: '#ffffff' },
                    }}
                  >
                    เปลี่ยนรายการ
                  </Button>
                </Box>
              </Box>
            )}

            {newRequestType === 'Change' && (
              <>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      type="date"
                      label="วันที่เริ่มต้นสัญญาใหม่"
                      slotProps={{ inputLabel: { shrink: true } }}
                      value={newStartDate}
                      onChange={(e) => setNewStartDate(e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      type="date"
                      label="วันที่สิ้นสุดสัญญาใหม่"
                      slotProps={{ inputLabel: { shrink: true } }}
                      value={newEndDate}
                      onChange={(e) => setNewEndDate(e.target.value)}
                    />
                  </Grid>
                </Grid>

                {selectedItem && newEndDate && (
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 2.5,
                      bgcolor: diffDaysCount > 0 ? '#fffbeb' : diffDaysCount < 0 ? '#eff6ff' : '#f8fafc',
                      border: '1px solid',
                      borderColor: diffDaysCount > 0 ? '#fde68a' : diffDaysCount < 0 ? '#bfdbfe' : '#e2e8f0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: diffDaysCount > 0 ? '#b45309' : '#1e40af' }}>
                        {diffDaysCount > 0
                          ? `⚡ ระยะเวลาเพิ่มขึ้นจากเดิม: +${diffDaysCount} วัน`
                          : diffDaysCount < 0
                            ? `ลดลงจากกำหนดเดิม: ${diffDaysCount} วัน`
                            : `กำหนดวันสิ้นสุดตรงกับกำหนดเดิม`}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#64748b' }}>
                        คำนวณจากเรทราคา ฿{(selectedItem.daily_rate || 2500).toLocaleString()}/วัน
                      </Typography>
                    </Box>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: diffDaysCount > 0 ? '#d97706' : '#0f172a' }}>
                      {diffDaysCount > 0 ? `+ ฿${extraChargeAmount.toLocaleString()}` : `฿0.00`}
                    </Typography>
                  </Box>
                )}
              </>
            )}

            <TextField
              fullWidth
              multiline
              rows={3}
              size="small"
              label="เหตุผลประกอบคำร้อง"
              placeholder="ระบุสาเหตุอย่างละเอียด..."
              value={newReason}
              onChange={(e) => setNewReason(e.target.value)}
            />

            <input
              type="file"
              ref={fileInputRef}
              hidden
              accept="image/*,application/pdf"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setSelectedFile(e.target.files[0]);
                }
              }}
            />
            <Button
              variant="outlined"
              fullWidth
              onClick={() => fileInputRef.current?.click()}
              sx={{
                border: '1.5px dashed #cbd5e1',
                borderRadius: 2.5,
                p: 3,
                textAlign: 'center',
                bgcolor: '#f8fafc',
                textTransform: 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: 0.5,
                borderColor: '#cbd5e1',
                '&:hover': {
                  bgcolor: '#f1f5f9',
                  borderColor: '#94a3b8',
                },
              }}
            >
              <FileUploadOutlinedIcon sx={{ fontSize: 28, color: '#64748b' }} />
              <Typography variant="body2" sx={{ fontWeight: 600, color: '#334155' }}>
                {selectedFile ? `เลือกไฟล์แล้ว: ${selectedFile.name}` : 'คลิกเพื่อแนบเอกสารหลักฐาน (มีหรือไม่มีก็ได้)'}
              </Typography>
              <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                รองรับไฟล์รูปภาพหรือ PDF ขนาดไม่เกิน 10MB
              </Typography>
            </Button>

            <Button
              fullWidth
              variant="contained"
              disabled={isCreatingRequest || !selectedItem}
              onClick={handleCreateRequest}
              sx={{
                py: 1.3,
                borderRadius: 2.5,
                fontWeight: 700,
                bgcolor: '#e11d48',
                '&:hover': { bgcolor: '#be123c' },
              }}
            >
              {isCreatingRequest ? <CircularProgress size={22} color="inherit" /> : 'ส่งคำร้องเข้าสู่ระบบ'}
            </Button>
          </Stack>
        </DialogContent>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          sx={{ borderRadius: 2, fontFamily: 'Kanit, sans-serif' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}