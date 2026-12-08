import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Typography,
  ToggleButton,
  ToggleButtonGroup,
  Button,
  Alert,
  CircularProgress,
  Paper,
  Grid,
  TextField,
} from '@mui/material';
import {
  BuildOutlined as BuildIcon,
  CheckCircle as CheckCircleIcon,
  Close as CloseIcon,
  Save as SaveIcon,
  AssignmentOutlined as ExtraChecksIcon,
} from '@mui/icons-material';
import {
  fetchCars,
  updateCar,
  createMaintenanceRecord,
  fetchLatestMaintenanceRecord,
} from '../services/https/Car';

const OIL_LEVELS = ['ดี', 'ปกติ', 'ต่ำกว่าเกณฑ์', 'ต้องเติม/เปลี่ยน'] as const;
const BRAKE_LEVELS = ['ปกติ', 'เริ่มบาง', 'ต้องเปลี่ยนทันที'] as const;
const ELECTRICAL_LEVELS = ['ใช้งานได้ปกติ', 'ไฟติดไม่ครบ', 'ไม่ทำงาน'] as const;
const TIRE_LEVELS = ['ปกติ', 'อ่อน', 'รั่ว/แบน'] as const;

const CLEANLINESS_LEVELS = ['สะอาด', 'ปานกลาง', 'สกปรก'] as const;

const FUEL_LEVELS = ['เต็มถัง', '3/4 ถัง', '2/4 ถัง', '1/4 ถัง' ] as const;
const READINESS_LEVELS = ['พร้อมใช้งาน', 'ไม่พร้อมใช้งาน'] as const;

type OilLevel = (typeof OIL_LEVELS)[number];
type BrakeLevel = (typeof BRAKE_LEVELS)[number];
type ElectricalLevel = (typeof ELECTRICAL_LEVELS)[number];
type TireLevel = (typeof TIRE_LEVELS)[number];
type CleanlinessLevel = (typeof CLEANLINESS_LEVELS)[number];
type FuelLevel = (typeof FUEL_LEVELS)[number];
type ReadinessLevel = (typeof READINESS_LEVELS)[number];

const OIL_PASSING_LEVELS: readonly OilLevel[] = ['ดี', 'ปกติ'];
const BRAKE_PASSING_LEVELS: readonly BrakeLevel[] = ['ปกติ'];
const ELECTRICAL_PASSING_LEVELS: readonly ElectricalLevel[] = ['ใช้งานได้ปกติ'];
const TIRE_PASSING_LEVELS: readonly TireLevel[] = ['ปกติ'];

const DEFAULT_OIL: OilLevel = 'ปกติ';
const DEFAULT_BRAKE: BrakeLevel = 'ปกติ';
const DEFAULT_ELECTRICAL: ElectricalLevel = 'ใช้งานได้ปกติ';
const DEFAULT_TIRE: TireLevel = 'ปกติ';
const DEFAULT_CLEANLINESS: CleanlinessLevel = 'สะอาด';
const DEFAULT_FUEL: FuelLevel = 'เต็มถัง';
const DEFAULT_READINESS: ReadinessLevel = 'พร้อมใช้งาน';

interface InspectionItem<Level extends string> {
  level: Level;
}

interface InspectionItemWithReason<Level extends string> {
  level: Level;
  reason: string;
}

function coerceLevel<Level extends string>(
  value: string | undefined,
  allowed: readonly Level[],
  fallback: Level
): Level {
  return (allowed as readonly string[]).includes(value ?? '') ? (value as Level) : fallback;
}

function formatThaiDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

const fieldLabelSx = {
  fontWeight: 'bold',
  color: '#4B5563',
  fontSize: '12px',
  display: 'block',
  mb: '8px',
} as const;

const paperSx = {
  p: '24px',
  borderRadius: '12px',
  border: '1px solid #E5E7EB',
  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  bgcolor: '#FFFFFF',
} as const;

const sectionHeaderBoxSx = {
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  mb: '20px',
  pb: '12px',
} as const;

function LevelToggleGroup<Level extends string>({
  levels,
  value,
  onChange,
  disabled,
}: {
  levels: readonly Level[];
  value: Level;
  onChange: (next: Level) => void;
  disabled?: boolean;
}) {
  return (
    <ToggleButtonGroup
      value={value}
      exclusive
      disabled={disabled}
      onChange={(_, next) => next && onChange(next)}
      sx={{
        backgroundColor: '#eef1f5',
        borderRadius: 999,
        p: 0.5,
        flexWrap: 'wrap',
        gap: 0.5,
      }}
    >
      {levels.map((level) => (
        <ToggleButton
          key={level}
          value={level}
          sx={{
            border: 'none',
            borderRadius: 999,
            px: 2,
            py: 0.5,
            textTransform: 'none',
            fontWeight: 600,
            color: 'text.secondary',
            '&.Mui-selected': {
              backgroundColor: 'white',
              color: '#1a1a1a',
              boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
            },
            '&.Mui-selected:hover': {
              backgroundColor: 'white',
            },
          }}
        >
          {level}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

export default function CarSettingsPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [engineOil, setEngineOil] = useState<InspectionItem<OilLevel>>({ level: DEFAULT_OIL });
  const [brakePads, setBrakePads] = useState<InspectionItem<BrakeLevel>>({ level: DEFAULT_BRAKE });
  const [electricalSystem, setElectricalSystem] = useState<InspectionItem<ElectricalLevel>>({
    level: DEFAULT_ELECTRICAL,
  });
  const [tirePressure, setTirePressure] = useState<InspectionItem<TireLevel>>({ level: DEFAULT_TIRE });
  const [cleanliness, setCleanliness] = useState<CleanlinessLevel>(DEFAULT_CLEANLINESS);
  const [fuelLevel, setFuelLevel] = useState<InspectionItem<FuelLevel>>({
    level: DEFAULT_FUEL,
  });
  const [mileage, setMileage] = useState<number>(0);
  const [readiness, setReadiness] = useState<InspectionItemWithReason<ReadinessLevel>>({
    level: DEFAULT_READINESS,
    reason: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentStatus, setCurrentStatus] = useState<string | null>(null);
  const [loadingCar, setLoadingCar] = useState(true);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    (async () => {
      setLoadingCar(true);
      try {
        const cars = await fetchCars();
        const car = cars.find((c) => c.car_id === id);
        if (!cancelled) setCurrentStatus(car?.status ?? null);

        try {
          const record = await fetchLatestMaintenanceRecord(id);
          if (!cancelled && record) {
            setEngineOil({ level: coerceLevel(record.engine_oil_reason, OIL_LEVELS, DEFAULT_OIL) });
            setBrakePads({ level: coerceLevel(record.brake_pads_reason, BRAKE_LEVELS, DEFAULT_BRAKE) });
            setElectricalSystem({
              level: coerceLevel(record.electrical_system_reason, ELECTRICAL_LEVELS, DEFAULT_ELECTRICAL),
            });
            setTirePressure({ level: coerceLevel(record.tire_pressure_reason, TIRE_LEVELS, DEFAULT_TIRE) });
            setCleanliness(coerceLevel(record.cleanliness_status, CLEANLINESS_LEVELS, DEFAULT_CLEANLINESS));
            setFuelLevel({
              level: coerceLevel(record.fuel_level_status, FUEL_LEVELS, DEFAULT_FUEL),
            });
            setMileage(Number(record.mileage_value) || 0);
            setReadiness({
              level: coerceLevel(record.readiness_status, READINESS_LEVELS, DEFAULT_READINESS),
              reason: record.readiness_reason ?? '',
            });
            setLastUpdatedAt(record.UpdatedAt ?? null);
          }
        } catch (recordErr) {
          console.warn('No existing maintenance record for car', id, recordErr);
        }
      } catch (err) {
        console.error('Failed to load car status', err);
      } finally {
        if (!cancelled) setLoadingCar(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const isRented = currentStatus === 'Rented';

  const oilPassed = OIL_PASSING_LEVELS.includes(engineOil.level);
  const brakePassed = BRAKE_PASSING_LEVELS.includes(brakePads.level);
  const electricalPassed = ELECTRICAL_PASSING_LEVELS.includes(electricalSystem.level);
  const tirePassed = TIRE_PASSING_LEVELS.includes(tirePressure.level);

  const isAnyFailed = !oilPassed || !brakePassed || !electricalPassed || !tirePassed;
  const isNotReady = readiness.level === 'ไม่พร้อมใช้งาน';
  const carStatus = isAnyFailed || isNotReady ? 'Maintenance' : 'Available';

  const handleSave = async () => {
    if (!id || isRented) return;

    setSaving(true);
    setError(null);
    try {
      await createMaintenanceRecord({
        car_id: id,
        engine_oil_status: oilPassed ? 'Pass' : 'Not Pass',
        engine_oil_reason: engineOil.level,
        brake_pads_status: brakePassed ? 'Pass' : 'Not Pass',
        brake_pads_reason: brakePads.level,
        electrical_system_status: electricalPassed ? 'Pass' : 'Not Pass',
        electrical_system_reason: electricalSystem.level,
        tire_pressure_status: tirePassed ? 'Pass' : 'Not Pass',
        tire_pressure_reason: tirePressure.level,
        final_status: carStatus,
        cleanliness_status: cleanliness,
        fuel_level_status: fuelLevel.level,
        mileage_value: mileage,
        readiness_status: readiness.level,
        readiness_reason: readiness.reason,
      });

      await updateCar(id, { status: carStatus });
      setLastUpdatedAt(new Date().toISOString());
      navigate('/CarList');
    } catch (err) {
      console.error('Failed to update car status', err);
      setError('บันทึกสถานะรถยนต์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#F4F5F7', pb: 6, width: '100%' }}>
      <Box sx={{ p: { xs: 2, md: '24px' }, width: '100%', maxWidth: 'none', mx: 'auto' }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 3, color: '#1F2937' }}>
          ตรวจสอบสภาพรถยนต์
        </Typography>

        {loadingCar && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress sx={{ color: '#CD0D13' }} />
          </Box>
        )}

        {!loadingCar && isRented && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            รถคันนี้อยู่ในสถานะ Rented ไม่สามารถบันทึกสถานะได้จนกว่าจะคืนรถ
          </Alert>
        )}

        {!loadingCar && (
          <Grid container spacing={3}>
            {/* ================= ฝั่งซ้าย ================= */}
            <Grid size={{ xs: 12, lg: 8 }}>
              <Paper sx={paperSx}>
                <Box sx={sectionHeaderBoxSx}>
                  <Box sx={{ color: '#CD0D13', display: 'flex' }}>
                    <BuildIcon sx={{ fontSize: 28 }} />
                  </Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', fontSize: '18px', color: '#1F2937' }}>
                    รายการตรวจสภาพ
                  </Typography>
                </Box>

                <Box sx={{ mb: 3 }}>
                  <Typography sx={fieldLabelSx}>
                    ระดับน้ำมันเครื่อง<Typography component="span" color="error">*</Typography>
                  </Typography>
                  <LevelToggleGroup
                    levels={OIL_LEVELS}
                    value={engineOil.level}
                    onChange={(level) => setEngineOil({ level })}
                    disabled={isRented}
                  />
                </Box>

                <Box sx={{ mb: 3 }}>
                  <Typography sx={fieldLabelSx}>
                    ผ้าเบรก<Typography component="span" color="error">*</Typography>
                  </Typography>
                  <LevelToggleGroup
                    levels={BRAKE_LEVELS}
                    value={brakePads.level}
                    onChange={(level) => setBrakePads({ level })}
                    disabled={isRented}
                  />
                </Box>

                <Box sx={{ mb: 3 }}>
                  <Typography sx={fieldLabelSx}>
                    ระบบไฟ<Typography component="span" color="error">*</Typography>
                  </Typography>
                  <LevelToggleGroup
                    levels={ELECTRICAL_LEVELS}
                    value={electricalSystem.level}
                    onChange={(level) => setElectricalSystem({ level })}
                    disabled={isRented}
                  />
                </Box>

                <Box>
                  <Typography sx={fieldLabelSx}>
                    ลมยาง<Typography component="span" color="error">*</Typography>
                  </Typography>
                  <LevelToggleGroup
                    levels={TIRE_LEVELS}
                    value={tirePressure.level}
                    onChange={(level) => setTirePressure({ level })}
                    disabled={isRented}
                  />
                </Box>
              </Paper>

              {/* ================= รายการตรวจเพิ่มเติม ================= */}
              <Paper sx={{ ...paperSx, mt: 3 }}>
                <Box sx={sectionHeaderBoxSx}>
                  <Box sx={{ color: '#CD0D13', display: 'flex' }}>
                    <ExtraChecksIcon sx={{ fontSize: 28 }} />
                  </Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', fontSize: '18px', color: '#1F2937' }}>
                    รายการตรวจเพิ่มเติม
                  </Typography>
                </Box>

                <Box sx={{ mb: 3 }}>
                  <Typography sx={fieldLabelSx}>ความสะอาด</Typography>
                  <LevelToggleGroup
                    levels={CLEANLINESS_LEVELS}
                    value={cleanliness}
                    onChange={(level) => setCleanliness(level)}
                    disabled={isRented}
                  />
                </Box>

                <Box sx={{ mb: 3 }}>
                  <Typography sx={fieldLabelSx}>ระดับน้ำมัน</Typography>
                  <LevelToggleGroup
                    levels={FUEL_LEVELS}
                    value={fuelLevel.level}
                    onChange={(level) => setFuelLevel({ level })}
                    disabled={isRented}
                  />
                </Box>

                <Box sx={{ mb: 3 }}>
                  <Typography sx={fieldLabelSx}>ระยะทางสะสม (กม.)</Typography>
                  <TextField
                    fullWidth
                    type="number"
                    size="small"
                    value={mileage}
                    onChange={(e) => setMileage(Number(e.target.value) || 0)}
                    disabled={isRented}
                    sx={{ bgcolor: '#FAFAFA', '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                  />
                </Box>

                <Box>
                  <Typography sx={fieldLabelSx}>
                    สภาพความพร้อมของรถ<Typography component="span" color="error">*</Typography>
                  </Typography>
                  <LevelToggleGroup
                    levels={READINESS_LEVELS}
                    value={readiness.level}
                    onChange={(level) => setReadiness((prev) => ({ ...prev, level }))}
                    disabled={isRented}
                  />
                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    size="small"
                    placeholder="พิมพ์เหตุผล เช่น เหตุใดจึงยังไม่พร้อมใช้งาน"
                    value={readiness.reason}
                    onChange={(e) => setReadiness((prev) => ({ ...prev, reason: e.target.value }))}
                    disabled={isRented}
                    sx={{ mt: 1.5, bgcolor: '#FAFAFA', '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                  />
                  {readiness.level === 'ไม่พร้อมใช้งาน' && (
                    <Alert severity="warning" sx={{ mt: 1.5 }}>
                      รายการนี้จะทำให้สถานะรถเปลี่ยนเป็น Maintenance โดยอัตโนมัติ
                    </Alert>
                  )}
                </Box>
              </Paper>
            </Grid>

            {/* ================= ฝั่งขวา ================= */}
            <Grid size={{ xs: 12, lg: 4 }}>
              <Box sx={{ position: 'sticky', top: '24px' }}>
                <Paper sx={{ p: '24px', borderRadius: '12px', bgcolor: '#FFFFFF', border: '1px solid #E5E7EB' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', fontSize: '18px', mb: '16px' }}>
                    สรุปข้อมูล
                  </Typography>

                  <Box sx={{ p: '16px', mb: '16px', bgcolor: '#FAFAFA', borderRadius: '8px' }}>
                    <Typography variant="caption">
                      รหัสรถ: <b>{id || '-'}</b>
                    </Typography>
                    <br />
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}>
                      <Typography variant="caption">สถานะ:</Typography>
                      {isAnyFailed || isNotReady ? (
                        <BuildIcon color="error" sx={{ fontSize: 16 }} />
                      ) : (
                        <CheckCircleIcon color="success" sx={{ fontSize: 16 }} />
                      )}
                      <Typography
                        variant="caption"
                        sx={{ fontWeight: 'bold', color: isAnyFailed || isNotReady ? '#B00020' : '#1B8A3D' }}
                      >
                        {carStatus}
                      </Typography>
                    </Box>
                    <Typography variant="caption" sx={{ display: 'block', mt: 1, color: '#6B7280' }}>
                      ตรวจครั้งล่าสุด: <b>{lastUpdatedAt ? formatThaiDateTime(lastUpdatedAt) : 'ยังไม่เคยตรวจสอบ'}</b>
                    </Typography>
                  </Box>

                  {error && (
                    <Alert severity="error" sx={{ mb: '16px' }}>
                      {error}
                    </Alert>
                  )}

                  <Box sx={{ display: 'flex', gap: '12px' }}>
                    <Button
                      type="button"
                      onClick={() => navigate('/CarList')}
                      disabled={saving}
                      variant="outlined"
                      fullWidth
                      startIcon={<CloseIcon />}
                      sx={{ color: '#CD0D13', borderColor: '#CD0D13', fontWeight: 'bold' }}
                    >
                      ยกเลิก
                    </Button>

                    <Button
                      type="button"
                      onClick={handleSave}
                      disabled={saving || isRented || loadingCar}
                      variant="contained"
                      fullWidth
                      startIcon={<SaveIcon />}
                      sx={{ bgcolor: '#CD0D13', fontWeight: 'bold', '&:hover': { bgcolor: '#A30A0F' } }}
                    >
                      {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                    </Button>
                  </Box>
                </Paper>
              </Box>
            </Grid>
          </Grid>
        )}
      </Box>
    </Box>
  );
}