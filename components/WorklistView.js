// Component: components/WorklistView.js
// UI-003, UI-008, Pathologist Queue: Patient Listing Table with Search & Filters
  function renderPatientsView() {
    const role = state.currentRole;
    let list = getAuthorizedAppointments(role);
    const { search, status, department } = state.filters;

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(a => {
        const p = getPatient(a.patientId);
        const testNames = a.orders.map(o => TEST_MASTER[o.testCode].name.toLowerCase()).join(' ');
        return (
          a.id.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          a.date.includes(q) ||
          testNames.includes(q)
        );
      });
    }
    if (status !== 'ALL') {
      list = list.filter(a => deriveAppointmentStatus(a) === status);
    }
    if (department !== 'ALL' && (role === 'RECEPTIONIST' || role === 'PATHOLOGIST')) {
      list = list.filter(a => a.orders.some(o => o.department === department));
    }

    const allStatuses = ['Booked', 'Processing', 'Awaiting Reports', 'Ready for Pathologist Review', 'Under Pathologist Review', 'Correction Required', 'Resubmitted for Review', 'Signed', 'Released'];

    return `
      <div class="space-y-4 fade-in">
        <div class="bg-white rounded-xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div class="relative flex-1">
            <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
            <input id="worklist-search" type="text" value="${escapeHtml(search)}" placeholder="Search by Patient ID, Name, Appointment ID, Date, or Test..." class="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500" />
          </div>
          <div class="flex flex-wrap gap-2">
            <select id="worklist-status-filter" class="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500">
              <option value="ALL">All Statuses</option>
              ${allStatuses.map(s => `<option value="${s}" ${status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
            ${(role === 'RECEPTIONIST' || role === 'PATHOLOGIST') ? `
              <select id="worklist-dept-filter" class="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500">
                <option value="ALL">All Departments</option>
                <option value="Clinical" ${department === 'Clinical' ? 'selected' : ''}>Has Clinical Tests</option>
                <option value="Biopsy" ${department === 'Biopsy' ? 'selected' : ''}>Has Biopsy Tests</option>
              </select>
            ` : ''}
            ${(search || status !== 'ALL' || department !== 'ALL') ? `
              <button data-action="clear-filters" class="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg">Reset</button>
            ` : ''}
          </div>
        </div>

        <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          ${renderAppointmentTable(list, false)}
        </div>
      </div>
    `;
  }

  function renderAppointmentTable(apts, compact) {
    const role = state.currentRole;
    if (apts.length === 0) {
      return `
        <div class="p-10 text-center">
          <div class="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3"><i data-lucide="inbox" class="w-5 h-5"></i></div>
          <div class="text-sm font-semibold text-slate-700">No matching appointments found</div>
          <p class="text-xs text-slate-500 mt-1">Adjust your search filters or wait for new test assignments.</p>
        </div>
      `;
    }

    return `
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="py-3 px-4">Patient ID / Name</th>
              <th class="py-3 px-4">Age / Gender</th>
              <th class="py-3 px-4">Appointment ID / Date</th>
              <th class="py-3 px-4">Tests (Total / Done / Pending)</th>
              <th class="py-3 px-4">Overall Status</th>
              <th class="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-sm">
            ${apts.map(apt => {
              const p = getPatient(apt.patientId);
              const roleOrders = getRoleOrders(apt, role);
              const total = roleOrders.length;
              const done = roleOrders.filter(o => ['Submitted', 'Resubmitted', 'Approved', 'Locked'].includes(o.status)).length;
              const pending = total - done;
              const hasCorrection = roleOrders.some(o => o.status === 'Correction Required');
              const overallStatus = deriveAppointmentStatus(apt);
              const depts = [...new Set(apt.orders.map(o => o.department))];

              return `
                <tr class="hover:bg-slate-50/80 transition-colors">
                  <td class="py-3.5 px-4">
                    <div class="font-semibold text-slate-900">${escapeHtml(p.name)}</div>
                    <div class="text-xs text-slate-500 tabular-nums">${escapeHtml(p.id)}</div>
                  </td>
                  <td class="py-3.5 px-4 text-slate-700 whitespace-nowrap">${p.age}y / ${escapeHtml(p.gender)}</td>
                  <td class="py-3.5 px-4 whitespace-nowrap">
                    <div class="font-medium text-slate-900 tabular-nums">${escapeHtml(apt.id)}</div>
                    <div class="text-xs text-slate-500 tabular-nums">${escapeHtml(apt.date)}</div>
                  </td>
                  <td class="py-3.5 px-4">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="text-xs font-semibold tabular-nums text-slate-800">${total} Total</span>
                      <span class="text-slate-300">•</span>
                      <span class="text-xs text-emerald-700 font-medium tabular-nums">${done} Done</span>
                      <span class="text-slate-300">•</span>
                      <span class="text-xs ${pending > 0 ? 'text-amber-700 font-medium' : 'text-slate-400'} tabular-nums">${pending} Pending</span>
                    </div>
                    <div class="flex items-center gap-1 mt-1">
                      ${depts.map(d => deptBadge(d)).join('')}
                      ${hasCorrection ? `<span class="text-[11px] font-semibold text-rose-600 ml-1">• Action Needed</span>` : ''}
                    </div>
                  </td>
                  <td class="py-3.5 px-4">
                    <div>${statusBadge(overallStatus)}</div>
                    ${apt.paymentStatus !== 'Paid' ? `<div class="mt-1"><span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">${escapeHtml(apt.paymentStatus)}${apt.balanceDue ? ' • ₹' + apt.balanceDue.toLocaleString('en-IN') + ' due' : ''}</span></div>` : ''}
                  </td>
                  <td class="py-3.5 px-4 text-right whitespace-nowrap">
                    ${role === 'PATHOLOGIST' ? `
                      ${apt.signature ? `
                        <button data-action="nav" data-view="pdf" data-apt="${apt.id}" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100">View Final PDF</button>
                      ` : `
                        <button data-action="open-review" data-apt="${apt.id}" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 shadow-sm">Review Case</button>
                      `}
                    ` : `
                      <div class="inline-flex items-center gap-1.5">
                        <button data-action="nav" data-view="detail" data-apt="${apt.id}" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:border-teal-500 hover:text-teal-700">Open</button>
                        ${apt.signature && role === 'RECEPTIONIST' ? `
                          <button data-action="nav" data-view="pdf" data-apt="${apt.id}" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700">PDF</button>
                        ` : ''}
                      </div>
                    `}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }
