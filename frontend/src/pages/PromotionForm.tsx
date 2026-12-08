import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Divider,
  FormControlLabel,
  FormGroup,
  Paper,
  Radio,
  RadioGroup,
  Snackbar,
  TextField,
  Typography,
} from '@mui/material';

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';

// =====================================================
// Interfaces
// =====================================================

interface CarModel {
  ID: number;
  car_model_id: string;
  model_name: string;
  brand: string;
  category: string;
  capacity: number;
}

interface PromotionFormData {
  promotion_code: string;
  promotion_name: string;

  eligibility_type: string;

  rental_discount_rate: string;
  deposit_discount_rate: string;
  penalty_discount_rate: string;

  start_date: string;
  end_date: string;

  apply_to_all_car_models: boolean;
  car_model_ids: string[];
}

interface BenefitSelection {
  rental: boolean;
  deposit: boolean;
  penalty: boolean;
}

// =====================================================
// Component
// =====================================================

export default function PromotionForm() {
  const navigate = useNavigate();
  const { id } = useParams();

  const isEditMode = Boolean(id);

  const [carModels, setCarModels] = useState<CarModel[]>([]);

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEditMode);

  const [formData, setFormData] = useState<PromotionFormData>({
    promotion_code: '',
    promotion_name: '',

    eligibility_type: 'ALL',

    rental_discount_rate: '',
    deposit_discount_rate: '',
    penalty_discount_rate: '',

    start_date: '',
    end_date: '',

    apply_to_all_car_models: true,
    car_model_ids: [],
  });

  const [benefitSelection, setBenefitSelection] =
    useState<BenefitSelection>({
      rental: false,
      deposit: false,
      penalty: false,
    });

  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  const [snackbarSeverity, setSnackbarSeverity] = useState<
    'success' | 'error'
  >('success');

  // =====================================================
  // โหลด Car Models
  // GET /api/v1/car-models
  // =====================================================

  const fetchCarModels = async () => {
    try {
      const response = await fetch(
        'http://localhost:8080/api/v1/car-models'
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error('ไม่สามารถโหลดรุ่นรถได้');
      }

      const data =
        result?.data ||
        result?.car_models ||
        result ||
        [];

      if (Array.isArray(data)) {
        setCarModels(data);
      } else {
        setCarModels([]);
      }
    } catch (error) {
      console.error('Fetch car models error:', error);

      setSnackbarSeverity('error');
      setSnackbarMessage('ไม่สามารถโหลดข้อมูลรุ่นรถได้');
      setSnackbarOpen(true);
    }
  };

  // =====================================================
  // โหลด Promotion สำหรับ Edit
  // GET /api/promotions/:id
  // =====================================================

  const fetchPromotion = async () => {
    if (!id) return;

    try {
      setLoadingData(true);

      const response = await fetch(
        `http://localhost:8080/api/promotions/${id}`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.error || 'ไม่สามารถโหลดโปรโมชั่นได้'
        );
      }

      const promotion = result.promotion;

      const rentalRate =
        Number(promotion?.rental_discount_rate) || 0;

      const depositRate =
        Number(promotion?.deposit_discount_rate) || 0;

      const penaltyRate =
        Number(promotion?.penalty_discount_rate) || 0;

      setFormData({
        promotion_code:
          promotion?.promotion_code || '',

        promotion_name:
          promotion?.promotion_name || '',

        eligibility_type:
          promotion?.eligibility_type || 'ALL',

        rental_discount_rate:
          rentalRate > 0 ? rentalRate.toString() : '',

        deposit_discount_rate:
          depositRate > 0 ? depositRate.toString() : '',

        penalty_discount_rate:
          penaltyRate > 0 ? penaltyRate.toString() : '',

        start_date:
          promotion?.start_date?.slice(0, 10) || '',

        end_date:
          promotion?.end_date?.slice(0, 10) || '',

        apply_to_all_car_models:
          promotion?.apply_to_all_car_models ?? true,

        car_model_ids:
          promotion?.car_models?.map(
            (car: CarModel) => car.car_model_id
          ) || [],
      });

      setBenefitSelection({
        rental: rentalRate > 0,
        deposit: depositRate > 0,
        penalty: penaltyRate > 0,
      });
    } catch (error) {
      console.error('Fetch promotion error:', error);

      setSnackbarSeverity('error');
      setSnackbarMessage('ไม่สามารถโหลดข้อมูลโปรโมชั่นได้');
      setSnackbarOpen(true);
    } finally {
      setLoadingData(false);
    }
  };

  // =====================================================
  // Initial Load
  // =====================================================

  useEffect(() => {
    fetchCarModels();

    if (isEditMode) {
      fetchPromotion();
    }
  }, [id]);

  // =====================================================
  // Input Change
  // =====================================================

  const handleChange = (
    field: keyof PromotionFormData,
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // =====================================================
  // เลือก Car Model Type
  // =====================================================

  const handleApplyTypeChange = (value: string) => {
    const applyAll = value === 'all';

    setFormData((prev) => ({
      ...prev,

      apply_to_all_car_models: applyAll,

      car_model_ids: applyAll
        ? []
        : prev.car_model_ids,
    }));
  };

  // =====================================================
  // เลือก / ยกเลิก Car Model
  // =====================================================

  const handleCarModelToggle = (carModelID: string) => {
    setFormData((prev) => {
      const alreadySelected =
        prev.car_model_ids.includes(carModelID);

      return {
        ...prev,

        car_model_ids: alreadySelected
          ? prev.car_model_ids.filter(
              (item) => item !== carModelID
            )
          : [...prev.car_model_ids, carModelID],
      };
    });
  };

  // =====================================================
  // เลือกสิทธิประโยชน์
  // =====================================================

  const handleBenefitToggle = (
    benefit: keyof BenefitSelection
  ) => {
    setBenefitSelection((prev) => {
      const checked = !prev[benefit];

      // ถ้ายกเลิก checkbox
      // ให้ล้างค่าของส่วนลดนั้นด้วย
      if (!checked) {
        if (benefit === 'rental') {
          setFormData((form) => ({
            ...form,
            rental_discount_rate: '',
          }));
        }

        if (benefit === 'deposit') {
          setFormData((form) => ({
            ...form,
            deposit_discount_rate: '',
          }));
        }

        if (benefit === 'penalty') {
          setFormData((form) => ({
            ...form,
            penalty_discount_rate: '',
          }));
        }
      }

      return {
        ...prev,
        [benefit]: checked,
      };
    });
  };

  // =====================================================
  // Validation
  // =====================================================

  const validateDiscount = (
    value: string,
    label: string
  ) => {
    if (value === '') {
      return `กรุณากรอก${label}`;
    }

    const numberValue = Number(value);

    if (
      Number.isNaN(numberValue) ||
      numberValue <= 0 ||
      numberValue > 100
    ) {
      return `${label}ต้องมากกว่า 0 และไม่เกิน 100 เปอร์เซ็นต์`;
    }

    return '';
  };

  const validateForm = () => {
    if (!formData.promotion_code.trim()) {
      return 'กรุณากรอก Promotion Code';
    }

    if (!formData.promotion_name.trim()) {
      return 'กรุณากรอกชื่อโปรโมชั่น';
    }

    // -------------------------
    // Car Model
    // -------------------------

    if (
      !formData.apply_to_all_car_models &&
      formData.car_model_ids.length === 0
    ) {
      return 'กรุณาเลือกรุ่นรถอย่างน้อย 1 รุ่น';
    }

    // -------------------------
    // Eligibility
    // -------------------------

    if (
      ![
        'ALL',
        'NEW_CUSTOMER',
        'EXISTING_CUSTOMER',
      ].includes(formData.eligibility_type)
    ) {
      return 'กรุณาเลือกเงื่อนไขการรับสิทธิ์';
    }

    // -------------------------
    // Benefit
    // -------------------------

    if (
      !benefitSelection.rental &&
      !benefitSelection.deposit &&
      !benefitSelection.penalty
    ) {
      return 'กรุณาเลือกสิทธิประโยชน์อย่างน้อย 1 รายการ';
    }

    if (benefitSelection.rental) {
      const error = validateDiscount(
        formData.rental_discount_rate,
        'ส่วนลดค่าเช่า'
      );

      if (error) return error;
    }

    if (benefitSelection.deposit) {
      const error = validateDiscount(
        formData.deposit_discount_rate,
        'ส่วนลดค่ามัดจำ'
      );

      if (error) return error;
    }

    if (benefitSelection.penalty) {
      const error = validateDiscount(
        formData.penalty_discount_rate,
        'ส่วนลดค่าปรับคืนรถล่าช้า'
      );

      if (error) return error;
    }

    // -------------------------
    // Date
    // -------------------------

    if (!formData.start_date) {
      return 'กรุณาเลือกวันที่เริ่มต้น';
    }

    if (!formData.end_date) {
      return 'กรุณาเลือกวันที่สิ้นสุด';
    }

    if (
      new Date(formData.end_date) <
      new Date(formData.start_date)
    ) {
      return 'วันที่สิ้นสุดต้องไม่น้อยกว่าวันที่เริ่มต้น';
    }

    return '';
  };

  // =====================================================
  // Submit
  // =====================================================

  const handleSubmit = async () => {
    const validationError = validateForm();

    if (validationError) {
      setSnackbarSeverity('error');
      setSnackbarMessage(validationError);
      setSnackbarOpen(true);
      return;
    }

    const payload = {
      promotion_code:
        formData.promotion_code.trim(),

      promotion_name:
        formData.promotion_name.trim(),

      eligibility_type:
        formData.eligibility_type,

      rental_discount_rate:
        benefitSelection.rental
          ? Number(formData.rental_discount_rate)
          : 0,

      deposit_discount_rate:
        benefitSelection.deposit
          ? Number(formData.deposit_discount_rate)
          : 0,

      penalty_discount_rate:
        benefitSelection.penalty
          ? Number(formData.penalty_discount_rate)
          : 0,

      start_date:
        formData.start_date,

      end_date:
        formData.end_date,

      apply_to_all_car_models:
        formData.apply_to_all_car_models,

      car_model_ids:
        formData.apply_to_all_car_models
          ? []
          : formData.car_model_ids,
    };

    try {
      setLoading(true);

      const url = isEditMode
        ? `http://localhost:8080/api/promotions/${id}`
        : 'http://localhost:8080/api/promotions';

      const response = await fetch(url, {
        method: isEditMode ? 'PUT' : 'POST',

        headers: {
          'Content-Type': 'application/json',
        },

        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.error ||
            'ไม่สามารถบันทึกโปรโมชั่นได้'
        );
      }

      setSnackbarSeverity('success');

      setSnackbarMessage(
        isEditMode
          ? 'แก้ไขโปรโมชั่นสำเร็จ'
          : 'สร้างโปรโมชั่นสำเร็จ'
      );

      setSnackbarOpen(true);

      setTimeout(() => {
        navigate('/promotions');
      }, 700);
    } catch (error) {
      console.error('Save promotion error:', error);

      setSnackbarSeverity('error');

      setSnackbarMessage(
        error instanceof Error
          ? error.message
          : 'ไม่สามารถบันทึกโปรโมชั่นได้'
      );

      setSnackbarOpen(true);
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // Loading
  // =====================================================

  if (loadingData) {
    return (
      <Box
        sx={{
          minHeight: '70vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CircularProgress
          sx={{
            color: '#e11d48',
          }}
        />
      </Box>
    );
  }

  // =====================================================
  // UI
  // =====================================================

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: '#f8fafc',

        px: {
          xs: 2,
          md: 4,
        },

        py: 4,

        fontFamily: 'Kanit, Inter, sans-serif',
      }}
    >
      <Box
        sx={{
          maxWidth: 1100,
          mx: 'auto',
        }}
      >
        {/* ================================================= */}
        {/* Back */}
        {/* ================================================= */}

        <Box
          sx={{
            display: 'flex',
            mb: 3,
          }}
        >
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate('/promotions')}
            sx={{
              borderColor: '#cbd5e1',
              color: '#334155',
              bgcolor: '#ffffff',

              borderRadius: 2.5,

              textTransform: 'none',
              fontWeight: 700,
              fontFamily: 'Kanit, sans-serif',

              '&:hover': {
                bgcolor: '#f1f5f9',
                borderColor: '#94a3b8',
              },
            }}
          >
            ย้อนกลับ
          </Button>
        </Box>

        {/* ================================================= */}
        {/* Main Form */}
        {/* ================================================= */}

        <Paper
          sx={{
            p: {
              xs: 2.5,
              md: 4,
            },

            borderRadius: 4,

            border: '1px solid #e2e8f0',

            boxShadow:
              '0 6px 24px rgba(15, 23, 42, 0.05)',
          }}
        >
          {/* ================================================= */}
          {/* 1. ข้อมูลโปรโมชั่น */}
          {/* ================================================= */}

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              mb: 2.5,
            }}
          >
            <LocalOfferOutlinedIcon
              sx={{
                color: '#e11d48',
              }}
            />

            <Typography
              sx={{
                fontSize: 19,
                fontWeight: 800,
                color: '#0f172a',
                fontFamily: 'Kanit, sans-serif',
              }}
            >
              ข้อมูลโปรโมชั่น
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'grid',

              gridTemplateColumns: {
                xs: '1fr',
                md: '1fr 1fr',
              },

              gap: 2,
            }}
          >
            <TextField
              fullWidth
              size="small"

              label="Promotion Code"
              placeholder="เช่น NEWUSER20"

              value={formData.promotion_code}

              onChange={(event) =>
                handleChange(
                  'promotion_code',
                  event.target.value.toUpperCase()
                )
              }

              helperText="รหัสโปรโมชั่นต้องไม่ซ้ำกับรายการอื่น"
            />

            <TextField
              fullWidth
              size="small"

              label="ชื่อโปรโมชั่น"
              placeholder="เช่น New Customer Special"

              value={formData.promotion_name}

              onChange={(event) =>
                handleChange(
                  'promotion_name',
                  event.target.value
                )
              }
            />
          </Box>

          <Divider sx={{ my: 4 }} />

          {/* ================================================= */}
          {/* 2. รถที่เข้าร่วมโปรโมชั่น */}
          {/* ================================================= */}

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              mb: 2,
            }}
          >
            <DirectionsCarOutlinedIcon
              sx={{
                color: '#16a34a',
              }}
            />

            <Typography
              sx={{
                fontSize: 19,
                fontWeight: 800,
                color: '#0f172a',
                fontFamily: 'Kanit, sans-serif',
              }}
            >
              รถที่สามารถใช้โปรโมชั่น
            </Typography>
          </Box>

          <RadioGroup
            value={
              formData.apply_to_all_car_models
                ? 'all'
                : 'selected'
            }

            onChange={(event) =>
              handleApplyTypeChange(
                event.target.value
              )
            }
          >
            <FormControlLabel
              value="all"

              control={
                <Radio
                  sx={{
                    color: '#94a3b8',

                    '&.Mui-checked': {
                      color: '#e11d48',
                    },
                  }}
                />
              }

              label={
                <Box>
                  <Typography
                    sx={{
                      fontWeight: 700,
                      fontFamily: 'Kanit, sans-serif',
                    }}
                  >
                    รถทุกรุ่น
                  </Typography>

                  <Typography
                    sx={{
                      color: '#64748b',
                      fontSize: 13,
                      fontFamily: 'Kanit, sans-serif',
                    }}
                  >
                    โปรโมชั่นนี้สามารถใช้กับรถทุกรุ่น
                  </Typography>
                </Box>
              }
            />

            <FormControlLabel
              value="selected"

              control={
                <Radio
                  sx={{
                    color: '#94a3b8',

                    '&.Mui-checked': {
                      color: '#e11d48',
                    },
                  }}
                />
              }

              label={
                <Box>
                  <Typography
                    sx={{
                      fontWeight: 700,
                      fontFamily: 'Kanit, sans-serif',
                    }}
                  >
                    เลือกเฉพาะบางรุ่น
                  </Typography>

                  <Typography
                    sx={{
                      color: '#64748b',
                      fontSize: 13,
                      fontFamily: 'Kanit, sans-serif',
                    }}
                  >
                    กำหนด Car Model ที่เข้าร่วมโปรโมชั่น
                  </Typography>
                </Box>
              }
            />
          </RadioGroup>

          {!formData.apply_to_all_car_models && (
            <Paper
              variant="outlined"

              sx={{
                mt: 2.5,
                p: 2.5,

                bgcolor: '#f8fafc',

                borderRadius: 3,
                borderColor: '#e2e8f0',
              }}
            >
              <Typography
                sx={{
                  fontWeight: 700,
                  color: '#334155',
                  mb: 1.5,
                  fontFamily: 'Kanit, sans-serif',
                }}
              >
                เลือกรุ่นรถ
              </Typography>

              {carModels.length === 0 ? (
                <Typography
                  sx={{
                    color: '#94a3b8',
                    fontFamily: 'Kanit, sans-serif',
                  }}
                >
                  ไม่พบข้อมูลรุ่นรถ
                </Typography>
              ) : (
                <FormGroup>
                  <Box
                    sx={{
                      display: 'grid',

                      gridTemplateColumns: {
                        xs: '1fr',
                        sm: '1fr 1fr',
                        md: '1fr 1fr 1fr',
                      },

                      gap: 1,
                    }}
                  >
                    {carModels.map((car) => (
                      <FormControlLabel
                        key={car.car_model_id}

                        control={
                          <Checkbox
                            checked={formData.car_model_ids.includes(
                              car.car_model_id
                            )}

                            onChange={() =>
                              handleCarModelToggle(
                                car.car_model_id
                              )
                            }

                            sx={{
                              color: '#94a3b8',

                              '&.Mui-checked': {
                                color: '#e11d48',
                              },
                            }}
                          />
                        }

                        label={
                          <Box>
                            <Typography
                              sx={{
                                fontWeight: 700,
                                color: '#1e293b',
                                fontSize: 14,
                                fontFamily: 'Kanit, sans-serif',
                              }}
                            >
                              {car.brand} {car.model_name}
                            </Typography>

                            <Typography
                              sx={{
                                color: '#64748b',
                                fontSize: 12,
                                fontFamily: 'Kanit, sans-serif',
                              }}
                            >
                              {car.car_model_id}
                              {' • '}
                              {car.category}
                            </Typography>
                          </Box>
                        }
                      />
                    ))}
                  </Box>
                </FormGroup>
              )}
            </Paper>
          )}

          <Divider sx={{ my: 4 }} />

          {/* ================================================= */}
          {/* 3. เงื่อนไขการรับสิทธิ์ */}
          {/* ================================================= */}

          <Typography
            sx={{
              fontSize: 19,
              fontWeight: 800,
              color: '#0f172a',
              mb: 2,
              fontFamily: 'Kanit, sans-serif',
            }}
          >
            เงื่อนไขการรับสิทธิ์
          </Typography>

          <RadioGroup
            value={formData.eligibility_type}

            onChange={(event) =>
              handleChange(
                'eligibility_type',
                event.target.value
              )
            }
          >
            <FormControlLabel
              value="ALL"
              control={
                <Radio
                  sx={{
                    '&.Mui-checked': {
                      color: '#e11d48',
                    },
                  }}
                />
              }
              label="ลูกค้าทุกคน"
            />

            <FormControlLabel
              value="NEW_CUSTOMER"
              control={
                <Radio
                  sx={{
                    '&.Mui-checked': {
                      color: '#e11d48',
                    },
                  }}
                />
              }
              label="ลูกค้าใหม่"
            />

            <FormControlLabel
              value="EXISTING_CUSTOMER"
              control={
                <Radio
                  sx={{
                    '&.Mui-checked': {
                      color: '#e11d48',
                    },
                  }}
                />
              }
              label="ลูกค้าเก่า"
            />
          </RadioGroup>

          <Divider sx={{ my: 4 }} />

          {/* ================================================= */}
          {/* 4. สิทธิประโยชน์ */}
          {/* ================================================= */}

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              mb: 2,
            }}
          >
            <LocalOfferOutlinedIcon
              sx={{
                color: '#e11d48',
              }}
            />

            <Typography
              sx={{
                fontSize: 19,
                fontWeight: 800,
                color: '#0f172a',
                fontFamily: 'Kanit, sans-serif',
              }}
            >
              สิทธิประโยชน์
            </Typography>
          </Box>

          <Typography
            sx={{
              color: '#64748b',
              fontSize: 13,
              mb: 2,
              fontFamily: 'Kanit, sans-serif',
            }}
          >
            สามารถเลือกส่วนลดได้มากกว่า 1 รายการ
          </Typography>

          <Box
            sx={{
              display: 'grid',

              gridTemplateColumns: {
                xs: '1fr',
                md: '1fr 1fr 1fr',
              },

              gap: 2,
            }}
          >
            {/* ลดค่าเช่า */}

            <Paper
              variant="outlined"
              sx={{
                p: 2,
                borderRadius: 3,
                borderColor: benefitSelection.rental
                  ? '#fda4af'
                  : '#e2e8f0',
                bgcolor: benefitSelection.rental
                  ? '#fff1f2'
                  : '#ffffff',
              }}
            >
              <FormControlLabel
                control={
                  <Checkbox
                    checked={benefitSelection.rental}
                    onChange={() =>
                      handleBenefitToggle('rental')
                    }
                    sx={{
                      '&.Mui-checked': {
                        color: '#e11d48',
                      },
                    }}
                  />
                }
                label={
                  <Typography
                    sx={{
                      fontWeight: 700,
                      fontFamily: 'Kanit, sans-serif',
                    }}
                  >
                    ลดค่าเช่า
                  </Typography>
                }
              />

              {benefitSelection.rental && (
                <TextField
                  fullWidth
                  size="small"

                  sx={{ mt: 1 }}

                  label="ส่วนลดค่าเช่า (%)"
                  type="number"

                  value={formData.rental_discount_rate}

                  onChange={(event) =>
                    handleChange(
                      'rental_discount_rate',
                      event.target.value
                    )
                  }

                  slotProps={{
                    htmlInput: {
                      min: 1,
                      max: 100,
                    },
                  }}
                />
              )}
            </Paper>

            {/* ลดค่ามัดจำ */}

            <Paper
              variant="outlined"
              sx={{
                p: 2,
                borderRadius: 3,
                borderColor: benefitSelection.deposit
                  ? '#fda4af'
                  : '#e2e8f0',
                bgcolor: benefitSelection.deposit
                  ? '#fff1f2'
                  : '#ffffff',
              }}
            >
              <FormControlLabel
                control={
                  <Checkbox
                    checked={benefitSelection.deposit}
                    onChange={() =>
                      handleBenefitToggle('deposit')
                    }
                    sx={{
                      '&.Mui-checked': {
                        color: '#e11d48',
                      },
                    }}
                  />
                }
                label={
                  <Typography
                    sx={{
                      fontWeight: 700,
                      fontFamily: 'Kanit, sans-serif',
                    }}
                  >
                    ลดค่ามัดจำ
                  </Typography>
                }
              />

              {benefitSelection.deposit && (
                <TextField
                  fullWidth
                  size="small"

                  sx={{ mt: 1 }}

                  label="ส่วนลดค่ามัดจำ (%)"
                  type="number"

                  value={formData.deposit_discount_rate}

                  onChange={(event) =>
                    handleChange(
                      'deposit_discount_rate',
                      event.target.value
                    )
                  }

                  slotProps={{
                    htmlInput: {
                      min: 1,
                      max: 100,
                    },
                  }}
                />
              )}
            </Paper>

            {/* ลดค่าปรับ */}

            <Paper
              variant="outlined"
              sx={{
                p: 2,
                borderRadius: 3,
                borderColor: benefitSelection.penalty
                  ? '#fda4af'
                  : '#e2e8f0',
                bgcolor: benefitSelection.penalty
                  ? '#fff1f2'
                  : '#ffffff',
              }}
            >
              <FormControlLabel
                control={
                  <Checkbox
                    checked={benefitSelection.penalty}
                    onChange={() =>
                      handleBenefitToggle('penalty')
                    }
                    sx={{
                      '&.Mui-checked': {
                        color: '#e11d48',
                      },
                    }}
                  />
                }
                label={
                  <Typography
                    sx={{
                      fontWeight: 700,
                      fontFamily: 'Kanit, sans-serif',
                    }}
                  >
                    ลดค่าปรับคืนล่าช้า
                  </Typography>
                }
              />

              {benefitSelection.penalty && (
                <TextField
                  fullWidth
                  size="small"

                  sx={{ mt: 1 }}

                  label="ส่วนลดค่าปรับ (%)"
                  type="number"

                  value={formData.penalty_discount_rate}

                  onChange={(event) =>
                    handleChange(
                      'penalty_discount_rate',
                      event.target.value
                    )
                  }

                  slotProps={{
                    htmlInput: {
                      min: 1,
                      max: 100,
                    },
                  }}
                />
              )}
            </Paper>
          </Box>

          <Divider sx={{ my: 4 }} />

          {/* ================================================= */}
          {/* 5. ระยะเวลาโปรโมชั่น */}
          {/* ================================================= */}

          <Typography
            sx={{
              fontSize: 19,
              fontWeight: 800,
              color: '#0f172a',
              mb: 2,
              fontFamily: 'Kanit, sans-serif',
            }}
          >
            ระยะเวลาโปรโมชั่น
          </Typography>

          <Box
            sx={{
              display: 'grid',

              gridTemplateColumns: {
                xs: '1fr',
                md: '1fr 1fr',
              },

              gap: 2,
            }}
          >
            <TextField
              fullWidth
              size="small"

              label="วันที่เริ่มต้น"
              type="date"

              value={formData.start_date}

              onChange={(event) =>
                handleChange(
                  'start_date',
                  event.target.value
                )
              }

              slotProps={{
                inputLabel: {
                  shrink: true,
                },
              }}
            />

            <TextField
              fullWidth
              size="small"

              label="วันที่สิ้นสุด"
              type="date"

              value={formData.end_date}

              onChange={(event) =>
                handleChange(
                  'end_date',
                  event.target.value
                )
              }

              slotProps={{
                inputLabel: {
                  shrink: true,
                },
              }}
            />
          </Box>

          {/* ================================================= */}
          {/* Actions */}
          {/* ================================================= */}

          <Box
            sx={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 1.5,
              mt: 4,
            }}
          >
            <Button
              variant="outlined"

              disabled={loading}

              onClick={() =>
                navigate('/promotions')
              }

              sx={{
                px: 3,
                py: 1.1,

                borderRadius: 2.5,

                borderColor: '#cbd5e1',
                color: '#475569',

                textTransform: 'none',
                fontWeight: 700,
                fontFamily: 'Kanit, sans-serif',

                '&:hover': {
                  bgcolor: '#f8fafc',
                  borderColor: '#94a3b8',
                },
              }}
            >
              ยกเลิก
            </Button>

            <Button
              variant="contained"

              startIcon={
                loading
                  ? undefined
                  : <SaveOutlinedIcon />
              }

              disabled={loading}

              onClick={handleSubmit}

              sx={{
                minWidth: 160,

                px: 3,
                py: 1.1,

                borderRadius: 2.5,

                bgcolor: '#e11d48',

                textTransform: 'none',

                fontWeight: 700,
                fontFamily: 'Kanit, sans-serif',

                boxShadow:
                  '0 6px 18px rgba(225,29,72,0.22)',

                '&:hover': {
                  bgcolor: '#be123c',
                },
              }}
            >
              {loading ? (
                <CircularProgress
                  size={22}
                  color="inherit"
                />
              ) : isEditMode ? (
                'บันทึกการแก้ไข'
              ) : (
                'สร้างโปรโมชั่น'
              )}
            </Button>
          </Box>
        </Paper>
      </Box>

      {/* ================================================= */}
      {/* Snackbar */}
      {/* ================================================= */}

      <Snackbar
        open={snackbarOpen}

        autoHideDuration={3000}

        onClose={() =>
          setSnackbarOpen(false)
        }

        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'center',
        }}
      >
        <Alert
          severity={snackbarSeverity}

          variant="filled"

          onClose={() =>
            setSnackbarOpen(false)
          }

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