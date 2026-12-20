/**
 * Unified Invoice Generation Module
 * Supports: Paddle Purchase, Deposit/Full Payment (Camel), Wallet Top-Up
 * Features: Print, PDF Export, Preview
 */

import { parseMoneyValue, toMoneyNumber } from "./moneyParse";

// ============================================================================
// TYPES
// ============================================================================

export type InvoiceLine = {
  descriptionAr: string;
  descriptionEn: string;
  qty: number;
  priceSar: number;
};

// Paddle Invoice Input
export type PaddleInvoiceInput = {
  invoiceNo: string;
  date: string;
  auctionId?: string;
  auctionTitle?: string;
  clientName?: string;
  clientMobile?: string;
  clientAddress?: string;
  companyName?: string;
  companyCr?: string;
  companyVat?: string;
  paddleTypeLabelAr: string;
  paddleTypeLabelEn: string;
  lines: InvoiceLine[];
  vatRate?: number;
};

// Deposit/Full Payment Invoice Input (Camel)
export type DepositInvoiceInput = {
  invoiceNo: string;
  date: string;
  clientName?: string;
  clientMobile?: string;
  clientAddress?: string;
  companyName?: string;
  companyCr?: string;
  companyVat?: string;
  animalType: "camel";
  animalTypeLabel?: string;
  referenceNo?: string;
  animalValue: number;
  depositAmount: number;
  depositPaid: number;
  remainingAmount: number;
  paymentType: "deposit" | "full";
  vatRate?: number;
};

// Wallet Top-Up Invoice Input
export type WalletTopUpInvoiceInput = {
  invoiceNo: string;
  transactionDate: string;
  clientName?: string;
  clientMobile?: string;
  walletId?: string;
  paymentMethod: string;
  referenceNumber?: string;
  transactionStatus: string;
  topUpAmount: number;
  fees?: number;
  availableBalance?: number;
};

export type MarketTransactionInvoiceInput = {
  invoiceNo: string;
  date: string;
  title?: string;
  transactionType?: string;
  paymentType?: string;
  status?: string;
  buyerName?: string;
  buyerMobile?: string;
  sellerName?: string;
  sellerMobile?: string;
  baseAmount?: number;
  commissionAmount?: number;
  commissionPercentage?: number;
  taxAmount?: number;
  taxPercentage?: number;
  paidAmount?: number;
  remainingAmount?: number;
  totalAmount?: number;
  direction: "purchase" | "sale";
};

// ============================================================================
// HELPERS
// ============================================================================

const escapeHtml = (value: string) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const formatSar = (value: number) => {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toLocaleString("en-US")} SAR`;
};

const formatDate = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-GB").replace(/\//g, "-");
  } catch {
    return dateStr;
  }
};

// ============================================================================
// SHARED STYLES
// ============================================================================

const getBaseStyles = () => `
  :root{
    --brand:#0A6E5A;
    --brand2:#0F8B72;
    --text:#111827;
    --muted:#6B7280;
    --border:#E5E7EB;
    --bg:#F8FAFC;
  }

  *{box-sizing:border-box}

  body{
    margin:0;
    font-family: 'Tajawal', sans-serif;
    background: var(--bg);
    color: var(--text);
  }

  .actions{
    position:sticky;
    top:0;
    z-index:100;
    padding:12px;
    display:flex;
    justify-content:center;
    gap:10px;
    border-bottom:1px solid var(--border);
    background:#fff;
  }
  .btn{
    padding:10px 16px;
    border-radius:10px;
    font-weight:700;
    border:1px solid var(--border);
    cursor:pointer;
    background:white;
    display:inline-flex;
    align-items:center;
    gap:6px;
    transition:all 0.2s;
  }
  .btn:hover{
    transform:translateY(-1px);
    box-shadow:0 4px 12px rgba(0,0,0,0.1);
  }
  .btn.primary{
    background:linear-gradient(135deg,var(--brand),var(--brand2));
    color:white;
    border:none;
  }
  .btn.secondary{
    background:#fff;
    color:var(--brand);
    border:1px solid var(--brand);
  }

  .page{
    width:210mm;
    min-height:297mm;
    margin:20px auto;
    background:white;
    padding:18mm 16mm;
    border-radius:14px;
    border:1px solid var(--border);
    box-shadow:0 4px 20px rgba(0,0,0,0.08);
  }

  .header{
    display:flex;
    justify-content:space-between;
    align-items:center;
    border-bottom:2px solid var(--border);
    padding-bottom:14px;
  }

  .brand{
    display:flex;
    align-items:center;
    gap:12px;
  }

  .logo{
    width:64px;
    height:64px;
    object-fit:contain;
    border-radius:12px;
    border:1px solid var(--border);
    padding:6px;
  }

  h1{
    margin:0;
    font-size:22px;
  }

  .subtitle{
    color:var(--muted);
    font-size:13px;
  }

  .invoice-meta{
    text-align:left;
    direction:ltr;
    font-size:13px;
    color:var(--muted);
  }

  section{ margin-top:18px; }

  .card{
    border:1px solid var(--border);
    border-radius:14px;
    padding:12px;
  }

  .grid{
    display:grid;
    grid-template-columns:1fr 1fr;
    gap:14px;
  }

  h3{
    margin:0 0 10px 0;
    font-size:14px;
    color:var(--brand);
  }

  .kv{
    display:grid;
    grid-template-columns:150px 1fr;
    gap:8px;
    font-size:13px;
  }

  .k{color:var(--muted)}
  .v{font-weight:700}

  table{
    width:100%;
    border-collapse:collapse;
    font-size:13px;
    margin-top:10px;
  }
  th,td{
    border:1px solid var(--border);
    padding:10px;
  }
  th{
    background:#F3F4F6;
    font-weight:800;
  }
  .num{
    text-align:left;
    direction:ltr;
    font-weight:700;
  }

  .totals{
    width:320px;
    margin-top:12px;
    margin-right:auto;
    border:1px solid var(--border);
    border-radius:14px;
    padding:12px;
    font-size:13px;
  }

  .totals div{
    display:flex;
    justify-content:space-between;
    margin:6px 0;
  }

  .grand{
    border-top:1px dashed var(--border);
    padding-top:10px;
    font-weight:800;
    font-size:15px;
  }

  .conditions{
    margin-top:20px;
    background:rgba(10,110,90,.05);
    border:1px solid rgba(10,110,90,.3);
    border-radius:14px;
    padding:12px;
    font-size:13px;
  }

  .conditions ul{
    margin:0;
    padding-right:18px;
    line-height:1.7;
  }

  .footer{
    margin-top:40px;
    border-top:2px solid var(--border);
    padding-top:14px;
    text-align:center;
    font-size:13px;
    color:var(--muted);
  }

  @media print{
    body{background:white}
    .actions{display:none!important}
    .page{ margin:0; border:none; border-radius:0; box-shadow:none; }
  }
`;

const getActionButtons = (pdfFileName: string) => `
<div class="actions">
  <button class="btn primary" onclick="safePrint(event)">
    <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z"/></svg>
    طباعة | Print
  </button>
  <button class="btn secondary" onclick="downloadPDF('${pdfFileName}', event)">
    <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
    PDF تحميل
  </button>
</div>
`;

const getPdfScript = () => `
<script>
function safePrint(ev){
  try{
    if (ev && ev.preventDefault) ev.preventDefault();
    window.focus();
    setTimeout(() => window.print(), 50);
  }catch(e){
    try{ window.print(); }catch{}
  }
}

function __loadScriptOnce(url){
  return new Promise((resolve, reject) => {
    try{
      if (document.querySelector('script[data-invoice-src="'+url+'"]')) {
        resolve(true);
        return;
      }
      const s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.defer = true;
      s.setAttribute('data-invoice-src', url);
      s.onload = () => resolve(true);
      s.onerror = () => reject(new Error('load_failed:'+url));
      document.head.appendChild(s);
    }catch(err){
      reject(err);
    }
  });
}

async function __ensurePdfLibs(){
  if (window.html2canvas && window.jspdf && window.jspdf.jsPDF) return true;

  const html2canvasUrls = [
    'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
    'https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js'
  ];
  const jspdfUrls = [
    'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
    'https://unpkg.com/jspdf@2.5.1/dist/jspdf.umd.min.js'
  ];

  let html2Loaded = false;
  for (const u of html2canvasUrls) {
    try { await __loadScriptOnce(u); html2Loaded = true; break; } catch(e) {}
  }

  let jspdfLoaded = false;
  for (const u of jspdfUrls) {
    try { await __loadScriptOnce(u); jspdfLoaded = true; break; } catch(e) {}
  }

  return Boolean(html2Loaded && jspdfLoaded && window.html2canvas && window.jspdf && window.jspdf.jsPDF);
}

