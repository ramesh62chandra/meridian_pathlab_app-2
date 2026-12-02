// Component: Visual Helpers (SVG Barcodes, QR Codes, Range Gauges, Lifecycle Stepper, Modals)
// Healthians-inspired Smart Barcode SVG generator (deterministic from sampleId)
    // Friendly hover tooltip badge helper (non-technical plain English)
  function infoTip(text) {
    return `<span class="oh-tip" tabindex="0" data-tip="${escapeHtml(text)}" title="${escapeHtml(text)}" aria-label="${escapeHtml(text)}">?</span>`;
  }

  function renderBarcodeSvg(code) {
    const str = String(code || 'SMP-000');
    let bars = '';
    let x = 2;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      const w1 = (c % 2 === 0) ? 2 : 1;
      const w2 = ((c >> 2) % 2 === 0) ? 1 : 2;
      bars += `<rect x="${x}" y="0" width="${w1}" height="22" fill="#0f172a"/>`;
      x += w1 + 1.5;
      bars += `<rect x="${x}" y="0" width="${w2}" height="22" fill="#0f172a"/>`;
      x += w2 + 2;
    }
    return `<svg viewBox="0 0 ${Math.max(80, x + 2)} 22" class="h-5 w-28 shrink-0" aria-label="Barcode ${escapeHtml(str)}">${bars}</svg>`;
  }

  // Healthians-inspired QR Code SVG generator for Report Credibility Verification
  function renderQrSvg(seed) {
    const s = String(seed || 'MP-VER');
    const size = 9;
    let rects = '';
    const isFinder = (r, c) =>
      (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        let on = false;
        if (isFinder(r, c)) {
          const lr = r < 3 ? r : r - (size - 3);
          const lc = c < 3 ? c : c - (size - 3);
          on = (lr === 0 || lr === 2 || lc === 0 || lc === 2 || (lr === 1 && lc === 1));
        } else {
          const h = (s.charCodeAt((r * size + c) % s.length) + r * 31 + c * 17) % 5;
          on = h < 2;
        }
        if (on) rects += `<rect x="${c * 6 + 3}" y="${r * 6 + 3}" width="5" height="5" rx="0.8" fill="#0f172a"/>`;
      }
    }
    return `<svg viewBox="0 0 60 60" class="w-16 h-16 border border-slate-200 rounded-lg bg-white p-1 shrink-0" aria-label="Verification QR">${rects}</svg>`;
  }

  // Visual Reference Range Gauge Bar (Healthians Smart Report 3.0 style)
  function renderRangeGauge(param, val) {
    if (param.type !== 'number' || val === '' || val === null || val === undefined) return '';
    const num = parseFloat(val);
    if (isNaN(num)) return '';
    const span = Math.max(0.01, param.max - param.min);
    const lowBound = param.min - span * 0.5;
    const highBound = param.max + span * 0.5;
    const pct = Math.max(4, Math.min(96, ((num - lowBound) / (highBound - lowBound)) * 100));
    const flag = checkNumericFlag(param, val);
    const dotColor = flag && flag.label === 'HIGH' ? 'bg-rose-600' : flag && flag.label === 'LOW' ? 'bg-sky-600' : 'bg-emerald-600';
    return `
      <div class="w-24 sm:w-28 h-2 rounded-full bg-slate-200 relative overflow-visible mt-1" title="Value ${num} vs Reference ${param.min}–${param.max}">
        <div class="absolute top-0 bottom-0 left-[25%] right-[25%] bg-emerald-200 rounded-full"></div>
        <div class="w-2.5 h-2.5 rounded-full ${dotColor} border-2 border-white shadow-sm absolute top-1/2 -translate-y-1/2 -translate-x-1/2" style="left:${pct.toFixed(1)}%"></div>
      </div>
    `;
  }

  // Compute Longitudinal Historical Trend Comparisons for Repeat Patients
  function getHistoricalParameterComparison(apt) {
    const priorApts = state.appointments
      .filter(a => a.patientId === apt.patientId && a.id !== apt.id && a.date <= apt.date && a.signature)
      .sort((a, b) => b.date.localeCompare(a.date));
    if (priorApts.length === 0) return [];
    const trends = [];
    apt.orders.filter(o => o.department === 'Clinical').forEach(currOrder => {
      const tm = TEST_MASTER[currOrder.testCode];
      const currLatest = currOrder.versions[currOrder.versions.length - 1] || currOrder.currentDraft;
      if (!currLatest || !currLatest.values) return;
      for (const prevApt of priorApts) {
        const prevOrder = prevApt.orders.find(po => po.testCode === currOrder.testCode);
        if (!prevOrder) continue;
        const prevLatest = prevOrder.versions[prevOrder.versions.length - 1] || prevOrder.currentDraft;
        if (!prevLatest || !prevLatest.values) continue;
        tm.parameters.filter(p => p.type === 'number').forEach(p => {
          const cv = parseFloat(currLatest.values[p.key]);
          const pv = parseFloat(prevLatest.values[p.key]);
          if (!isNaN(cv) && !isNaN(pv)) {
            const diff = +(cv - pv).toFixed(2);
            const currFlag = checkNumericFlag(p, cv);
            trends.push({
              testName: tm.name,
              paramLabel: p.label,
              unit: p.unit,
              prevDate: prevApt.date,
              prevVal: pv,
              currDate: apt.date,
              currVal: cv,
              diff,
              currFlag: currFlag ? currFlag.label : 'NORMAL'
            });
          }
        });
        break;
      }
    });
    return trends;
  }

  // Extract All Critical / Out-of-Range Clinical Parameters for Smart Report Summary
  function getCriticalParameters(apt) {
    const items = [];
    apt.orders.filter(o => o.department === 'Clinical').forEach(order => {
      const tm = TEST_MASTER[order.testCode];
      const latest = order.versions[order.versions.length - 1] || order.currentDraft;
      if (!latest || !latest.values) return;
      tm.parameters.forEach(p => {
        const val = latest.values[p.key];
        const flag = checkNumericFlag(p, val);
        if (flag && flag.label !== 'NORMAL') {
          items.push({ testName: tm.name, label: p.label, val, unit: p.unit, refText: p.refText, flag });
        }
      });
    });
    return items;
  }

  // 5-Stage Operational Sample & Report Lifecycle Stepper
  function renderLifecycleStepper(apt) {
    const st = deriveAppointmentStatus(apt);
    let step = 1;
    if (apt.orders.some(o => o.barcodeScanned || o.receivedDate)) step = 2;
    if (['Processing', 'Awaiting Reports'].includes(st)) step = 3;
    if (['Ready for Pathologist Review', 'Under Pathologist Review', 'Correction Required', 'Resubmitted for Review'].includes(st)) step = 4;
    if (['Signed', 'Released'].includes(st)) step = 5;

    const stages = [
      { n: 1, label: 'Booked' },
      { n: 2, label: 'Sample Barcoded' },
      { n: 3, label: 'Dept Processing' },
      { n: 4, label: 'Pathologist Review' },
      { n: 5, label: st === 'Released' ? 'Released & Notified' : 'Signed Final PDF' }
    ];
    return `
      <div class="bg-white rounded-xl border border-slate-200 px-4 py-3.5">
        <div class="flex items-center justify-between gap-2 overflow-x-auto">
          ${stages.map((s, idx) => {
            const done = step > s.n || (s.n === 5 && st === 'Released');
            const active = step === s.n && !done;
            return `
              <div class="flex items-center gap-2 shrink-0">
                <div class="w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center ${done ? 'bg-emerald-600 text-white' : active ? 'bg-teal-600 text-white ring-4 ring-teal-100' : 'bg-slate-100 text-slate-400'}">${done ? '✓' : s.n}</div>
                <span class="text-xs font-medium ${done ? 'text-emerald-800' : active ? 'text-teal-900 font-semibold' : 'text-slate-400'}">${escapeHtml(s.label)}</span>
                ${idx < stages.length - 1 ? '<span class="w-6 sm:w-10 h-0.5 bg-slate-200 mx-1"></span>' : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

function openAuthenticityModal(aptId) {
    const apt = getAppointment(aptId);
    if (!apt || !apt.signature) return;
    const patient = getPatient(apt.patientId);
    const analyzers = [...new Set(apt.orders.map(o => TEST_MASTER[o.testCode].analyzer))];
    document.getElementById('modal-root').innerHTML = `
      <div class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 fade-in">
        <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
          <div class="px-6 py-4 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <span class="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold">✓</span>
              <div>
                <h3 class="text-base font-semibold text-emerald-950">Report Credibility & Machine-Data Check</h3>
                <p class="text-xs text-emerald-700">Verified Authentic • Locked &amp; Tamper-Proof Report</p>
              </div>
            </div>
            <button data-action="close-modal" class="p-1.5 rounded-lg text-slate-500 hover:bg-emerald-100">&times;</button>
          </div>
          <div class="p-6 space-y-4 text-xs">
            <div class="flex items-center gap-4 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              ${renderQrSvg(apt.signature.verificationCode)}
              <div class="space-y-1">
                <div class="font-bold text-sm text-slate-900">${escapeHtml(apt.signature.reportId)}</div>
                <div class="font-mono text-slate-600">Verification Code: <strong>${escapeHtml(apt.signature.verificationCode)}</strong></div>
                <div class="text-slate-500">Patient: ${escapeHtml(patient.name)} (${escapeHtml(patient.id)}) • ${escapeHtml(apt.id)}</div>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div class="p-3 rounded-lg border border-slate-200">
                <div class="text-slate-400 uppercase font-semibold text-[10px]">Digital Sign-Off</div>
                <div class="font-semibold text-slate-900 mt-0.5">${escapeHtml(apt.signature.signedBy)}</div>
                <div class="text-slate-500 mt-0.5">${escapeHtml(apt.signature.signedAt)}</div>
              </div>
              <div class="p-3 rounded-lg border border-slate-200">
                <div class="text-slate-400 uppercase font-semibold text-[10px]">Lab Quality &amp; Certification</div>
                <div class="font-semibold text-emerald-700 mt-0.5">Certified Accredited Lab</div>
                <div class="text-slate-500 mt-0.5">Daily Equipment &amp; Quality Checks Passed</div>
              </div>
            </div>
            <div class="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div class="text-slate-500 uppercase font-semibold text-[10px] mb-1">Verified Analyzer / Equipment Provenance</div>
              <ul class="list-disc pl-4 space-y-0.5 text-slate-700">
                ${analyzers.map(a => `<li>${escapeHtml(a)}</li>`).join('')}
              </ul>
            </div>
          </div>
          <div class="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
            <button data-action="close-modal" class="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800">Close Verification</button>
          </div>
        </div>
      </div>
    `;
  }

// Redcliffe-inspired Pre-Analytical Sample Rejection Modal (Hemolyzed / Clotted / QNS)
  function openSampleRejectionModal(aptId, orderId) {
    if (!assertAuthorized(['CLINICIAN', 'BIOPSY'], 'Flag Sample Rejection')) return;
    const apt = getAppointment(aptId);
    const order = apt && apt.orders.find(o => o.id === orderId);
    if (!apt || !order || apt.signature) return;
    const tm = TEST_MASTER[order.testCode];
    document.getElementById('modal-root').innerHTML = `
      <div class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 fade-in">
        <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
          <div class="px-5 py-4 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
            <div>
              <h3 class="text-sm font-semibold text-amber-950">Flag Sample Rejection & Re-Collection</h3>
              <p class="text-xs text-amber-800 mt-0.5">${escapeHtml(tm.name)} • ${escapeHtml(order.sampleId)}</p>
            </div>
            <button data-action="close-modal" class="p-1 text-slate-500 hover:bg-amber-100 rounded">&times;</button>
          </div>
          <div class="p-5 space-y-3 text-xs">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Reason for Sample Re-Collection *</label>
              <select id="reject-sample-reason" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                <option value="Hemolyzed Sample">Hemolyzed Sample</option>
                <option value="Clotted EDTA Specimen">Clotted EDTA Specimen</option>
                <option value="Quantity Not Sufficient (QNS)">Quantity Not Sufficient (QNS)</option>
                <option value="Cold-Chain Temperature Excursion (>8°C)">Cold-Chain Temperature Excursion (&gt;8°C)</option>
                <option value="Inadequate Formalin Fixation">Inadequate Formalin Fixation</option>
              </select>
            </div>
            <p class="text-slate-500">Flagging this sample notifies Reception/Phlebotomy for a priority re-collection and logs a pre-analytical QC event in the Audit Trail.</p>
          </div>
          <div class="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
            <button data-action="close-modal" class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-300 text-slate-700">Cancel</button>
            <button data-action="confirm-sample-reject" data-apt="${apt.id}" data-order="${order.id}" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700">Flag & Request Re-Collection</button>
          </div>
        </div>
      </div>
    `;
  }

// Clinical / Biopsy Report Preview Modal (UI-006)
  function openReportPreviewModal(aptId, orderId) {
    const apt = getAppointment(aptId);
    const order = apt && apt.orders.find(o => o.id === orderId);
    const patient = apt && getPatient(apt.patientId);
    if (!apt || !order || !patient) return;
    const tm = TEST_MASTER[order.testCode];
    const data = order.versions.length > 0 && !canEditOrder(apt, order, state.currentRole)
      ? order.versions[order.versions.length - 1]
      : order.currentDraft;

    let bodyHtml = '';
    if (order.department === 'Clinical') {
      const rows = tm.parameters.map(p => {
        const val = (data.values && data.values[p.key]) || '—';
        const flag = checkNumericFlag(p, val);
        return `
          <tr class="border-b border-slate-100">
            <td class="py-2.5 px-3 text-sm font-medium text-slate-800">${escapeHtml(p.label)}</td>
            <td class="py-2.5 px-3 text-sm font-semibold tabular-nums text-slate-900">${escapeHtml(val)} ${val !== '—' ? escapeHtml(p.unit) : ''}</td>
            <td class="py-2.5 px-3 text-xs text-slate-500">${escapeHtml(p.refText)}</td>
            <td class="py-2.5 px-3">${flag ? `<span class="px-2 py-0.5 text-[11px] font-semibold rounded border ${flag.cls}">${flag.label}</span>` : '—'}</td>
          </tr>`;
      }).join('');
      bodyHtml = `
        <table class="w-full text-left border-collapse">
          <thead><tr class="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200"><th class="py-2 px-3">Parameter</th><th class="py-2 px-3">Result</th><th class="py-2 px-3">Reference Range</th><th class="py-2 px-3">Flag</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm"><span class="font-semibold text-slate-700">Observations:</span> ${escapeHtml(data.observations || 'None recorded.')}</div>
      `;
    } else {
      bodyHtml = `
        <div class="space-y-3 text-sm">
          <div><div class="text-xs font-semibold uppercase text-slate-500 mb-1">Gross Examination</div><p class="p-3 bg-slate-50 rounded-lg border border-slate-200">${escapeHtml(data.gross || 'Not entered')}</p></div>
          <div><div class="text-xs font-semibold uppercase text-slate-500 mb-1">Microscopic Findings</div><p class="p-3 bg-slate-50 rounded-lg border border-slate-200">${escapeHtml(data.microscopic || 'Not entered')}</p></div>
          <div><div class="text-xs font-semibold uppercase text-slate-500 mb-1">Special Stains / IHC</div><p class="p-3 bg-slate-50 rounded-lg border border-slate-200">${escapeHtml(data.stains || 'None')}</p></div>
          <div><div class="text-xs font-semibold uppercase text-slate-500 mb-1">Observations / Impression</div><p class="p-3 bg-slate-50 rounded-lg border border-slate-200 font-medium">${escapeHtml(data.observations || 'Not entered')}</p></div>
          <div><div class="text-xs font-semibold uppercase text-slate-500 mb-1">Linked Attachments (${(data.attachments || []).length})</div>
            ${(data.attachments && data.attachments.length) ? `<div class="flex flex-wrap gap-2">${data.attachments.map(a => `<span class="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded text-xs">${escapeHtml(a.name)} (${a.sizeKB} KB)</span>`).join('')}</div>` : '<span class="text-xs text-slate-500">No attachments</span>'}
          </div>
        </div>
      `;
    }

    document.getElementById('modal-root').innerHTML = `
      <div class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 fade-in">
        <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <div>
              <div class="flex items-center gap-2">
                <h3 class="text-base font-semibold text-slate-900">${escapeHtml(tm.name)} — Department Preview</h3>
                ${statusBadge(order.status)}
              </div>
              <p class="text-xs text-slate-500 mt-0.5">${escapeHtml(patient.name)} (${escapeHtml(patient.id)}) • ${escapeHtml(apt.id)} • Sample: ${escapeHtml(order.sampleId)}</p>
            </div>
            <button data-action="close-modal" class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200">&times;</button>
          </div>
          <div class="p-6 overflow-y-auto">${bodyHtml}</div>
          <div class="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
            <span class="text-xs text-slate-500">Department preview only — not a signed final report.</span>
            <button data-action="close-modal" class="px-4 py-2 rounded-lg text-sm font-medium bg-slate-900 text-white hover:bg-slate-800">Close Preview</button>
          </div>
        </div>
      </div>
    `;
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  }
