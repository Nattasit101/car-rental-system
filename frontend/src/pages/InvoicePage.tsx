// frontend/src/pages/InvoicePage.tsx

import { useState, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import {
  Box,
  Typography,
  Button,
  Grid,
  Paper,
  Chip,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
} from '@mui/material';

import {
  Print as PrintIcon,
  Home as HomeIcon,
  CheckCircle as CheckCircleIcon,
  ReceiptLong as ReceiptIcon,
} from '@mui/icons-material';


// =====================================================
// แปลงตัวเลขเป็นข้อความภาษาไทย
// =====================================================

function ThaiBahtText(amount: number): string {
  const thaiNumbers = [
    'ศูนย์',
    'หนึ่ง',
    'สอง',
    'สาม',
    'สี่',
    'ห้า',
    'หก',
    'เจ็ด',
    'แปด',
    'เก้า',
  ];

  const thaiUnits = [
    '',
    'สิบ',
    'ร้อย',
    'พัน',
    'หมื่น',
    'แสน',
    'ล้าน',
  ];

  // ถ้ายอดเป็น 0 หรือติดลบ
  if (!Number.isFinite(amount) || amount <= 0) {
    return '(ศูนย์บาทถ้วน)';
  }

  const numStr = amount.toFixed(2);

  const parts = numStr.split('.');
  const integerPart = parts[0];
  const decimalPart = parts[1];

  let bahtText = '';

  const len = integerPart.length;

  for (let i = 0; i < len; i++) {
    const n = parseInt(integerPart[i], 10);
    const pos = len - i - 1;

    if (n !== 0) {
      if (pos === 1 && n === 1) {
        bahtText += 'สิบ';
      } else if (pos === 1 && n === 2) {
        bahtText += 'ยี่สิบ';
      } else if (pos === 0 && n === 1 && len > 1) {
        bahtText += 'เอ็ด';
      } else {
        bahtText += thaiNumbers[n] + thaiUnits[pos];
      }
    }
  }

  bahtText += 'บาท';

  // สตางค์
  if (decimalPart === '00') {
    bahtText += 'ถ้วน';
  } else {
    let satangText = '';

    const lenS = decimalPart.length;

    for (let i = 0; i < lenS; i++) {
      const n = parseInt(decimalPart[i], 10);
      const pos = lenS - i - 1;

      if (n !== 0) {
        if (pos === 1 && n === 1) {
          satangText += 'สิบ';
        } else if (pos === 1 && n === 2) {
          satangText += 'ยี่สิบ';
        } else if (pos === 0 && n === 1 && lenS > 1) {
          satangText += 'เอ็ด';
        } else {
          satangText += thaiNumbers[n] + thaiUnits[pos];
        }
      }
    }

    bahtText += satangText + 'สตางค์';
  }

  return `(${bahtText})`;
}


// =====================================================
// Type ของ Invoice
// =====================================================

type InvoiceItem = {
  description: string;
  quantity: string;
  unitPrice: number;
  totalPrice: number;
};

type InvoiceData = {
  contractNo: string;
  bookingId: string;
  plateNo: string;
  carModel: string;
  customerName: string;
  totalAmount: number;
  paymentPhase: string;
  paymentMethod: string;
  processedBy: string;
  paidAt: string;
  items: InvoiceItem[];
  returnUrl: string;
};


// =====================================================
// Invoice Page
// =====================================================

export default function InvoicePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();


  // ===================================================
  // Query Parameters
  // ===================================================

  const queryContractId =
    searchParams.get('contract_id') || '';

  const queryBookingId =
    searchParams.get('booking_id') || '';


  // ===================================================
  // ข้อมูลที่ส่งมาจากหน้า Payment
  // ===================================================

  const incomingState = location.state as {
    invoiceData?: InvoiceData;
  } | null;


  // ===================================================
  // Loading
  // ===================================================

  const [loading, setLoading] = useState(false);


  // ===================================================
  // Initial Invoice
  // ===================================================

  const [invoice, setInvoice] = useState<InvoiceData>(
    incomingState?.invoiceData || {
      contractNo:
        queryContractId || 'RC-2026-001',

      bookingId:
        queryBookingId || 'BK-2026-001',

      plateNo:
        '1กข-9999',

      carModel:
        'Honda Civic',

      customerName:
        'คุณลูกค้า',

      paymentPhase:
        'สรุปยอดขากลับและคืนมัดจำ',

      paymentMethod:
        'เงินสด',

      processedBy:
        'ระบบอัตโนมัติ',

      paidAt:
        new Date().toLocaleDateString(
          'th-TH',
          {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }
        ),

      returnUrl:
        queryBookingId
          ? `/payment?booking_id=${queryBookingId}&tab=1`
          : '/contract',

      items: [
        {
          description:
            'สรุปยอดขากลับ (ไม่มีค่าใช้จ่ายเพิ่มเติม)',

          quantity:
            '1 รายการ',

          unitPrice:
            0,

          totalPrice:
            0,
        },
      ],

      // สำคัญ: ค่าเริ่มต้นต้องเป็น 0
      totalAmount:
        0,
    }
  );


  // ===================================================
  // ดึงข้อมูล Invoice จาก Backend
  // ===================================================

  useEffect(() => {
    const idToFetch =
      queryBookingId || queryContractId;


    // ถ้าไม่มี Contract ID / Booking ID
    // ไม่ต้องเรียก API
    if (!idToFetch) {
      return;
    }


    setLoading(true);


    fetch(
      `http://localhost:8080/api/contracts/${idToFetch.replace(/^#/, '')}`
    )
      .then((res) => {
        if (!res.ok) {
          throw new Error(
            `HTTP error! status: ${res.status}`
          );
        }

        return res.json();
      })


      .then((json) => {
        const d =
          json.data || json;


        if (!d) {
          throw new Error(
            'ไม่พบข้อมูลสัญญา'
          );
        }


        // =================================================
        // ข้อมูลรถ
        // =================================================

        const carModelName =
          d.car?.car_model
            ? `${d.car.car_model.brand} ${d.car.car_model.model_name}`
            : 'Honda Civic';


        // =================================================
        // ข้อมูลลูกค้า
        // =================================================

        const cName =
          d.customer?.user?.first_name
            ? `${d.customer.user.first_name} ${
                d.customer.user.last_name || ''
              }`
            : 'คุณลูกค้า';


        // =================================================
        // รายการ Payment
        // =================================================

        const paymentsList =
          d.payments ||
          d.rental_contract?.payments ||
          [];


        // =================================================
        // หา Payment ของ "ขากลับ"
        // =================================================

        const returnPayment =
          paymentsList.find((p: any) => {
            const pType = String(
              p.payment_type ||
              p.PaymentType ||
              ''
            ).toLowerCase();


            return (
              pType.includes('return') ||
              pType.includes('ขากลับ')
            );
          });


        // =================================================
        // ยอดเงินจริงของ Payment ขากลับ
        // =================================================

        const finalAmount =
          returnPayment
            ? Number(
                returnPayment.total_amount ??
                returnPayment.TotalAmount ??
                0
              )
            : 0;


        // =================================================
        // ป้องกัน NaN
        // =================================================

        const safeFinalAmount =
          Number.isFinite(finalAmount)
            ? finalAmount
            : 0;


        // =================================================
        // Debug
        // =================================================

        console.log(
          '========== INVOICE DEBUG =========='
        );

        console.log(
          'Contract / Booking ID:',
          idToFetch
        );

        console.log(
          'Payments:',
          paymentsList
        );

        console.log(
          'Return Payment:',
          returnPayment
        );

        console.log(
          'Final Amount:',
          safeFinalAmount
        );

        console.log(
          '===================================='
        );


        // =================================================
        // สร้าง Invoice ใหม่จากข้อมูล Backend
        // =================================================

        setInvoice({
          contractNo:
            d.rental_contract_id ||
            queryContractId ||
            'RC-2026-001',

          bookingId:
            d.booking_id ||
            queryBookingId ||
            'BK-2026-001',

          plateNo:
            d.car?.license_plate ||
            '1กข-9999',

          carModel:
            carModelName,

          customerName:
            cName,

          paymentPhase:
            'สรุปยอดขากลับและคืนมัดจำ',

          paymentMethod:
            returnPayment?.payment_method ||
            returnPayment?.PaymentMethod ||
            'เงินสด',

          processedBy:
            'ระบบอัตโนมัติ',

          paidAt:
            new Date().toLocaleDateString(
              'th-TH',
              {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }
            ),

          returnUrl:
            `/payment?booking_id=${
              d.booking_id ||
              queryBookingId
            }&tab=1`,

          items: [
            {
              description:
                safeFinalAmount > 0
                  ? `ค่าใช้จ่ายเพิ่มเติมการคืนรถ (${carModelName})`
                  : `สรุปยอดขากลับ ${carModelName} (ไม่มีค่าใช้จ่ายเพิ่มเติม)`,

              quantity:
                '1 รายการ',

              unitPrice:
                safeFinalAmount,

              totalPrice:
                safeFinalAmount,
            },
          ],

          // =============================================
          // สำคัญที่สุด
          // ยอด Grand Total ใช้ยอดจาก Backend
          // =============================================

          totalAmount:
            safeFinalAmount,
        });
      })


      .catch((err) => {
        console.error(
          'Failed to fetch invoice data:',
          err
        );
      })


      .finally(() => {
        setLoading(false);
      });


  }, [
    queryContractId,
    queryBookingId,
  ]);


  // ===================================================
  // Loading Screen
  // ===================================================

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '100vh',
          bgcolor: '#0f172a',
        }}
      >
        <CircularProgress color="error" />
      </Box>
    );
  }


  // ===================================================
  // Invoice UI
  // ===================================================

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: '#f1f5f9',
        py: {
          xs: 2,
          md: 6,
        },
        fontFamily:
          'Kanit, Inter, sans-serif',
      }}
    >

      {/* =================================================
          Print CSS
      ================================================= */}

      <style>
        {`
          @media print {

            body * {
              visibility: hidden;
            }

            #printable-invoice,
            #printable-invoice * {
              visibility: visible;
            }

            #printable-invoice {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              margin: 0;
              padding: 0;
              box-shadow: none !important;
              border: none !important;
            }

            .no-print {
              display: none !important;
            }
          }
        `}
      </style>


      <Box
        sx={{
          maxWidth: 900,
          mx: 'auto',
          px: {
            xs: 2,
            md: 0,
          },
        }}
      >


        {/* =================================================
            Top Control Bar
        ================================================= */}

        <Box
          className="no-print"
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 3,
          }}
        >

          {/* Back Button */}

          <Button
            variant="outlined"
            startIcon={<HomeIcon />}
            onClick={() => {
              const targetUrl =
                invoice.returnUrl ||
                `/payment?booking_id=${
                  queryBookingId ||
                  invoice.bookingId
                }&tab=1`;

              navigate(targetUrl);
            }}
            sx={{
              borderRadius: 2.5,
              textTransform: 'none',
              color: '#334155',
              borderColor: '#cbd5e1',
              bgcolor: '#ffffff',
              fontWeight: 700,
              px: 2.5,
              py: 1,
              boxShadow:
                '0 1px 2px rgba(0,0,0,0.02)',

              '&:hover': {
                bgcolor: '#f8fafc',
                borderColor: '#94a3b8',
              },
            }}
          >
            ย้อนกลับ
          </Button>


          {/* Print Button */}

          <Button
            variant="contained"
            startIcon={<PrintIcon />}
            onClick={() => window.print()}
            sx={{
              bgcolor: '#e11d48',
              borderRadius: 2.5,
              textTransform: 'none',
              fontWeight: 700,
              px: 3,
              py: 1,
              boxShadow:
                '0 4px 12px rgba(225, 29, 72, 0.25)',

              '&:hover': {
                bgcolor: '#be123c',
              },
            }}
          >
            พิมพ์เอกสาร / บันทึกเป็น PDF
          </Button>

        </Box>


        {/* =================================================
            Invoice Paper
        ================================================= */}

        <Paper
          id="printable-invoice"
          elevation={0}
          sx={{
            p: {
              xs: 3,
              md: 6,
            },

            borderRadius: 4,

            bgcolor: '#ffffff',

            border:
              '1px solid #e2e8f0',

            boxShadow:
              '0 10px 30px rgba(0,0,0,0.04)',

            position: 'relative',

            overflow: 'hidden',
          }}
        >


          {/* Top Red Line */}

          <Box
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 6,
              bgcolor: '#e11d48',
            }}
          />


          {/* =================================================
              Header
          ================================================= */}

          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              mb: 4,
              mt: 1,
            }}
          >

            {/* Company */}

            <Box>

              <Typography
                variant="h4"
                sx={{
                  fontWeight: 900,
                  color: '#0f172a',
                  letterSpacing: '-0.5px',
                  fontFamily:
                    'Kanit, sans-serif',
                }}
              >
                CARRENT
                <span
                  style={{
                    color: '#e11d48',
                  }}
                >
                  .
                </span>
              </Typography>


              <Typography
                variant="body2"
                sx={{
                  fontWeight: 700,
                  color: '#334155',
                  mt: 0.5,
                }}
              >
                บริษัท คาร์เรนต์ เซอร์วิสเซส
                (ประเทศไทย) จำกัด
                (สาขามทส. นครราชสีมา)
              </Typography>


              <Typography
                variant="caption"
                sx={{
                  color: '#64748b',
                  display: 'block',
                  maxWidth: 380,
                  lineHeight: 1.5,
                  mt: 0.5,
                }}
              >
                เลขที่ 111 อาคารนวัตกรรม ชั้น 1
                ถนนมหาวิทยาลัย ตำบลสุรนารี
                อำเภอเมืองนครราชสีมา
                นครราชสีมา 30000
              </Typography>


              <Typography
                variant="caption"
                sx={{
                  color: '#64748b',
                  display: 'block',
                  mt: 0.5,
                }}
              >
                โทร: 044-224-9999 •
                อีเมล: contact@currentservices.co.th
              </Typography>

            </Box>


            {/* Invoice Status */}

            <Box
              sx={{
                textAlign: 'right',
              }}
            >

              <Chip
                icon={
                  <CheckCircleIcon
                    sx={{
                      '&&': {
                        color: '#16a34a',
                      },
                    }}
                  />
                }
                label="ชำระเงินสำเร็จ (PAID)"
                sx={{
                  bgcolor: '#f0fdf4',
                  color: '#15803d',
                  fontWeight: 800,
                  mb: 1.5,
                  px: 1,
                  borderRadius: 2,
                }}
              />


              <Typography
                variant="h6"
                sx={{
                  fontWeight: 800,
                  color: '#0f172a',
                  fontFamily:
                    'Kanit, sans-serif',
                }}
              >
                ใบเสร็จรับเงิน
              </Typography>


              <Typography
                variant="body2"
                sx={{
                  color: '#475569',
                  fontWeight: 600,
                  mt: 0.5,
                }}
              >
                เลขที่:{' '}
                <span
                  style={{
                    fontFamily:
                      'Inter, sans-serif',
                  }}
                >
                  INV-2026-89221
                </span>
              </Typography>


              <Typography
                variant="caption"
                sx={{
                  color: '#64748b',
                  display: 'block',
                }}
              >
                วันที่ออกเอกสาร:{' '}
                {invoice.paidAt}
              </Typography>

            </Box>

          </Box>


          <Divider
            sx={{
              mb: 4,
              borderColor: '#f1f5f9',
            }}
          />


          {/* =================================================
              Customer & Vehicle
          ================================================= */}

          <Grid
            container
            spacing={3}
            sx={{
              mb: 4,
              bgcolor: '#f8fafc',
              p: 3,
              borderRadius: 3,
              border:
                '1px solid #f1f5f9',
            }}
          >

            {/* Customer */}

            <Grid
              size={{
                xs: 12,
                sm: 6,
              }}
            >

              <Typography
                variant="caption"
                sx={{
                  color: '#94a3b8',
                  fontWeight: 700,
                  textTransform:
                    'uppercase',
                  letterSpacing: '0.5px',
                  display: 'block',
                  mb: 0.5,
                }}
              >
                ข้อมูลลูกค้า / ผู้เช่า
              </Typography>


              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 800,
                  color: '#0f172a',
                }}
              >
                {invoice.customerName}
              </Typography>


              <Typography
                variant="body2"
                sx={{
                  color: '#475569',
                  mt: 0.5,
                }}
              >
                รหัสการจอง:{' '}
                <b
                  style={{
                    fontFamily:
                      'Inter, sans-serif',
                  }}
                >
                  #{invoice.bookingId}
                </b>
              </Typography>


              <Typography
                variant="body2"
                sx={{
                  color: '#475569',
                }}
              >
                ช่องทางชำระเงิน:{' '}
                {invoice.paymentMethod}
              </Typography>

            </Grid>


            {/* Vehicle */}

            <Grid
              size={{
                xs: 12,
                sm: 6,
              }}
              sx={{
                textAlign: {
                  xs: 'left',
                  sm: 'right',
                },
              }}
            >

              <Typography
                variant="caption"
                sx={{
                  color: '#94a3b8',
                  fontWeight: 700,
                  textTransform:
                    'uppercase',
                  letterSpacing: '0.5px',
                  display: 'block',
                  mb: 0.5,
                }}
              >
                ข้อมูลยานพาหนะ
              </Typography>


              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 800,
                  color: '#0f172a',
                }}
              >
                {invoice.carModel}
              </Typography>


              <Typography
                variant="body2"
                sx={{
                  color: '#475569',
                  mt: 0.5,
                }}
              >
                ทะเบียนรถ:{' '}
                <b
                  style={{
                    fontFamily:
                      'Inter, sans-serif',
                  }}
                >
                  {invoice.plateNo}
                </b>
              </Typography>


              <Typography
                variant="body2"
                sx={{
                  color: '#475569',
                }}
              >
                ประเภทรายการ:{' '}
                {invoice.paymentPhase}
              </Typography>

            </Grid>

          </Grid>


          {/* =================================================
              Items Table
          ================================================= */}

          <TableContainer
            component={Box}
            sx={{
              mb: 4,
              borderRadius: 2,
              overflow: 'hidden',
              border:
                '1px solid #e2e8f0',
            }}
          >

            <Table size="small">

              <TableHead
                sx={{
                  bgcolor: '#0f172a',
                }}
              >

                <TableRow>

                  <TableCell
                    sx={{
                      fontWeight: 700,
                      color: '#ffffff',
                      py: 1.5,
                      pl: 2.5,
                      fontFamily:
                        'Kanit, sans-serif',
                    }}
                  >
                    รายการ (Description)
                  </TableCell>


                  <TableCell
                    align="center"
                    sx={{
                      fontWeight: 700,
                      color: '#ffffff',
                      py: 1.5,
                      fontFamily:
                        'Kanit, sans-serif',
                    }}
                  >
                    จำนวน
                  </TableCell>


                  <TableCell
                    align="right"
                    sx={{
                      fontWeight: 700,
                      color: '#ffffff',
                      py: 1.5,
                      fontFamily:
                        'Kanit, sans-serif',
                    }}
                  >
                    ราคาต่อหน่วย
                  </TableCell>


                  <TableCell
                    align="right"
                    sx={{
                      fontWeight: 700,
                      color: '#ffffff',
                      py: 1.5,
                      pr: 2.5,
                      fontFamily:
                        'Kanit, sans-serif',
                    }}
                  >
                    จำนวนเงิน (THB)
                  </TableCell>

                </TableRow>

              </TableHead>


              <TableBody>

                {invoice.items &&
                invoice.items.length > 0 ? (

                  invoice.items.map(
                    (item, idx) => (

                      <TableRow
                        key={idx}
                        sx={{
                          '&:hover': {
                            bgcolor:
                              '#f8fafc',
                          },
                        }}
                      >

                        <TableCell
                          sx={{
                            py: 2,
                            pl: 2.5,
                            fontWeight: 600,
                            color: '#1e293b',
                          }}
                        >
                          {item.description}
                        </TableCell>


                        <TableCell
                          align="center"
                          sx={{
                            py: 2,
                            color: '#475569',
                          }}
                        >
                          {item.quantity}
                        </TableCell>


                        <TableCell
                          align="right"
                          sx={{
                            py: 2,
                            color: '#475569',
                            fontFamily:
                              'Inter, sans-serif',
                          }}
                        >
                          ฿
                          {item.unitPrice.toLocaleString(
                            'en-US',
                            {
                              minimumFractionDigits: 2,
                            }
                          )}
                        </TableCell>


                        <TableCell
                          align="right"
                          sx={{
                            py: 2,
                            pr: 2.5,
                            fontWeight: 700,
                            color: '#0f172a',
                            fontFamily:
                              'Inter, sans-serif',
                          }}
                        >
                          ฿
                          {item.totalPrice.toLocaleString(
                            'en-US',
                            {
                              minimumFractionDigits: 2,
                            }
                          )}
                        </TableCell>

                      </TableRow>

                    )
                  )

                ) : (

                  <TableRow>

                    <TableCell
                      colSpan={4}
                      align="center"
                      sx={{
                        py: 4,
                        color: '#94a3b8',
                      }}
                    >
                      ไม่พบรายการชำระเงิน
                    </TableCell>

                  </TableRow>

                )}

              </TableBody>

            </Table>

          </TableContainer>


          {/* =================================================
              Total Calculation
          ================================================= */}

          <Box
            sx={{
              display: 'flex',
              flexDirection: {
                xs: 'column',
                md: 'row',
              },
              justifyContent:
                'space-between',
              alignItems: 'center',
              bgcolor: '#f8fafc',
              p: 3,
              borderRadius: 3,
              mb: 4,
              border:
                '1px solid #e2e8f0',
              gap: 2,
            }}
          >

            {/* Baht Text */}

            <Box>

              <Typography
                variant="caption"
                sx={{
                  color: '#64748b',
                  fontWeight: 700,
                  display: 'block',
                  mb: 0.5,
                }}
              >
                จำนวนเงินรวมตัวหนังสือ
                (Baht Text):
              </Typography>


              <Typography
                variant="body1"
                sx={{
                  fontWeight: 700,
                  color: '#0f172a',
                  fontStyle: 'italic',
                  letterSpacing: '0.2px',
                }}
              >
                {ThaiBahtText(
                  invoice.totalAmount
                )}
              </Typography>

            </Box>


            {/* Grand Total */}

            <Box
              sx={{
                textAlign: {
                  xs: 'left',
                  md: 'right',
                },
                minWidth: 220,
              }}
            >

              <Typography
                variant="caption"
                sx={{
                  color: '#64748b',
                  fontWeight: 700,
                  display: 'block',
                }}
              >
                ยอดรวมสุทธิ (Grand Total)
              </Typography>


              <Typography
                variant="h4"
                sx={{
                  fontWeight: 900,
                  color: '#0f172a',
                  fontFamily:
                    'Inter, sans-serif',
                  mt: 0.5,
                  letterSpacing:
                    '-0.5px',
                }}
              >
                ฿{' '}
                {Number(
                  invoice.totalAmount || 0
                ).toLocaleString(
                  'en-US',
                  {
                    minimumFractionDigits: 2,
                  }
                )}
              </Typography>

            </Box>

          </Box>


          {/* =================================================
              Footer
          ================================================= */}

          <Box
            sx={{
              textAlign: 'center',
              borderTop:
                '1px solid #f1f5f9',
              pt: 3,
              mt: 3,
            }}
          >

            <Typography
              variant="caption"
              sx={{
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent:
                  'center',
                gap: 1,
              }}
            >

              <ReceiptIcon
                sx={{
                  fontSize: 16,
                }}
              />

              เอกสารอิเล็กทรอนิกส์ออกโดย
              ระบบอัตโนมัติของบริษัท
              คาร์เรนต์ เซอร์วิสเซส
              (ประเทศไทย) จำกัด •
              ขอบคุณที่ไว้วางใจใช้บริการ

            </Typography>

          </Box>

        </Paper>

      </Box>

    </Box>
  );
}