async function downloadPDF(fileName, ev) {
  const btn = ev && ev.target ? ev.target.closest('button') : null;
  const ok = await __ensurePdfLibs();
  if (!ok) {
    alert('تعذر تحميل أدوات إنشاء PDF أونلاين. استخدم زر الطباعة ثم احفظ كـ PDF.');
    return;
  }

  const originalText = btn.innerHTML;
  btn.innerHTML = '<span>جاري التحميل...</span>';
  btn.disabled = true;
  
  try {
    const element = document.querySelector('.page');
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff'
    });
    
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF('p', 'mm', 'a4');
    const imgData = canvas.toDataURL('image/png');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    
    let heightLeft = pdfHeight;
    let position = 0;
    const pageHeight = pdf.internal.pageSize.getHeight();
    
    pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
    heightLeft -= pageHeight;
    
    while (heightLeft > 0) {
      position = heightLeft - pdfHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
      heightLeft -= pageHeight;
    }
    
    pdf.save(fileName);
  } catch (err) {
    console.error('PDF generation error:', err);
    alert('حدث خطأ أثناء إنشاء ملف PDF. جرّب الطباعة ثم حفظ PDF.');
  } finally {
    if (btn) {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  }
}
</script>
`;

const getFooter = () => `
<footer class="footer">
  <b>For Inquiries | للاستفسار</b><br>
  Qawafel - قوافل<br>
  Website: qawafel.sa | Email: info@qawafel.sa
</footer>
`;

// ============================================================================
// 1. PADDLE PURCHASE INVOICE
// ============================================================================

export const buildPaddleInvoiceHtml = (input: PaddleInvoiceInput) => {
  const vatRate = input.vatRate ?? 0;
  const subTotal = input.lines.reduce(
    (sum, l) =>
      sum + (Number.isFinite(l.priceSar) ? l.priceSar : 0) * (l.qty || 0),
    0,
  );
  const vat = subTotal * vatRate;
  const total = subTotal + vat;

  const companyName = escapeHtml(input.companyName ?? "شركة جينات الحيوان");
  const companyCr = escapeHtml(input.companyCr ?? "123456789");
  const companyVat = escapeHtml(input.companyVat ?? "987654321");

  const clientName = escapeHtml(input.clientName ?? "—");
  const clientMobile = escapeHtml(input.clientMobile ?? "—");
  const clientAddress = escapeHtml(
    input.clientAddress ?? "Saudi Arabia - المملكة العربية السعودية",
  );

  const invoiceNo = escapeHtml(input.invoiceNo);
  const date = formatDate(input.date);

  const paddleTypeAr = escapeHtml(input.paddleTypeLabelAr);
  const paddleTypeEn = escapeHtml(input.paddleTypeLabelEn);

  const rows = input.lines
    .map((l) => {
      const qty = Number.isFinite(l.qty) ? l.qty : 0;
      const price = Number.isFinite(l.priceSar) ? l.priceSar : 0;
      const rowTotal = qty * price;
      return `
        <tr>
          <td>
            ${escapeHtml(l.descriptionEn)}<br>
            ${escapeHtml(l.descriptionAr)}<br>
            <b>Type:</b> ${paddleTypeEn} | ${paddleTypeAr}
          </td>
          <td class="num">${qty}</td>
          <td class="num">${formatSar(price)}</td>
          <td class="num">${formatSar(rowTotal)}</td>
        </tr>
      `;
    })
    .join("\n");

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>Qawafel Invoice | فاتورة قوافل - شراء مضرب</title>
  <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>${getBaseStyles()}</style>
</head>
<body>

${getActionButtons(`invoice-paddle-${invoiceNo}.pdf`)}

<main class="page" id="invoice-content">
  <div class="header">
    <div class="brand">
      <img src="/ataya-logo.png" class="logo" alt="Qawafel Logo" onerror="this.style.display='none'">
      <div>
        <h1>Qawafel | قوافل</h1>
        <div class="subtitle">Invoice – فاتورة شراء مضرب</div>
      </div>
    </div>
    <div class="invoice-meta">
      <div><b>Invoice No:</b> ${invoiceNo}</div>
      <div><b>Date:</b> ${date}</div>
    </div>
  </div>

  <section class="grid">
    <div class="card">
      <h3>Company Information | معلومات الشركة</h3>
      <div class="kv">
        <div class="k">Company Name</div><div class="v">${companyName}</div>
        <div class="k">CR Number</div><div class="v">${companyCr}</div>
        <div class="k">VAT Number</div><div class="v">${companyVat}</div>
      </div>
    </div>
    <div class="card">
      <h3>Client Information | معلومات العميل</h3>
      <div class="kv">
        <div class="k">Name</div><div class="v">${clientName}</div>
        <div class="k">Mobile</div><div class="v">${clientMobile}</div>
        <div class="k">Address</div><div class="v">${clientAddress}</div>
      </div>
    </div>
  </section>

  <section>
    <h3>Payment Details | تفاصيل الدفع</h3>
    <table>
      <thead>
        <tr>
          <th>الوصف | Description</th>
          <th>Qty</th>
          <th>Price</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>

    <div class="totals">
      <div><span>Subtotal</span><span class="num">${formatSar(subTotal)}</span></div>
      <div><span>VAT (${vatRate * 100}%)</span><span class="num">${formatSar(vat)}</span></div>
      <div class="grand"><span>Total</span><span class="num">${formatSar(total)}</span></div>
    </div>
  </section>

  <section class="conditions">
    <h3>Bid Paddle Terms | شروط المضرب</h3>
    <ul>
      <li>The paddle is recorded as a pending wallet balance.</li>
      <li>في حال عدم إرساء المزاد يتم استرداد المبلغ إلى المحفظة.</li>
      <li>If the auction is awarded, the paddle value is deducted from the total auction amount.</li>
    </ul>
  </section>

  ${getFooter()}
</main>

${getPdfScript()}
</body>
</html>`;
};

// ============================================================================
// 2. DEPOSIT / FULL PAYMENT INVOICE (CAMEL)
// ============================================================================

export const buildDepositInvoiceHtml = (input: DepositInvoiceInput) => {
  const companyName = escapeHtml(input.companyName ?? "شركة جينات الحيوان");
  const companyCr = escapeHtml(input.companyCr ?? "123456789");
  const companyVat = escapeHtml(input.companyVat ?? "987654321");

  const clientName = escapeHtml(input.clientName ?? "—");
  const clientMobile = escapeHtml(input.clientMobile ?? "—");
  const clientAddress = escapeHtml(
    input.clientAddress ?? "Saudi Arabia - المملكة العربية السعودية",
  );

  const invoiceNo = escapeHtml(input.invoiceNo);
  const date = formatDate(input.date);

  const animalType = "Camel - إبل";
  const animalTypeLabel = escapeHtml(input.animalTypeLabel ?? animalType);
  const referenceNo = escapeHtml(input.referenceNo ?? "—");

  const animalValue = input.animalValue ?? 0;
  const depositPaid = input.depositPaid ?? 0;
  const remainingAmount = input.remainingAmount ?? 0;

  const isFullPayment = input.paymentType === "full";
  const invoiceTitle = isFullPayment
    ? "فاتورة دفع كامل - إبل"
    : "فاتورة عربون شراء إبل";

  const invoiceTitleEn = isFullPayment
    ? "Camel Full Payment Invoice"
    : "Camel Purchase Deposit";

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>Ataya Invoice | ${invoiceTitle}</title>
  <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>${getBaseStyles()}</style>
</head>
<body>

${getActionButtons(`invoice-deposit-${invoiceNo}.pdf`)}

<main class="page" id="invoice-content">
  <div class="header">
    <div class="brand">
      <img src="/ataya-logo.png" class="logo" alt="Qawafel Logo" onerror="this.style.display='none'">
      <div>
        <h1>Qawafel | قوافل</h1>
        <div class="subtitle">${invoiceTitleEn} – ${invoiceTitle}</div>
      </div>
    </div>
    <div class="invoice-meta">
      <div><b>Invoice No:</b> ${invoiceNo}</div>
      <div><b>Date:</b> ${date}</div>
    </div>
  </div>

  <section class="grid">
    <div class="card">
      <h3>Company Information | معلومات الشركة</h3>
      <div class="kv">
        <div class="k">Company Name</div><div class="v">${companyName}</div>
        <div class="k">CR Number</div><div class="v">${companyCr}</div>
        <div class="k">VAT Number</div><div class="v">${companyVat}</div>
      </div>
    </div>
    <div class="card">
      <h3>Client Information | معلومات العميل</h3>
      <div class="kv">
        <div class="k">Name</div><div class="v">${clientName}</div>
        <div class="k">Mobile</div><div class="v">${clientMobile}</div>
        <div class="k">Address</div><div class="v">${clientAddress}</div>
      </div>
    </div>
  </section>

  <section>
    <h3>Camel Information | معلومات الإبل</h3>
    <div class="card">
      <div class="kv">
        <div class="k">Animal Type</div><div class="v">${animalTypeLabel}</div>
        <div class="k">Reference / Auction No</div><div class="v">${referenceNo}</div>
        <div class="k">Camel Value</div><div class="v">${formatSar(animalValue)}</div>
      </div>
    </div>
  </section>

  <section>
    <h3>${isFullPayment ? "Payment Details | تفاصيل الدفع" : "Deposit Details | تفاصيل العربون"}</h3>
    <table>
      <thead>
        <tr>
          <th>Amount</th>
          <th>الوصف | Description</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="num">${formatSar(depositPaid)}</td>
          <td>${isFullPayment ? "Full Payment | دفعة كاملة" : "عربون شراء إبل | Camel Purchase Deposit"}</td>
        </tr>
      </tbody>
    </table>

    <div class="totals" style="width:100%;max-width:400px;">
      <div><span>Total Camel Value</span><span class="num">${formatSar(animalValue)}</span></div>
      <div><span>${isFullPayment ? "Paid" : "Deposit Paid"}</span><span class="num">${formatSar(depositPaid)}</span></div>
      <div class="grand"><span>Remaining Amount</span><span class="num">${formatSar(remainingAmount)}</span></div>
    </div>
  </section>

  <section class="conditions">
    <h3>Terms & Conditions | الشروط والأحكام</h3>
    <ul>
      <li>Camel value does not include platform commission (2.5%) and VAT applicable to the commission.</li>
      <li>قيمة الإبل غير شاملة لعمولة المنصة (2.5%) والضريبة المضافة على العمولة.</li>
      <li>The deposit will be refunded if the purchase is not completed.</li>
      <li>يتم استرداد العربون في حال عدم تأكيد البائع للصفقة.</li>
      <li>The seller will not receive the amount until confirming and completing the deal.</li>
      <li>لن يتم تسليم المبالغ وتأكيد استلامه وإتمام عملية النقل.</li>
    </ul>
  </section>

  ${getFooter()}
</main>

${getPdfScript()}
</body>
</html>`;
};

// ============================================================================
// 3. WALLET TOP-UP INVOICE
// ============================================================================

export const buildWalletTopUpInvoiceHtml = (input: WalletTopUpInvoiceInput) => {
  const clientName = escapeHtml(input.clientName ?? "—");
  const clientMobile = escapeHtml(input.clientMobile ?? "—");
  const walletId = escapeHtml(input.walletId ?? "—");

  const invoiceNo = escapeHtml(input.invoiceNo);
  const transactionDate = formatDate(input.transactionDate);

  const paymentMethod = escapeHtml(input.paymentMethod);
  const referenceNumber = escapeHtml(input.referenceNumber ?? "—");
  const transactionStatus = escapeHtml(input.transactionStatus);

  const topUpAmount = input.topUpAmount ?? 0;
  const fees = input.fees ?? 0;
  const availableBalance = input.availableBalance ?? topUpAmount;

  const statusColor =
    transactionStatus.toLowerCase().includes("complet") ||
    transactionStatus.includes("مكتمل")
      ? "#10B981"
      : "#F59E0B";

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>Qawafel Invoice | فاتورة شحن محفظة</title>
  <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>${getBaseStyles()}</style>
</head>
<body>

${getActionButtons(`invoice-wallet-${invoiceNo}.pdf`)}

<main class="page" id="invoice-content">
  <div class="header">
    <div class="brand">
      <img src="/ataya-logo.png" class="logo" alt="Qawafel Logo" onerror="this.style.display='none'">
      <div>
        <h1>Qawafel | قوافل</h1>
        <div class="subtitle">Wallet Top-Up Invoice – فاتورة شحن محفظة</div>
      </div>
    </div>
    <div class="invoice-meta">
      <div><b>Invoice No:</b> ${invoiceNo}</div>
      <div><b>Transaction Date:</b> ${transactionDate}</div>
    </div>
  </div>

  <section>
    <h3>Client Information | معلومات العميل</h3>
    <div class="card">
      <div class="kv">
        <div class="k">Name</div><div class="v">${clientName}</div>
        <div class="k">Mobile</div><div class="v">${clientMobile}</div>
        <div class="k">Wallet ID</div><div class="v">${walletId}</div>
      </div>
    </div>
  </section>

  <section>
    <h3>Transaction Details | تفاصيل العملية</h3>
    <div class="card">
      <div class="kv">
        <div class="k">Payment Method</div><div class="v">${paymentMethod}</div>
        <div class="k">Reference Number</div><div class="v">${referenceNumber}</div>
        <div class="k">Transaction Status</div><div class="v" style="color:${statusColor};">${transactionStatus}</div>
      </div>
    </div>
  </section>

  <section>
    <h3>Top-Up Details | تفاصيل الشحن</h3>
    <table>
      <thead>
        <tr>
          <th>Amount</th>
          <th>الوصف | Description</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="num">${formatSar(topUpAmount)}</td>
          <td>Wallet Balance Top-Up | شحن رصيد المحفظة</td>
        </tr>
      </tbody>
    </table>

    <div class="totals" style="width:100%;max-width:400px;">
      <div><span>Top-Up Amount</span><span class="num">${formatSar(topUpAmount)}</span></div>
      <div><span>Fees</span><span class="num">${formatSar(fees)}</span></div>
      <div class="grand"><span>Available Wallet Balance</span><span class="num">${formatSar(availableBalance)}</span></div>
    </div>
  </section>

  <section class="conditions">
    <h3>Wallet Terms | شروط شحن المحفظة</h3>
    <ul>
      <li>The amount will be added to the wallet as an available balance.</li>
      <li>يتم إضافة المبلغ إلى المحفظة كرصيد متاح.</li>
      <li>The total or partial wallet balance can be refunded through the wallet.</li>
      <li>يمكن استرداد الرصيد الإجمالي أو الجزئي من المحفظة.</li>
      <li>Wallet balance can be used for bidding, deposits, and purchases on Qawafel.</li>
      <li>يمكن استخدام رصيد المحفظة في المزايدات والعربونات وعمليات الشراء داخل منصة قوافل.</li>
    </ul>
  </section>

  ${getFooter()}
</main>

${getPdfScript()}
</body>
</html>`;
};

