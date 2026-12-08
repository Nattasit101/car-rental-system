import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  FormControl,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';

import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';

// =====================================================
// Types
// =====================================================

type ClaimStatus =
  | 'PENDING'
  | 'REVIEWING'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'REJECTED';

// =====================================================
// Interfaces
// =====================================================

interface Incident {
  ID: number;
  CreatedAt: string;
  UpdatedAt: string;
  DeletedAt: string | null;

  accident_id: string;
  car_id: string;
  license_plate: string;
  date_time: string;
  location: string;
  description: string;
  type: string;
  claim_status?: ClaimStatus;
  review_result?: string;
}

// =====================================================
// Style Helpers
// =====================================================

const getTypeStyle = (type: string) => {
  switch (type) {
    case 'minor':
      return { label: 'เล็กน้อย', bg: '#ecfdf5', color: '#16a34a' };
    case 'moderate':
      return { label: 'ปานกลาง', bg: '#fff7ed', color: '#ea580c' };
    case 'major':
      return { label: 'รุนแรง', bg: '#fff1f2', color: '#e11d48' };
    default:
      return { label: type || '-', bg: '#f1f5f9', color: '#64748b' };
  }
};

const getClaimStatusStyle = (status: ClaimStatus, reviewResult?: string) => {
  switch (status) {
    case 'PENDING':
      return { label: 'ยังไม่ตรวจสอบ', bg: '#f1f5f9', color: '#64748b' };
    case 'REVIEWING':
      if (reviewResult === 'NOT_COVERED') return { label: 'ไม่มีความคุ้มครอง', bg: '#fef2f2', color: '#dc2626' };
      if (reviewResult === 'POLICY_EXPIRED') return { label: 'กรมธรรม์หมดอายุ', bg: '#fff7ed', color: '#ea580c' };
      if (reviewResult === 'DOCUMENT_INCOMPLETE') return { label: 'เอกสารไม่ครบ', bg: '#fffbeb', color: '#d97706' };
      return { label: 'กำลังตรวจสอบ', bg: '#fff7ed', color: '#ea580c' };
    case 'SUBMITTED':
      return { label: 'ยื่นเคลมแล้ว', bg: '#eff6ff', color: '#2563eb' };
    case 'APPROVED':
      return { label: 'อนุมัติ', bg: '#ecfdf5', color: '#16a34a' };
    case 'REJECTED':
      return { label: 'ปฏิเสธ', bg: '#fff1f2', color: '#e11d48' };
    default:
      return { label: 'ยังไม่ตรวจสอบ', bg: '#f1f5f9', color: '#64748b' };
  }
};

// =====================================================
// Constants
// =====================================================

const CLAIM_STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: 'ALL', label: 'ทั้งหมด' },
  { value: 'PENDING', label: 'ยังไม่ตรวจสอบ' },
  { value: 'REVIEWING', label: 'กำลังตรวจสอบ' },
  { value: 'SUBMITTED', label: 'ยื่นเคลมแล้ว' },
  { value: 'APPROVED', label: 'อนุมัติ' },
  { value: 'REJECTED', label: 'ปฏิเสธ' },
];

const DAMAGE_LEVEL_OPTIONS: { value: string; label: string }[] = [
  { value: 'ALL', label: 'ทั้งหมด' },
  { value: 'minor', label: 'เล็กน้อย' },
  { value: 'moderate', label: 'ปานกลาง' },
  { value: 'major', label: 'รุนแรง' },
];

// =====================================================
// Component
// =====================================================

export default function AccidentList() {
  const navigate = useNavigate();

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter
  const [searchText, setSearchText] = useState('');
  const [filterClaimStatus, setFilterClaimStatus] = useState('ALL');
  const [filterDamageLevel, setFilterDamageLevel] = useState('ALL');

  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Snackbar
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] =
    useState<'success' | 'error'>('success');

  // =====================================================
  // GET Incidents
  // =====================================================

  const fetchIncidents = async () => {
    try {
      setLoading(true);

      const response = await fetch('http://localhost:8080/api/incidents');
      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.error || 'ไม่สามารถโหลดข้อมูลอุบัติเหตุได้'
        );
      }

      setIncidents(result.data || []);
    } catch (error) {
      console.error('Fetch incidents error:', error);
      setSnackbarSeverity('error');
      setSnackbarMessage('ไม่สามารถโหลดข้อมูลอุบัติเหตุได้');
      setSnackbarOpen(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, []);

  // =====================================================
  // Search & Filter
  // =====================================================

  const filteredIncidents = useMemo(() => {
    const q = searchText.trim().toLowerCase();

    return incidents.filter((inc) => {
      const matchSearch =
        q === '' ||
        inc.accident_id.toLowerCase().includes(q) ||
        (inc.license_plate || '').toLowerCase().includes(q);

      const effectiveStatus: ClaimStatus =
        inc.claim_status ?? 'PENDING';

      const matchClaim =
        filterClaimStatus === 'ALL' ||
        effectiveStatus === filterClaimStatus;

      const matchDamage =
        filterDamageLevel === 'ALL' ||
        inc.type === filterDamageLevel;

      return matchSearch && matchClaim && matchDamage;
    });
  }, [
    incidents,
    searchText,
    filterClaimStatus,
    filterDamageLevel,
  ]);

  // =====================================================
  // Pagination
  // =====================================================

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleSearchChange = (value: string) => {
    setSearchText(value);
    setPage(0);
  };

  const handleClaimFilterChange = (value: string) => {
    setFilterClaimStatus(value);
    setPage(0);
  };

  const handleDamageFilterChange = (value: string) => {
    setFilterDamageLevel(value);
    setPage(0);
  };

  const paginatedIncidents = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredIncidents.slice(start, start + rowsPerPage);
  }, [filteredIncidents, page, rowsPerPage]);

  // =====================================================
  // Format
  // =====================================================

  const formatDateTime = (date: string) => {
    if (!date) return '-';

    return new Date(date).toLocaleString('th-TH', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // =====================================================
  // Shared Select Style
  // =====================================================

  const selectSx = {
    fontFamily: 'Kanit, sans-serif',
    fontSize: 14,
    bgcolor: '#ffffff',
    borderRadius: 2,
    height: 42,
    '& .MuiOutlinedInput-notchedOutline': {
      borderColor: '#e2e8f0',
    },
    '&:hover .MuiOutlinedInput-notchedOutline': {
      borderColor: '#cbd5e1',
    },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
      borderColor: '#e11d48',
    },
  };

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
        {/* Header */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', md: 'center' },
            flexDirection: { xs: 'column', md: 'row' },
            gap: 2,
            mb: 3,
          }}
        >
          <Box>
            <Typography
              sx={{
                fontSize: { xs: 24, md: 30 },
                fontWeight: 900,
                color: '#0f172a',
                fontFamily: 'Kanit, Inter, sans-serif',
              }}
            >
              รายการอุบัติเหตุ
            </Typography>

            <Typography
              sx={{
                mt: 0.5,
                color: '#64748b',
                fontFamily: 'Kanit, sans-serif',
              }}
            >
              ตรวจสอบข้อมูลและหลักฐานอุบัติเหตุของรถเช่า
            </Typography>
          </Box>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/new-accident')}
            sx={{
              bgcolor: '#e11d48',
              color: '#ffffff',
              borderRadius: 2.5,
              px: 2.8,
              py: 1.2,
              fontWeight: 700,
              textTransform: 'none',
              fontFamily: 'Kanit, sans-serif',
              boxShadow: '0 8px 20px rgba(225, 29, 72, 0.25)',
              '&:hover': {
                bgcolor: '#be123c',
              },
            }}
          >
            บันทึกอุบัติเหตุ
          </Button>
        </Box>

        {/* Search & Filter */}
        <Box
          sx={{
            display: 'flex',
            gap: 2,
            mb: 2,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <TextField
            value={searchText}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="ค้นหาเลขอุบัติเหตุ หรือทะเบียนรถ..."
            size="small"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon
                      sx={{
                        color: '#94a3b8',
                        fontSize: 20,
                      }}
                    />
                  </InputAdornment>
                ),
              },
            }}
            sx={{
              flex: { xs: '1 1 100%', sm: '1 1 280px' },
              maxWidth: 360,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                bgcolor: '#ffffff',
                fontFamily: 'Kanit, sans-serif',
                fontSize: 14,
                height: 42,
                '& fieldset': {
                  borderColor: '#e2e8f0',
                },
                '&:hover fieldset': {
                  borderColor: '#cbd5e1',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#e11d48',
                },
              },
            }}
          />

          <FormControl size="small" sx={{ minWidth: 165 }}>
            <Select
              value={filterClaimStatus}
              onChange={(e) =>
                handleClaimFilterChange(e.target.value)
              }
              displayEmpty
              sx={selectSx}
              MenuProps={{
                slotProps: {
                  paper: {
                    sx: {
                      fontFamily: 'Kanit, sans-serif',
                    },
                  },
                },
              }}
            >
              {CLAIM_STATUS_OPTIONS.map((opt) => (
                <MenuItem
                  key={opt.value}
                  value={opt.value}
                  sx={{
                    fontFamily: 'Kanit, sans-serif',
                    fontSize: 14,
                  }}
                >
                  {opt.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 155 }}>
            <Select
              value={filterDamageLevel}
              onChange={(e) =>
                handleDamageFilterChange(e.target.value)
              }
              displayEmpty
              sx={selectSx}
              MenuProps={{
                slotProps: {
                  paper: {
                    sx: {
                      fontFamily: 'Kanit, sans-serif',
                    },
                  },
                },
              }}
            >
              {DAMAGE_LEVEL_OPTIONS.map((opt) => (
                <MenuItem
                  key={opt.value}
                  value={opt.value}
                  sx={{
                    fontFamily: 'Kanit, sans-serif',
                    fontSize: 14,
                  }}
                >
                  {opt.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {!loading && (
            <Typography
              sx={{
                ml: 'auto',
                color: '#94a3b8',
                fontSize: 13,
                fontFamily: 'Kanit, sans-serif',
                whiteSpace: 'nowrap',
              }}
            >
              {filteredIncidents.length} รายการ
            </Typography>
          )}
        </Box>

        {/* Main Table */}
        <Paper
          sx={{
            borderRadius: 4,
            border: '1px solid #e2e8f0',
            overflow: 'hidden',
            boxShadow: '0 6px 24px rgba(15, 23, 42, 0.05)',
          }}
        >
          {loading ? (
            <Box
              sx={{
                minHeight: 350,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <CircularProgress sx={{ color: '#e11d48' }} />
            </Box>
          ) : incidents.length === 0 ? (
            <Box
              sx={{
                minHeight: 300,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                px: 3,
                textAlign: 'center',
              }}
            >
              <ReportProblemOutlinedIcon
                sx={{
                  fontSize: 50,
                  color: '#cbd5e1',
                  mb: 2,
                }}
              />

              <Typography
                sx={{
                  fontSize: 20,
                  fontWeight: 700,
                  color: '#334155',
                  fontFamily: 'Kanit, sans-serif',
                }}
              >
                ยังไม่มีข้อมูลอุบัติเหตุ
              </Typography>

              <Typography
                sx={{
                  mt: 1,
                  color: '#94a3b8',
                  fontFamily: 'Kanit, sans-serif',
                }}
              >
                เมื่อมีการบันทึกเหตุการณ์ ข้อมูลจะแสดงที่นี่
              </Typography>
            </Box>
          ) : filteredIncidents.length === 0 ? (
            <Box
              sx={{
                minHeight: 250,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                px: 3,
                textAlign: 'center',
              }}
            >
              <SearchIcon
                sx={{
                  fontSize: 48,
                  color: '#cbd5e1',
                  mb: 2,
                }}
              />

              <Typography
                sx={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: '#334155',
                  fontFamily: 'Kanit, sans-serif',
                }}
              >
                ไม่พบข้อมูลที่ค้นหา
              </Typography>

              <Typography
                sx={{
                  mt: 1,
                  color: '#94a3b8',
                  fontFamily: 'Kanit, sans-serif',
                }}
              >
                ลองเปลี่ยนคำค้นหาหรือตัวกรองใหม่
              </Typography>
            </Box>
          ) : (
            <>
              <TableContainer>
                <Table sx={{ minWidth: 900 }}>
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#f8fafc' }}>
                      {[
                        'เลขที่อุบัติเหตุ',
                        'ทะเบียนรถ',
                        'วัน-เวลาเกิดเหตุ',
                        'สถานที่',
                        'ระดับความเสียหาย',
                        'สถานะเคลม',
                        'จัดการ',
                      ].map((header) => (
                        <TableCell
                          key={header}
                          sx={{
                            py: 2,
                            color: '#475569',
                            fontWeight: 800,
                            fontFamily: 'Kanit, sans-serif',
                            borderBottom: '1px solid #e2e8f0',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {header}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {paginatedIncidents.map((incident) => {
                      const typeStyle =
                        getTypeStyle(incident.type);

                      const claimStatus: ClaimStatus =
                        incident.claim_status ?? 'PENDING';

                      const claimStyle =
                        getClaimStatusStyle(claimStatus, incident.review_result);

                      return (
                        <TableRow
                          key={incident.accident_id}
                          hover
                          sx={{
                            '&:last-child td': {
                              borderBottom: 0,
                            },
                            '&:hover': {
                              bgcolor: '#fffafa',
                            },
                          }}
                        >
                          <TableCell>
                            <Typography
                              sx={{
                                fontWeight: 800,
                                color: '#0f172a',
                                fontFamily:
                                  'Inter, Kanit, sans-serif',
                              }}
                            >
                              {incident.accident_id}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            <Typography
                              sx={{
                                fontFamily: 'Kanit, sans-serif',
                                color: '#0f172a',
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {incident.license_plate || '-'}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            <Typography
                              sx={{
                                color: '#475569',
                                fontFamily: 'Kanit, sans-serif',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {formatDateTime(
                                incident.date_time
                              )}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            <Typography
                              sx={{
                                color: '#334155',
                                fontWeight: 600,
                                maxWidth: 180,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                fontFamily: 'Kanit, sans-serif',
                              }}
                            >
                              {incident.location || '-'}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            <Chip
                              label={typeStyle.label}
                              size="small"
                              sx={{
                                bgcolor: typeStyle.bg,
                                color: typeStyle.color,
                                fontWeight: 700,
                                fontFamily: 'Kanit, sans-serif',
                              }}
                            />
                          </TableCell>

                          <TableCell>
                            <Chip
                              label={claimStyle.label}
                              size="small"
                              sx={{
                                bgcolor: claimStyle.bg,
                                color: claimStyle.color,
                                fontWeight: 700,
                                fontFamily: 'Kanit, sans-serif',
                              }}
                            />
                          </TableCell>

                          <TableCell>
                            <Tooltip
                              title="ตรวจสอบรายละเอียด"
                              placement="top"
                              arrow
                            >
                              <IconButton
                                onClick={() =>
                                  navigate(
                                    `/claim-review/${incident.accident_id}`
                                  )
                                }
                                sx={{
                                  width: 42,
                                  height: 42,
                                  border: '1px solid #fecdd3',
                                  borderRadius: 2.5,
                                  color: '#e11d48',
                                  '&:hover': {
                                    bgcolor: '#fff1f2',
                                  },
                                }}
                              >
                                <VisibilityOutlinedIcon />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component="div"
                count={filteredIncidents.length}
                page={page}
                onPageChange={handleChangePage}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={handleChangeRowsPerPage}
                rowsPerPageOptions={[5, 10, 25, 50]}
                labelRowsPerPage="จำนวนต่อหน้า:"
                labelDisplayedRows={({ from, to, count }) =>
                  `${from}-${to} จาก ${count}`
                }
                sx={{
                  borderTop: '1px solid #e2e8f0',
                  '.MuiTablePagination-selectLabel, .MuiTablePagination-displayedRows':
                    {
                      fontFamily: 'Kanit, sans-serif',
                      color: '#64748b',
                    },
                }}
              />
            </>
          )}
        </Paper>
      </Box>

      {/* Snackbar */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'center',
        }}
      >
        <Alert
          severity={snackbarSeverity}
          variant="filled"
          onClose={() => setSnackbarOpen(false)}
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