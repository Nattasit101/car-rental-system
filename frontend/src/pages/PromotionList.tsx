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
  Typography,
} from '@mui/material';

import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';

// =====================================================
// Interfaces
// =====================================================

interface CarModel {
  ID: number;
  car_model_id: string;
  model_name: string;
  brand: string;
  capacity: number;
  category: string;
}

interface Promotion {
  ID: number;

  promotion_id: string;
  promotion_code: string;
  promotion_name: string;

  eligibility_type: string;

  rental_discount_rate: number;
  deposit_discount_rate: number;
  penalty_discount_rate: number;

  start_date: string;
  end_date: string;

  apply_to_all_car_models: boolean;

  car_models?: CarModel[];
}

// =====================================================
// Component
// =====================================================

export default function PromotionList() {
  const navigate = useNavigate();

  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);

  const [deleteDialogOpen, setDeleteDialogOpen] =
    useState(false);

  const [selectedPromotion, setSelectedPromotion] =
    useState<Promotion | null>(null);

  const [deleting, setDeleting] = useState(false);

  const [snackbarOpen, setSnackbarOpen] =
    useState(false);

  const [snackbarMessage, setSnackbarMessage] =
    useState('');

  const [snackbarSeverity, setSnackbarSeverity] =
    useState<'success' | 'error'>('success');

  // =====================================================
  // GET Promotions
  // =====================================================

  const fetchPromotions = async () => {
    try {
      setLoading(true);

      const response = await fetch(
        'http://localhost:8080/api/promotions'
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.error ||
            'ไม่สามารถโหลดข้อมูลโปรโมชั่นได้'
        );
      }

      setPromotions(result.promotions || []);
    } catch (error) {
      console.error(
        'Fetch promotions error:',
        error
      );

      setSnackbarSeverity('error');

      setSnackbarMessage(
        'ไม่สามารถโหลดข้อมูลโปรโมชั่นได้'
      );

      setSnackbarOpen(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPromotions();
  }, []);

  // =====================================================
  // DELETE
  // =====================================================

  const handleOpenDelete = (
    promotion: Promotion
  ) => {
    setSelectedPromotion(promotion);
    setDeleteDialogOpen(true);
  };

  const handleCloseDelete = () => {
    if (deleting) return;

    setDeleteDialogOpen(false);
    setSelectedPromotion(null);
  };

  const handleDelete = async () => {
    if (!selectedPromotion) return;

    try {
      setDeleting(true);

      const response = await fetch(
        `http://localhost:8080/api/promotions/${selectedPromotion.promotion_id}`,
        {
          method: 'DELETE',
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.error ||
            'ไม่สามารถลบโปรโมชั่นได้'
        );
      }

      setSnackbarSeverity('success');
      setSnackbarMessage('ลบโปรโมชั่นสำเร็จ');
      setSnackbarOpen(true);

      setDeleteDialogOpen(false);
      setSelectedPromotion(null);

      await fetchPromotions();
    } catch (error) {
      console.error(
        'Delete promotion error:',
        error
      );

      setSnackbarSeverity('error');

      setSnackbarMessage(
        'ไม่สามารถลบโปรโมชั่นได้'
      );

      setSnackbarOpen(true);
    } finally {
      setDeleting(false);
    }
  };

  // =====================================================
  // Format Date
  // =====================================================

  const formatDate = (date: string) => {
    if (!date) return '-';

    return new Date(date).toLocaleDateString(
      'th-TH',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }
    );
  };

  // =====================================================
  // Promotion Status
  // =====================================================

  const getPromotionStatus = (
    promotion: Promotion
  ) => {
    const now = new Date();

    const start = new Date(
      promotion.start_date
    );

    const end = new Date(
      promotion.end_date
    );

    if (now < start) {
      return {
        label: 'กำลังจะเริ่ม',
        bg: '#fff7ed',
        color: '#ea580c',
      };
    }

    if (now > end) {
      return {
        label: 'หมดอายุ',
        bg: '#f1f5f9',
        color: '#64748b',
      };
    }

    return {
      label: 'ใช้งานอยู่',
      bg: '#ecfdf5',
      color: '#16a34a',
    };
  };

  // =====================================================
  // Car Model Text
  // =====================================================

  const getCarModelText = (
    promotion: Promotion
  ) => {
    if (
      promotion.apply_to_all_car_models
    ) {
      return 'รถทุกรุ่น';
    }

    const cars =
      promotion.car_models || [];

    if (cars.length === 0) {
      return 'ยังไม่ได้กำหนดรุ่นรถ';
    }

    const names = cars.map(
      (car) =>
        `${car.brand} ${car.model_name}`
    );

    if (names.length <= 3) {
      return names.join(', ');
    }

    return `${names
      .slice(0, 3)
      .join(', ')} และอีก ${
      names.length - 3
    } รุ่น`;
  };

  // =====================================================
  // Eligibility Text
  // =====================================================

  const getEligibilityText = (
    eligibilityType: string
  ) => {
    switch (eligibilityType) {
      case 'NEW_CUSTOMER':
        return 'ลูกค้าใหม่';

      case 'EXISTING_CUSTOMER':
        return 'ลูกค้าเก่า';

      case 'ALL':
      default:
        return 'ลูกค้าทุกคน';
    }
  };

  // =====================================================
  // Benefits
  // =====================================================

  const getBenefits = (
    promotion: Promotion
  ) => {
    const benefits: {
      label: string;
      value: number;
    }[] = [];

    if (
      Number(
        promotion.rental_discount_rate
      ) > 0
    ) {
      benefits.push({
        label: 'ลดค่าเช่า',
        value: Number(
          promotion.rental_discount_rate
        ),
      });
    }

    if (
      Number(
        promotion.deposit_discount_rate
      ) > 0
    ) {
      benefits.push({
        label: 'ลดค่ามัดจำ',
        value: Number(
          promotion.deposit_discount_rate
        ),
      });
    }

    if (
      Number(
        promotion.penalty_discount_rate
      ) > 0
    ) {
      benefits.push({
        label: 'ลดค่าปรับคืนล่าช้า',
        value: Number(
          promotion.penalty_discount_rate
        ),
      });
    }

    return benefits;
  };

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

        fontFamily:
          'Kanit, Inter, sans-serif',
      }}
    >
      <Box
        sx={{
          maxWidth: 1450,
          mx: 'auto',
        }}
      >
        {/* ================================================= */}
        {/* Create Button */}
        {/* ================================================= */}

        <Box
          sx={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            mb: 3,
          }}
        >
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() =>
              navigate(
                '/promotions/create'
              )
            }
            sx={{
              bgcolor: '#e11d48',
              color: '#ffffff',

              borderRadius: 2.5,

              px: 2.8,
              py: 1.2,

              fontWeight: 700,

              textTransform: 'none',

              fontFamily:
                'Kanit, sans-serif',

              boxShadow:
                '0 8px 20px rgba(225, 29, 72, 0.25)',

              '&:hover': {
                bgcolor: '#be123c',
              },
            }}
          >
            สร้างโปรโมชั่น
          </Button>
        </Box>

        {/* ================================================= */}
        {/* Loading / Empty */}
        {/* ================================================= */}

        {loading ? (
          <Box
            sx={{
              minHeight: 350,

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
        ) : promotions.length === 0 ? (
          <Paper
            sx={{
              p: 6,

              borderRadius: 4,

              border:
                '1px solid #e2e8f0',

              textAlign: 'center',

              boxShadow: 'none',
            }}
          >
            <Typography
              sx={{
                fontSize: 20,

                fontWeight: 700,

                color: '#334155',

                fontFamily:
                  'Kanit, sans-serif',
              }}
            >
              ยังไม่มีโปรโมชั่น
            </Typography>

            <Typography
              sx={{
                mt: 1,

                color: '#94a3b8',

                fontFamily:
                  'Kanit, sans-serif',
              }}
            >
              กดปุ่มสร้างโปรโมชั่นเพื่อเพิ่มโปรโมชั่นใหม่
            </Typography>
          </Paper>
        ) : (
          <Stack spacing={2}>
            {promotions.map(
              (promotion) => {
                const status =
                  getPromotionStatus(
                    promotion
                  );

                const benefits =
                  getBenefits(promotion);

                return (
                  <Paper
                    key={
                      promotion.promotion_id
                    }
                    sx={{
                      position: 'relative',

                      p: {
                        xs: 2.5,
                        md: 3.5,
                      },

                      borderRadius: 4,

                      border:
                        '1px solid #e2e8f0',

                      boxShadow:
                        '0 6px 24px rgba(15, 23, 42, 0.05)',

                      overflow: 'hidden',
                    }}
                  >
                    {/* ========================================= */}
                    {/* Card Header */}
                    {/* ========================================= */}

                    <Box
                      sx={{
                        display: 'flex',

                        justifyContent:
                          'space-between',

                        alignItems:
                          'flex-start',

                        gap: 2,

                        mb: 3,
                      }}
                    >
                      <Box>
                        <Box
                          sx={{
                            display: 'flex',

                            alignItems:
                              'center',

                            flexWrap: 'wrap',

                            gap: 1.2,
                          }}
                        >
                          <Typography
                            sx={{
                              fontSize: {
                                xs: 20,
                                md: 24,
                              },

                              fontWeight: 900,

                              color:
                                '#0f172a',

                              fontFamily:
                                'Inter, Kanit, sans-serif',
                            }}
                          >
                            {
                              promotion.promotion_name
                            }
                          </Typography>

                          <Chip
                            label={
                              status.label
                            }
                            size="small"
                            sx={{
                              bgcolor:
                                status.bg,

                              color:
                                status.color,

                              fontWeight: 700,

                              fontFamily:
                                'Kanit, sans-serif',
                            }}
                          />
                        </Box>

                        <Typography
                          sx={{
                            mt: 0.7,

                            color:
                              '#e11d48',

                            fontWeight: 800,

                            fontSize: 15,

                            fontFamily:
                              'Inter, sans-serif',
                          }}
                        >
                          {
                            promotion.promotion_code
                          }
                        </Typography>
                      </Box>

                      {/* Edit / Delete */}

                      <Box
                        sx={{
                          display: 'flex',
                          gap: 1,
                        }}
                      >
                        <IconButton
                          onClick={() =>
                            navigate(
                              `/promotions/${promotion.promotion_id}/edit`
                            )
                          }
                          sx={{
                            width: 44,
                            height: 44,

                            border:
                              '1px solid #dbe4ee',

                            borderRadius: 2.5,

                            color:
                              '#334155',

                            '&:hover': {
                              bgcolor:
                                '#f8fafc',

                              borderColor:
                                '#94a3b8',
                            },
                          }}
                        >
                          <EditOutlinedIcon />
                        </IconButton>

                        <IconButton
                          onClick={() =>
                            handleOpenDelete(
                              promotion
                            )
                          }
                          sx={{
                            width: 44,
                            height: 44,

                            border:
                              '1px solid #fecdd3',

                            borderRadius: 2.5,

                            color:
                              '#e11d48',

                            '&:hover': {
                              bgcolor:
                                '#fff1f2',
                            },
                          }}
                        >
                          <DeleteOutlinedIcon />
                        </IconButton>
                      </Box>
                    </Box>

                    {/* ========================================= */}
                    {/* Main Content */}
                    {/* ========================================= */}

                    <Box
                      sx={{
                        display: 'grid',

                        gridTemplateColumns:
                          {
                            xs: '1fr',

                            md: 'minmax(340px, 1fr) minmax(340px, 1fr)',
                          },

                        gap: 3,

                        alignItems:
                          'stretch',
                      }}
                    >
                      {/* ===================================== */}
                      {/* Left Detail */}
                      {/* ===================================== */}

                      <Box>
                        {/* =============================== */}
                        {/* Eligibility */}
                        {/* =============================== */}

                        <Box
                          sx={{
                            display: 'flex',

                            alignItems:
                              'center',

                            gap: 2,

                            pb: 2,
                          }}
                        >
                          <Box
                            sx={{
                              width: 48,
                              height: 48,

                              borderRadius:
                                2.5,

                              bgcolor:
                                '#eff6ff',

                              display:
                                'flex',

                              alignItems:
                                'center',

                              justifyContent:
                                'center',

                              flexShrink: 0,
                            }}
                          >
                            <PeopleAltOutlinedIcon
                              sx={{
                                color:
                                  '#2563eb',
                              }}
                            />
                          </Box>

                          <Box>
                            <Typography
                              sx={{
                                color:
                                  '#2563eb',

                                fontSize: 13,

                                fontWeight: 700,

                                fontFamily:
                                  'Kanit, sans-serif',
                              }}
                            >
                              เงื่อนไขการรับสิทธิ์
                            </Typography>

                            <Typography
                              sx={{
                                mt: 0.3,

                                color:
                                  '#1e293b',

                                fontWeight: 700,

                                fontSize: 16,

                                fontFamily:
                                  'Kanit, sans-serif',
                              }}
                            >
                              {getEligibilityText(
                                promotion.eligibility_type
                              )}
                            </Typography>
                          </Box>
                        </Box>

                        <Divider />

                        {/* =============================== */}
                        {/* Cars */}
                        {/* =============================== */}

                        <Box
                          sx={{
                            display: 'flex',

                            alignItems:
                              'center',

                            gap: 2,

                            py: 2,
                          }}
                        >
                          <Box
                            sx={{
                              width: 48,
                              height: 48,

                              borderRadius:
                                2.5,

                              bgcolor:
                                '#ecfdf5',

                              display:
                                'flex',

                              alignItems:
                                'center',

                              justifyContent:
                                'center',

                              flexShrink: 0,
                            }}
                          >
                            <DirectionsCarOutlinedIcon
                              sx={{
                                color:
                                  '#16a34a',
                              }}
                            />
                          </Box>

                          <Box
                            sx={{
                              minWidth: 0,
                            }}
                          >
                            <Typography
                              sx={{
                                color:
                                  '#16a34a',

                                fontSize: 13,

                                fontWeight: 700,

                                fontFamily:
                                  'Kanit, sans-serif',
                              }}
                            >
                              ใช้ได้กับ
                            </Typography>

                            <Typography
                              sx={{
                                mt: 0.3,

                                color:
                                  '#1e293b',

                                fontWeight: 700,

                                fontSize: 16,

                                fontFamily:
                                  'Kanit, sans-serif',
                              }}
                            >
                              {getCarModelText(
                                promotion
                              )}
                            </Typography>
                          </Box>
                        </Box>

                        <Divider />

                        {/* =============================== */}
                        {/* Date */}
                        {/* =============================== */}

                        <Box
                          sx={{
                            display: 'flex',

                            alignItems:
                              'center',

                            gap: 2,

                            pt: 2,
                          }}
                        >
                          <Box
                            sx={{
                              width: 48,
                              height: 48,

                              borderRadius:
                                2.5,

                              bgcolor:
                                '#f1f5f9',

                              display:
                                'flex',

                              alignItems:
                                'center',

                              justifyContent:
                                'center',

                              flexShrink: 0,
                            }}
                          >
                            <CalendarMonthOutlinedIcon
                              sx={{
                                color:
                                  '#475569',
                              }}
                            />
                          </Box>

                          <Box>
                            <Typography
                              sx={{
                                color:
                                  '#64748b',

                                fontSize: 13,

                                fontWeight: 600,

                                fontFamily:
                                  'Kanit, sans-serif',
                              }}
                            >
                              ระยะเวลาโปรโมชั่น
                            </Typography>

                            <Typography
                              sx={{
                                mt: 0.3,

                                color:
                                  '#1e293b',

                                fontWeight: 800,

                                fontSize: 16,

                                fontFamily:
                                  'Kanit, Inter, sans-serif',
                              }}
                            >
                              {formatDate(
                                promotion.start_date
                              )}

                              {' - '}

                              {formatDate(
                                promotion.end_date
                              )}
                            </Typography>
                          </Box>
                        </Box>
                      </Box>

                      {/* ===================================== */}
                      {/* Right: Benefits */}
                      {/* ===================================== */}

                      <Box
                        sx={{
                          pl: {
                            xs: 0,
                            md: 3,
                          },

                          borderLeft: {
                            xs: 'none',
                            md: '1px solid #e2e8f0',
                          },
                        }}
                      >
                        <Box
                          sx={{
                            display: 'flex',

                            alignItems:
                              'center',

                            gap: 1,

                            mb: 2,
                          }}
                        >
                          <LocalOfferOutlinedIcon
                            sx={{
                              color:
                                '#e11d48',
                            }}
                          />

                          <Typography
                            sx={{
                              fontWeight: 800,

                              fontSize: 17,

                              color:
                                '#0f172a',

                              fontFamily:
                                'Kanit, sans-serif',
                            }}
                          >
                            สิทธิประโยชน์
                          </Typography>
                        </Box>

                        {benefits.length ===
                        0 ? (
                          <Typography
                            sx={{
                              color:
                                '#94a3b8',

                              fontFamily:
                                'Kanit, sans-serif',
                            }}
                          >
                            ยังไม่ได้กำหนดส่วนลด
                          </Typography>
                        ) : (
                          <Box
                            sx={{
                              display:
                                'grid',

                              gridTemplateColumns:
                                {
                                  xs: '1fr',

                                  sm: 'repeat(2, 1fr)',

                                  lg: 'repeat(3, 1fr)',
                                },

                              gap: 1.5,
                            }}
                          >
                            {benefits.map(
                              (
                                benefit
                              ) => (
                                <Box
                                  key={
                                    benefit.label
                                  }
                                  sx={{
                                    minHeight:
                                      100,

                                    border:
                                      '1px solid #fecdd3',

                                    borderRadius:
                                      3,

                                    bgcolor:
                                      '#fff1f2',

                                    display:
                                      'flex',

                                    flexDirection:
                                      'column',

                                    alignItems:
                                      'center',

                                    justifyContent:
                                      'center',

                                    textAlign:
                                      'center',

                                    px: 2,
                                  }}
                                >
                                  <Typography
                                    sx={{
                                      color:
                                        '#e11d48',

                                      fontSize:
                                        28,

                                      fontWeight:
                                        900,

                                      lineHeight:
                                        1,

                                      fontFamily:
                                        'Inter, sans-serif',
                                    }}
                                  >
                                    {
                                      benefit.value
                                    }
                                    %
                                  </Typography>

                                  <Typography
                                    sx={{
                                      mt: 1,

                                      color:
                                        '#9f1239',

                                      fontWeight:
                                        700,

                                      fontSize:
                                        13,

                                      fontFamily:
                                        'Kanit, sans-serif',
                                    }}
                                  >
                                    {
                                      benefit.label
                                    }
                                  </Typography>
                                </Box>
                              )
                            )}
                          </Box>
                        )}
                      </Box>
                    </Box>
                  </Paper>
                );
              }
            )}
          </Stack>
        )}
      </Box>

      {/* ================================================= */}
      {/* Delete Dialog */}
      {/* ================================================= */}

      <Dialog
        open={deleteDialogOpen}
        onClose={handleCloseDelete}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle
          sx={{
            fontWeight: 800,

            color: '#0f172a',

            fontFamily:
              'Kanit, sans-serif',
          }}
        >
          ยืนยันการลบโปรโมชั่น
        </DialogTitle>

        <DialogContent>
          <Typography
            sx={{
              color: '#475569',

              fontFamily:
                'Kanit, sans-serif',
            }}
          >
            คุณต้องการลบโปรโมชั่น{' '}

            <Box
              component="span"
              sx={{
                fontWeight: 800,
                color: '#0f172a',
              }}
            >
              {
                selectedPromotion?.promotion_name
              }
            </Box>{' '}

            ใช่หรือไม่?
          </Typography>

          {selectedPromotion && (
            <Typography
              sx={{
                mt: 1,

                color: '#94a3b8',

                fontSize: 13,

                fontFamily:
                  'Inter, sans-serif',
              }}
            >
              {
                selectedPromotion.promotion_code
              }
            </Typography>
          )}
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            pb: 2.5,
          }}
        >
          <Button
            onClick={handleCloseDelete}
            disabled={deleting}
            sx={{
              color: '#475569',

              textTransform: 'none',

              fontFamily:
                'Kanit, sans-serif',
            }}
          >
            ยกเลิก
          </Button>

          <Button
            variant="contained"
            disabled={deleting}
            onClick={handleDelete}
            sx={{
              bgcolor: '#e11d48',

              fontWeight: 700,

              textTransform: 'none',

              fontFamily:
                'Kanit, sans-serif',

              '&:hover': {
                bgcolor: '#be123c',
              },
            }}
          >
            {deleting ? (
              <CircularProgress
                size={20}
                color="inherit"
              />
            ) : (
              'ลบโปรโมชั่น'
            )}
          </Button>
        </DialogActions>
      </Dialog>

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

            fontFamily:
              'Kanit, sans-serif',
          }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
}