// ============================================================================
// WINDOW HELPERS
// ============================================================================

export const openInvoiceWindow = (html: string) => {
  try {
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const w = window.open(url, "_blank", "noopener,noreferrer");
    if (!w) {
      URL.revokeObjectURL(url);
      return false;
    }

    // Best-effort cleanup once the new window finishes loading.
    w.addEventListener("load", () => {
      URL.revokeObjectURL(url);
    });

    w.focus();
    return true;
  } catch {
    return false;
  }
};

// ============================================================================
// RESPONSE COERCERS
// ============================================================================

export const coercePaddleInvoiceInputFromResponse = (params: {
  purchaseResponse: any;
  fallback: Omit<PaddleInvoiceInput, "lines"> & { lines?: InvoiceLine[] };
}) => {
  const res = params.purchaseResponse ?? {};
  const data = res?.data ?? res;
  const purchase = data?.purchase ?? data?.data?.purchase ?? null;

  const invoiceNoRaw =
    purchase?.id ??
    data?.id ??
    data?.unique_id ??
    data?.data?.id ??
    data?.data?.unique_id ??
    `INV-${Date.now()}`;

  const createdAtRaw =
    purchase?.created_at ?? data?.created_at ?? data?.data?.created_at ?? null;
  const date = createdAtRaw
    ? new Date(createdAtRaw).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const amountRaw =
    purchase?.amount ?? data?.price_paddle ?? data?.data?.price_paddle ?? null;
  const amountSar = parseMoneyValue(amountRaw);

  const userName =
    data?.user?.name ?? data?.data?.user?.name ?? params.fallback.clientName;
  const userMobile =
    data?.user?.phone ??
    data?.data?.user?.phone ??
    params.fallback.clientMobile;

  const line: InvoiceLine = {
    descriptionEn: "Purchase of Bid Paddle",
    descriptionAr: "شراء مضرب مزاد",
    qty: 1,
    priceSar: amountSar !== undefined ? amountSar : 0,
  };

  return {
    ...params.fallback,
    invoiceNo: String(invoiceNoRaw),
    date,
    clientName: userName ?? params.fallback.clientName,
    clientMobile: userMobile ?? params.fallback.clientMobile,
    lines: params.fallback.lines ?? [line],
  } satisfies PaddleInvoiceInput;
};

export const coerceDepositInvoiceInputFromResponse = (params: {
  paymentResponse: any;
  offerData: any;
  paymentType: "deposit" | "full";
  fallback: Partial<DepositInvoiceInput>;
}) => {
  const res = params.paymentResponse ?? {};
  const offer = params.offerData ?? {};

  const data = res?.data ?? res;

  const invoiceNoRaw =
    data?.transaction_id ??
    data?.id ??
    offer?.id ??
    offer?.unique_id ??
    `HD-${Date.now()}`;

  const createdAtRaw = data?.created_at ?? offer?.created_at ?? null;
  const date = createdAtRaw
    ? new Date(createdAtRaw).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const animalType = "camel";
  const animalValue = toMoneyNumber(offer?.price ?? offer?.total_price, 0);
  const depositAmount = toMoneyNumber(offer?.deposit, 0);
  const paidAmount =
    params.paymentType === "full" ? animalValue : depositAmount;
  const remainingAmount = Math.max(0, animalValue - paidAmount);

  return {
    invoiceNo: String(invoiceNoRaw),
    date,
    animalType,
    animalTypeLabel:
      offer?.camel?.name ?? "إبل",
    referenceNo: offer?.unique_id ?? offer?.id ?? "—",
    animalValue,
    depositAmount,
    depositPaid: paidAmount,
    remainingAmount,
    paymentType: params.paymentType,
    clientName: params.fallback.clientName,
    clientMobile: params.fallback.clientMobile,
    ...params.fallback,
  } satisfies DepositInvoiceInput;
};

