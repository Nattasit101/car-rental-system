import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, Select, DatePicker, Button, Tag, Space, Segmented, ConfigProvider, Spin, message, Popover, Divider, Input } from 'antd';
import { SearchOutlined, ReloadOutlined, CalendarOutlined, UserOutlined, NumberOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import 'dayjs/locale/th';
import axios from 'axios';

import { fetchBookingSchedule, type ScheduleCarItem, type ScheduleBookingItem } from '../services/https/Car';

dayjs.locale('th');

interface RenderBookingEvent extends ScheduleBookingItem {
  timeRange: string;
  startCol: number;
  colSpan: number;
  fullStartDate: string;
  fullEndDate: string;
}

interface LocationItem {
  id?: string | number;
  location_id?: string | number;
  name?: string;
  location_name?: string;
  branch_name?: string;
}

const BookingSchedule: React.FC = () => {
  const [viewType, setViewType] = useState<string>('สัปดาห์');
  const [currentDate, setCurrentDate] = useState<Dayjs>(dayjs());

  const [cars, setCars] = useState<ScheduleCarItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  // State สาขา และ Map แมปคู่รหัสการจอง -> สาขารับรถ
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [bookingLocationMap, setBookingLocationMap] = useState<Record<string, string>>({});

  const [branch, setBranch] = useState<string>('all');
  const [carTypeFilter, setCarTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [bookingIdSearch, setBookingIdSearch] = useState<string>('');

  const dateRange = useMemo(() => {
    switch (viewType) {
      case 'วัน':
        return { start: currentDate.startOf('day'), end: currentDate.endOf('day') };
      case 'เดือน':
        return { start: currentDate.startOf('month'), end: currentDate.endOf('month') };
      case 'ปี':
        return { start: currentDate.startOf('year'), end: currentDate.endOf('year') };
      case 'สัปดาห์':
      default:
        return { start: currentDate.startOf('week'), end: currentDate.endOf('week') };
    }
  }, [currentDate, viewType]);

  // ดึง Locations และสแกน Bookings จาก Database สร้าง Map สาขารับรถ
  useEffect(() => {
    const fetchLocationsAndBookings = async () => {
      try {
        const token = localStorage.getItem("token");
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        // 1. ดึงข้อมูลสาขาทั้งหมด
        const locRes = await axios.get('http://localhost:8080/api/v1/locations', { headers });
        const locList: LocationItem[] = locRes.data?.data || locRes.data || [];
        setLocations(Array.isArray(locList) ? locList : []);

        const locIdToName: Record<string, string> = {};
        locList.forEach((l: any) => {
          const lId = String(l.location_id || l.id || '').trim();
          const lName = String(l.name || l.location_name || l.branch_name || '').trim();
          if (lId && lName) locIdToName[lId] = lName;
        });

        // 2. Scan ดึงข้อมูลการจองรายใบ (BK-2026-001 ถึง 020)
        const scanList = Array.from({ length: 20 }, (_, i) => `BK-2026-${String(i + 1).padStart(3, "0")}`);
        const bMap: Record<string, string> = {};

        await Promise.all(
          scanList.map(async (bCode) => {
            try {
              const res = await axios.get(`http://localhost:8080/api/v1/bookings/${bCode}`, { headers });
              const b = res.data?.data || res.data;
              if (b) {
                const bId = String(b.booking_id || bCode).trim().toUpperCase();
                const pId = String(b.pickup_location_id || b.PickupLocationID || '').trim();
                const pName = String(
                  b.pickup_location?.name ||
                  b.pickup_location?.location_name ||
                  b.pickup_location?.branch_name ||
                  locIdToName[pId] ||
                  ''
                ).trim();

                if (pName) {
                  bMap[bId] = pName;
                  const numOnly = bId.replace(/\D/g, "").replace(/^0+/, "");
                  if (numOnly) bMap[numOnly] = pName;
                }
              }
            } catch (err) {}
          })
        );

        setBookingLocationMap(bMap);
      } catch (err) {
        console.warn('Error fetching lookup data:', err);
      }
    };

    fetchLocationsAndBookings();
  }, []);

  const loadScheduleData = useCallback(async () => {
    setLoading(true);
    try {
      const startStr = dateRange.start.format('YYYY-MM-DD');
      const endStr = dateRange.end.format('YYYY-MM-DD');

      const data = await fetchBookingSchedule(startStr, endStr, 'all');
      setCars(data || []);
    } catch (err: any) {
      console.error('Error fetching schedule:', err);
      message.error(err.message || 'ไม่สามารถดึงข้อมูลตารางเวลาได้');
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  useEffect(() => {
    loadScheduleData();
  }, [loadScheduleData]);

  const { headerColumns, columnWidth, totalCols } = useMemo(() => {
    if (viewType === 'เดือน') {
      const daysInMonth = currentDate.daysInMonth();
      const cols = Array.from({ length: daysInMonth }).map((_, i) => {
        const d = currentDate.date(i + 1);
        return `${d.format('dd.')}${d.format('D')}`;
      });
      return { headerColumns: cols, columnWidth: '52px', totalCols: daysInMonth };
    }

    if (viewType === 'ปี') {
      const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
      return { headerColumns: months, columnWidth: '1fr', totalCols: 12 };
    }

    if (viewType === 'วัน') {
      const hours = Array.from({ length: 24 }).map((_, i) => `${String(i).padStart(2, '0')}:00`);
      return { headerColumns: hours, columnWidth: '55px', totalCols: 24 };
    }

    const startOfWeek = currentDate.startOf('week');
    const cols = Array.from({ length: 7 }).map((_, i) => {
      const d = startOfWeek.add(i, 'day');
      return `${d.format('dd.')}${d.format('DD MMM')}`;
    });
    return { headerColumns: cols, columnWidth: '1fr', totalCols: 7 };
  }, [currentDate, viewType]);

  // ฟังก์ชันตรวจสอบความตรงกันของสาขารับรถ
  const isMatchPickupBranch = useCallback((b: any, targetBranch: string) => {
    if (!targetBranch || targetBranch === 'all') return true;

    const bId = String(b.id || b.booking_id || '').trim().toUpperCase();
    const pureNum = bId.replace(/\D/g, "").replace(/^0+/, "");

    const actualBranch = bookingLocationMap[bId] || (pureNum ? bookingLocationMap[pureNum] : '') || '';

    if (!actualBranch) return false;

    const target = targetBranch.trim().toLowerCase();
    const actual = actualBranch.trim().toLowerCase();

    return actual.includes(target) || target.includes(actual);
  }, [bookingLocationMap]);

  const processCarBookings = (rawBookings: ScheduleBookingItem[]): RenderBookingEvent[] => {
    const { start: rangeStart, end: rangeEnd } = dateRange;

    return (rawBookings || [])
      .filter((b: any) => {
        if (!isMatchPickupBranch(b, branch)) return false;
        if (bookingIdSearch.trim() && !String(b.id).toLowerCase().includes(bookingIdSearch.trim().toLowerCase())) return false;
        if (statusFilter === 'all') return true;
        if (statusFilter === 'confirmed') return b.status === 'confirmed' || b.status === 'picked_up';
        return b.status === statusFilter;
      })
      .map(b => {
        const bStart = dayjs(b.startDate);
        const bEnd = dayjs(b.endDate);

        if (bEnd.isBefore(rangeStart) || bStart.isAfter(rangeEnd)) {
          return null;
        }

        const visibleStart = bStart.isBefore(rangeStart) ? rangeStart : bStart;
        const visibleEnd = bEnd.isAfter(rangeEnd) ? rangeEnd : bEnd;

        let startCol = 1;
        let colSpan = 1;

        if (viewType === 'เดือน') {
          startCol = visibleStart.date();
          colSpan = Math.max(1, visibleEnd.date() - visibleStart.date() + 1);
        } else if (viewType === 'ปี') {
          startCol = visibleStart.month() + 1;
          colSpan = Math.max(1, visibleEnd.month() - visibleStart.month() + 1);
        } else if (viewType === 'วัน') {
          startCol = visibleStart.hour() + 1;
          colSpan = Math.max(1, visibleEnd.diff(visibleStart, 'hour') || 1);
        } else {
          startCol = visibleStart.diff(rangeStart, 'day') + 1;
          colSpan = Math.max(1, visibleEnd.diff(visibleStart, 'day') + 1);
        }

        const timeRange = `${bStart.format('HH:mm')} - ${bEnd.format('DD/MM HH:mm')}`;
        const fullStartDate = bStart.format('DD/MM/YYYY HH:mm น.');
        const fullEndDate = bEnd.format('DD/MM/YYYY HH:mm น.');

        return {
          ...b,
          startCol,
          colSpan,
          timeRange,
          fullStartDate,
          fullEndDate,
        };
      })
      .filter((b): b is RenderBookingEvent => b !== null);
  };

  const filteredCars = useMemo(() => {
    let result = cars;

    if (carTypeFilter !== 'all') {
      result = result.filter(c => c.carModel.toLowerCase().includes(carTypeFilter.toLowerCase()));
    }

    if (bookingIdSearch.trim()) {
      const term = bookingIdSearch.trim().toLowerCase();
      result = result.filter(c =>
        c.bookings?.some(b => String(b.id).toLowerCase().includes(term))
      );
    }

    if (branch !== 'all') {
      result = result.filter((c: any) => {
        if (!c.bookings || !Array.isArray(c.bookings)) return false;
        return c.bookings.some((b: any) => isMatchPickupBranch(b, branch));
      });
    }

    return result;
  }, [cars, carTypeFilter, branch, bookingIdSearch, isMatchPickupBranch]);

  const statusSummary = useMemo(() => {
    const counts = { confirmed: 0, pending: 0, cancelled: 0 };

    cars.forEach(car => {
      if (car.bookings && car.bookings.length > 0) {
        car.bookings.forEach((b: any) => {
          if (!isMatchPickupBranch(b, branch)) return;

          if (b.status === 'confirmed' || b.status === 'picked_up') {
            counts.confirmed += 1;
          } else if (b.status === 'pending') {
            counts.pending += 1;
          } else if (b.status === 'cancelled') {
            counts.cancelled += 1;
          }
        });
      }
    });

    return counts;
  }, [cars, branch, isMatchPickupBranch]);

  const getStatusStyle = (status: ScheduleBookingItem['status']) => {
    switch (status) {
      case 'confirmed':
      case 'picked_up':
        return { bg: '#D9F7BE', border: '#B7EB8F', text: '#274E13', label: 'ยืนยัน / รับรถแล้ว', badgeColor: '#52c41a' };
      case 'pending':
        return { bg: '#FFE7BA', border: '#FFD591', text: '#873800', label: 'รอรับรถ', badgeColor: '#fa8c16' };
      case 'cancelled':
        return { bg: '#FFCCC7', border: '#FFA39E', text: '#780616', label: 'ยกเลิกแล้ว', badgeColor: '#ff4d4f' };
      default:
        return { bg: '#FFFFFF', border: '#D9D9D9', text: '#000000', label: status, badgeColor: '#8c8c8c' };
    }
  };

  const gridTemplate = `200px repeat(${totalCols}, ${columnWidth})`;
  const isScrollable = viewType === 'เดือน' || viewType === 'วัน';

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#E11D48',
        },
        components: {
          Segmented: {
            itemSelectedBg: '#E11D48',
            itemSelectedColor: '#ffffff',
            trackBg: '#ffffff',
          },
          Button: {
            primaryColor: '#ffffff',
          },
        },
      }}
    >
      <div style={{ padding: '24px 32px 32px', backgroundColor: '#F4F5F7', fontFamily: 'sans-serif' }}>
        {/* Toolbar ด้านบน */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
          <Space size="middle">
            <DatePicker
              value={currentDate}
              onChange={(date) => date && setCurrentDate(date)}
              picker={viewType === 'ปี' ? 'year' : viewType === 'เดือน' ? 'month' : 'date'}
              format={
                viewType === 'สัปดาห์'
                  ? () => `${dateRange.start.format('DD/MM/YYYY')} - ${dateRange.end.format('DD/MM/YYYY')}`
                  : undefined
              }
              style={{ borderRadius: '8px' }}
            />

            <Button icon={<ReloadOutlined />} onClick={loadScheduleData} loading={loading} />
          </Space>

          <div style={{ width: '280px' }}>
            <Segmented
              block
              options={['วัน', 'สัปดาห์', 'เดือน', 'ปี']}
              value={viewType}
              onChange={(value) => setViewType(value as string)}
              style={{
                padding: '4px',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                fontWeight: 500,
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
          {/* Main Timeline Grid Container */}
          <div
            style={{
              flex: 1,
              backgroundColor: '#fff',
              borderRadius: '12px',
              border: '1px solid #E5E7EB',
              overflowX: isScrollable ? 'auto' : 'hidden',
            }}
          >
            <Spin spinning={loading}>
              <div style={{ minWidth: isScrollable ? `${200 + totalCols * (viewType === 'วัน' ? 55 : 52)}px` : '100%' }}>
                {/* Header Row */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: gridTemplate,
                    backgroundColor: '#FAFAFA',
                    borderBottom: '1px solid #E5E7EB',
                  }}
                >
                  <div
                    style={{
                      padding: '12px',
                      fontWeight: 'bold',
                      color: '#4B5563',
                      borderRight: '1px solid #E5E7EB',
                      position: isScrollable ? 'sticky' : 'static',
                      left: 0,
                      backgroundColor: '#FAFAFA',
                      zIndex: 3,
                    }}
                  >
                    รถยนต์ / ทะเบียน
                  </div>
                  {headerColumns.map((title, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '10px 4px',
                        textAlign: 'center',
                        fontWeight: 'bold',
                        fontSize: viewType === 'เดือน' || viewType === 'วัน' ? '11px' : '13px',
                        color: '#4B5563',
                        borderRight: idx < headerColumns.length - 1 ? '1px solid #E5E7EB' : 'none',
                      }}
                    >
                      {title}
                    </div>
                  ))}
                </div>

                {/* Car Rows */}
                {filteredCars.length === 0 && !loading ? (
                  <div style={{ padding: '48px', textAlign: 'center', color: '#9CA3AF' }}>
                    ไม่พบข้อมูลรถยนต์และคิวจองตามเงื่อนไขที่เลือก
                  </div>
                ) : (
                  filteredCars.map((car, rowIndex) => {
                    const renderedBookings = processCarBookings(car.bookings);
                    return (
                      <div
                        key={car.id || rowIndex}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: gridTemplate,
                          minHeight: '90px',
                          borderBottom: rowIndex < filteredCars.length - 1 ? '1px solid #E5E7EB' : 'none',
                          position: 'relative',
                        }}
                      >
                        <div
                          style={{
                            padding: '12px',
                            borderRight: '1px solid #E5E7EB',
                            backgroundColor: '#FAFAFA',
                            position: isScrollable ? 'sticky' : 'static',
                            left: 0,
                            zIndex: 3,
                          }}
                        >
                          <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#1F2937' }}>{car.carModel}</div>
                          <div style={{ fontSize: '11px', color: '#9CA3AF', marginBottom: '6px' }}>{car.subModel || '-'}</div>
                          <Tag style={{ borderRadius: '10px', padding: '0 8px', fontSize: '10px', border: '1px solid #D1D5DB' }}>
                            {car.plateNo}
                          </Tag>
                        </div>

                        {Array.from({ length: totalCols }).map((_, colIndex) => (
                          <div
                            key={colIndex}
                            style={{
                              borderRight: colIndex < totalCols - 1 ? '1px solid #F3F4F6' : 'none',
                              height: '100%',
                            }}
                          />
                        ))}

                        {renderedBookings.map(booking => {
                          const style = getStatusStyle(booking.status);

                          const popoverContent = (
                            <div style={{ width: '280px', padding: '4px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <span style={{ fontWeight: 'bold', fontSize: '14px', color: '#111827' }}>รายละเอียดการจอง</span>
                                <Tag color={style.badgeColor} style={{ borderRadius: '10px', margin: 0 }}>{style.label}</Tag>
                              </div>
                              <Divider style={{ margin: '8px 0' }} />
                              <Space direction="vertical" size={8} style={{ width: '100%' }}>
                                <div>
                                  <span style={{ color: '#6B7280', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <NumberOutlined /> รหัสการจอง
                                  </span>
                                  <div style={{ fontWeight: 600, color: '#1F2937', marginLeft: '20px' }}>{booking.id}</div>
                                </div>

                                <div>
                                  <span style={{ color: '#6B7280', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <UserOutlined /> ผู้เช่า
                                  </span>
                                  <div style={{ fontWeight: 600, color: '#1F2937', marginLeft: '20px' }}>{booking.customerName}</div>
                                </div>

                                <div>
                                  <span style={{ color: '#6B7280', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <CalendarOutlined /> รถยนต์
                                  </span>
                                  <div style={{ fontWeight: 600, color: '#1F2937', marginLeft: '20px' }}>{car.carModel} ({car.plateNo})</div>
                                </div>

                                <div style={{ backgroundColor: '#F9FAFB', padding: '8px 12px', borderRadius: '8px', marginTop: '4px' }}>
                                  <div style={{ marginBottom: '4px' }}>
                                    <span style={{ color: '#6B7280', fontSize: '11px' }}>วัน-เวลารับรถ:</span>
                                    <div style={{ fontWeight: 'bold', fontSize: '12px', color: '#059669' }}>{booking.fullStartDate}</div>
                                  </div>
                                  <div>
                                    <span style={{ color: '#6B7280', fontSize: '11px' }}>วัน-เวลาคืนรถ:</span>
                                    <div style={{ fontWeight: 'bold', fontSize: '12px', color: '#DC2626' }}>{booking.fullEndDate}</div>
                                  </div>
                                </div>
                              </Space>
                            </div>
                          );

                          return (
                            <Popover
                              key={booking.id}
                              content={popoverContent}
                              trigger="hover"
                              placement="top"
                              overlayInnerStyle={{ borderRadius: '12px', padding: '12px', boxShadow: '0 4px 14px rgba(0,0,0,0.1)' }}
                            >
                              <div
                                style={{
                                  position: 'absolute',
                                  top: '8px',
                                  bottom: '8px',
                                  left: `calc(200px + (100% - 200px) / ${totalCols} * ${booking.startCol - 1} + 3px)`,
                                  width: `calc((100% - 200px) / ${totalCols} * ${booking.colSpan} - 6px)`,
                                  backgroundColor: style.bg,
                                  border: `1px solid ${style.border}`,
                                  borderRadius: '8px',
                                  padding: '6px 8px',
                                  fontSize: '11px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'center',
                                  zIndex: 2,
                                  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                                  overflow: 'hidden',
                                  cursor: 'pointer',
                                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.transform = 'scale(1.02)';
                                  e.currentTarget.style.boxShadow = '0 3px 6px rgba(0,0,0,0.12)';
                                  e.currentTarget.style.zIndex = '10';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.transform = 'scale(1)';
                                  e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)';
                                  e.currentTarget.style.zIndex = '2';
                                }}
                              >
                                {booking.timeRange && (
                                  <div
                                    style={{
                                      color: '#4B5563',
                                      fontSize: '10px',
                                      marginBottom: '2px',
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                    }}
                                  >
                                    {booking.timeRange}
                                  </div>
                                )}

                                <div
                                  style={{
                                    fontWeight: 'bold',
                                    color: style.text,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {booking.customerName}
                                </div>

                                {booking.id && (
                                  <div
                                    style={{
                                      color: '#6B7280',
                                      fontSize: '10px',
                                      marginBottom: 0,
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                    }}
                                  >
                                    {booking.id}
                                  </div>
                                )}
                              </div>
                            </Popover>
                          );
                        })}
                      </div>
                    );
                  })
                )}
              </div>
            </Spin>
          </div>

          {/* Sidebar Filters & Summary */}
          <div style={{ width: '280px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <Card title="ตัวกรอง" style={{ borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ fontSize: '12px', color: '#4B5563', marginBottom: '4px', display: 'block' }}>ค้นหาด้วยรหัสการจอง</label>
                  <Input
                    placeholder="เช่น BK-001 หรือ 101"
                    prefix={<NumberOutlined style={{ color: '#9CA3AF' }} />}
                    value={bookingIdSearch}
                    onChange={(e) => setBookingIdSearch(e.target.value)}
                    allowClear
                    style={{ borderRadius: '8px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', color: '#4B5563', marginBottom: '4px', display: 'block' }}>สาขารับรถ</label>
                  <Select 
                    value={branch} 
                    onChange={setBranch} 
                    style={{ width: '100%' }}
                    placeholder="เลือกสาขา"
                  >
                    <Select.Option value="all">ทุกสาขา</Select.Option>
                    {locations.map((loc) => {
                      const label = loc.name || loc.location_name || loc.branch_name || `สาขารหัส ${loc.location_id || loc.id}`;
                      return (
                        <Select.Option key={String(loc.location_id || loc.id || label)} value={label}>
                          {label}
                        </Select.Option>
                      );
                    })}
                  </Select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', color: '#4B5563', marginBottom: '4px', display: 'block' }}>ประเภทรถ</label>
                  <Select value={carTypeFilter} onChange={setCarTypeFilter} style={{ width: '100%' }}>
                    <Select.Option value="all">ทั้งหมด</Select.Option>
                    <Select.Option value="Civic">Honda Civic</Select.Option>
                    <Select.Option value="Camry">Toyota Camry</Select.Option>
                    <Select.Option value="BMW">BMW Z4</Select.Option>
                    <Select.Option value="BRZ">Subaru BRZ</Select.Option>
                  </Select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', color: '#4B5563', marginBottom: '4px', display: 'block' }}>สถานะการจอง</label>
                  <Select value={statusFilter} onChange={setStatusFilter} style={{ width: '100%' }}>
                    <Select.Option value="all">ทั้งหมด</Select.Option>
                    <Select.Option value="confirmed">ยืนยัน / รับรถแล้ว</Select.Option>
                    <Select.Option value="pending">รอรับรถ / มัดจำ</Select.Option>
                    <Select.Option value="cancelled">ยกเลิก</Select.Option>
                  </Select>
                </div>

                <Space style={{ marginTop: '8px' }} size="small">
                  <Button
                    type="primary"
                    block
                    icon={<SearchOutlined />}
                    onClick={loadScheduleData}
                    style={{
                      borderRadius: '12px',
                      backgroundColor: '#E11D48',
                      borderColor: '#E11D48',
                      fontWeight: 600,
                      boxShadow: '0 4px 14px rgba(225, 29, 72, 0.35)',
                    }}
                  >
                    ค้นหา
                  </Button>
                  <Button
                    block
                    onClick={() => {
                      setBookingIdSearch('');
                      setBranch('all');
                      setCarTypeFilter('all');
                      setStatusFilter('all');
                    }}
                    style={{ borderRadius: '8px' }}
                  >
                    ล้างค่า
                  </Button>
                </Space>
              </div>
            </Card>

            {/* สรุปสถานะ */}
            <Card title="สรุปสถานะ" style={{ borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Space><Tag color="#D9F7BE" style={{ width: 12, height: 12, borderRadius: 3, margin: 0 }} /> ยืนยัน / รับรถแล้ว</Space>
                  <span style={{ fontWeight: 'bold' }}>{statusSummary.confirmed}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Space><Tag color="#FFE7BA" style={{ width: 12, height: 12, borderRadius: 3, margin: 0 }} /> รอรับรถ</Space>
                  <span style={{ fontWeight: 'bold' }}>{statusSummary.pending}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Space><Tag color="#FFCCC7" style={{ width: 12, height: 12, borderRadius: 3, margin: 0 }} /> ยกเลิก</Space>
                  <span style={{ fontWeight: 'bold' }}>{statusSummary.cancelled}</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </ConfigProvider>
  );
};

export default BookingSchedule;