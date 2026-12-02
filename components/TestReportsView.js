// Component: components/TestReportsView.js
// Per-Test Operational & Clinical Report Center (Status, Technician Completion Time, Doctor + Patient Email/WhatsApp Dispatch)

function renderTestReportsView() {
  const role = state.currentRole;
  const authApts = getAuthorizedAppointments(role);
  const allRows = [];
  authApts.forEach(apt => {
    const patient = getPatient(apt.patientId);
    const orders = getRoleOrders(apt, role);
    orders.forEach(order => {
      const tm = TEST_MASTER[order.testCode];
      const timing = computeOrderCompletionTime(order);
      allRows.push({ apt, patient, order, tm, timing });
    });
  });

  const completedRows = allRows.filter(r => r.timing.completed);
  const avgMins = completedRows.length > 0
    ? Math.round(completedRows.reduce((s, r) => s + r.timing.minutes, 0) / completedRows.length)
    : 0;
  const avgFormatted = avgMins >= 60 ? `${Math.floor(avgMins / 60)}h ${avgMins % 60}m` : `${avgMins}m`;
  const dispatchedCount = allRows.filter(r => r.order.dispatches && r.order.dispatches.length > 0).length;

  return `
    <div class="space-y-5 fade-in">
      <!-- KPI Summary -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="text-xs text-slate-500">Assigned Tests ${infoTip('Total individual lab tests visible to your department or role.')}</div>
          <div class="text-2xl font-bold text-slate-900 tabular-nums mt-1">${allRows.length}</div>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="text-xs text-slate-500">Completed by Technicians</div>
          <div class="text-2xl font-bold text-teal-700 tabular-nums mt-1">${completedRows.length}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">Submitted / Approved</div>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="text-xs text-slate-500">Avg. Technician Time Taken</div>
          <div class="text-2xl font-bold text-indigo-700 tabular-nums mt-1">${completedRows.length ? avgFormatted : '—'}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">Sample Received &rarr; Submitted</div>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="text-xs text-slate-500">Dispatched (Doctor + Patient)</div>
          <div class="text-2xl font-bold text-emerald-700 tabular-nums mt-1">${dispatchedCount}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">Doctor Alert • Email • WhatsApp</div>
        </div>
      </div>

      <!-- Per-Test Table -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-semibold text-slate-900">Individual Test Reports, Technician Turnaround & Dispatch</h2>
            <p class="text-xs text-slate-500 mt-0.5">Track completion time per test and share reports with the doctor and patient ${infoTip('Patient Email and WhatsApp sharing unlocks only after all pending dues are cleared.')}</p>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th class="py-3 px-4">Test / Order</th>
                <th class="py-3 px-4">Patient & Inspecting Doctor</th>
                <th class="py-3 px-4">Status</th>
                <th class="py-3 px-4">Technician & Time Taken</th>
                <th class="py-3 px-4">Notifications Sent</th>
                <th class="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-xs">
              ${allRows.map(({ apt, patient, order, tm, timing }) => {
                const dispatches = order.dispatches || [];
                const docSent = dispatches.some(d => d.channel === 'Inspecting Doctor');
                const emailSent = dispatches.some(d => d.channel === 'Patient Email');
                const waSent = dispatches.some(d => d.channel === 'Patient WhatsApp');
                const slaOk = !timing.completed || timing.minutes <= (tm.tatHours || 24) * 60;
                return `
                  <tr class="hover:bg-slate-50/80 transition-colors">
                    <td class="py-3.5 px-4">
                      <div class="font-semibold text-slate-900 text-sm">${escapeHtml(tm.name)}</div>
                      <div class="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500">
                        ${deptBadge(order.department)}
                        <span class="font-mono">${escapeHtml(order.id)}</span>
                        <span>•</span>
                        <span class="font-mono">${escapeHtml(apt.id)}</span>
                      </div>
                    </td>
                    <td class="py-3.5 px-4">
                      <div class="font-semibold text-slate-800">${escapeHtml(patient.name)} <span class="text-slate-400 font-normal">(${escapeHtml(patient.id)})</span></div>
                      <div class="text-[11px] text-slate-500 mt-0.5">Dr: ${escapeHtml(apt.referringDoctor)}</div>
                    </td>
                    <td class="py-3.5 px-4">${statusBadge(order.status)}</td>
                    <td class="py-3.5 px-4">
                      <div class="font-semibold tabular-nums ${timing.completed ? 'text-slate-900' : 'text-amber-700'}">${escapeHtml(timing.label)}</div>
                      <div class="text-[11px] text-slate-500 mt-0.5">
                        ${timing.completed ? `By ${escapeHtml(timing.completedBy)}` : 'Awaiting completion'}
                        ${timing.completed ? ` • <span class="${slaOk ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}">${slaOk ? 'Within SLA' : 'SLA Exceeded'} (${tm.tatHours}h)</span>` : ''}
                      </div>
                    </td>
                    <td class="py-3.5 px-4">
                      ${dispatches.length > 0 ? `
                        <div class="flex flex-wrap gap-1">
                          ${docSent ? '<span class="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-semibold">Doctor ✓</span>' : ''}
                          ${emailSent ? '<span class="px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-semibold">Email ✓</span>' : ''}
                          ${waSent ? '<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">WhatsApp ✓</span>' : ''}
                        </div>
                      ` : '<span class="text-slate-400 italic">Not dispatched</span>'}
                    </td>
                    <td class="py-3.5 px-4 text-right whitespace-nowrap">
                      <button data-action="open-test-report-modal" data-apt="${apt.id}" data-order="${order.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 shadow-sm">
                        <i data-lucide="file-bar-chart-2" class="w-3.5 h-3.5"></i> ${dispatches.length > 0 ? 'View / Resend' : 'Generate & Send'}
                      </button>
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

// Individual Per-Test Report Modal (with Technician Completion Time + Doctor & Patient Email/WhatsApp Dispatch)
function openTestReportModal(aptId, orderId) {
  const apt = getAppointment(aptId);
  const order = apt && apt.orders.find(o => o.id === orderId);
  const patient = apt && getPatient(apt.patientId);
  if (!apt || !order || !patient) return;

  const tm = TEST_MASTER[order.testCode];
  const timing = computeOrderCompletionTime(order);
  const latest = order.versions.length > 0 ? order.versions[order.versions.length - 1] : order.currentDraft;
  const reportCode = order.individualReportId || `TRPT-${order.id}-V${Math.max(1, order.versions.length)}`;
  const docEmail = getDoctorEmail(apt.referringDoctor);
  const dispatches = order.dispatches || [];
  const hasPendingDues = apt.paymentStatus !== 'Paid' || (apt.balanceDue || 0) > 0;
  const dueAmt = apt.balanceDue || apt.totalAmount || 0;

  let resultsBlock = '';
  if (order.department === 'Clinical') {
    const rows = tm.parameters.map(p => {
      const val = (latest.values && latest.values[p.key]) || '—';
      const flag = checkNumericFlag(p, val);
      return `
        <tr class="border-b border-slate-100">
          <td class="py-2 px-3 text-xs font-medium text-slate-800">${escapeHtml(p.label)}</td>
          <td class="py-2 px-3 text-xs font-bold tabular-nums text-slate-900">${escapeHtml(val)} ${val !== '—' ? escapeHtml(p.unit) : ''}${renderRangeGauge(p, val)}</td>
          <td class="py-2 px-3 text-xs text-slate-500">${escapeHtml(p.refText)}</td>
          <td class="py-2 px-3">${flag ? `<span class="px-2 py-0.5 text-[10px] font-semibold rounded border ${flag.cls}">${flag.label}</span>` : '—'}</td>
        </tr>`;
    }).join('');
    resultsBlock = `
      <table class="w-full text-left border-collapse">
        <thead><tr class="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200"><th class="py-2 px-3">Parameter</th><th class="py-2 px-3">Result</th><th class="py-2 px-3">Reference Range</th><th class="py-2 px-3">Flag</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs"><strong>Technician / Clinician Observations:</strong> ${escapeHtml(latest.observations || 'None recorded.')}</div>
    `;
  } else {
    resultsBlock = `
      <div class="space-y-2 text-xs">
        <div class="p-2.5 bg-slate-50 rounded-lg border border-slate-200"><strong>Gross Examination:</strong> ${escapeHtml(latest.gross || 'Pending')}</div>
        <div class="p-2.5 bg-slate-50 rounded-lg border border-slate-200"><strong>Microscopic Findings:</strong> ${escapeHtml(latest.microscopic || 'Pending')}</div>
        <div class="p-2.5 bg-slate-50 rounded-lg border border-slate-200"><strong>Special Stains / IHC:</strong> ${escapeHtml(latest.stains || 'Routine H&E')}</div>
        <div class="p-2.5 bg-slate-50 rounded-lg border border-slate-200"><strong>Impression:</strong> ${escapeHtml(latest.observations || 'Pending')}</div>
      </div>
    `;
  }

  document.getElementById('modal-root').innerHTML = `
    <div class="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4 fade-in">
      <div id="test-report-print-sheet" class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        <div class="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <h3 class="text-base font-bold text-slate-900">Individual Test Report — ${escapeHtml(tm.name)}</h3>
              ${statusBadge(order.status)}
            </div>
            <div class="text-xs text-slate-500 mt-0.5 font-mono">${escapeHtml(reportCode)} • ${escapeHtml(apt.id)} • Sample: ${escapeHtml(order.sampleId)}</div>
          </div>
          <button data-action="close-modal" class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200">&times;</button>
        </div>

        <div class="p-6 overflow-y-auto space-y-5">
          <!-- Patient, Inspecting Doctor & Technician Completion Time Summary -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-teal-50/60 border border-teal-200 text-xs">
            <div>
              <div class="text-[10px] uppercase font-semibold text-teal-800">Patient Details</div>
              <div class="font-bold text-slate-900 mt-0.5">${escapeHtml(patient.name)} (${escapeHtml(patient.id)})</div>
              <div class="text-slate-600">${patient.age}y / ${escapeHtml(patient.gender)}</div>
              <div class="text-slate-500 mt-0.5">${escapeHtml(patient.email)}</div>
              <div class="text-slate-500">${escapeHtml(patient.phone)}</div>
            </div>
            <div>
              <div class="text-[10px] uppercase font-semibold text-teal-800">Inspecting / Referring Doctor</div>
              <div class="font-bold text-slate-900 mt-0.5">${escapeHtml(apt.referringDoctor)}</div>
              <div class="text-slate-600 mt-0.5">${escapeHtml(docEmail)}</div>
              <div class="text-[11px] text-teal-700 mt-1">Auto-notified on report dispatch</div>
            </div>
            <div>
              <div class="text-[10px] uppercase font-semibold text-teal-800">Technician Completion Time</div>
              <div class="text-lg font-extrabold text-teal-900 tabular-nums mt-0.5">${escapeHtml(timing.label)}</div>
              <div class="text-slate-600">By: <strong>${escapeHtml(timing.completedBy)}</strong></div>
              <div class="text-[11px] text-slate-500 mt-0.5">Received: ${escapeHtml(order.receivedDate || '—')}</div>
              ${timing.submittedAt ? `<div class="text-[11px] text-slate-500">Completed: ${escapeHtml(timing.submittedAt)}</div>` : ''}
            </div>
          </div>

          <!-- Test Results -->
          <div>
            <div class="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Test Findings & Status</div>
            ${resultsBlock}
          </div>

          <!-- Dispatch Controls: Doctor + Patient Email + Patient WhatsApp -->
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-xs font-semibold uppercase tracking-wider text-slate-700">Dispatch Individual Test Report & Notifications</div>
              ${hasPendingDues ? `<span class="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-semibold">⚠ ₹${dueAmt.toLocaleString('en-IN')} Pending Dues — Patient Delivery Locked</span>` : ''}
            </div>
            ${hasPendingDues ? `<div class="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">Patient Email and WhatsApp delivery are disabled until all pending dues (₹${dueAmt.toLocaleString('en-IN')}) are cleared by Reception. You can still notify the inspecting doctor.</div>` : ''}
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <label class="flex items-start gap-2 p-2.5 rounded-lg bg-white border border-slate-200 cursor-pointer">
                <input id="dispatch-doctor-cb" type="checkbox" checked class="mt-0.5 rounded text-teal-600" />
                <div>
                  <div class="font-semibold text-slate-900">Notify Inspecting Doctor</div>
                  <div class="text-[11px] text-slate-500 truncate">${escapeHtml(apt.referringDoctor)}</div>
                </div>
              </label>
              <label class="flex items-start gap-2 p-2.5 rounded-lg border ${hasPendingDues ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed' : 'bg-white border-slate-200 cursor-pointer'}">
                <input id="dispatch-email-cb" type="checkbox" ${hasPendingDues ? 'disabled' : 'checked'} class="mt-0.5 rounded text-teal-600" />
                <div>
                  <div class="font-semibold text-slate-900">Send to Patient Email</div>
                  <div class="text-[11px] text-slate-500 truncate">${hasPendingDues ? 'Clear dues to unlock' : escapeHtml(patient.email)}</div>
                </div>
              </label>
              <label class="flex items-start gap-2 p-2.5 rounded-lg border ${hasPendingDues ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed' : 'bg-white border-slate-200 cursor-pointer'}">
                <input id="dispatch-whatsapp-cb" type="checkbox" ${hasPendingDues ? 'disabled' : 'checked'} class="mt-0.5 rounded text-teal-600" />
                <div>
                  <div class="font-semibold text-slate-900">Send to Patient WhatsApp</div>
                  <div class="text-[11px] text-slate-500 truncate">${hasPendingDues ? 'Clear dues to unlock' : escapeHtml(patient.phone)}</div>
                </div>
              </label>
            </div>

            ${dispatches.length > 0 ? `
              <div class="pt-2 border-t border-slate-200 space-y-1.5">
                <div class="text-[11px] font-semibold text-emerald-800">Dispatch Delivery Log (${dispatches.length})</div>
                ${dispatches.slice().reverse().map(d => `
                  <div class="bg-white px-3 py-2 rounded-md border border-slate-200 text-[11px] flex flex-wrap items-center justify-between gap-2">
                    <div><strong class="text-slate-800">${escapeHtml(d.channel)}</strong> &rarr; <span class="text-slate-600">${escapeHtml(d.recipient)}</span></div>
                    <div class="flex items-center gap-2">
                      <span class="text-slate-400 font-mono">${escapeHtml(d.sentAt)}</span>
                      <span class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">${escapeHtml(d.status)}</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        </div>

        <div class="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 no-print">
          <button data-action="close-modal" class="px-4 py-2 rounded-lg text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-100">Close</button>
          <div class="flex flex-wrap items-center gap-2">
            <button data-action="download-test-report" data-apt="${apt.id}" data-order="${order.id}" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100">
              <i data-lucide="download" class="w-3.5 h-3.5"></i> Download
            </button>
            <button data-action="print-pdf" data-print-target="test-report-print-sheet" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800">
              <i data-lucide="printer" class="w-3.5 h-3.5"></i> Print
            </button>
            <button data-action="dispatch-test-report" data-apt="${apt.id}" data-order="${order.id}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 shadow-sm">
              <i data-lucide="send" class="w-3.5 h-3.5"></i> Generate & Send
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
  if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
}
