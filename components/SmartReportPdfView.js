// Component: components/SmartReportPdfView.js
// UI-015: Consolidated Final PDF Viewer + Release & Notification Control
  function renderPdfViewer() {
    const apt = getAppointment(state.selectedAppointmentId);
    if (!apt || !apt.signature) {
      return `<div class="p-8 bg-white rounded-xl border border-amber-200 text-amber-800 text-sm">Final Consolidated PDF is only generated after authorized Pathologist sign-off.</div>`;
    }
    const patient = getPatient(apt.patientId);
    const canRelease = ['PATHOLOGIST', 'RECEPTIONIST'].includes(state.currentRole);

    return `
      <div class="space-y-5 fade-in">
        <!-- Action Bar (Hidden in Print) -->
        <div class="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 no-print">
          <div class="flex items-center gap-3">
            <button data-action="nav" data-view="${state.currentRole === 'PATIENT' ? 'patient-portal' : state.currentRole === 'DOCTOR' ? 'doctor-portal' : 'patients'}" class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900">
              <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> ${state.currentRole === 'PATIENT' ? 'My Reports' : state.currentRole === 'DOCTOR' ? 'Doctor Portal' : 'Worklist'}
            </button>
            <span class="text-slate-300">|</span>
            ${statusBadge(deriveAppointmentStatus(apt))}
            <span class="text-xs text-slate-500 font-mono">${escapeHtml(apt.signature.reportId)}</span>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button data-action="verify-authenticity" data-apt="${apt.id}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100">
              <i data-lucide="qr-code" class="w-3.5 h-3.5"></i> Verify QR Credibility
            </button>
            ${(apt.signature && apt.paymentStatus === 'Paid' && (state.currentRole !== 'PATIENT' || apt.releasedAt)) ? `
              <button data-action="download-patient-report" data-apt="${apt.id}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700">
                <i data-lucide="download" class="w-3.5 h-3.5"></i> Download Report
              </button>
            ` : ''}
            <button data-action="print-pdf" data-print-target="pdf-print-sheet" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-white hover:bg-slate-900">
              <i data-lucide="printer" class="w-3.5 h-3.5"></i> Print / Save PDF
            </button>
            ${!apt.releasedAt && canRelease ? `
              <button data-action="release-report" data-apt="${apt.id}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm">
                <i data-lucide="send" class="w-3.5 h-3.5"></i> Release Final Report & Notify Patient
              </button>
            ` : ''}
          </div>
        </div>

        <!-- Notification Status Panel (Section 9.2) -->
        <div class="bg-white rounded-xl border border-slate-200 p-4 no-print">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-600">Doctor Verification & Patient Notification Status</h3>
            ${apt.releasedAt
              ? `<span class="text-xs font-medium text-emerald-700">Released on ${escapeHtml(apt.releasedAt)} by ${escapeHtml(apt.releasedBy)}</span>`
              : apt.doctorApproval && apt.doctorApproval.status === 'Pending Doctor Approval'
                ? `<span class="text-xs text-cyan-800 font-semibold">Notified ${escapeHtml(apt.doctorApproval.doctorName)} (${escapeHtml(apt.doctorApproval.notifiedAt)}) — Awaiting Doctor Inspection Approval</span>`
                : `<span class="text-xs text-amber-700 font-medium">Signed, awaiting release (No patient notification sent yet)</span>`}
          </div>
          ${apt.doctorApproval && apt.doctorApproval.status === 'Approved' ? `
            <div class="mb-2.5 p-2.5 rounded-lg bg-cyan-50 border border-cyan-200 text-xs text-cyan-950">
              <strong>✓ Approved by Inspecting Doctor (${escapeHtml(apt.doctorApproval.approvedBy)} on ${escapeHtml(apt.doctorApproval.approvedAt)}):</strong> ${escapeHtml(apt.doctorApproval.inspectionNotes)}
            </div>
          ` : ''}
          ${apt.notifications.length > 0 ? `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
              ${apt.notifications.map(n => `
                <div class="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div class="flex items-center justify-between mb-1">
                    <span class="font-semibold text-slate-800">${escapeHtml(n.channel)} &rarr; ${escapeHtml(n.recipient)}</span>
                    <span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">${escapeHtml(n.status)}</span>
                  </div>
                  <p class="text-slate-600 leading-snug">${escapeHtml(n.message)}</p>
                  <div class="text-[11px] text-slate-400 mt-1">Timestamp: ${escapeHtml(n.sentAt)} • Privacy Safe (No diagnostic results in text)</div>
                </div>
              `).join('')}
            </div>
          ` : `<p class="text-xs text-slate-500">SMS and Email notifications trigger strictly after final report release.</p>`}
        </div>

        <!-- Printable Consolidated Final Report Sheet (Section 9.1) -->
        <div id="pdf-print-sheet" class="bg-white rounded-xl border border-slate-300 shadow-md max-w-4xl mx-auto p-6 sm:p-10 space-y-6">
          <!-- 1. Lab Branding -->
          <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-teal-700 pb-5">
            <div>
              <div class="flex items-center gap-2 text-teal-800 font-bold text-xl">
                <i data-lucide="microscope" class="w-5 h-5"></i>
                <span>${escapeHtml(LAB_INFO.name)}</span>
              </div>
              <div class="text-xs font-medium text-teal-700 mt-0.5">${escapeHtml(LAB_INFO.accreditation)}</div>
              <div class="text-xs text-slate-500 mt-1">${escapeHtml(LAB_INFO.address)} • ${escapeHtml(LAB_INFO.phone)}</div>
            </div>
            <div class="flex items-center gap-3 sm:justify-end">
              <div class="sm:text-right text-xs">
                <div class="font-bold text-slate-900 uppercase tracking-wider">Smart Consolidated Report</div>
                <div class="font-mono text-slate-600 mt-1">Report ID: ${escapeHtml(apt.signature.reportId)}</div>
                <div class="font-mono text-slate-500">Verify: ${escapeHtml(apt.signature.verificationCode)}</div>
                <div class="text-[10px] text-teal-700 font-medium mt-0.5">Scan QR for Machine-Data Credibility Check</div>
              </div>
              ${renderQrSvg(apt.signature.verificationCode)}
            </div>
          </div>

          <!-- 2. Patient & Appointment Identifiers -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <div><span class="text-slate-500 block">Patient Name</span><span class="font-bold text-slate-900 text-sm">${escapeHtml(patient.name)}</span></div>
            <div><span class="text-slate-500 block">Patient ID / Age / Sex</span><span class="font-semibold text-slate-800">${escapeHtml(patient.id)} • ${patient.age}Y / ${escapeHtml(patient.gender)}</span></div>
            <div><span class="text-slate-500 block">Appointment ID / Date</span><span class="font-semibold text-slate-800">${escapeHtml(apt.id)} • ${escapeHtml(apt.date)}</span></div>
            <div><span class="text-slate-500 block">Referring Physician</span><span class="font-semibold text-slate-800">${escapeHtml(apt.referringDoctor)}</span></div>
          </div>

          <!-- 3. List of Tests Included -->
          <div class="text-xs">
            <span class="font-semibold uppercase tracking-wider text-slate-500">Tests Included in Consolidated Report:</span>
            <span class="ml-2 text-slate-800 font-medium">${apt.orders.map(o => escapeHtml(TEST_MASTER[o.testCode].name)).join(' • ')}</span>
          </div>

          <!-- Smart Report Health Score + Critical Parameter Summary (Healthians + Redcliffe) -->
          ${(() => {
            const hs = computeClinicalHealthScore(apt);
            if (!hs) return '';
            const tone = hs.score >= 85 ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : hs.score >= 65 ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-rose-50 border-rose-200 text-rose-900';
            return `
              <div class="p-4 rounded-lg border ${tone} flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div class="font-bold uppercase tracking-wider text-[11px]">Smart Report Clinical Wellness Score</div>
                  <div class="mt-0.5">${hs.normalParams} of ${hs.totalParams} quantitative clinical biomarkers within optimal reference range.</div>
                </div>
                <div class="flex items-baseline gap-1">
                  <span class="text-2xl font-extrabold tabular-nums">${hs.score}</span>
                  <span class="text-xs font-semibold opacity-75">/ 100</span>
                </div>
              </div>
            `;
          })()}
          <!-- Smart Report Health Analysis: Critical / Out-of-Range Parameter Highlights -->
          ${(() => {
            const crits = getCriticalParameters(apt);
            if (crits.length === 0) {
              return `<div class="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2"><span class="font-bold">✓ All Clinical Biomarkers Within Reference Range:</span> No out-of-range quantitative clinical parameters detected in this appointment.</div>`;
            }
            return `
              <div class="p-4 rounded-lg bg-rose-50/70 border border-rose-200 space-y-2">
                <div class="text-xs font-bold uppercase tracking-wider text-rose-900">Attention Needed — Out-of-Range Clinical Parameters (${crits.length})</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  ${crits.map(c => `
                    <div class="bg-white rounded-md border border-rose-200 px-3 py-2 flex items-center justify-between text-xs">
                      <div>
                        <div class="font-semibold text-slate-900">${escapeHtml(c.label)}</div>
                        <div class="text-[11px] text-slate-500">Ref: ${escapeHtml(c.refText)}</div>
                      </div>
                      <div class="text-right">
                        <div class="font-bold tabular-nums text-rose-700">${escapeHtml(c.val)} ${escapeHtml(c.unit)}</div>
                        <span class="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold border ${c.flag.cls}">${c.flag.label}</span>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            `;
          })()}

          <!-- 4 & 5. Individual Test Results & Biopsy Findings -->
          <div class="space-y-5">
            ${apt.orders.map(order => {
              const tm = TEST_MASTER[order.testCode];
              const latest = order.versions[order.versions.length - 1] || order.currentDraft;
              return `
                <div class="border border-slate-200 rounded-lg overflow-hidden">
                  <div class="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                    <span class="font-bold text-sm text-slate-900">${escapeHtml(tm.name)}</span>
                    <span class="text-xs text-slate-600">${escapeHtml(order.department)} • Sample: ${escapeHtml(order.sampleId)} • Rev v${order.versions.length || 1}</span>
                  </div>
                  <div class="p-4">
                    ${order.department === 'Clinical' ? `
                      <table class="w-full text-left text-xs border-collapse">
                        <thead><tr class="border-b border-slate-200 text-slate-500 uppercase"><th class="py-1.5">Parameter</th><th class="py-1.5">Result</th><th class="py-1.5">Unit</th><th class="py-1.5">Reference Range</th><th class="py-1.5">Flag</th></tr></thead>
                        <tbody class="divide-y divide-slate-100">
                          ${tm.parameters.map(p => {
                            const val = (latest.values && latest.values[p.key]) || '—';
                            const flag = checkNumericFlag(p, val);
                            return `<tr>
                              <td class="py-1.5 font-medium text-slate-800">${escapeHtml(p.label)}</td>
                              <td class="py-1.5"><div class="font-bold tabular-nums text-slate-900">${escapeHtml(val)}</div>${renderRangeGauge(p, val)}</td>
                              <td class="py-1.5 text-slate-500">${escapeHtml(p.unit || '—')}</td>
                              <td class="py-1.5 text-slate-500">${escapeHtml(p.refText)}</td>
                              <td class="py-1.5 font-semibold">${flag ? flag.label : '—'}</td>
                            </tr>`;
                          }).join('')}
                        </tbody>
                      </table>
                      ${latest.observations ? `<div class="mt-2.5 text-xs text-slate-700"><strong>Department Note:</strong> ${escapeHtml(latest.observations)}</div>` : ''}
                    ` : `
                      <div class="space-y-2 text-xs text-slate-800">
                        <div><strong>Gross Examination:</strong> ${escapeHtml(latest.gross)}</div>
                        <div><strong>Microscopic Findings:</strong> ${escapeHtml(latest.microscopic)}</div>
                        <div><strong>Special Stains / IHC:</strong> ${escapeHtml(latest.stains || 'Routine H&E')}</div>
                        <div><strong>Histopathology Impression:</strong> <span class="font-semibold">${escapeHtml(latest.observations)}</span></div>
                        ${(latest.attachments && latest.attachments.length) ? `<div class="text-slate-500 pt-1"><strong>Referenced Attachments:</strong> ${latest.attachments.map(a => escapeHtml(a.name)).join(', ')}</div>` : ''}
                      </div>
                    `}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Longitudinal Historical Trend Comparison (Repeat Patient Intelligence) -->
          ${(() => {
            const trends = getHistoricalParameterComparison(apt);
            if (trends.length === 0) return '';
            return `
              <div class="border border-sky-200 rounded-lg overflow-hidden">
                <div class="px-4 py-2.5 bg-sky-50 border-b border-sky-200 flex items-center justify-between">
                  <span class="font-bold text-xs uppercase tracking-wider text-sky-900">Historical Biomarker Trend Analysis (vs. Prior Visit ${escapeHtml(trends[0].prevDate)})</span>
                  <span class="text-[11px] text-sky-700 font-medium">${trends.length} Tracked Parameters</span>
                </div>
                <div class="p-3 overflow-x-auto">
                  <table class="w-full text-left text-xs border-collapse">
                    <thead><tr class="text-slate-500 uppercase border-b border-slate-200"><th class="py-1.5">Parameter</th><th class="py-1.5">Prior (${escapeHtml(trends[0].prevDate)})</th><th class="py-1.5">Current (${escapeHtml(trends[0].currDate)})</th><th class="py-1.5">Change</th></tr></thead>
                    <tbody class="divide-y divide-slate-100">
                      ${trends.map(t => `
                        <tr>
                          <td class="py-1.5 font-medium text-slate-800">${escapeHtml(t.paramLabel)}</td>
                          <td class="py-1.5 tabular-nums text-slate-500">${t.prevVal} ${escapeHtml(t.unit)}</td>
                          <td class="py-1.5 tabular-nums font-bold text-slate-900">${t.currVal} ${escapeHtml(t.unit)}</td>
                          <td class="py-1.5 tabular-nums font-semibold ${t.diff > 0 ? 'text-amber-700' : t.diff < 0 ? 'text-teal-700' : 'text-slate-500'}">${t.diff > 0 ? '▲ +' + t.diff : t.diff < 0 ? '▼ ' + t.diff : '● No Change'}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            `;
          })()}

          <!-- 6. Consolidated Pathologist Findings & Interpretation -->
          <div class="p-4 rounded-lg bg-teal-50/60 border border-teal-200 space-y-2 text-xs">
            <div class="font-bold text-sm text-teal-950 uppercase tracking-wider">Consolidated Pathologist Findings & Interpretation</div>
            <div><strong>Key Findings:</strong> ${escapeHtml(apt.pathologistReview.keyFindings)}</div>
            <div><strong>Clinical Interpretation:</strong> ${escapeHtml(apt.pathologistReview.interpretation)}</div>
            ${apt.pathologistReview.recommendations ? `<div><strong>Recommendations:</strong> ${escapeHtml(apt.pathologistReview.recommendations)}</div>` : ''}
          </div>

          <!-- 7 & 8. Pathologist Signature & Verification -->
          <div class="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-xs">
            <div class="text-slate-500 space-y-0.5">
              <div>Electronically verified and locked (immutable record).</div>
              <div>Sign-off Timestamp: <span class="font-mono text-slate-700">${escapeHtml(apt.signature.signedAt)}</span></div>
              <div>Verification Code: <span class="font-mono font-semibold text-slate-700">${escapeHtml(apt.signature.verificationCode)}</span></div>
            </div>
            <div class="sm:text-right">
              <div class="font-display italic font-semibold text-xl text-teal-900 mb-1">${escapeHtml(apt.signature.signedBy)}</div>
              <div class="font-bold text-slate-900">${escapeHtml(apt.signature.signedBy)}</div>
              <div class="text-slate-600">${escapeHtml(apt.signature.credentials)}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }
