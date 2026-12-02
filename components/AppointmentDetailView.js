// Component: components/AppointmentDetailView.js
// UI-004, UI-005, UI-009, UI-010: Patient / Appointment Details + Clinical / Biopsy Report Workspace
  function renderAppointmentDetail() {
    const apt = getAppointment(state.selectedAppointmentId);
    if (!apt) return `<div class="p-8 text-center text-slate-500">Appointment not found.</div>`;
    const patient = getPatient(apt.patientId);
    const role = state.currentRole;
    const overallStatus = deriveAppointmentStatus(apt);
    const roleOrders = getRoleOrders(apt, role);

    // Ensure selectedOrderId points to a valid visible order if clinician/biopsy
    let activeOrder = roleOrders.find(o => o.id === state.selectedOrderId) || roleOrders[0] || null;
    if (activeOrder && state.selectedOrderId !== activeOrder.id) {
      state.selectedOrderId = activeOrder.id;
    }

    // Other appointments for same patient (demonstrates multi-appointment clarity)
    const siblingApts = state.appointments.filter(a => a.patientId === patient.id && a.id !== apt.id);

    return `
      <div class="space-y-5 fade-in">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <button data-action="nav" data-view="patients" class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900">
            <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Back to Worklist
          </button>
          <div class="flex flex-wrap items-center gap-2">
            ${statusBadge(overallStatus)}
            ${role === 'RECEPTIONIST' && (overallStatus === 'Booked' || apt.orders.some(o => !o.receivedDate)) ? `
              <button data-action="receptionist-checkin" data-apt="${apt.id}" title="Confirm the patient has arrived, verify sample labels, and start lab processing." class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 shadow-sm">
                <i data-lucide="scan-barcode" class="w-3.5 h-3.5"></i> Check-In &amp; Receive Samples
              </button>
            ` : ''}
            ${apt.signature && (role === 'RECEPTIONIST' || role === 'PATHOLOGIST') ? `
              <button data-action="nav" data-view="pdf" data-apt="${apt.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700">
                <i data-lucide="file-text" class="w-3.5 h-3.5"></i> Open Consolidated PDF
              </button>
            ` : ''}
          </div>
        </div>

        ${renderLifecycleStepper(apt)}

        <!-- Patient & Appointment Summary Header -->
        <div class="bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Patient Profile</div>
            <div class="text-lg font-bold text-slate-900">${escapeHtml(patient.name)}</div>
            <div class="text-xs text-slate-600 mt-1 space-y-0.5">
              <div>ID: <span class="font-semibold tabular-nums">${escapeHtml(patient.id)}</span> • ${patient.age} yrs / ${escapeHtml(patient.gender)} • ${escapeHtml(patient.bloodGroup)}</div>
              <div>${escapeHtml(patient.phone)} • ${escapeHtml(patient.email)}</div>
            </div>
            ${siblingApts.length > 0 ? `
              <div class="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-50 border border-sky-200 text-[11px] text-sky-800">
                <i data-lucide="history" class="w-3 h-3"></i>
                <span>Patient has ${siblingApts.length} other appointment(s): ${siblingApts.map(sa => escapeHtml(sa.id)).join(', ')}</span>
              </div>
            ` : ''}
          </div>
          <div>
            <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Appointment Details</div>
            <div class="text-sm font-semibold text-slate-900 tabular-nums">${escapeHtml(apt.id)} <span class="font-normal text-slate-500">(${escapeHtml(apt.date)})</span></div>
            <div class="text-xs text-slate-600 mt-1 space-y-0.5">
              <div>Referring Doctor: ${escapeHtml(apt.referringDoctor)}</div>
              <div>Booking Source: ${escapeHtml(apt.bookingSource)}</div>
              ${apt.phlebotomist ? `<div class="text-teal-700 font-medium">Phlebotomist: ${escapeHtml(apt.phlebotomist)}</div>` : ''}
              ${apt.prescriptionFile ? `<div class="text-indigo-700">Rx Linked: ${escapeHtml(apt.prescriptionFile)}</div>` : ''}
            </div>
          </div>
          <div>
            <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Billing & Readiness</div>
            <div class="flex items-center gap-2 text-sm">
              <span class="font-semibold text-slate-900 tabular-nums">₹${apt.totalAmount.toLocaleString('en-IN')}</span>
              <span class="px-2 py-0.5 rounded text-[11px] font-semibold ${apt.paymentStatus === 'Paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}">${escapeHtml(apt.paymentStatus)}${apt.paymentMode ? ' • ' + escapeHtml(apt.paymentMode) : ''}</span>
            </div>
            ${(apt.balanceDue > 0 || apt.transactionRef) ? `
              <div class="text-[11px] text-slate-600 mt-1 space-y-0.5">
                ${apt.balanceDue > 0 ? `<div class="text-amber-800 font-semibold">Paid: ₹${(apt.amountPaid || 0).toLocaleString('en-IN')} • Balance Due: ₹${apt.balanceDue.toLocaleString('en-IN')}</div>` : ''}
                ${apt.transactionRef ? `<div class="font-mono text-slate-500">Txn Ref: ${escapeHtml(apt.transactionRef)}</div>` : ''}
              </div>
            ` : ''}
            <div class="text-xs text-slate-500 mt-1.5">
              ${apt.orders.filter(o => ['Submitted', 'Resubmitted', 'Approved', 'Locked'].includes(o.status)).length} of ${apt.orders.length} total appointment test(s) submitted.
            </div>
            ${role === 'RECEPTIONIST' ? `
              <div class="mt-2.5 flex flex-wrap items-center gap-2">
                ${apt.paymentStatus !== 'Paid' ? `
                  <button data-action="collect-payment" data-apt="${apt.id}" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700">Collect Balance (₹${(apt.balanceDue || apt.totalAmount).toLocaleString('en-IN')})</button>
                ` : ''}
                <button data-action="open-receipt" data-apt="${apt.id}" class="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline">View / Print Receipt &rarr;</button>
              </div>
            ` : ''}
          </div>
        </div>

        ${apt.doctorInspectionReport ? `
          <div class="p-4 rounded-xl bg-cyan-50 border border-cyan-200 text-xs text-cyan-950">
            <div class="font-bold uppercase tracking-wider text-[11px] text-cyan-800 mb-1">Doctor Patient Inspection Report (${escapeHtml(apt.doctorInspectionReport.submittedBy)} • ${escapeHtml(apt.doctorInspectionReport.submittedAt)})</div>
            <p class="leading-relaxed">${escapeHtml(apt.doctorInspectionReport.notes)}</p>
          </div>
        ` : ''}
        ${(() => {
          const panics = getAppointmentPanicAlerts(apt);
          if (panics.length === 0) return '';
          return `
            <div class="p-4 rounded-xl bg-rose-700 text-white shadow-sm space-y-2 text-xs">
              <div class="font-bold uppercase tracking-wider flex items-center gap-2">⚠ Urgent Critical Result Alert (${panics.length}) ${infoTip('A test result is dangerously outside safe limits. Call the doctor right away and log their confirmation.')}</div>
              ${panics.map(pa => `
                <div class="bg-rose-800/80 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                  <div><strong>${escapeHtml(pa.label)}:</strong> ${escapeHtml(pa.val)} ${escapeHtml(pa.unit)} (${escapeHtml(pa.flag.label)}) — Notify ${escapeHtml(apt.referringDoctor)} immediately!</div>
                  ${pa.ack
                    ? `<span class="px-2 py-0.5 rounded bg-emerald-500 text-white font-semibold">✓ Read-Back Logged (${escapeHtml(pa.ack.acknowledgedAt)})</span>`
                    : `<button data-action="ack-critical" data-apt="${apt.id}" data-order="${pa.orderId}" data-param="${pa.paramKey}" class="px-2.5 py-1 rounded bg-white text-rose-800 font-bold hover:bg-rose-50">Log Read-Back Confirmation</button>`}
                </div>
              `).join('')}
            </div>
          `;
        })()}

        <!-- Split Workspace: Left Test List | Right Test Entry / Details -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div class="lg:col-span-4 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div class="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-600">
                ${role === 'CLINICIAN' ? 'Assigned Clinical Tests' : role === 'BIOPSY' ? 'Assigned Biopsy Cases' : 'All Appointment Tests'} (${roleOrders.length})
              </h3>
            </div>
            <div class="divide-y divide-slate-100">
              ${roleOrders.map(o => {
                const tm = TEST_MASTER[o.testCode];
                const isSel = activeOrder && activeOrder.id === o.id;
                return `
                  <button data-action="select-order" data-order="${o.id}" class="w-full text-left p-4 transition-colors ${isSel ? 'bg-teal-50/70 border-l-4 border-l-teal-600' : 'hover:bg-slate-50 border-l-4 border-l-transparent'}">
                    <div class="flex items-start justify-between gap-2">
                      <div class="font-semibold text-sm text-slate-900">${escapeHtml(tm.name)}</div>
                      ${statusBadge(o.status)}
                    </div>
                    <div class="flex items-center gap-2 mt-1.5 text-xs text-slate-500">
                      ${deptBadge(o.department)}
                      <span class="tabular-nums">${escapeHtml(o.sampleId)}</span>
                      ${o.versions.length > 0 ? `<span class="text-teal-700 font-medium">• v${o.versions.length}</span>` : ''}
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="lg:col-span-8">
            ${activeOrder ? renderOrderWorkspace(apt, activeOrder) : `<div class="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">Select a test from the left to view or process.</div>`}
          </div>
        </div>
      </div>
    `;
  }

  // UI-005 (Clinical Entry) & UI-010 (Biopsy Entry)
  function renderOrderWorkspace(apt, order) {
    const tm = TEST_MASTER[order.testCode];
    const role = state.currentRole;
    const editable = canEditOrder(apt, order, role);
    const activeCorrection = order.correctionRequests.find(cr => !cr.resolved);

    const correctionBanner = activeCorrection ? `
      <div class="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900">
        <div class="flex items-center gap-2 font-semibold text-rose-800 mb-1">
          <i data-lucide="alert-circle" class="w-4 h-4"></i> Pathologist Correction Request (${escapeHtml(activeCorrection.requestedAt)})
        </div>
        <p class="text-xs leading-relaxed">${escapeHtml(activeCorrection.reason)}</p>
        <div class="text-[11px] text-rose-700 mt-1.5">Requested by ${escapeHtml(activeCorrection.requestedBy)} • Submitting your updates will create <strong>Version ${order.versions.length + 1}</strong> without disturbing other reports.</div>
      </div>
    ` : '';

    const lockedNotice = !editable ? `
      <div class="px-4 py-2.5 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
        <i data-lucide="lock" class="w-3.5 h-3.5 text-slate-500"></i>
        <span>${apt.signature ? 'Appointment is signed and immutable.' : role === 'RECEPTIONIST' ? 'Read-only view for Receptionist.' : 'Report is submitted/locked and cannot be edited unless the Pathologist requests a correction.'}</span>
      </div>
    ` : '';

    let formBody = '';
    if (order.department === 'Clinical') {
      const vals = order.currentDraft.values || {};
      formBody = `
        <div class="space-y-4">
          <div class="overflow-x-auto border border-slate-200 rounded-lg">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <th class="py-2.5 px-3">Parameter</th>
                  <th class="py-2.5 px-3 w-44">Result Value</th>
                  <th class="py-2.5 px-3">Unit</th>
                  <th class="py-2.5 px-3">Reference Range</th>
                  <th class="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 text-sm">
                ${tm.parameters.map(p => {
                  const v = vals[p.key] !== undefined ? vals[p.key] : '';
                  const flag = checkNumericFlag(p, v);
                  return `
                    <tr>
                      <td class="py-2.5 px-3 font-medium text-slate-800">
                        ${escapeHtml(p.label)} ${p.required ? '<span class="text-rose-500">*</span>' : ''}
                      </td>
                      <td class="py-2 px-3">
                        ${p.type === 'select' ? `
                          <select id="param-${p.key}" ${!editable ? 'disabled' : ''} class="w-full text-sm border border-slate-300 rounded-md px-2.5 py-1.5 bg-white disabled:bg-slate-100 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-500">
                            <option value="">Select...</option>
                            ${p.options.map(opt => `<option value="${escapeHtml(opt)}" ${v === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
                          </select>
                        ` : `
                          <input id="param-${p.key}" type="number" step="any" value="${escapeHtml(v)}" ${!editable ? 'disabled' : ''} placeholder="Enter value" class="w-full text-sm tabular-nums border border-slate-300 rounded-md px-2.5 py-1.5 bg-white disabled:bg-slate-100 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-500" />
                        `}
                      </td>
                      <td class="py-2.5 px-3 text-xs text-slate-500">${escapeHtml(p.unit || '—')}</td>
                      <td class="py-2.5 px-3 text-xs text-slate-500">${escapeHtml(p.refText)}</td>
                      <td class="py-2.5 px-3">${flag ? `<span class="px-2 py-0.5 text-[11px] font-semibold rounded border ${flag.cls}">${flag.label}</span>` : '<span class="text-xs text-slate-400">—</span>'}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Clinical Observations & Comments</label>
            <textarea id="clinical-observations" rows="3" ${!editable ? 'disabled' : ''} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-500" placeholder="Enter technical notes or analyzer observations...">${escapeHtml(order.currentDraft.observations || '')}</textarea>
          </div>
        </div>
      `;
    } else {
      // Biopsy Report Entry (UI-009 & UI-010)
      const d = order.currentDraft;
      formBody = `
        <div class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-lg bg-indigo-50/60 border border-indigo-100 text-xs">
            <div><span class="text-slate-500 block">Accession / Sample ID</span><span class="font-semibold text-slate-900 tabular-nums">${escapeHtml(order.sampleId)}</span></div>
            <div><span class="text-slate-500 block">Collection Date</span><span class="font-medium text-slate-800 tabular-nums">${escapeHtml(order.collectionDate)}</span></div>
            <div><span class="text-slate-500 block">Received in Biopsy Lab</span><span class="font-medium text-slate-800 tabular-nums">${escapeHtml(order.receivedDate)}</span></div>
          </div>

          <div class="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <span class="font-semibold text-slate-700 uppercase tracking-wider block mb-1">Authorized Clinical History</span>
            <p class="text-slate-700 leading-relaxed">${escapeHtml(order.clinicalHistory || 'No clinical history provided.')}</p>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Gross Examination <span class="text-rose-500">*</span></label>
            <textarea id="biopsy-gross" rows="2" ${!editable ? 'disabled' : ''} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Specimen dimensions, color, consistency, margins...">${escapeHtml(d.gross || '')}</textarea>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Microscopic Findings <span class="text-rose-500">*</span></label>
            <textarea id="biopsy-microscopic" rows="3" ${!editable ? 'disabled' : ''} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Histomorphology, cellularity, atypia, margins...">${escapeHtml(d.microscopic || '')}</textarea>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Special Stains / IHC</label>
              <input id="biopsy-stains" type="text" value="${escapeHtml(d.stains || '')}" ${!editable ? 'disabled' : ''} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="e.g., Giemsa, PAS, ZN, ER/PR..." />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Impression / Observations <span class="text-rose-500">*</span></label>
              <input id="biopsy-observations" type="text" value="${escapeHtml(d.observations || '')}" ${!editable ? 'disabled' : ''} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Primary histological observation..." />
            </div>
          </div>

          <!-- Attachments with file-type & size validation -->
          <div class="border border-slate-200 rounded-lg p-4 bg-slate-50/70">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <div class="text-xs font-semibold uppercase tracking-wider text-slate-700">Supporting Documents & Slide Images</div>
                <div class="text-[11px] text-slate-500">Allowed: PDF, JPG, PNG • Max 5 MB • Linked to ${escapeHtml(order.sampleId)}</div>
              </div>
              ${editable ? `
                <button data-action="attach-sample-slide" data-apt="${apt.id}" data-order="${order.id}" class="text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-md">+ Attach Sample Slide JPG</button>
              ` : ''}
            </div>
            ${editable ? `
              <div class="flex flex-wrap items-center gap-2 mb-3">
                <input id="biopsy-file-input" type="file" accept=".pdf,.jpg,.jpeg,.png" class="text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-slate-200 file:text-slate-700 hover:file:bg-slate-300" />
                <button data-action="upload-biopsy-file" data-apt="${apt.id}" data-order="${order.id}" class="px-3 py-1.5 rounded-md text-xs font-semibold bg-slate-800 text-white hover:bg-slate-900">Upload & Link</button>
              </div>
            ` : ''}
            <div class="space-y-1.5">
              ${(d.attachments && d.attachments.length) ? d.attachments.map(a => `
                <div class="flex items-center justify-between bg-white px-3 py-2 rounded-md border border-slate-200 text-xs">
                  <div class="flex items-center gap-2 min-w-0">
                    <i data-lucide="paperclip" class="w-3.5 h-3.5 text-indigo-600 shrink-0"></i>
                    <span class="font-medium text-slate-800 truncate">${escapeHtml(a.name)}</span>
                    <span class="text-slate-400 shrink-0">(${a.sizeKB} KB • v${a.reportVersion})</span>
                  </div>
                  ${editable ? `<button data-action="remove-attachment" data-apt="${apt.id}" data-order="${order.id}" data-att="${a.id}" class="text-rose-600 hover:underline ml-2">Remove</button>` : ''}
                </div>
              `).join('') : '<div class="text-xs text-slate-400 italic">No attachments linked yet.</div>'}
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
          <div>
            <div class="flex items-center gap-2">
              <h3 class="text-base font-semibold text-slate-900">${escapeHtml(tm.name)}</h3>
              ${statusBadge(order.status)}
            </div>
            <div class="text-xs text-slate-500 mt-0.5">Order: ${escapeHtml(order.id)} • Sample: ${escapeHtml(order.sampleId)} • ${escapeHtml(tm.sampleType)} • Est. Time: ${tm.tatHours}h${tm.fastingHours ? ` • ${tm.fastingHours}h Fasting` : ''}</div>
            <div class="flex flex-wrap items-center gap-2.5 mt-2">
              ${renderBarcodeSvg(order.sampleId)}
              <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-medium">
                <span class="w-2 h-2 rounded-full ${tm.vialColor || 'bg-teal-600'}"></span>${escapeHtml(tm.vialType || tm.sampleType)}
              </span>
              <span class="inline-flex items-center px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-medium">Cold-Chain 2–8°C</span>
              ${order.barcodeScanned
                ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">✓ Barcode Verified</span>`
                : `<button data-action="verify-barcode" data-apt="${apt.id}" data-order="${order.id}" class="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 text-white hover:bg-slate-800 text-[11px] font-medium">Scan / Verify Barcode</button>`}
              ${editable && !order.sampleRejected ? `<button data-action="reject-sample" data-apt="${apt.id}" data-order="${order.id}" class="inline-flex items-center px-2 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 text-[11px] font-medium">Flag Sample Issue</button>` : ''}
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${(() => {
              const t = computeOrderCompletionTime(order);
              return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold ${t.completed ? 'bg-indigo-50 text-indigo-800 border border-indigo-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}">⏱ ${escapeHtml(t.label)}</span>`;
            })()}
            <button data-action="preview-report" data-apt="${apt.id}" data-order="${order.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50">
              <i data-lucide="eye" class="w-3.5 h-3.5"></i> Preview
            </button>
            <button data-action="open-test-report-modal" data-apt="${apt.id}" data-order="${order.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 shadow-sm">
              <i data-lucide="send" class="w-3.5 h-3.5"></i> Test Report & Send
            </button>
          </div>
        </div>

        <div class="p-5 space-y-4">
          ${order.sampleRejected ? `
            <div class="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
              <div><strong>Sample Quality Issue (${escapeHtml(order.sampleRejected.reason)}):</strong> Flagged by ${escapeHtml(order.sampleRejected.flaggedBy)} at ${escapeHtml(order.sampleRejected.flaggedAt)}. Please collect a fresh sample before submitting.</div>
              <button data-action="recollect-sample" data-apt="${apt.id}" data-order="${order.id}" class="px-3 py-1.5 rounded-lg bg-amber-700 text-white font-semibold hover:bg-amber-800 shrink-0">Log Fresh Re-Collection</button>
            </div>
          ` : ''}
          ${correctionBanner}
          ${lockedNotice}
          <div id="form-validation-errors" class="hidden p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800"></div>
          ${formBody}

          ${editable ? `
            <div class="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5">
              <button data-action="${order.department === 'Clinical' ? 'save-clinical' : 'save-biopsy'}" data-apt="${apt.id}" data-order="${order.id}" data-submit="false" class="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50">Save Draft</button>
              <button data-action="${order.department === 'Clinical' ? 'save-clinical' : 'save-biopsy'}" data-apt="${apt.id}" data-order="${order.id}" data-submit="true" class="px-4 py-2 rounded-lg text-sm font-semibold bg-teal-600 text-white hover:bg-teal-700 shadow-sm">
                ${order.status === 'Correction Required' ? `Resubmit Corrected Report (v${order.versions.length + 1})` : 'Submit Department Report'}
              </button>
            </div>
          ` : ''}

          ${order.versions.length > 0 ? `
            <div class="pt-4 border-t border-slate-100">
              <div class="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Version History (${order.versions.length})</div>
              <div class="space-y-1.5">
                ${order.versions.slice().reverse().map(v => `
                  <div class="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
                    <span class="font-semibold text-slate-800">Version ${v.version}</span>
                    <span class="text-slate-500">Submitted by ${escapeHtml(v.submittedBy)} on ${escapeHtml(v.submittedAt)}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }
