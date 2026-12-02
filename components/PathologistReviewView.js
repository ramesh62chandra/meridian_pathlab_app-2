// Component: components/PathologistReviewView.js
// UI-012 & UI-014: Pathologist Consolidated Appointment Review Workspace
  function renderPathologistReview() {
    if (state.currentRole !== 'PATHOLOGIST') {
      return `<div class="p-8 bg-white rounded-xl border border-rose-200 text-rose-700 text-sm">Access Denied: Only authorized Pathologists can open the Consolidated Review Workspace.</div>`;
    }
    const apt = getAppointment(state.selectedAppointmentId);
    if (!apt || !isEligibleForPathologist(apt)) {
      return `<div class="p-8 bg-white rounded-xl border border-amber-200 text-amber-800 text-sm">This appointment is not eligible for Pathologist review until all ordered test reports are submitted.</div>`;
    }
    const patient = getPatient(apt.patientId);
    const overallStatus = deriveAppointmentStatus(apt);
    const hasUnresolvedCorrection = apt.orders.some(o => o.status === 'Correction Required');
    const paymentPending = apt.paymentStatus !== 'Paid';

    return `
      <div class="space-y-5 fade-in">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <button data-action="nav" data-view="patients" class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900">
            <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Back to Review Queue
          </button>
          <div class="flex items-center gap-2">
            ${statusBadge(overallStatus)}
            ${apt.signature ? `<button data-action="nav" data-view="pdf" data-apt="${apt.id}" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700">Open Signed PDF</button>` : ''}
          </div>
        </div>

        <!-- Patient Banner -->
        <div class="bg-slate-900 text-white rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2.5">
              <h2 class="text-lg font-bold">${escapeHtml(patient.name)}</h2>
              <span class="px-2 py-0.5 rounded bg-slate-800 text-teal-300 text-xs font-mono">${escapeHtml(patient.id)}</span>
              <span class="text-xs text-slate-300">${patient.age}y / ${escapeHtml(patient.gender)}</span>
            </div>
            <div class="text-xs text-slate-400 mt-1">Appointment: <strong class="text-slate-200">${escapeHtml(apt.id)}</strong> (${escapeHtml(apt.date)}) • Ref: ${escapeHtml(apt.referringDoctor)}</div>
          </div>
          <div class="flex items-center gap-3 text-xs">
            <div class="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700">
              <span class="text-slate-400 block">Payment Status</span>
              <span class="font-bold text-sm ${paymentPending ? 'text-amber-300' : 'text-emerald-300'}">${escapeHtml(apt.paymentStatus)} (₹${apt.totalAmount.toLocaleString('en-IN')})</span>
            </div>
            <div class="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700">
              <span class="text-slate-400 block">Reports Included</span>
              <span class="font-bold text-white text-sm">${apt.orders.length} Test Report(s)</span>
            </div>
          </div>
        </div>

        ${paymentPending ? `
          <div class="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-start gap-2.5">
            <i data-lucide="credit-card" class="w-4 h-4 text-amber-700 shrink-0 mt-0.5"></i>
            <div><strong>Sign-Off Blocked — Payment Pending (₹${apt.totalAmount.toLocaleString('en-IN')} due):</strong> Consolidated sign-off cannot be provided until Receptionist collects full payment for ${escapeHtml(apt.id)}.</div>
          </div>
        ` : ''}
        ${hasUnresolvedCorrection ? `
          <div class="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5">
            <i data-lucide="alert-triangle" class="w-4 h-4 text-rose-600 shrink-0 mt-0.5"></i>
            <div><strong>Sign-Off Temporarily Blocked:</strong> One or more specific test reports are awaiting correction and resubmission from the responsible department. Unaffected reports remain preserved and locked below.</div>
          </div>
        ` : ''}

        ${apt.doctorMismatchNote ? `
          <div class="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950">
            <div class="font-bold uppercase tracking-wider text-[11px] text-amber-900 mb-1">⚠ Returned by Inspecting Doctor (${escapeHtml(apt.doctorMismatchNote.flaggedBy)} • ${escapeHtml(apt.doctorMismatchNote.flaggedAt)})</div>
            <p class="leading-relaxed">${escapeHtml(apt.doctorMismatchNote.reason)}</p>
          </div>
        ` : ''}
        ${apt.doctorInspectionReport ? `
          <div class="p-4 rounded-xl bg-cyan-50 border border-cyan-200 text-xs text-cyan-950">
            <div class="font-bold uppercase tracking-wider text-[11px] text-cyan-800 mb-1">Inspecting Doctor Clinical Notes (${escapeHtml(apt.doctorInspectionReport.submittedBy)} • ${escapeHtml(apt.doctorInspectionReport.submittedAt)})</div>
            <p class="leading-relaxed">${escapeHtml(apt.doctorInspectionReport.notes)}</p>
          </div>
        ` : ''}
        ${(() => {
          const panics = getAppointmentPanicAlerts(apt);
          if (panics.length === 0) return '';
          return `
            <div class="p-4 rounded-xl bg-rose-700 text-white text-xs space-y-2">
              <div class="font-bold uppercase tracking-wider">⚠ NABL Critical / Panic Value Detected (${panics.length})</div>
              ${panics.map(pa => `
                <div class="bg-rose-800/80 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                  <span><strong>${escapeHtml(pa.label)}:</strong> ${escapeHtml(pa.val)} ${escapeHtml(pa.unit)} (${escapeHtml(pa.flag.label)})</span>
                  ${pa.ack ? `<span class="px-2 py-0.5 rounded bg-emerald-500 text-white font-semibold">✓ Read-Back Logged</span>` : `<button data-action="ack-critical" data-apt="${apt.id}" data-order="${pa.orderId}" data-param="${pa.paramKey}" class="px-2.5 py-1 rounded bg-white text-rose-800 font-bold">Log Read-Back</button>`}
                </div>
              `).join('')}
            </div>
          `;
        })()}

        <!-- All Associated Reports Grouped Together -->
        <div class="space-y-4">
          ${apt.orders.map((order, idx) => {
            const tm = TEST_MASTER[order.testCode];
            const latest = order.versions[order.versions.length - 1] || order.currentDraft;
            const isCorr = order.status === 'Correction Required';
            return `
              <div class="bg-white rounded-xl border ${isCorr ? 'border-rose-300 ring-1 ring-rose-200' : 'border-slate-200'} overflow-hidden">
                <div class="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2.5 flex-wrap">
                    <span class="w-6 h-6 rounded-full bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center">${idx + 1}</span>
                    <span class="font-semibold text-sm text-slate-900">${escapeHtml(tm.name)}</span>
                    ${deptBadge(order.department)}
                    ${statusBadge(order.status)}
                    <span class="text-xs text-slate-500">v${order.versions.length || 1} • ${escapeHtml(order.sampleId)}</span>
                  </div>
                  ${!apt.signature && !isCorr ? `
                    <button data-action="open-correction-modal" data-apt="${apt.id}" data-order="${order.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200">
                      <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Request Correction (This Report Only)
                    </button>
                  ` : ''}
                </div>

                <div class="p-5 space-y-3">
                  ${order.department === 'Clinical' ? `
                    <div class="overflow-x-auto">
                      <table class="w-full text-left text-sm border-collapse">
                        <thead><tr class="text-[11px] uppercase text-slate-500 border-b border-slate-200"><th class="py-1.5 pr-3">Parameter</th><th class="py-1.5 px-3">Result</th><th class="py-1.5 px-3">Reference Range</th><th class="py-1.5 pl-3">Flag</th></tr></thead>
                        <tbody class="divide-y divide-slate-100">
                          ${tm.parameters.map(p => {
                            const val = (latest.values && latest.values[p.key]) || '—';
                            const flag = checkNumericFlag(p, val);
                            return `<tr>
                              <td class="py-2 pr-3 font-medium text-slate-800">${escapeHtml(p.label)}</td>
                              <td class="py-2 px-3 font-semibold tabular-nums text-slate-900">${escapeHtml(val)} ${val !== '—' ? escapeHtml(p.unit) : ''}</td>
                              <td class="py-2 px-3 text-xs text-slate-500">${escapeHtml(p.refText)}</td>
                              <td class="py-2 pl-3">${flag ? `<span class="px-2 py-0.5 text-[11px] font-semibold rounded border ${flag.cls}">${flag.label}</span>` : '—'}</td>
                            </tr>`;
                          }).join('')}
                        </tbody>
                      </table>
                    </div>
                    <div class="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100"><strong>Clinician Observations:</strong> ${escapeHtml(latest.observations || 'None')}</div>
                  ` : `
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div class="p-3 rounded-lg bg-slate-50 border border-slate-100"><span class="font-semibold text-slate-700 block mb-1">Gross Examination</span>${escapeHtml(latest.gross || '—')}</div>
                      <div class="p-3 rounded-lg bg-slate-50 border border-slate-100"><span class="font-semibold text-slate-700 block mb-1">Microscopic Findings</span>${escapeHtml(latest.microscopic || '—')}</div>
                      <div class="p-3 rounded-lg bg-slate-50 border border-slate-100"><span class="font-semibold text-slate-700 block mb-1">Special Stains / IHC</span>${escapeHtml(latest.stains || '—')}</div>
                      <div class="p-3 rounded-lg bg-slate-50 border border-slate-100"><span class="font-semibold text-slate-700 block mb-1">Biopsy Impression</span><span class="font-medium text-slate-900">${escapeHtml(latest.observations || '—')}</span></div>
                    </div>
                    ${(latest.attachments && latest.attachments.length) ? `
                      <div class="flex flex-wrap items-center gap-2 pt-1">
                        <span class="text-xs font-medium text-slate-500">Attachments:</span>
                        ${latest.attachments.map(a => `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs"><i data-lucide="paperclip" class="w-3 h-3"></i>${escapeHtml(a.name)} (${a.sizeKB} KB)</span>`).join('')}
                      </div>
                    ` : ''}
                  `}

                  ${order.correctionRequests.length > 0 ? `
                    <div class="text-xs p-3 rounded-lg bg-amber-50/70 border border-amber-200 space-y-1">
                      <div class="font-semibold text-amber-900">Correction History:</div>
                      ${order.correctionRequests.map(cr => `<div>• [${escapeHtml(cr.requestedAt)}] ${escapeHtml(cr.reason)} — <span class="font-semibold">${cr.resolved ? 'Resolved ' + escapeHtml(cr.resolvedAt) : 'Pending Department Action'}</span></div>`).join('')}
                    </div>
                  ` : ''}

                  ${!apt.signature ? `
                    <div class="pt-1">
                      <input id="test-comment-${order.id}" type="text" value="${escapeHtml(apt.pathologistReview.testComments[order.id] || '')}" placeholder="Optional Pathologist review note for ${escapeHtml(tm.name)}..." class="w-full text-xs border border-slate-200 rounded-lg px-3 py-1.5 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500" />
                    </div>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Appointment-Level Consolidated Findings & Single Sign-Off -->
        <div class="bg-white rounded-xl border border-teal-200 shadow-sm overflow-hidden">
          <div class="px-5 py-4 bg-teal-50/70 border-b border-teal-200">
            <h3 class="text-base font-semibold text-teal-950">Consolidated Appointment Findings & Single Sign-Off</h3>
            <p class="text-xs text-teal-800 mt-0.5">One authorized Pathologist sign-off approves all ${apt.orders.length} test reports in ${escapeHtml(apt.id)} and generates the consolidated final PDF.</p>
          </div>
          <div class="p-5 space-y-4">
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Consolidated Key Findings <span class="text-rose-500">*</span></label>
              <textarea id="path-key-findings" rows="2" ${apt.signature ? 'disabled' : ''} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500" placeholder="Summarize cross-department findings for this appointment...">${escapeHtml(apt.pathologistReview.keyFindings)}</textarea>
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Pathologist Clinical Interpretation <span class="text-rose-500">*</span></label>
              <textarea id="path-interpretation" rows="3" ${apt.signature ? 'disabled' : ''} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500" placeholder="Provide unified diagnostic interpretation...">${escapeHtml(apt.pathologistReview.interpretation)}</textarea>
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Recommendations / Follow-Up Comments</label>
              <input id="path-recommendations" type="text" value="${escapeHtml(apt.pathologistReview.recommendations)}" ${apt.signature ? 'disabled' : ''} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500" placeholder="Optional clinical correlation or follow-up interval..." />
            </div>

            ${!apt.signature ? `
              <div class="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <button data-action="save-path-notes" data-apt="${apt.id}" class="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50">Save Review Notes</button>
                <button data-action="sign-off" data-apt="${apt.id}" ${(hasUnresolvedCorrection || paymentPending) ? 'disabled' : ''} class="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed shadow-sm">
                  <i data-lucide="file-signature" class="w-4 h-4"></i> Sign Consolidated Appointment Report
                </button>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }
