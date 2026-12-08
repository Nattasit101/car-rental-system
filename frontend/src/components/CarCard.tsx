import { Box, Typography, Card, IconButton, Chip } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import SettingsIcon from '@mui/icons-material/Settings';
import PersonIcon from '@mui/icons-material/Person';
import LocalGasStationIcon from '@mui/icons-material/LocalGasStation';
import SettingsSuggestIcon from '@mui/icons-material/SettingsSuggest';

interface CarCardProps {
  id: string; // business car_id — used for edit (backend looks cars up by car_id, not the numeric PK)
  carId: string; // business car_id (e.g. "CAR-001") — used for settings/inspection
  name: string;
  colorName: string;
  transmission: string; // e.g. "Auto" / "Manual"
  seats: number;
  fuelType: string; // e.g. "เบนซิน 95"
  pricePerDay: number;
  status: 'Available' | 'Rented' | 'Maintenance' | 'Return' | string;
  category?: string; // e.g. "SPORT" badge on the image
  carImage?: string;
  onEdit?: (id: string) => void;
  onSettings?: (carId: string) => void;
}

const statusColor: Record<string, string> = {
  Available: '#1B8A3D',
  Rented: '#B26A00',
  Maintenance: '#B00020',
  Return: '#0288D1',
};

export default function CarCard({
  id,
  carId,
  name,
  colorName,
  transmission,
  seats,
  fuelType,
  pricePerDay,
  status,
  category,
  carImage,
  onEdit,
  onSettings,
}: CarCardProps) {
  return (
    <Card
      sx={{
        p: 3,
        mb: 2.5,
        borderRadius: 4,
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 3,
        }}
      >
        {/* Left: info */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
            {name}{' '}
            <Typography component="span" variant="body1" sx={{ color: 'text.secondary', fontWeight: 400 }}>
              {colorName}
            </Typography>
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, my: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <SettingsSuggestIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              <Typography variant="body2" color="text.secondary">{transmission}</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <PersonIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              <Typography variant="body2" color="text.secondary">{seats} ที่นั่ง</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <LocalGasStationIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              <Typography variant="body2" color="text.secondary">{fuelType}</Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography sx={{ color: '#CD0D13', fontWeight: 'bold' }}>
              {pricePerDay.toLocaleString()}฿/วัน
            </Typography>
            <Typography sx={{ color: statusColor[status] || 'text.secondary', fontWeight: 600 }}>
              {status}
            </Typography>
          </Box>
        </Box>

        {/* Right: image with category badge and action buttons overlayed */}
        <Box sx={{ position: 'relative', flexShrink: 0 }}>
          {category && (
            <Chip
              label={category}
              size="small"
              sx={{
                position: 'absolute',
                top: 8,
                left: 8,
                backgroundColor: '#CD0D13',
                color: 'white',
                fontWeight: 'bold',
                zIndex: 1,
              }}
            />
          )}

          {/* Action buttons on top of the image */}
          <Box
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              display: 'flex',
              gap: 0.5,
              zIndex: 1,
            }}
          >
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onEdit?.(id);
              }}
              sx={{
                bgcolor: 'rgba(255, 255, 255, 0.85)',
                color: '#333',
                '&:hover': { bgcolor: 'white' },
              }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onSettings?.(carId);
              }}
              sx={{
                bgcolor: 'rgba(255, 255, 255, 0.85)',
                color: '#333',
                '&:hover': { bgcolor: 'white' },
              }}
            >
              <SettingsIcon fontSize="small" />
            </IconButton>
          </Box>

          <Box
            component="img"
            src={carImage || 'https://via.placeholder.com/220x110'}
            alt={name}
            sx={{
              width: 220,
              height: 110,
              objectFit: 'cover',
              borderRadius: '20px',
              display: 'block',
            }}
          />
        </Box>
      </Box>
    </Card>
  );
}