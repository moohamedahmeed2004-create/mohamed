// Session guard
if (!sessionStorage.getItem('isLoggedIn') && !window.location.pathname.endsWith('login.html')) {
  window.location.href = 'login.html';
}

function logout() {
  sessionStorage.removeItem('isLoggedIn');
  window.location.href = 'login.html';
}

const DEFAULT_APPS = ['valU', 'tru', 'Halan', 'Souhoola', 'Aman'];
const DEFAULT_FUNDING_PROVIDERS = ['Aman Financing', 'Global', 'valU'];

let employees = JSON.parse(localStorage.getItem('office_employees'));
if (!Array.isArray(employees) || employees.length === 0) {
  employees = [
    { id: 1, name: 'Ahmed', password: '1111', pin: '1111', salary: 5000, vacationBalance: 21, history: [] },
    { id: 2, name: 'Mohamed', password: '2222', pin: '2222', salary: 5000, vacationBalance: 21, history: [] }
  ];
  localStorage.setItem('office_employees', JSON.stringify(employees));
}

let transactions = JSON.parse(localStorage.getItem('office_transactions')) || [];
let attendanceLogs = JSON.parse(localStorage.getItem('office_attendance')) || [];
let customersList = JSON.parse(localStorage.getItem('office_customers')) || [];
let monthlyClosings = JSON.parse(localStorage.getItem('office_monthly_closings')) || [];

let appProviders = JSON.parse(localStorage.getItem('office_app_providers'));
if (!Array.isArray(appProviders) || appProviders.length === 0) {
  appProviders = [...DEFAULT_APPS];
  localStorage.setItem('office_app_providers', JSON.stringify(appProviders));
}

let fundingProviders = JSON.parse(localStorage.getItem('office_funding_providers'));
if (!Array.isArray(fundingProviders) || fundingProviders.length === 0) {
  fundingProviders = [...DEFAULT_FUNDING_PROVIDERS];
  localStorage.setItem('office_funding_providers', JSON.stringify(fundingProviders));
}

function tr(key, fallback) {
  return typeof t === 'function' ? t(key) : fallback;
}

function saveData() {
  localStorage.setItem('office_employees', JSON.stringify(employees));
  localStorage.setItem('office_transactions', JSON.stringify(transactions));
  localStorage.setItem('office_attendance', JSON.stringify(attendanceLogs));
  localStorage.setItem('office_customers', JSON.stringify(customersList));
  localStorage.setItem('office_monthly_closings', JSON.stringify(monthlyClosings));
  localStorage.setItem('office_app_providers', JSON.stringify(appProviders));
  localStorage.setItem('office_funding_providers', JSON.stringify(fundingProviders));
}