export const coerceWalletTopUpInvoiceInputFromResponse = (params: {
  topUpResponse: any;
  walletData?: any;
  fallback: Partial<WalletTopUpInvoiceInput>;
}) => {
  const res = params.topUpResponse ?? {};
  const wallet = params.walletData ?? {};

  const data = res?.data ?? res;

  const invoiceNoRaw =
    data?.transaction_id ?? data?.id ?? data?.unique_id ?? `WT-${Date.now()}`;

  const createdAtRaw = data?.created_at ?? data?.top_up_date ?? null;
  const transactionDate = createdAtRaw
    ? new Date(createdAtRaw).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const topUpAmount = toMoneyNumber(data?.amount, 0);
  const fees = toMoneyNumber(data?.fees, 0);
  const availableBalance = toMoneyNumber(
    wallet?.available_balance ?? data?.available_balance,
    topUpAmount,
  );

  const paymentMethodRaw = data?.payment_method ?? "—";
  const paymentMethod =
    paymentMethodRaw === "bank_transfer"
      ? "Bank Transfer - تحويل بنكي"
      : paymentMethodRaw === "online_payment"
        ? "Card Payment - الدفع بالبطاقة"
        : paymentMethodRaw === "apple_pay"
          ? "Apple Pay - آبل باي"
          : paymentMethodRaw;

  const statusRaw = data?.status ?? "completed";
  const transactionStatus =
    statusRaw === "completed"
      ? "Completed - مكتملة"
      : statusRaw === "pending"
        ? "Pending - قادم"
        : statusRaw;

  return {
    invoiceNo: String(invoiceNoRaw),
    transactionDate,
    topUpAmount,
    fees,
    availableBalance,
    paymentMethod,
    referenceNumber: data?.reference_number ?? data?.id ?? "—",
    transactionStatus,
    walletId: wallet?.wallet_id ?? data?.wallet_id ?? params.fallback.walletId,
    clientName: params.fallback.clientName,
    clientMobile: params.fallback.clientMobile,
    ...params.fallback,
  } satisfies WalletTopUpInvoiceInput;
};

export const buildMarketTransactionInvoiceHtml = (
  input: MarketTransactionInvoiceInput,
) => {
  const invoiceNo = escapeHtml(input.invoiceNo);
  const date = formatDate(input.date);

  const title = escapeHtml(input.title ?? "—");
  const transactionType = escapeHtml(input.transactionType ?? "—");
  const paymentType = escapeHtml(input.paymentType ?? "—");
  const status = escapeHtml(input.status ?? "—");

  const buyerName = escapeHtml(input.buyerName ?? "—");
  const buyerMobile = escapeHtml(input.buyerMobile ?? "—");
  const sellerName = escapeHtml(input.sellerName ?? "—");
  const sellerMobile = escapeHtml(input.sellerMobile ?? "—");

  const baseAmount = toMoneyNumber(input.baseAmount, 0);
  const commissionAmount = toMoneyNumber(input.commissionAmount, 0);
  const taxAmount = toMoneyNumber(input.taxAmount, 0);
  const paidAmount = toMoneyNumber(input.paidAmount, 0);
  const remainingAmount = toMoneyNumber(input.remainingAmount, 0);
  const totalAmount = toMoneyNumber(
    input.totalAmount,
    baseAmount + commissionAmount + taxAmount,
  );

  const commissionPctParsed = parseMoneyValue(input.commissionPercentage);
  const commissionPercentage =
    commissionPctParsed !== undefined
      ? `${commissionPctParsed.toLocaleString("en-US")}%`
      : "—";
  const taxPctParsed = parseMoneyValue(input.taxPercentage);
  const taxPercentage =
    taxPctParsed !== undefined
      ? `${taxPctParsed.toLocaleString("en-US")}%`
      : "—";

  const titleLabelAr =
    input.direction === "purchase" ? "بيانات المشتري" : "بيانات البائع";
  const titleLabelEn =
    input.direction === "purchase" ? "Buyer Information" : "Seller Information";

  const counterpartLabelAr =
    input.direction === "purchase" ? "بيانات البائع" : "بيانات المشتري";
  const counterpartLabelEn =
    input.direction === "purchase" ? "Seller Information" : "Buyer Information";

  const primaryName = input.direction === "purchase" ? buyerName : sellerName;
  const primaryMobile =
    input.direction === "purchase" ? buyerMobile : sellerMobile;
  const counterpartName =
    input.direction === "purchase" ? sellerName : buyerName;
  const counterpartMobile =
    input.direction === "purchase" ? sellerMobile : buyerMobile;

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>Qawafel Invoice | فاتورة عملية</title>
  <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>${getBaseStyles()}</style>
</head>
<body>

${getActionButtons(`invoice-market-${invoiceNo}.pdf`)}

<main class="page" id="invoice-content">
  <div class="header">
    <div class="brand">
      <img src="/ataya-logo.png" class="logo" alt="Qawafel Logo" onerror="this.style.display='none'">
      <div>
        <h1>Qawafel | قوافل</h1>
        <div class="subtitle">Market Transaction Invoice – فاتورة عملية</div>
      </div>
    </div>
    <div class="invoice-meta">
      <div><b>Invoice No:</b> ${invoiceNo}</div>
      <div><b>Date:</b> ${date}</div>
    </div>
  </div>

  <section>
    <h3>Transaction Summary | ملخص العملية</h3>
    <div class="card">
      <div class="kv">
        <div class="k">Title</div><div class="v">${title}</div>
        <div class="k">Type</div><div class="v">${transactionType}</div>
        <div class="k">Payment Type</div><div class="v">${paymentType}</div>
        <div class="k">Status</div><div class="v">${status}</div>
      </div>
    </div>
  </section>

  <section>
    <h3>${titleLabelEn} | ${titleLabelAr}</h3>
    <div class="card">
      <div class="kv">
        <div class="k">Name</div><div class="v">${primaryName}</div>
        <div class="k">Mobile</div><div class="v">${primaryMobile}</div>
      </div>
    </div>
  </section>

  <section>
    <h3>${counterpartLabelEn} | ${counterpartLabelAr}</h3>
    <div class="card">
      <div class="kv">
        <div class="k">Name</div><div class="v">${counterpartName}</div>
        <div class="k">Mobile</div><div class="v">${counterpartMobile}</div>
      </div>
    </div>
  </section>

  <section>
    <h3>Amounts | المبالغ</h3>
    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Base Amount | المبلغ الأساسي</td>
          <td class="num">${formatSar(baseAmount)}</td>
        </tr>
        <tr>
          <td>Commission (${escapeHtml(commissionPercentage)}) | العمولة</td>
          <td class="num">${formatSar(commissionAmount)}</td>
        </tr>
        <tr>
          <td>VAT (${escapeHtml(taxPercentage)}) | الضريبة</td>
          <td class="num">${formatSar(taxAmount)}</td>
        </tr>
      </tbody>
    </table>

    <div class="totals" style="width:100%;max-width:420px;">
      <div><span>Paid Amount</span><span class="num">${formatSar(paidAmount)}</span></div>
      <div><span>Remaining Amount</span><span class="num">${formatSar(remainingAmount)}</span></div>
      <div class="grand"><span>Total Amount</span><span class="num">${formatSar(totalAmount)}</span></div>
    </div>
  </section>

  ${getFooter()}
</main>

${getPdfScript()}
</body>
</html>`;
};

export const coerceMarketTransactionInvoiceInputFromResponse = (params: {
  marketTransaction: any;
  direction: "purchase" | "sale";
  fallback?: Partial<MarketTransactionInvoiceInput>;
}) => {
  const tx = params.marketTransaction ?? {};
  const invoiceNoRaw = tx?.unique_id ?? tx?.id ?? `MAT-${Date.now()}`;

  const createdAtRaw = tx?.created_at ?? tx?.updated_at ?? null;
  const date = createdAtRaw
    ? new Date(createdAtRaw).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const buyerName = tx?.buyer?.name ?? "—";
  const buyerMobile = tx?.buyer?.phone ?? "—";
  const sellerName = tx?.seller?.name ?? "—";
  const sellerMobile = tx?.seller?.phone ?? "—";

  return {
    invoiceNo: String(invoiceNoRaw),
    date,
    title: tx?.title ?? "—",
    transactionType: tx?.type ?? "—",
    paymentType: tx?.payment_type ?? "—",
    status: tx?.process_status ?? tx?.status ?? "—",
    buyerName,
    buyerMobile,
    sellerName,
    sellerMobile,
    baseAmount: toMoneyNumber(tx?.base_amount ?? tx?.baseAmount, 0),
    commissionAmount: toMoneyNumber(tx?.commission_amount, 0),
    commissionPercentage: (() => {
      const v = parseMoneyValue(
        tx?.commission_percentage ?? tx?.commissionPercentage,
      );
      return v !== undefined ? v : NaN;
    })(),
    taxAmount: toMoneyNumber(tx?.tax_amount, 0),
    taxPercentage: (() => {
      const v = parseMoneyValue(tx?.tax_percentage ?? tx?.taxPercentage);
      return v !== undefined ? v : NaN;
    })(),
    paidAmount: toMoneyNumber(tx?.paid_amount, 0),
    remainingAmount: toMoneyNumber(tx?.remaining_amount, 0),
    totalAmount: toMoneyNumber(
      tx?.total_amount ?? tx?.totalAmount ?? tx?.amount,
      0,
    ),
    direction: params.direction,
    ...(params.fallback ?? {}),
  } satisfies MarketTransactionInvoiceInput;
};
