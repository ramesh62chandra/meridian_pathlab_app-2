// Component: components/BillingView.js
// Receptionist Billing & Invoices Center: View and manage bills for all patients and their tests

function getBillAmounts(apt) {
  const net = Number(apt.totalAmount) || 0;
  const paid = apt.amountPaid !== undefined
    ? Number(apt.amountPaid)
    : (apt.paymentStatus === 'Paid' ? net : 0);
  const due = apt.balanceDue !== undefined
    ? Math.max(0, Number(apt.balanceDue))
    : Math.max(0, net - paid);
  return { net, paid, due };
}

function renderBillingView() {
  if (!['RECEPTIONIST', 'ADMIN'].includes(state.currentRole)) {
    return `<div class="p-8 bg-white rounded-xl border border-rose-200 text-rose-700 text-sm">Access Denied: Only Receptionists and Administrators can manage patient billing.</div>`;
  }

  const allApts = state.appointments || [];
  const totals = allApts.reduce((acc, a) => {
    const { net, paid, due } = getBillAmounts(a);
    acc.billed += net;
    acc.collected += paid;
    acc.pending += due;
    if (a.paymentStatus !== 'Paid' || due > 0) acc.unpaidCount++;
    return acc;
  }, { billed: 0, collected: 0, pending: 0, unpaidCount: 0 });

  const bSearch = (state.billingFilters && state.billingFilters.search) || '';
  const bStatus = (state.billingFilters && state.billingFilters.status) || 'ALL';

  let rows = allApts;
  if (bSearch.trim()) {
    const q = bSearch.trim().toLowerCase();
    rows = rows.filter(a => {
      const p = getPatient(a.patientId);
      const inv = ('INV-' + a.id.replace('APT-', '')).toLowerCase();
      return (
        inv.includes(q) ||
        a.id.toLowerCase().includes(q) ||
        (p && p.id.toLowerCase().includes(q)) ||
        (p && p.name.toLowerCase().includes(q)) ||
        (a.transactionRef && a.transactionRef.toLowerCase().includes(q))
      );
    });
  }
  if (bStatus !== 'ALL') {
    rows = rows.filter(a => a.paymentStatus === bStatus);
  }

  return `
    <div class="space-y-5 fade-in">
      <!-- Billing KPI Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button data-action="billing-filter-status" data-status="ALL" class="text-left bg-white rounded-2xl border ${bStatus === 'ALL' ? 'border-orange-400 ring-1 ring-orange-200' : 'border-stone-200'} p-4 hover:border-orange-400 transition-all shadow-sm">
          <div class="text-xs text-stone-500">Total Billed (${allApts.length} Invoices)</div>
          <div class="text-2xl font-extrabold text-stone-900 tabular-nums mt-1">₹${totals.billed.toLocaleString('en-IN')}</div>
          <div class="text-[11px] text-stone-400 mt-0.5">All patient appointments</div>
        </button>
        <button data-action="billing-filter-status" data-status="Paid" class="text-left bg-white rounded-2xl border ${bStatus === 'Paid' ? 'border-emerald-400 ring-1 ring-emerald-200' : 'border-stone-200'} p-4 hover:border-emerald-400 transition-all shadow-sm">
          <div class="text-xs text-stone-500">Total Collected</div>
          <div class="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">₹${totals.collected.toLocaleString('en-IN')}</div>
          <div class="text-[11px] text-emerald-700 mt-0.5">Cleared & verified payments</div>
        </button>
        <button data-action="billing-filter-status" data-status="Pending" class="text-left bg-white rounded-2xl border ${bStatus === 'Pending' ? 'border-amber-400 ring-1 ring-amber-200' : 'border-stone-200'} p-4 hover:border-amber-400 transition-all shadow-sm">
          <div class="text-xs text-stone-500">Pending Dues</div>
          <div class="text-2xl font-extrabold ${totals.pending > 0 ? 'text-amber-700' : 'text-stone-400'} tabular-nums mt-1">₹${totals.pending.toLocaleString('en-IN')}</div>
          <div class="text-[11px] text-amber-700 mt-0.5">Sign-off & patient reports locked</div>
        </button>
        <button data-action="billing-filter-status" data-status="Partial" class="text-left bg-white rounded-2xl border ${bStatus === 'Partial' ? 'border-rose-400 ring-1 ring-rose-200' : 'border-stone-200'} p-4 hover:border-rose-400 transition-all shadow-sm">
          <div class="text-xs text-stone-500">Unpaid / Partial Bills</div>
          <div class="text-2xl font-extrabold ${totals.unpaidCount > 0 ? 'text-rose-700' : 'text-emerald-700'} tabular-nums mt-1">${totals.unpaidCount}</div>
          <div class="text-[11px] text-stone-500 mt-0.5">Require balance collection</div>
        </button>
      </div>

      <!-- Search & Filter Bar -->
      <div class="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between shadow-sm">
        <div class="relative flex-1">
          <i data-lucide="search" class="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
          <input id="billing-search-input" type="text" value="${escapeHtml(bSearch)}" placeholder="Search by Invoice No., Appointment ID, Patient Name/ID, or Txn Ref..." class="w-full pl-9 pr-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500" />
        </div>
        <div class="flex items-center gap-2">
          <select id="billing-status-select" class="text-sm border border-stone-300 rounded-lg px-3 py-2 bg-white text-stone-700">
            <option value="ALL" ${bStatus === 'ALL' ? 'selected' : ''}>All Payment Statuses</option>
            <option value="Pending" ${bStatus === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Partial" ${bStatus === 'Partial' ? 'selected' : ''}>Partial</option>
            <option value="Paid" ${bStatus === 'Paid' ? 'selected' : ''}>Paid</option>
          </select>
          ${(bSearch || bStatus !== 'ALL') ? `<button data-action="billing-clear-filters" class="px-3 py-2 rounded-lg text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200">Reset</button>` : ''}
        </div>
      </div>

      <!-- Patient Bills & Test Charges Table -->
      <div class="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div class="px-5 py-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-bold text-stone-900">Patient Billing & Invoice Management</h2>
            <p class="text-xs text-stone-500 mt-0.5">Manage patient bills and receipts ${infoTip('Clearing pending dues automatically unlocks Pathologist sign-off and patient report delivery.')}</p>
          </div>
          <span class="text-xs font-semibold text-stone-600 bg-stone-100 px-2.5 py-1 rounded-full">${rows.length} Bill(s)</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="bg-stone-50 border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                <th class="py-3 px-4">Invoice / Appointment</th>
                <th class="py-3 px-4">Patient</th>
                <th class="py-3 px-4">Tests Billed</th>
                <th class="py-3 px-4">Total / Paid / Due</th>
                <th class="py-3 px-4">Payment Status</th>
                <th class="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stone-100 text-xs">
              ${rows.length === 0 ? `
                <tr><td colspan="6" class="py-10 text-center text-stone-400">No matching billing records found.</td></tr>
              ` : rows.map(apt => {
                const p = getPatient(apt.patientId);
                const { net, paid, due } = getBillAmounts(apt);
                const invNo = 'INV-' + apt.id.replace('APT-', '');
                const payCls = apt.paymentStatus === 'Paid'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : apt.paymentStatus === 'Partial'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200';
                return `
                  <tr class="hover:bg-orange-50/30 transition-colors">
                    <td class="py-3.5 px-4 whitespace-nowrap">
                      <div class="font-bold font-mono text-stone-900">${escapeHtml(invNo)}</div>
                      <div class="text-[11px] text-stone-500 font-mono">${escapeHtml(apt.id)} • ${escapeHtml(apt.date)}</div>
                    </td>
                    <td class="py-3.5 px-4">
                      <div class="font-semibold text-stone-900 text-sm">${escapeHtml(p ? p.name : apt.patientId)}</div>
                      <div class="text-[11px] text-stone-500">${escapeHtml(apt.patientId)} • ${escapeHtml(p ? p.phone : '')}</div>
                    </td>
                    <td class="py-3.5 px-4">
                      <div class="flex flex-wrap gap-1 max-w-xs">
                        ${apt.orders.map(o => `<span class="px-2 py-0.5 rounded bg-stone-100 text-stone-700 border border-stone-200 text-[10px] font-medium">${escapeHtml(TEST_MASTER[o.testCode]?.name || o.testCode)}</span>`).join('')}
                      </div>
                    </td>
                    <td class="py-3.5 px-4 whitespace-nowrap tabular-nums">
                      <div class="font-bold text-stone-900">Total: ₹${net.toLocaleString('en-IN')}</div>
                      <div class="text-[11px] text-emerald-700">Paid: ₹${paid.toLocaleString('en-IN')}</div>
                      ${due > 0 ? `<div class="text-[11px] font-bold text-rose-700">Due: ₹${due.toLocaleString('en-IN')}</div>` : '<div class="text-[11px] text-stone-400">Due: ₹0</div>'}
                    </td>
                    <td class="py-3.5 px-4 whitespace-nowrap">
                      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${payCls}">${escapeHtml(apt.paymentStatus)}</span>
                      ${apt.paymentMode ? `<div class="text-[11px] text-stone-500 mt-1">${escapeHtml(apt.paymentMode)}${apt.transactionRef ? ' • ' + escapeHtml(apt.transactionRef) : ''}</div>` : ''}
                    </td>
                    <td class="py-3.5 px-4 text-right whitespace-nowrap">
                      <div class="inline-flex items-center gap-1.5">
                        ${state.currentRole === 'RECEPTIONIST' && due > 0 ? `
                          <button data-action="open-manage-bill" data-apt="${apt.id}" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 shadow-sm">Record Payment</button>
                        ` : ''}
                        <button data-action="open-receipt" data-apt="${apt.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-stone-300 text-stone-700 hover:bg-stone-50">Receipt</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// Manage Bill & Record Full/Partial Payment Modal
function openManageBillModal(aptId) {
  if (!assertAuthorized(['RECEPTIONIST'], 'Manage Patient Bill')) return;
  const apt = getAppointment(aptId);
  const p = apt && getPatient(apt.patientId);
  if (!apt || !p) return;
  const { net, paid, due } = getBillAmounts(apt);
  const invNo = 'INV-' + apt.id.replace('APT-', '');

  document.getElementById('modal-root').innerHTML = `
    <div class="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4 fade-in">
      <div class="bg-white rounded-2xl shadow-2xl border border-stone-200 max-w-lg w-full overflow-hidden">
        <div class="px-6 py-4 bg-orange-50 border-b border-orange-200 flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-stone-900">Record Payment — ${escapeHtml(invNo)}</h3>
            <p class="text-xs text-stone-600 mt-0.5">${escapeHtml(p.name)} (${escapeHtml(p.id)}) • ${escapeHtml(apt.id)}</p>
          </div>
          <button data-action="close-modal" class="p-1.5 rounded-lg text-stone-500 hover:bg-orange-100">&times;</button>
        </div>

        <div class="p-6 space-y-4 text-xs">
          <div class="grid grid-cols-3 gap-2.5 p-3.5 rounded-xl bg-stone-50 border border-stone-200 text-center tabular-nums">
            <div><span class="text-stone-400 block">Net Bill</span><strong class="text-sm text-stone-900">₹${net.toLocaleString('en-IN')}</strong></div>
            <div><span class="text-stone-400 block">Already Paid</span><strong class="text-sm text-emerald-700">₹${paid.toLocaleString('en-IN')}</strong></div>
            <div><span class="text-stone-400 block">Balance Due</span><strong class="text-sm text-rose-700">₹${due.toLocaleString('en-IN')}</strong></div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-stone-700 mb-1">Amount Collecting Now (₹) *</label>
              <input id="bill-pay-amount" type="number" min="1" max="${due}" value="${due}" class="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500" />
            </div>
            <div>
              <label class="block font-semibold text-stone-700 mb-1">Payment Method *</label>
              <select id="bill-pay-mode" class="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white">
                <option value="UPI">UPI</option>
                <option value="Card">Debit / Credit Card</option>
                <option value="Cash">Cash</option>
                <option value="Net Banking">Net Banking</option>
                <option value="Corporate / Insurance">Corporate / Insurance</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block font-semibold text-stone-700 mb-1">Transaction / Receipt Reference</label>
            <input id="bill-pay-ref" type="text" value="${escapeHtml(apt.transactionRef || '')}" placeholder="e.g., UPI-5541098212" class="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono" />
          </div>

          <div>
            <label class="block font-semibold text-stone-700 mb-1">Billing Notes (Optional)</label>
            <input id="bill-pay-notes" type="text" value="${escapeHtml(apt.paymentNotes || '')}" placeholder="Counter payment note..." class="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
        </div>

        <div class="px-6 py-3.5 bg-stone-50 border-t border-stone-200 flex justify-end gap-2">
          <button data-action="close-modal" class="px-4 py-2 rounded-lg text-xs font-medium bg-white border border-stone-300 text-stone-700">Cancel</button>
          <button data-action="submit-bill-payment" data-apt="${apt.id}" class="px-5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm">Save Payment & Update Bill</button>
        </div>
      </div>
    </div>
  `;
}