function currentMonthKey(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getTxMonthKey(tx) {
  if (tx.monthKey) return tx.monthKey;
  if (tx.date) {
    const parsed = new Date(tx.date);
    if (!Number.isNaN(parsed.getTime())) return currentMonthKey(parsed);
  }
  return currentMonthKey();
}

function getAttendanceMonthKey(log) {
  if (log.date && /^\d{4}-\d{2}/.test(log.date)) {
    return log.date.slice(0, 7);
  }
  return currentMonthKey();
}

function escapeHtml(val) {
  return String(val ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

function getDefaultScanUrl() {
  const saved = localStorage.getItem('office_scan_url');
  if (saved) return saved;
  const href = window.location.href;
  const base = href.includes('/') ? href.slice(0, href.lastIndexOf('/') + 1) : '';
  return base ? `${base}scan.html` : 'scan.html';
}

function saveShiftConfig() {
  const startTime = document.getElementById('shiftStartTime')?.value || '12:00';
  const lateTime = document.getElementById('lateThresholdTime')?.value || '12:30';
  localStorage.setItem('office_shift_config', JSON.stringify({ startTime, lateTime }));
  alert('تم حفظ إعدادات الشيفت.');
}

function generateScanQr() {
  const urlInput = document.getElementById('scanPageUrlInput');
  const box = document.getElementById('scanQrPreview');
  if (!urlInput || !box) return;
  const url = (urlInput.value || '').trim() || getDefaultScanUrl();
  urlInput.value = url;
  localStorage.setItem('office_scan_url', url);
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(url)}`;
  box.innerHTML = `<img src="${escapeHtml(qrSrc)}" alt="QR Code" style="width:160px; height:160px; border-radius:8px; background:#fff; padding:6px;">`;
}

function copyScanUrl() {
  const url = (document.getElementById('scanPageUrlInput')?.value || '').trim() || getDefaultScanUrl();
  navigator.clipboard?.writeText(url).then(() => {
    alert('تم نسخ رابط صفحة الحضور.');
  }).catch(() => {
    prompt('انسخ الرابط:', url);
  });
}

function changeScanQr() {
  const urlInput = document.getElementById('scanPageUrlInput');
  const currentUrl = (urlInput?.value || '').trim() || getDefaultScanUrl();
  const nextUrl = prompt('أدخل الرابط الجديد للـ QR Code (أو اتركه فارغاً لتوليد كود جديد لنفس الرابط):', currentUrl);
  if (nextUrl === null) return;

  const trimmed = nextUrl.trim();
  const finalUrl = trimmed || currentUrl;
  const qrToken = Date.now().toString(36);
  const separator = finalUrl.includes('?') ? '&' : '?';
  const updatedUrl = trimmed ? finalUrl : `${finalUrl}${separator}qr=${qrToken}`;

  if (urlInput) {
    urlInput.value = updatedUrl;
  }
  localStorage.setItem('office_scan_url', updatedUrl);
  generateScanQr();
}

function printScanQr() {
  const urlInput = document.getElementById('scanPageUrlInput');
  const url = (urlInput?.value || '').trim() || getDefaultScanUrl();
  localStorage.setItem('office_scan_url', url);
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(url)}`;

  const printWin = window.open('', '_blank', 'width=480,height=600');
  if (!printWin) {
    alert('يرجى السماح بفتح النوافذ المنبثقة للطباعة.');
    return;
  }

  printWin.document.write(`
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8">
      <title>طباعة QR تسجيل الحضور</title>
      <style>
        body {
          font-family: Tahoma, Arial, sans-serif;
          text-align: center;
          padding: 36px 20px;
          color: #111827;
        }
        h2 { margin-bottom: 8px; }
        p { color: #4b5563; font-size: 14px; word-break: break-all; }
        img {
          margin: 20px auto;
          display: block;
          width: 240px;
          height: 240px;
          border: 1px solid #e5e7eb;
          padding: 10px;
          border-radius: 12px;
        }
      </style>
    </head>
    <body>
      <h2>تسجيل الحضور والانصراف</h2>
      <p>امسح الكود بكاميرا الموبايل لفتح صفحة التسجيل</p>
      <img src="${escapeHtml(qrSrc)}" alt="QR Code" onload="setTimeout(() => { window.print(); window.close(); }, 250);">
      <p>${escapeHtml(url)}</p>
    </body>
    </html>
  `);
  printWin.document.close();
}

document.addEventListener('DOMContentLoaded', () => {
  const empPinInput = document.getElementById('empPin');
  if (empPinInput) {
    empPinInput.addEventListener('input', () => {
      empPinInput.value = empPinInput.value.replace(/\D/g, '').slice(0, 4);
    });
  }

  const shiftCfg = JSON.parse(localStorage.getItem('office_shift_config'));
  if (shiftCfg) {
    if (document.getElementById('shiftStartTime') && shiftCfg.startTime) {
      document.getElementById('shiftStartTime').value = shiftCfg.startTime;
    }
    if (document.getElementById('lateThresholdTime') && shiftCfg.lateTime) {
      document.getElementById('lateThresholdTime').value = shiftCfg.lateTime;
    }
  }

  if (document.getElementById('scanPageUrlInput')) {
    document.getElementById('scanPageUrlInput').value = getDefaultScanUrl();
    generateScanQr();
  }

  loadSalesData();
  renderProvidersDropdown();
  renderTransactions();
  renderStats();
  renderAttendanceLogs();
  renderCustomers();

  if (document.getElementById('employeesTable')) {
    renderEmployees();
  }
  if (document.getElementById('reportMonthSelect')) {
    const monthEl = document.getElementById('reportMonthSelect');
    if (!monthEl.value) monthEl.value = currentMonthKey();
    generateMonthlyReport();
  }
  if (document.getElementById('closingMonthSelect')) {
    const closingMonthEl = document.getElementById('closingMonthSelect');
    if (!closingMonthEl.value) closingMonthEl.value = currentMonthKey();
    renderMonthlyClosings();
  }
});

function loadSalesData() {
  const salesSelect = document.getElementById('salesSelect');
  const amanSalesSelect = document.getElementById('amanSalesSelect');
  const salesList = document.getElementById('salesList');
  const attendanceEmpSelect = document.getElementById('attendanceEmpName');
  const customerSalesSelect = document.getElementById('customerSalesSelect');
  const reportEmpSelect = document.getElementById('reportEmpSelect');
  const closingEmpSelect = document.getElementById('closingEmpSelect');

  const salesOptions = employees.map(e => `<option value="${escapeHtml(e.name)}">${escapeHtml(e.name)}</option>`).join('');

  if (salesSelect) salesSelect.innerHTML = salesOptions;
  if (amanSalesSelect) amanSalesSelect.innerHTML = salesOptions;
  if (salesList) {
    salesList.innerHTML = employees.map(e => `<li><i class="fas fa-user-tie" style="color:var(--gold)"></i> ${escapeHtml(e.name)}</li>`).join('');
  }
  if (attendanceEmpSelect) attendanceEmpSelect.innerHTML = salesOptions;
  if (customerSalesSelect) customerSalesSelect.innerHTML = salesOptions;

  if (reportEmpSelect) {
    const prev = reportEmpSelect.value;
    reportEmpSelect.innerHTML =
      `<option value="__ALL__">${escapeHtml(tr('allEmployees', 'All Employees'))}</option>` + salesOptions;
    if (prev) reportEmpSelect.value = prev;
  }

  if (closingEmpSelect) {
    const prevClosing = closingEmpSelect.value;
    closingEmpSelect.innerHTML =
      `<option value="__ALL__">${escapeHtml(tr('allEmployees', 'All Employees'))}</option>` + salesOptions;
    if (prevClosing) closingEmpSelect.value = prevClosing;
  }
}

function getProvidersForType(type) {
  return type === 'Funding' ? fundingProviders : appProviders;
}

function renderProvidersDropdown(selectedValue = '') {
  const type = document.getElementById('typeSelect')?.value || 'Withdrawal / App';
  const appSelect = document.getElementById('appSelect');
  const appLabel = document.getElementById('appSelectLabel');
  if (!appSelect) return;

  if (appLabel) {
    appLabel.innerText = type === 'Funding'
      ? tr('lblFundingProvider', 'Funding Provider / Entity:')
      : tr('lblAppProvider', 'App / Provider Name:');
  }

  const list = getProvidersForType(type);
  const newLabel = tr('btnAddInline', 'Add');
  appSelect.innerHTML =
    list.map(item => `<option value="${escapeHtml(item)}">${escapeHtml(item)}</option>`).join('') +
    `<option value="__new__">+ ${escapeHtml(newLabel)}...</option>`;

  if (selectedValue && list.includes(selectedValue)) {
    appSelect.value = selectedValue;
  } else if (list.length > 0 && (!appSelect.value || appSelect.value === '__new__')) {
    appSelect.value = list[0];
  }
  handleAppChange();
}

function handleTypeChange() {
  renderProvidersDropdown();
}

function handleAppChange() {
  const appSelect = document.getElementById('appSelect');
  const customAppGroup = document.getElementById('customAppGroup');
  if (!appSelect || !customAppGroup) return;
  customAppGroup.style.display = appSelect.value === '__new__' ? 'block' : 'none';
}

function addProviderInline() {
  const type = document.getElementById('typeSelect')?.value || 'Withdrawal / App';
  const input = document.getElementById('customAppName');
  const name = (input?.value || '').trim();
  if (!name) {
    alert('Please enter a name first.');
    return;
  }
  const targetList = getProvidersForType(type);
  if (!targetList.some(x => x.toLowerCase() === name.toLowerCase())) {
    targetList.push(name);
  }
  saveData();
  renderProvidersDropdown(name);
  if (input) input.value = '';
  const customAppGroup = document.getElementById('customAppGroup');
  if (customAppGroup) customAppGroup.style.display = 'none';
}

function calculateAdvancedInstallment() {
  const currency = tr('egp', 'EGP');
  const refAmount = parseFloat(document.getElementById('refAmount')?.value) || 0;
  const refMonths = parseInt(document.getElementById('refMonths')?.value, 10) || 1;
  const refInstallment = parseFloat(document.getElementById('refInstallment')?.value) || 0;
  const targetAmount = parseFloat(document.getElementById('targetAmount')?.value) || 0;
  const targetMonths = parseInt(document.getElementById('targetMonths')?.value, 10) || 1;

  if (document.getElementById('displayTargetMonths')) {
    document.getElementById('displayTargetMonths').innerText = targetMonths;
  }

  let monthlyResult = 0;
  if (refAmount > 0 && refInstallment > 0 && targetAmount > 0 && refMonths > 0 && targetMonths > 0) {
    const totalRefValue = refInstallment * refMonths;
    const equivalentTotal = (targetAmount / refAmount) * totalRefValue;
    monthlyResult = equivalentTotal / targetMonths;
  }

  const totalResult = monthlyResult * targetMonths;
  if (document.getElementById('targetMonthlyResult')) {
    document.getElementById('targetMonthlyResult').innerText =
      `${monthlyResult.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
  }
  if (document.getElementById('targetTotalResult')) {
    document.getElementById('targetTotalResult').innerText =
      `${totalResult.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
  }
}

function calculateCommission() {
  const currency = tr('egp', 'EGP');
  const amount = parseFloat(document.getElementById('amountInput')?.value) || 0;
  const rate = parseFloat(document.getElementById('rateInput')?.value) || 0;
  const commission = (amount * rate) / 100;
  const el = document.getElementById('calculatedCommission');
  if (el) el.innerText = `${commission.toFixed(2)} ${currency}`;
}

function calculateAmanCommission() {
  const currency = tr('egp', 'EGP');
  const amount = parseFloat(document.getElementById('amanAmountInput')?.value) || 0;
  const rate = parseFloat(document.getElementById('amanRateInput')?.value) || 0;
  const commission = (amount * rate) / 100;
  const el = document.getElementById('amanCalculatedCommission');
  if (el) el.innerText = `${commission.toFixed(2)} ${currency}`;
}

const amanForm = document.getElementById('amanForm');
if (amanForm) {
  amanForm.addEventListener('submit', e => {
    e.preventDefault();
    const salesName = document.getElementById('amanSalesSelect').value;
    const amount = parseFloat(document.getElementById('amanAmountInput').value) || 0;
    const rate = parseFloat(document.getElementById('amanRateInput').value) || 0;
    const status = document.getElementById('amanStatusSelect').value;
    const commission = (amount * rate) / 100;
    const now = new Date();

    const merchantDate = new Date();
    merchantDate.setDate(now.getDate() + 14);

    transactions.unshift({
      id: Date.now(),
      salesName,
      type: 'Aman Financing',
      appName: 'Aman Financing',
      amount,
      rate,
      commission,
      status,
      monthKey: currentMonthKey(now),
      merchantDateFormatted: merchantDate.toLocaleDateString('en-GB'),
      date: now.toISOString(),
      dateFormatted: `${now.toLocaleDateString('en-GB')} - ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
    });

    saveData();
    renderTransactions();
    renderStats();
    closeAmanModal();
  });
}

const transactionForm = document.getElementById('transactionForm');
if (transactionForm) {
  transactionForm.addEventListener('submit', e => {
    e.preventDefault();
    const editIndex = parseInt(document.getElementById('editIndex').value, 10);
    const salesName = document.getElementById('salesSelect').value;
    const type = document.getElementById('typeSelect').value;
    const status = document.getElementById('statusSelect').value;

    const appSelectVal = document.getElementById('appSelect')?.value || '';
    const customNameVal = (document.getElementById('customAppName')?.value || '').trim();
    let appName = appSelectVal;

    if (appSelectVal === '__new__') {
      if (!customNameVal) {
        alert('Please type the new provider/app name.');
        return;
      }
      const list = getProvidersForType(type);
      if (!list.some(x => x.toLowerCase() === customNameVal.toLowerCase())) {
        list.push(customNameVal);
      }
      appName = customNameVal;
    }

    const amount = parseFloat(document.getElementById('amountInput').value) || 0;
    const rate = parseFloat(document.getElementById('rateInput').value) || 0;
    const commission = (amount * rate) / 100;
    const now = new Date();

    const existing = editIndex > -1 ? transactions[editIndex] : null;
    const txData = {
      id: existing?.id || Date.now(),
      salesName,
      type,
      appName: appName || '-',
      amount,
      rate,
      commission,
      status,
      monthKey: existing ? getTxMonthKey(existing) : currentMonthKey(now),
      merchantDateFormatted: existing?.merchantDateFormatted || '-',
      date: existing?.date || now.toISOString(),
      dateFormatted: existing?.dateFormatted || `${now.toLocaleDateString('en-GB')} - ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
    };

    if (editIndex > -1) {
      transactions[editIndex] = txData;
    } else {
      transactions.unshift(txData);
    }

    saveData();
    renderProvidersDropdown(appName);
    renderTransactions();
    renderStats();
    closeModal();
  });
}

function renderTransactions() {
  const tableBody = document.getElementById('transactionsTable');
  if (!tableBody) return;
  const currency = tr('egp', 'EGP');

  if (!transactions.length) {
    tableBody.innerHTML = `<tr><td colspan="10" style="text-align:center; color:var(--text-muted);">${escapeHtml(tr('noTx', 'No transactions recorded yet.'))}</td></tr>`;
    return;
  }

  tableBody.innerHTML = transactions.map((txItem, index) => {
    let statusColor = 'var(--gold-bright)';
    if (txItem.status === 'Approved / Disbursed' || txItem.status === 'تم الصرف' || txItem.status === 'مقبول') {
      statusColor = 'var(--emerald)';
    }
    if (txItem.status === 'Rejected' || txItem.status === 'مرفوض') {
      statusColor = '#f87171';
    }

    return `
      <tr>
        <td><b>${escapeHtml(txItem.salesName)}</b></td>
        <td>${escapeHtml(txItem.type)}</td>
        <td>${escapeHtml(txItem.appName || '-')}</td>
        <td>${Number(txItem.amount || 0).toLocaleString()} ${currency}</td>
        <td>${Number(txItem.rate || 0)}%</td>
        <td style="color:var(--gold-bright); font-weight:700;">${Number(txItem.commission || 0).toLocaleString()} ${currency}</td>
        <td style="color:var(--sky); font-weight:600;">${escapeHtml(txItem.merchantDateFormatted || '-')}</td>
        <td><span style="color:${statusColor}; font-weight:700;">${escapeHtml(txItem.status || 'Pending')}</span></td>
        <td>${escapeHtml(txItem.dateFormatted || '-')}</td>
        <td>
          <button class="btn-icon btn-edit" title="Edit" onclick="editTransaction(${index})"><i class="fas fa-pen"></i></button>
          <button class="btn-icon btn-delete" title="Delete" onclick="deleteTransaction(${index})"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `;
  }).join('');
}

function editTransaction(index) {
  const item = transactions[index];
  if (!item) return;
  if (item.type === 'Aman Financing' || item.type === 'تمويل أمان') {
    alert('Aman Financing records are managed through the Aman modal or can be deleted and re-added.');
    return;
  }

  document.getElementById('editIndex').value = index;
  document.getElementById('salesSelect').value = item.salesName;
  document.getElementById('typeSelect').value = item.type === 'تمويل' ? 'Funding' : (item.type === 'ابليكشن' ? 'Withdrawal / App' : item.type);
  document.getElementById('statusSelect').value = item.status || 'Pending';
  renderProvidersDropdown(item.appName);
  document.getElementById('amountInput').value = item.amount;
  document.getElementById('rateInput').value = item.rate;
  calculateCommission();
  openModal();
}

function deleteTransaction(index) {
  if (confirm('Delete this transaction?')) {
    transactions.splice(index, 1);
    saveData();
    renderTransactions();
    renderStats();
  }
}

function renderStats() {
  if (!document.getElementById('todayAmount')) return;
  const currency = tr('egp', 'EGP');
  const now = new Date();
  const todayStr = now.toDateString();
  const monthKey = currentMonthKey(now);

  let todayAmount = 0;
  let monthAmount = 0;
  let todayCount = 0;
  let monthCount = 0;

  transactions.forEach(item => {
    const txDate = item.date ? new Date(item.date) : now;
    if (txDate.toDateString() === todayStr) {
      todayAmount += Number(item.amount || 0);
      todayCount++;
    }
    if (getTxMonthKey(item) === monthKey) {
      monthAmount += Number(item.amount || 0);
      monthCount++;
    }
  });

  document.getElementById('todayAmount').innerText = `${todayAmount.toLocaleString()} ${currency}`;
  document.getElementById('monthAmount').innerText = `${monthAmount.toLocaleString()} ${currency}`;
  document.getElementById('todayCount').innerText = todayCount;
  document.getElementById('monthCount').innerText = monthCount;
}

function generateMonthlyReport() {
  const empSelect = document.getElementById('reportEmpSelect');
  const monthInput = document.getElementById('reportMonthSelect');
  const txBody = document.getElementById('reportTransactionsTable');
  const attBody = document.getElementById('monthlyReportTable');
  if (!monthInput || !txBody || !attBody) return;

  const currency = tr('egp', 'EGP');
  const daysWord = tr('days', 'Days');

  if (!monthInput.value) {
    monthInput.value = currentMonthKey();
  }
  const selectedMonth = monthInput.value;
  const selectedEmp = empSelect ? empSelect.value : '__ALL__';

  const filteredTx = transactions.filter(item => {
    const matchMonth = getTxMonthKey(item) === selectedMonth;
    const matchEmp = !selectedEmp || selectedEmp === '__ALL__' || item.salesName === selectedEmp;
    return matchMonth && matchEmp;
  });

  const filteredAtt = attendanceLogs.filter(log => {
    const matchMonth = getAttendanceMonthKey(log) === selectedMonth;
    const matchEmp = !selectedEmp || selectedEmp === '__ALL__' || log.empName === selectedEmp;
    return matchMonth && matchEmp;
  });

  const attendanceDays = filteredAtt.filter(a => a.checkIn && a.checkIn !== '-' && a.checkIn !== 'Leave').length;
  const lateDays = filteredAtt.filter(a => Boolean(a.isLate)).length;
  const totalCommissions = filteredTx.reduce((sum, item) => sum + Number(item.commission || 0), 0);

  let lateDeduction = 0;
  if (selectedEmp && selectedEmp !== '__ALL__') {
    const empObj = employees.find(e => e.name === selectedEmp);
    if (empObj) {
      const halfDayRate = Math.round((Number(empObj.salary || 0) / 30) / 2);
      lateDeduction = lateDays * halfDayRate;
    }
  } else {
    filteredAtt.filter(a => a.isLate).forEach(a => {
      const empObj = employees.find(e => e.name === a.empName);
      if (empObj) {
        lateDeduction += Math.round((Number(empObj.salary || 0) / 30) / 2);
      }
    });
  }

  if (document.getElementById('repAttendanceDays')) {
    document.getElementById('repAttendanceDays').innerText = `${attendanceDays} ${daysWord}`;
  }
  if (document.getElementById('repLateDays')) {
    document.getElementById('repLateDays').innerText = `${lateDays} ${daysWord}`;
  }
  if (document.getElementById('repTotalDeductions')) {
    document.getElementById('repTotalDeductions').innerText = `${lateDeduction.toLocaleString()} ${currency}`;
  }
  if (document.getElementById('repTotalCommissions')) {
    document.getElementById('repTotalCommissions').innerText = `${totalCommissions.toLocaleString()} ${currency}`;
  }

  txBody.innerHTML = filteredTx.length
    ? filteredTx.map(item => `
        <tr>
          <td><b>${escapeHtml(item.type)}</b> (${escapeHtml(item.salesName)})</td>
          <td>${escapeHtml(item.appName || '-')}</td>
          <td>${Number(item.amount || 0).toLocaleString()} ${currency}</td>
          <td>${Number(item.rate || 0)}%</td>
          <td style="color:var(--gold-bright); font-weight:700;">${Number(item.commission || 0).toLocaleString()} ${currency}</td>
          <td>${escapeHtml(item.dateFormatted || item.date || '-')}</td>
        </tr>
      `).join('')
    : `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">${escapeHtml(tr('noTx', 'No operations found for this month.'))}</td></tr>`;

  attBody.innerHTML = filteredAtt.length
    ? filteredAtt.map(log => `
        <tr>
          <td>${escapeHtml(log.date)} (${escapeHtml(log.empName)})</td>
          <td>${escapeHtml(log.checkIn || '-')}</td>
          <td>${escapeHtml(log.checkOut || '-')}</td>
          <td>${log.isLate
            ? `<span style="color:#f87171;font-weight:700;">${escapeHtml(tr('late', 'Late'))}</span>`
            : `<span style="color:var(--emerald);font-weight:700;">${escapeHtml(tr('onTime', 'On Time'))}</span>`}</td>
        </tr>
      `).join('')
    : `<tr><td colspan="4" style="text-align:center; color:var(--text-muted);">${escapeHtml(tr('noAtt', 'No attendance logs found for this month.'))}</td></tr>`;
}

function closeEmployeeForMonth(e) {
  e.preventDefault();
  const empName = document.getElementById('closingEmpSelect')?.value;
  const monthKey = document.getElementById('closingMonthSelect')?.value || currentMonthKey();
  const notes = (document.getElementById('closingNotesInput')?.value || '').trim();

  if (!empName || empName === '__ALL__') {
    alert('Please select a specific employee to close their monthly statement.');
    return;
  }

  const emp = employees.find(item => item.name === empName);
  if (!emp) return;

  const empMonthTx = transactions.filter(item => item.salesName === empName && getTxMonthKey(item) === monthKey);
  const totalVolume = empMonthTx.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalCommissions = empMonthTx.reduce((sum, item) => sum + Number(item.commission || 0), 0);
  const totalAdvances = (emp.history || []).filter(h => h.type === 'Advance' || h.type === 'سلفة').reduce((s, h) => s + Number(h.amount || 0), 0);
  const totalDeductions = (emp.history || []).filter(h => ['Deduction', 'خصم', 'Leave Deduction', 'خصم إجازة'].includes(h.type)).reduce((s, h) => s + Number(h.amount || 0), 0);
  const netPayable = Number(emp.salary || 0) + totalCommissions - totalAdvances - totalDeductions;

  const existingIdx = monthlyClosings.findIndex(c => c.empName === empName && c.monthKey === monthKey);
  const record = {
    id: existingIdx > -1 ? monthlyClosings[existingIdx].id : Date.now(),
    empName,
    monthKey,
    baseSalary: Number(emp.salary || 0),
    txCount: empMonthTx.length,
    totalVolume,
    totalCommissions,
    totalAdvances,
    totalDeductions,
    netPayable,
    notes: notes || '-',
    closedAt: new Date().toLocaleString('en-GB')
  };

  if (existingIdx > -1) {
    monthlyClosings[existingIdx] = record;
  } else {
    monthlyClosings.unshift(record);
  }

  saveData();
  renderMonthlyClosings();
  if (document.getElementById('closingNotesInput')) {
    document.getElementById('closingNotesInput').value = '';
  }
  alert(`Saved monthly closing for ${empName} (${monthKey}).`);
}

function renderMonthlyClosings() {
  const tbody = document.getElementById('monthlyClosingsTable');
  if (!tbody) return;
  const currency = tr('egp', 'EGP');
  const closedText = tr('closedBadge', 'Closed');

  const monthFilter = document.getElementById('closingFilterMonth')?.value || '';
  const empFilter = document.getElementById('closingEmpSelect')?.value || '__ALL__';

  const list = monthlyClosings.filter(item => {
    const mOk = !monthFilter || item.monthKey === monthFilter;
    const eOk = !empFilter || empFilter === '__ALL__' || item.empName === empFilter;
    return mOk && eOk;
  });

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; color:var(--text-muted);">${escapeHtml(tr('noClosings', 'No monthly closings recorded yet.'))}</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map((c, idx) => `
    <tr>
      <td><b>${escapeHtml(c.monthKey)}</b></td>
      <td><b>${escapeHtml(c.empName)}</b></td>
      <td>${c.txCount} (${Number(c.totalVolume || 0).toLocaleString()} ${currency})</td>
      <td>${Number(c.baseSalary || 0).toLocaleString()} ${currency}</td>
      <td style="color:var(--emerald); font-weight:700;">${Number(c.totalCommissions || 0).toLocaleString()} ${currency}</td>
      <td style="color:#f87171;">${(Number(c.totalAdvances || 0) + Number(c.totalDeductions || 0)).toLocaleString()} ${currency}</td>
      <td style="color:var(--gold-bright); font-weight:800;">${Number(c.netPayable || 0).toLocaleString()} ${currency}</td>
      <td><span class="badge-closed">${escapeHtml(closedText)}</span> <small style="color:var(--text-muted);">${escapeHtml(c.notes || '')}</small></td>
      <td>
        <button class="btn-icon btn-delete" title="Delete closing" onclick="deleteMonthlyClosing(${idx})"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join('');
}

function deleteMonthlyClosing(idx) {
  if (confirm('Remove this monthly closing snapshot?')) {
    monthlyClosings.splice(idx, 1);
    saveData();
    renderMonthlyClosings();
  }
}

function openPasswordModal(empId) {
  const emp = employees.find(e => e.id === empId);
  if (!emp) return;
  document.getElementById('passEmpId').value = emp.id;
  document.getElementById('passEmpNameDisplay').value = emp.name;
  document.getElementById('newEmpPasswordInput').value = emp.password ?? emp.pin ?? '';
  showModalById('passwordModal');
}

function closePasswordModal() {
  hideModalById('passwordModal');
  document.getElementById('passwordForm')?.reset();
}

const passwordForm = document.getElementById('passwordForm');
if (passwordForm) {
  passwordForm.addEventListener('submit', e => {
    e.preventDefault();
    const empId = parseInt(document.getElementById('passEmpId').value, 10);
    const newPass = document.getElementById('newEmpPasswordInput').value.trim();
    if (!newPass) {
      alert('يرجى إدخال باسورد للموظف.');
      return;
    }
    const emp = employees.find(x => x.id === empId);
    if (!emp) return;
    emp.password = newPass;
    emp.pin = newPass;
    saveData();
    renderEmployees();
    closePasswordModal();
  });
}

function renderEmployees() {
  const table = document.getElementById('employeesTable');
  if (!table) return;
  const currency = tr('egp', 'EGP');
  const daysWord = tr('days', 'Days');

  table.innerHTML = employees.map(e => {
    if (!Array.isArray(e.history)) e.history = [];
    if (e.vacationBalance === undefined) e.vacationBalance = 21;
    const empPass = e.password ?? e.pin ?? '1234';

    const totalAdvances = e.history.filter(h => h.type === 'Advance' || h.type === 'سلفة').reduce((s, h) => s + Number(h.amount || 0), 0);
    const totalDeductions = e.history.filter(h => ['Deduction', 'خصم', 'Leave Deduction', 'خصم إجازة'].includes(h.type)).reduce((s, h) => s + Number(h.amount || 0), 0);
    const totalCommissions = transactions.filter(item => item.salesName === e.name).reduce((s, item) => s + Number(item.commission || 0), 0);
    const netSalary = Number(e.salary || 0) + totalCommissions - totalAdvances - totalDeductions;

    return `
      <tr>
        <td><b>${escapeHtml(e.name)}</b></td>
        <td>
          <span style="color:var(--gold-bright); font-weight:700;">${escapeHtml(empPass)}</span>
          <button type="button" class="btn-action" style="margin-right:6px;" onclick="openPasswordModal(${e.id})">تعديل الباسورد</button>
        </td>
        <td>${Number(e.salary || 0).toLocaleString()} ${currency}</td>
        <td style="color:var(--sky); font-weight:700;">${e.vacationBalance} ${daysWord}</td>
        <td style="color:var(--gold-bright);">${totalAdvances.toLocaleString()} ${currency}</td>
        <td style="color:#f87171;">${totalDeductions.toLocaleString()} ${currency}</td>
        <td style="color:var(--emerald);">${totalCommissions.toLocaleString()} ${currency}</td>
        <td style="font-weight:800; color:#fff;">${netSalary.toLocaleString()} ${currency}</td>
        <td>
          <button class="btn-action btn-advance" onclick="openActionModal(${e.id}, 'Advance')">+ Advance</button>
          <button class="btn-action" onclick="openVacationModal(${e.id})">+ Leave</button>
          <button class="btn-action btn-history" onclick="viewHistory(${e.id})">History</button>
          <button class="btn-icon btn-edit" onclick="editEmployee(${e.id})"><i class="fas fa-pen"></i></button>
          <button class="btn-icon btn-delete" onclick="deleteEmployee(${e.id})"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `;
  }).join('');
}

function openVacationModal(empId) {
  document.getElementById('vacationEmpId').value = empId;
  showModalById('vacationModal');
}
function closeVacationModal() {
  hideModalById('vacationModal');
  document.getElementById('vacationForm')?.reset();
}

const vacationForm = document.getElementById('vacationForm');
if (vacationForm) {
  vacationForm.addEventListener('submit', e => {
    e.preventDefault();
    const empId = parseInt(document.getElementById('vacationEmpId').value, 10);
    const vType = document.getElementById('vacationType').value;
    const days = parseInt(document.getElementById('vacationDays').value, 10) || 1;
    const note = document.getElementById('vacationNote').value || 'Leave';
    const emp = employees.find(x => x.id === empId);
    if (!emp) return;

    if (!Array.isArray(emp.history)) emp.history = [];
    if (emp.vacationBalance === undefined) emp.vacationBalance = 21;

    if (vType === 'balance') {
      if (emp.vacationBalance < days) {
        alert('Insufficient leave balance.');
        return;
      }
      emp.vacationBalance -= days;
      emp.history.unshift({
        type: 'Paid Leave',
        amount: 0,
        note: `${days} day(s) leave (${note})`,
        dateFormatted: new Date().toLocaleDateString('en-GB')
      });
    } else {
      const dayValue = Math.round(Number(emp.salary || 0) / 30) * days;
      emp.history.unshift({
        type: 'Leave Deduction',
        amount: dayValue,
        note: `${days} day(s) deducted (${note})`,
        dateFormatted: new Date().toLocaleDateString('en-GB')
      });
    }

    saveData();
    renderEmployees();
    closeVacationModal();
  });
}

function openActionModal(empId, type) {
  document.getElementById('actionEmpId').value = empId;
  document.getElementById('actionType').value = type;
  document.getElementById('actionModalTitle').innerText = `${tr('modalAdjTitle', 'Record Adjustment')} — ${type}`;
  showModalById('actionModal');
}
function closeActionModal() {
  hideModalById('actionModal');
  document.getElementById('actionForm')?.reset();
}

const actionForm = document.getElementById('actionForm');
if (actionForm) {
  actionForm.addEventListener('submit', e => {
    e.preventDefault();
    const empId = parseInt(document.getElementById('actionEmpId').value, 10);
    const type = document.getElementById('actionType').value;
    const amount = parseFloat(document.getElementById('actionAmount').value) || 0;
    const note = document.getElementById('actionNote').value || '-';
    const emp = employees.find(x => x.id === empId);
    if (emp) {
      if (!Array.isArray(emp.history)) emp.history = [];
      emp.history.unshift({
        type,
        amount,
        note,
        dateFormatted: new Date().toLocaleDateString('en-GB')
      });
      saveData();
      renderEmployees();
      closeActionModal();
    }
  });
}

function viewHistory(empId) {
  const emp = employees.find(e => e.id === empId);
  if (!emp) return;
  const currency = tr('egp', 'EGP');
  document.getElementById('historyEmpName').innerText = `${tr('modalHistoryTitle', 'Employee History')}: ${emp.name}`;
  const tbody = document.getElementById('historyTableBody');
  const hist = emp.history || [];
  tbody.innerHTML = hist.length
    ? hist.map((h, i) => `
        <tr>
          <td>${escapeHtml(h.type)}</td>
          <td>${Number(h.amount || 0).toLocaleString()} ${currency}</td>
          <td>${escapeHtml(h.note || '-')}</td>
          <td>${escapeHtml(h.dateFormatted || '-')}</td>
          <td><button class="btn-icon btn-delete" onclick="deleteHistoryItem(${empId}, ${i})"><i class="fas fa-trash"></i></button></td>
        </tr>
      `).join('')
    : `<tr><td colspan="5" style="text-align:center;">No entries found.</td></tr>`;
  showModalById('historyModal');
}

function deleteHistoryItem(empId, index) {
  const emp = employees.find(e => e.id === empId);
  if (!emp || !emp.history) return;
  emp.history.splice(index, 1);
  saveData();
  renderEmployees();
  viewHistory(empId);
}

function closeHistoryModal() {
  hideModalById('historyModal');
}

function editEmployee(empId) {
  const emp = employees.find(e => e.id === empId);
  if (!emp) return;
  const newName = prompt('New employee name:', emp.name);
  if (newName === null) return;
  const newSalary = prompt('New base salary:', emp.salary);
  if (newSalary === null) return;
  const parsed = parseFloat(newSalary);
  if (Number.isNaN(parsed) || parsed < 0) return;

  const currentPass = emp.password ?? emp.pin ?? '1234';
  const newPass = prompt('باسورد الموظف:', currentPass);
  if (newPass !== null && newPass.trim()) {
    emp.password = newPass.trim();
    emp.pin = newPass.trim();
  }

  emp.name = newName.trim() || emp.name;
  emp.salary = parsed;
  saveData();
  renderEmployees();
  loadSalesData();
}

function deleteEmployee(empId) {
  if (confirm('Delete this employee?')) {
    employees = employees.filter(e => e.id !== empId);
    saveData();
    renderEmployees();
    loadSalesData();
  }
}

const empForm = document.getElementById('empForm');
if (empForm) {
  empForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('empName').value.trim();
    const password = (document.getElementById('empPassword')?.value || '').trim();
    const salary = parseFloat(document.getElementById('empSalary').value) || 0;
    const vacationBalance = parseInt(document.getElementById('empVacationBalance').value, 10) || 21;
    if (!name) return;
    if (!password) {
      alert('يرجى إدخال باسورد للموظف.');
      return;
    }
    employees.push({
      id: Date.now(),
      name,
      password,
      pin: password,
      salary,
      vacationBalance,
      history: []
    });
    saveData();
    renderEmployees();
    loadSalesData();
    closeEmpModal();
    empForm.reset();
  });
}

const manualAttendanceForm = document.getElementById('manualAttendanceForm');
if (manualAttendanceForm) {
  manualAttendanceForm.addEventListener('submit', e => {
    e.preventDefault();
    const empName = document.getElementById('attendanceEmpName').value;
    const actionType = document.getElementById('attendanceType').value;
    const customTimeVal = document.getElementById('attendanceCustomTime').value;
    const targetDate = customTimeVal ? new Date(customTimeVal) : new Date();
    const dateStr = targetDate.toISOString().split('T')[0];
    const timeStr = targetDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    const shiftConfig = JSON.parse(localStorage.getItem('office_shift_config')) || { startTime: '12:00', lateTime: '12:30' };
    const [lateH, lateM] = shiftConfig.lateTime.split(':').map(Number);
    const lateMins = lateH * 60 + lateM;

    let log = attendanceLogs.find(l => l.empName === empName && l.date === dateStr);
    if (actionType === 'checkIn') {
      const isLate = (targetDate.getHours() * 60 + targetDate.getMinutes()) > lateMins;
      if (log) {
        log.checkIn = timeStr;
        log.isLate = isLate;
      } else {
        attendanceLogs.unshift({ id: Date.now(), empName, date: dateStr, checkIn: timeStr, checkOut: '-', isLate });
      }
    } else if (actionType === 'checkOut') {
      if (log) {
        log.checkOut = timeStr;
      } else {
        attendanceLogs.unshift({ id: Date.now(), empName, date: dateStr, checkIn: '-', checkOut: timeStr, isLate: false });
      }
    }

    saveData();
    renderAttendanceLogs();
    if (typeof generateMonthlyReport === 'function') generateMonthlyReport();
    closeManualAttendanceModal();
  });
}

function renderAttendanceLogs() {
  const tbody = document.getElementById('attendanceLogsTable');
  if (!tbody) return;
  if (!attendanceLogs.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">${escapeHtml(tr('noAtt', 'No attendance records yet.'))}</td></tr>`;
    return;
  }
  tbody.innerHTML = attendanceLogs.map((log, i) => `
    <tr>
      <td>${escapeHtml(log.date)}</td>
      <td><b>${escapeHtml(log.empName)}</b></td>
      <td style="color:var(--gold-bright);">${escapeHtml(log.checkIn)}</td>
      <td style="color:#f87171;">${escapeHtml(log.checkOut)}</td>
      <td>${log.isLate
        ? `<span style="color:#f87171;font-weight:700;">${escapeHtml(tr('late', 'Late'))}</span>`
        : `<span style="color:var(--emerald);font-weight:700;">${escapeHtml(tr('onTime', 'On Time'))}</span>`}</td>
      <td><button class="btn-icon btn-delete" onclick="deleteAttendanceLog(${i})"><i class="fas fa-trash"></i></button></td>
    </tr>
  `).join('');
}

function deleteAttendanceLog(index) {
  if (confirm('Delete this attendance entry?')) {
    attendanceLogs.splice(index, 1);
    saveData();
    renderAttendanceLogs();
    if (typeof generateMonthlyReport === 'function') generateMonthlyReport();
  }
}

const customerForm = document.getElementById('customerForm');
if (customerForm) {
  customerForm.addEventListener('submit', e => {
    e.preventDefault();
    customersList.unshift({
      id: Date.now(),
      customerName: document.getElementById('customerName').value.trim(),
      customerPhone: document.getElementById('customerPhone').value.trim(),
      salesName: document.getElementById('customerSalesSelect').value,
      nextFollowUp: document.getElementById('nextFollowUpDate').value || '-',
      customerStatus: document.getElementById('customerStatusSelect').value,
      notes: document.getElementById('customerNotes').value.trim() || '-'
    });
    saveData();
    renderCustomers();
    closeCustomerModal();
    customerForm.reset();
  });
}

function renderCustomers() {
  const tbody = document.getElementById('customersTable');
  if (!tbody) return;
  if (!customersList.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-muted);">${escapeHtml(tr('noClients', 'No customers added yet.'))}</td></tr>`;
    return;
  }
  tbody.innerHTML = customersList.map((c, idx) => `
    <tr>
      <td><b>${escapeHtml(c.customerName)}</b></td>
      <td style="color:var(--gold-bright); font-weight:700;">${escapeHtml(c.customerPhone)}</td>
      <td style="color:var(--sky);">${escapeHtml(c.salesName)}</td>
      <td>${escapeHtml(c.nextFollowUp)}</td>
      <td>${escapeHtml(c.customerStatus || 'Active')}</td>
      <td>${escapeHtml(c.notes)}</td>
      <td><button class="btn-icon btn-delete" onclick="deleteCustomer(${idx})"><i class="fas fa-trash"></i></button></td>
    </tr>
  `).join('');
}

function deleteCustomer(idx) {
  if (confirm('Delete this customer?')) {
    customersList.splice(idx, 1);
    saveData();
    renderCustomers();
  }
}

function searchCustomerDetails() {
  const q = (document.getElementById('customerSearchInput')?.value || '').trim().toLowerCase();
  const box = document.getElementById('customerSearchResult');
  if (!box) return;
  if (!q) {
    box.style.display = 'none';
    return;
  }
  const matches = customersList.filter(c =>
    String(c.customerName || '').toLowerCase().includes(q) ||
    String(c.customerPhone || '').toLowerCase().includes(q)
  );
  box.style.display = 'block';
  box.innerHTML = matches.length
    ? matches.map(c => `<div style="padding:6px 0; border-bottom:1px solid var(--border-subtle);"><b>${escapeHtml(c.customerName)}</b> (${escapeHtml(c.customerPhone)}) — <span style="color:var(--gold-bright)">${escapeHtml(c.salesName)}</span></div>`).join('')
    : `<p style="color:#f87171; font-size:0.85rem;">No matching customer found.</p>`;
}

function exportToExcel(type) {
  if (typeof XLSX === 'undefined') {
    alert('Excel library is not loaded.');
    return;
  }
  const rows = type === 'customers'
    ? customersList.map(c => ({
        Customer: c.customerName,
        Phone: c.customerPhone,
        Sales: c.salesName,
        FollowUp: c.nextFollowUp,
        Status: c.customerStatus,
        Notes: c.notes
      }))
    : transactions.map(item => ({
        Sales: item.salesName,
        Type: item.type,
        Provider: item.appName,
        Amount: item.amount,
        Rate: item.rate,
        Commission: item.commission,
        MerchantPayoutDate: item.merchantDateFormatted,
        Status: item.status,
        Date: item.dateFormatted
      }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data');
  XLSX.writeFile(wb, `${type}-${new Date().toISOString().split('T')[0]}.xlsx`);
}

function showModalById(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (typeof loadSalesData === 'function') loadSalesData();
  el.style.display = 'flex';
}

function hideModalById(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = 'none';
}

function openModal() {
  if (typeof renderProvidersDropdown === 'function') renderProvidersDropdown();
  showModalById('transactionModal');
}

function closeModal() {
  hideModalById('transactionModal');
  document.getElementById('transactionForm')?.reset();
  const editIdx = document.getElementById('editIndex');
  if (editIdx) editIdx.value = '-1';
  const calc = document.getElementById('calculatedCommission');
  if (calc) calc.innerText = `0.00 ${tr('egp', 'EGP')}`;
}

function openAmanModal() {
  showModalById('amanModal');
}

function closeAmanModal() {
  hideModalById('amanModal');
  document.getElementById('amanForm')?.reset();
  const calc = document.getElementById('amanCalculatedCommission');
  if (calc) calc.innerText = `0.00 ${tr('egp', 'EGP')}`;
}

function openInstallmentModal() {
  showModalById('installmentModal');
  if (typeof calculateAdvancedInstallment === 'function') calculateAdvancedInstallment();
}

function closeInstallmentModal() {
  hideModalById('installmentModal');
}

function openManualAttendanceModal() {
  showModalById('manualAttendanceModal');
}

function closeManualAttendanceModal() {
  hideModalById('manualAttendanceModal');
  document.getElementById('manualAttendanceForm')?.reset();
}

function openCustomerModal() {
  showModalById('customerModal');
}

function closeCustomerModal() {
  hideModalById('customerModal');
  document.getElementById('customerForm')?.reset();
}

function openEmpModal() {
  showModalById('empModal');
}

function closeEmpModal() {
  hideModalById('empModal');
}