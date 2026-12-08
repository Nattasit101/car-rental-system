import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  Paper,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import GavelIcon from '@mui/icons-material/Gavel';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '../auth/useAuth';

// =====================================================
// Types
// =====================================================

type ReviewData = {
  incident: {
    accident_id: string;
    date_time: string;
    location: string;
    description: string;
    type: string;
  };

  car: {
    car_id: string;
    license_plate: string;
    car_model: {
      brand: string;
      model_name: string;
      category: string;
    };
  };

  rental_contract: {
    rental_contract_id: string;
    rental_start_date: string;
    rental_end_date: string;
    contract_status: string;
  } | null;

  customer: {
    customer_id: string;
    first_name: string;
    last_name: string;
    phone: string;
  } | null;

  insurance_policy: {
    policy_no: string;
    insurance_company: string;
    coverage_type: string;
    start_date: string;
    end_date: string;
    is_covered: boolean;
  } | null;

  is_covered: boolean;

  claim: {
    claim_id: string;
    status: string;
    document_status: string;
    review_result: string;
    remark: string;
  };

  images: {
    ID: number;
    incident_report_id: string;
    image_url: string;
  }[];
};

// =====================================================
// Helpers
// =====================================================

const getClaimStatusChip = (status: string) => {
  switch (status) {
    case 'REVIEWING':
      return { label: 'กำลังตรวจสอบ', bg: '#fff7ed', color: '#ea580c' };
    case 'SUBMITTED':
      return { label: 'ยื่นเคลมแล้ว', bg: '#eff6ff', color: '#2563eb' };
    case 'APPROVED':
      return { label: 'บริษัทประกันอนุมัติ', bg: '#ecfdf5', color: '#16a34a' };
    case 'REJECTED':
      return { label: 'บริษัทประกันปฏิเสธ', bg: '#fff1f2', color: '#e11d48' };
    default:
      return { label: 'ยังไม่ตรวจสอบ', bg: '#f1f5f9', color: '#64748b' };
  }
};

const formatDateOnly = (dateStr: string): string => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('th-TH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatDateTime = (dateStr: string): string => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('th-TH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// =====================================================
// Component
// =====================================================

export default function ClaimReview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isInsuranceOfficer =
    user?.position === 'Insurance Officer' ||
    user?.role === 'Manager' ||
    user?.role === 'Admin';

  const [data, setData] = useState<ReviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [remark, setRemark] = useState('');
  const [documentStatus, setDocumentStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchReview = async () => {
    if (!id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `http://localhost:8080/api/incidents/${id}/review`
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result?.error || 'ไม่สามารถโหลดข้อมูลได้');
      }

      setData(result.data);
      setRemark(result.data.claim?.remark || '');
      setDocumentStatus(result.data.claim?.document_status || '');
    } catch (error) {
      console.error('Fetch claim review error:', error);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReview();
  }, [id]);

  // =====================================================
  // Save handler (ใช้ร่วมกันทุก action)
  // =====================================================
  const handleSave = async (targetStatus: string, reviewResult: string) => {
    if (!data) return;

    // === Frontend Validation ===

    // ต้องเลือก document_status ก่อน (ยกเว้น APPROVED/REJECTED และกรณีกรมธรรม์ไม่คุ้มครอง)
    if (!['APPROVED', 'REJECTED'].includes(targetStatus) && !documentStatus && data.is_covered) {
      setAlertMsg({ type: 'error', text: 'กรุณาเลือกสถานะเอกสารประกอบการเคลมก่อน' });
      return;
    }

    // ถ้า INCOMPLETE ต้องกรอก remark
    if (documentStatus === 'INCOMPLETE' && !remark.trim()) {
      setAlertMsg({ type: 'error', text: 'กรุณาระบุหมายเหตุเมื่อเอกสารไม่ครบถ้วน' });
      return;
    }

    // ถ้า is_covered = false ห้าม SUBMITTED (double-check)
    if (targetStatus === 'SUBMITTED' && !data.is_covered) {
      setAlertMsg({ type: 'error', text: 'ไม่สามารถยื่นเคลมได้ เนื่องจากกรมธรรม์ไม่อยู่ในความคุ้มครอง ณ วันเกิดเหตุ' });
      return;
    }

    // ถ้า claim เป็น SUBMITTED แล้ว ห้ามยื่นซ้ำ
    if (targetStatus === 'SUBMITTED' && data.claim.status === 'SUBMITTED') {
      setAlertMsg({ type: 'error', text: 'ได้ยื่นเคลมกับบริษัทประกันแล้ว ไม่สามารถยื่นซ้ำได้' });
      return;
    }

    try {
      setSaving(true);
      setAlertMsg(null);

      const token = localStorage.getItem('token');
      const response = await fetch(
        'http://localhost:8080/api/claims/review',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            accident_id: data.incident.accident_id,
            policy_no: data.insurance_policy?.policy_no || '',
            status: targetStatus,
            document_status: ['APPROVED', 'REJECTED'].includes(targetStatus)
              ? data.claim.document_status
              : documentStatus,
            review_result: reviewResult,
            remark: remark,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result?.error || 'ไม่สามารถบันทึกการตรวจสอบได้');
      }

      setAlertMsg({ type: 'success', text: 'บันทึกการตรวจสอบสำเร็จ' });
      await fetchReview();
    } catch (error) {
      console.error('Save claim review error:', error);
      setAlertMsg({
        type: 'error',
        text: error instanceof Error ? error.message : 'ไม่สามารถบันทึกการตรวจสอบได้',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: '70vh',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <CircularProgress sx={{ color: '#e11d48' }} />
      </Box>
    );
  }

  if (!data) {
    return (
      <Typography sx={{ p: 4 }}>
        ไม่พบข้อมูลสำหรับตรวจสอบเคลม
      </Typography>
    );
  }

  const currentClaimStatus = getClaimStatusChip(data.claim.status);
  const claimStatus = data.claim.status;
  const isSubmitted = claimStatus === 'SUBMITTED';
  const isFinal = claimStatus === 'APPROVED' || claimStatus === 'REJECTED';

  // เงื่อนไขแสดงปุ่ม
  const canSubmitClaim = isInsuranceOfficer && data.is_covered && documentStatus === 'COMPLETE' && !isSubmitted && !isFinal;
  const canSaveIncomplete = isInsuranceOfficer && data.is_covered && documentStatus === 'INCOMPLETE' && !isSubmitted && !isFinal;
  // ถ้า policy ไม่คุ้มครอง: ไม่ต้องเลือก documentStatus ก็บันทึกได้
  const canSaveNotCovered = isInsuranceOfficer && !data.is_covered && !isSubmitted && !isFinal;

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: '#f8fafc',
        p: 3,
        fontFamily: 'Kanit, Inter, sans-serif',
      }}
    >
      <Typography
        sx={{
          fontSize: 30,
          fontWeight: 900,
          color: '#0f172a',
          mb: 3,
        }}
      >
        ตรวจสอบกรมธรรม์และยื่นเคลม
      </Typography>
    <Button
      variant="outlined"
      startIcon={<ArrowBackIcon />}
      onClick={() => navigate('/accidentlist')}
      sx={{
        mb: 2,
        borderColor: '#cbd5e1',
        color: '#334155',
        bgcolor: '#ffffff',
        borderRadius: 2.5,
        textTransform: 'none',
        fontWeight: 700,
        fontFamily: 'Kanit, sans-serif',
        '&:hover': {
          bgcolor: '#f8fafc',
          borderColor: '#94a3b8',
        },
      }}
    >
      ย้อนกลับไปรายการอุบัติเหตุ
    </Button>
      {alertMsg && (
        <Alert
          severity={alertMsg.type}
          onClose={() => setAlertMsg(null)}
          sx={{ mb: 2, fontFamily: 'Kanit, sans-serif', borderRadius: 2 }}
        >
          {alertMsg.text}
        </Alert>
      )}

      <Grid container spacing={2}>
        {/* ================= ฝั่งซ้าย: ข้อมูลเหตุการณ์และหลักฐาน ================= */}
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper
            sx={{
              p: 3,
              borderRadius: 3,
              border: '1px solid #e2e8f0',
              boxShadow: 'none',
              minHeight: 520,
            }}
          >
            <Typography
              sx={{ fontSize: 20, fontWeight: 800, color: '#0f172a', mb: 2 }}
            >
              ข้อมูลเหตุการณ์และหลักฐาน
            </Typography>

            <Box sx={{ borderTop: '1px solid #e2e8f0', pt: 2 }}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={{ color: 'text.secondary' }}>
                    เลขที่อุบัติเหตุ
                  </Typography>
                  <Typography sx={{ fontWeight: 700 }}>
                    {data.incident.accident_id}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={{ color: 'text.secondary' }}>
                    ชื่อลูกค้า
                  </Typography>
                  <Typography sx={{ fontWeight: 700 }}>
                    {data.customer
                      ? `${data.customer.first_name} ${data.customer.last_name}`
                      : '-'}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={{ color: 'text.secondary' }}>
                    วันที่และเวลาเกิดเหตุ
                  </Typography>
                  <Typography sx={{ fontWeight: 700 }}>
                    {formatDateTime(data.incident.date_time)}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={{ color: 'text.secondary' }}>
                    หมายเลขสัญญา
                  </Typography>
                  <Typography sx={{ fontWeight: 700 }}>
                    {data.rental_contract?.rental_contract_id || '-'}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Typography sx={{ color: 'text.secondary' }}>
                    สถานที่เกิดเหตุ
                  </Typography>
                  <Typography sx={{ fontWeight: 700 }}>
                    {data.incident.location}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography sx={{ color: 'text.secondary' }}>
                    ระดับความเสียหาย
                  </Typography>
                  <Typography sx={{ fontWeight: 700 }}>
                    {data.incident.type === 'minor'
                      ? 'เล็กน้อย'
                      : data.incident.type === 'moderate'
                      ? 'ปานกลาง'
                      : data.incident.type === 'major'
                      ? 'รุนแรง'
                      : data.incident.type || '-'}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Typography sx={{ color: 'text.secondary', mb: 1 }}>
                    รายละเอียดเหตุการณ์
                  </Typography>
                  <Box
                    sx={{
                      p: 2,
                      border: '1px solid #cbd5e1',
                      borderRadius: 2,
                      bgcolor: '#fff',
                    }}
                  >
                    {data.incident.description}
                  </Box>
                </Grid>
              </Grid>
            </Box>

            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mt: 3,
                mb: 2,
              }}
            >
              <Typography sx={{ fontWeight: 800 }}>
                รูปภาพหลักฐาน
              </Typography>
              {data.claim?.status === 'REVIEWING' &&
                data.claim?.review_result === 'DOCUMENT_INCOMPLETE' && (
                  <Button
                    variant="contained"
                    size="small"
                    onClick={() =>
                      navigate('/new-accident', {
                        state: {
                          editAccidentId: data.incident.accident_id,
                          addEvidenceOnly: true,
                        },
                      })
                    }
                    sx={{
                      bgcolor: '#CD0D13',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      '&:hover': { bgcolor: '#A30A0F' },
                    }}
                  >
                    เพิ่มหลักฐานเพิ่มเติม
                  </Button>
                )}
            </Box>

            {data.images.length === 0 ? (
              <Typography sx={{ color: 'text.secondary' }}>
                ไม่มีรูปภาพหลักฐาน
              </Typography>
            ) : (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
                  gap: 2,
                }}
              >
                {data.images.map((image) => (
                  <Box
                    key={image.ID}
                    component="img"
                    src={image.image_url}
                    alt={image.incident_report_id}
                    sx={{
                      width: '100%',
                      height: 220,
                      objectFit: 'cover',
                      borderRadius: 2,
                      border: '1px solid #e2e8f0',
                    }}
                  />
                ))}
              </Box>
            )}
          </Paper>
        </Grid>

        {/* ================= ฝั่งขวา: รถ/กรมธรรม์ + การดำเนินการเคลม ================= */}
        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper
            sx={{
              p: 3,
              borderRadius: 3,
              border: '1px solid #e2e8f0',
              boxShadow: 'none',
            }}
          >
            {/* ---- A. สถานะเคลมปัจจุบัน ---- */}
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mb: 2,
              }}
            >
              <Typography sx={{ fontSize: 20, fontWeight: 800 }}>
                ข้อมูลรถยนต์และกรมธรรม์
              </Typography>
              <Chip
                label={currentClaimStatus.label}
                sx={{
                  bgcolor: currentClaimStatus.bg,
                  color: currentClaimStatus.color,
                  fontWeight: 700,
                }}
              />
            </Box>

            {/* ---- B. ข้อมูลรถและกรมธรรม์ ---- */}
            <Box sx={{ borderTop: '1px solid #e2e8f0', pt: 2 }}>
              <InfoRow
                label="รุ่นรถยนต์"
                value={`${data.car.car_model.brand} ${data.car.car_model.model_name}`}
              />
              <InfoRow label="ทะเบียน" value={data.car.license_plate} />
              <InfoRow
                label="บริษัทประกัน"
                value={data.insurance_policy?.insurance_company || '-'}
              />
              <InfoRow
                label="เลขที่กรมธรรม์"
                value={data.insurance_policy?.policy_no || '-'}
              />
              <InfoRow
                label="ประเภทความคุ้มครอง"
                value={data.insurance_policy?.coverage_type || '-'}
              />
              <InfoRow
                label="ระยะเวลาคุ้มครอง"
                value={
                  data.insurance_policy
                    ? `${formatDateOnly(data.insurance_policy.start_date)} - ${formatDateOnly(data.insurance_policy.end_date)}`
                    : '-'
                }
              />

              {/* ผลตรวจ Coverage */}
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mt: 1,
                  mb: 1.5,
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: data.is_covered ? '#ecfdf5' : '#fff1f2',
                  border: `1px solid ${data.is_covered ? '#bbf7d0' : '#fecdd3'}`,
                }}
              >
                <Typography
                  sx={{
                    color: data.is_covered ? '#15803d' : '#be123c',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                  }}
                >
                  {data.is_covered ? (
                    <>
                      <CheckCircleIcon  fontSize="small" />
                      อยู่ในความคุ้มครอง ณ วันเกิดเหตุ
                    </>
                  ) : (
                    <>
                      <CancelOutlinedIcon fontSize="small" />
                      ไม่อยู่ในความคุ้มครอง / หมดอายุ
                    </>
                  )}
                </Typography>
              </Box>
            </Box>

            <Divider sx={{ my: 2 }} />

            {/* ---- C. ผลการตรวจเอกสาร ---- */}
            {!isFinal && (
              <>
                <Typography sx={{ fontWeight: 800, mb: 1 }}>
                  ผลการตรวจเอกสารประกอบการเคลม
                </Typography>

                {/* ถ้า policy ไม่คุ้มครอง: แสดง info box แทน Radio */}
                {!data.is_covered ? (
                  <Box
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: '#fff1f2',
                      border: '1px solid #fecdd3',
                      mb: 1,
                    }}
                  >
                    <Typography sx={{ color: '#be123c', fontWeight: 600, fontSize: 14 }}>
                      ไม่สามารถยื่นเคลมได้ เนื่องจากกรมธรรม์ไม่อยู่ในความคุ้มครอง ณ วันเกิดเหตุ
                    </Typography>
                  </Box>
                ) : (
                  <>
                    <FormControl component="fieldset" fullWidth>
                      <RadioGroup
                        value={documentStatus}
                        onChange={(e) => setDocumentStatus(e.target.value)}
                      >
                        <FormControlLabel
                          value="COMPLETE"
                          control={
                            <Radio
                              sx={{
                                color: '#16a34a',
                                '&.Mui-checked': { color: '#16a34a' },
                              }}
                            />
                          }
                          label={
                            <Typography sx={{ fontWeight: 600, color: '#15803d' }}>
                              เอกสารครบถ้วน
                            </Typography>
                          }
                          disabled={isSubmitted || isFinal || !isInsuranceOfficer}
                        />
                        <FormControlLabel
                          value="INCOMPLETE"
                          control={
                            <Radio
                              sx={{
                                color: '#dc2626',
                                '&.Mui-checked': { color: '#dc2626' },
                              }}
                            />
                          }
                          label={
                            <Typography sx={{ fontWeight: 600, color: '#b91c1c' }}>
                              เอกสารไม่ครบถ้วน
                            </Typography>
                          }
                          disabled={isSubmitted || isFinal || !isInsuranceOfficer}
                        />
                      </RadioGroup>
                    </FormControl>

                    {!documentStatus && !isSubmitted && (
                      <Typography sx={{ color: '#94a3b8', fontSize: 13, mt: 0.5 }}>
                        * กรุณาเลือกสถานะเอกสารก่อนบันทึก
                      </Typography>
                    )}
                  </>
                )}
              </>
            )}

            {/* แสดงผลเอกสารถ้า claim เป็น SUBMITTED ขึ้นไป */}
            {(isSubmitted || isFinal) && (
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: data.claim.document_status === 'COMPLETE' ? '#ecfdf5' : '#fff7ed',
                  border: `1px solid ${data.claim.document_status === 'COMPLETE' ? '#bbf7d0' : '#fed7aa'}`,
                  mb: 2,
                }}
              >
                <Typography
                  sx={{
                    fontWeight: 700,
                    color: data.claim.document_status === 'COMPLETE' ? '#15803d' : '#ea580c',
                  }}
                >
                  {data.claim.document_status === 'COMPLETE' ? (
                    <>
                      <CheckCircleIcon 
                        fontSize="small"
                        sx={{ verticalAlign: 'middle', mr: 0.5 }}
                      />
                      เอกสารครบถ้วน (บันทึกแล้ว)
                    </>
                  ) : (
                    <>
                      <CancelOutlinedIcon
                        fontSize="small"
                        sx={{ verticalAlign: 'middle', mr: 0.5 }}
                      />
                      เอกสารไม่ครบถ้วน (บันทึกแล้ว)
                    </>
                  )}
                </Typography>
              </Box>
            )}

            <Divider sx={{ my: 2 }} />

            {/* ---- D. หมายเหตุการตรวจสอบ ---- */}
            <Typography sx={{ color: '#64748b', mb: 1, fontWeight: 600 }}>
              หมายเหตุการตรวจสอบ
              {documentStatus === 'INCOMPLETE' && (
                <Typography
                  component="span"
                  sx={{ color: '#e11d48', ml: 0.5, fontSize: 13 }}
                >
                  * (บังคับเมื่อเอกสารไม่ครบ)
                </Typography>
              )}
            </Typography>

            <TextField
              fullWidth
              multiline
              rows={3}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="พิมพ์หมายเหตุหรือเหตุผลประกอบ..."
              disabled={isFinal || !isInsuranceOfficer}
              sx={{ mb: 2 }}
            />

            {/* ---- E. ปุ่ม Action ตาม workflow ---- */}

            {/* กรณี 1: is_covered + COMPLETE -> ยื่นเคลม */}
            {canSubmitClaim && (
              <Button
                fullWidth
                variant="contained"
                onClick={() => handleSave('SUBMITTED', 'ELIGIBLE')}
                disabled={saving}
                startIcon={<GavelIcon />}
                sx={{
                  bgcolor: '#2563eb',
                  fontWeight: 700,
                  mb: 1,
                  '&:hover': { bgcolor: '#1d4ed8' },
                }}
              >
                {saving ? 'กำลังบันทึก...' : 'ยื่นเคลมกับบริษัทประกัน'}
              </Button>
            )}

            {/* กรณี 2: INCOMPLETE -> บันทึกว่าเอกสารไม่ครบ */}
            {canSaveIncomplete && (
              <Button
                fullWidth
                variant="outlined"
                onClick={() => handleSave('REVIEWING', 'DOCUMENT_INCOMPLETE')}
                disabled={saving}
                sx={{
                  borderColor: '#f97316',
                  color: '#ea580c',
                  fontWeight: 700,
                  mb: 1,
                  '&:hover': { bgcolor: '#fff7ed', borderColor: '#ea580c' },
                }}
              >
                {saving ? 'กำลังบันทึก...' : 'บันทึกว่าเอกสารไม่ครบ'}
              </Button>
            )}

            {/* ปุ่มเพิ่มหลักฐานเพิ่มเติม (แสดงเมื่อ status=REVIEWING และ review_result=DOCUMENT_INCOMPLETE) */}
            {data.claim?.status === 'REVIEWING' &&
              data.claim?.review_result === 'DOCUMENT_INCOMPLETE' && (
                <Button
                  fullWidth
                  variant="contained"
                  onClick={() =>
                    navigate('/new-accident', {
                      state: {
                        editAccidentId: data.incident.accident_id,
                        addEvidenceOnly: true,
                      },
                    })
                  }
                  sx={{
                    bgcolor: '#CD0D13',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    mb: 1,
                    '&:hover': { bgcolor: '#A30A0F' },
                  }}
                >
                  เพิ่มหลักฐานเพิ่มเติม
                </Button>
              )}

            {/* กรณี 3: is_covered = false -> บันทึกผลตรวจ */}
            {canSaveNotCovered && (
              <Button
                fullWidth
                variant="outlined"
                onClick={() =>
                  handleSave(
                    'REVIEWING',
                    data.insurance_policy ? 'POLICY_EXPIRED' : 'NOT_COVERED'
                  )
                }
                disabled={saving}
                sx={{
                  borderColor: '#dc2626',
                  color: '#dc2626',
                  fontWeight: 700,
                  mb: 1,
                  '&:hover': { bgcolor: '#fff1f2', borderColor: '#b91c1c' },
                }}
              >
                {saving ? 'กำลังบันทึก...' : 'บันทึกผลว่าไม่สามารถยื่นเคลมได้'}
              </Button>
            )}

            {/* ---- F. Section ผลจากบริษัทประกัน (แสดงเมื่อ SUBMITTED) ---- */}
            {(isSubmitted || isFinal) && (
              <>
                <Divider sx={{ my: 2 }} />

                <Typography
                  sx={{ fontSize: 18, fontWeight: 800, mb: 2, color: '#0f172a' }}
                >
                  ผลจากบริษัทประกัน
                </Typography>

                {/* แสดงสถานะปัจจุบัน */}
                {claimStatus === 'SUBMITTED' && (
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      bgcolor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      mb: 2,
                    }}
                  >
                    <Typography
                      sx={{ color: '#64748b', fontWeight: 600, mb: 0.5 }}
                    >
                      สถานะ: รอผลจากบริษัทประกัน
                    </Typography>
                    <Typography sx={{ color: '#94a3b8', fontSize: 13 }}>
                      กรุณารออนุมัติหรือปฏิเสธจากบริษัทประกัน
                    </Typography>
                  </Box>
                )}

                {claimStatus === 'APPROVED' && (
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      bgcolor: '#ecfdf5',
                      border: '1px solid #bbf7d0',
                      mb: 2,
                    }}
                  >
                    <Typography
                      sx={{
                        color: '#15803d',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.5,
                      }}
                    >
                      <CheckCircleIcon fontSize="small" />
                      บริษัทประกันอนุมัติการเคลมแล้ว
                    </Typography>
                  </Box>
                )}

                {claimStatus === 'REJECTED' && (
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      bgcolor: '#fff1f2',
                      border: '1px solid #fecdd3',
                      mb: 2,
                    }}
                  >
                    <Typography
                      sx={{
                        color: '#be123c',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.5,
                      }}
                    >
                      <CancelOutlinedIcon fontSize="small" />
                      บริษัทประกันปฏิเสธการเคลม
                    </Typography>
                  </Box>
                )}

                {/* ปุ่มบันทึกผลจากบริษัทประกัน (แสดงเฉพาะ SUBMITTED และผู้มีสิทธิ์) */}
                {isInsuranceOfficer && claimStatus === 'SUBMITTED' && (
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      fullWidth
                      variant="contained"
                      onClick={() => handleSave('APPROVED', 'ELIGIBLE')}
                      disabled={saving}
                      startIcon={<CheckCircleIcon />}
                      sx={{
                        bgcolor: '#16a34a',
                        fontWeight: 700,
                        '&:hover': { bgcolor: '#15803d' },
                      }}
                    >
                      {saving ? '...' : 'บริษัทประกันอนุมัติ'}
                    </Button>

                    <Button
                      fullWidth
                      variant="outlined"
                      onClick={() => handleSave('REJECTED', 'ELIGIBLE')}
                      disabled={saving}
                      startIcon={<CancelOutlinedIcon />}
                      sx={{
                        borderColor: '#e11d48',
                        color: '#e11d48',
                        fontWeight: 700,
                        '&:hover': { bgcolor: '#fff1f2' },
                      }}
                    >
                      {saving ? '...' : 'บริษัทประกันปฏิเสธ'}
                    </Button>
                  </Box>
                )}
              </>
            )}

            {/* กรณี claim ยัง PENDING หรือ REVIEWING และยังไม่ได้เลือก documentStatus */}
            {!isSubmitted && !isFinal && !canSubmitClaim && !canSaveIncomplete && !canSaveNotCovered && documentStatus !== '' && (
              <Typography sx={{ color: '#94a3b8', fontSize: 13, mt: 1 }}>
                กรุณาตรวจสอบเงื่อนไขก่อนบันทึก
              </Typography>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

// =====================================================
// InfoRow component
// =====================================================

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 2,
        mb: 1.5,
      }}
    >
      <Typography sx={{ color: 'text.secondary' }}>{label}</Typography>

      <Typography
        sx={{
          fontWeight: 700,
          textAlign: 'right',
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}


