// Component: components/PatientPortalView.js
// Patient Persona: Test & Report History, Report Download, Doctor 30-Min Slot Scheduler, Health Trends, Prep Checklist & Family Members

function renderPatientPortalView() {
  if (state.currentRole !== 'PATIENT') {
    return `<div class="p-8 bg-white rounded-xl border border-rose-200 text-rose-700 text-sm">Access Denied: Sign in with the Patient role to view your personal health portal.</div>`;
  }

  const patient = getCurrentPatientProfile();
  if (!patient) return `<div class="p-8 text-center text-slate-500">Patient profile not found.</div>`;

  const myApts = state.appointments
    .filter(a => a.patientId === patient.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const releasedApts = myApts.filter(a => a.releasedAt && a.signature);
  const latestReleased = releasedApts[0] || null;
  const latestScore = latestReleased ? computeClinicalHealthScore(latestReleased) : null;
  const tab = state.patientTab || 'history'; // history | schedule | trends | family


  return `
    <div class="space-y-5 fade-in">
      <!-- Patient Profile Header & Switcher -->
      <div class="bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 text-white rounded-2xl p-5 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur text-white font-bold flex items-center justify-center text-base shrink-0 border border-white/30">
            ${escapeHtml(patient.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase())}
          </div>
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <h2 class="text-lg font-bold">${escapeHtml(patient.name)}</h2>
              <span class="px-2 py-0.5 rounded bg-white/10 text-teal-200 text-xs font-mono">${escapeHtml(patient.id)}</span>
              <span class="text-xs text-slate-300">${patient.age} yrs • ${escapeHtml(patient.gender)} • Blood: ${escapeHtml(patient.bloodGroup)}</span>
            </div>
            <div class="text-xs text-slate-300 mt-1">${escapeHtml(patient.email)} • ${escapeHtml(patient.phone)} • ${escapeHtml(patient.city)}</div>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          ${latestScore ? `
            <div class="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-right">
              <div class="text-[10px] uppercase tracking-wider text-teal-200">Latest Wellness Score</div>
              <div class="text-xl font-extrabold tabular-nums text-white">${latestScore.score}<span class="text-xs font-normal text-slate-300">/100</span></div>
            </div>
          ` : ''}
        </div>
      </div>


      ${tab === 'bookings' ? renderPatientBookingsTab(patient, myApts) : ''}
      ${tab === 'reports-invoices' ? renderPatientReportsInvoicesTab(patient, myApts) : ''}
      ${tab === 'addresses' ? renderPatientAddressesTab(patient) : ''}
      ${tab === 'history' ? renderPatientHistoryTab(patient, myApts) : ''}
      ${tab === 'schedule' ? renderPatientSchedulerTab(patient) : ''}
      ${tab === 'trends' ? renderPatientTrendsAndPrepTab(patient, myApts, releasedApts) : ''}
      ${tab === 'family' ? renderPatientFamilyTab(patient) : ''}
      ${tab === 'support' ? renderPatientSupportTab(patient, myApts) : ''}
    </div>
  `;
}

function renderPatientHistoryTab(patient, myApts) {
  if (myApts.length === 0) {
    return `
      <div class="bg-white rounded-xl border border-slate-200 p-10 text-center">
        <div class="text-sm font-semibold text-slate-700">No lab appointments recorded yet</div>
        <p class="text-xs text-slate-500 mt-1">Schedule your first lab test or doctor consultation slot in seconds.</p>
        <button data-action="patient-tab" data-tab="schedule" class="mt-4 px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700">Schedule Appointment</button>
      </div>
    `;
  }

  return `
    <div class="space-y-4">
      ${myApts.map(apt => {
        const overall = deriveAppointmentStatus(apt);
        const canDownload = Boolean(apt.releasedAt && apt.signature);
        return `
          <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div class="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div class="flex items-center gap-2.5 flex-wrap">
                  <span class="font-bold text-sm text-slate-900 font-mono">${escapeHtml(apt.id)}</span>
                  <span class="text-xs text-slate-500">${escapeHtml(apt.date)}${apt.timeSlot ? ` • ${escapeHtml(apt.timeSlot)}` : ''}</span>
                  ${statusBadge(overall)}
                </div>
                <div class="text-xs text-slate-600 mt-1">
                  Inspecting Doctor: <strong>${escapeHtml(apt.referringDoctor)}</strong> • ${escapeHtml(apt.bookingSource)} • ₹${apt.totalAmount.toLocaleString('en-IN')} (${escapeHtml(apt.paymentStatus)})
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                ${canDownload ? `
                  <button data-action="nav" data-view="pdf" data-apt="${apt.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700">
                    <i data-lucide="eye" class="w-3.5 h-3.5"></i> View Smart Report
                  </button>
                  <button data-action="download-patient-report" data-apt="${apt.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800">
                    <i data-lucide="download" class="w-3.5 h-3.5"></i> Download Report
                  </button>
                  <button data-action="open-receipt" data-apt="${apt.id}" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-100">Receipt</button>
                ` : `
                  <span class="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                    Report unlocks after Pathologist & Doctor approval
                  </span>
                  ${overall === 'Booked' ? `
                    <button data-action="patient-cancel-booking" data-apt="${apt.id}" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100">Cancel & Free Slot</button>
                  ` : ''}
                `}
              </div>
            </div>

            <div class="p-5 space-y-4">
              ${renderLifecycleStepper(apt)}

              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                ${apt.orders.map(o => {
                  const tm = TEST_MASTER[o.testCode];
                  const timing = computeOrderCompletionTime(o);
                  return `
                    <div class="p-3 rounded-lg border border-slate-200 bg-slate-50/70 text-xs">
                      <div class="flex items-start justify-between gap-2">
                        <span class="font-semibold text-slate-900">${escapeHtml(tm.name)}</span>
                        ${statusBadge(o.status)}
                      </div>
                      <div class="text-[11px] text-slate-500 mt-1.5 flex items-center justify-between">
                        <span>${escapeHtml(o.department)} • ${escapeHtml(o.sampleId)}</span>
                        <span class="font-medium" title="Estimated time to prepare this lab report.">${timing.completed ? `Done (${timing.label})` : `Ready in ~${tm.tatHours}h`}</span>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>

              ${apt.notifications && apt.notifications.length > 0 ? `
                <div class="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <span class="font-semibold text-slate-700">Report Alerts Sent:</span>
                  ${apt.notifications.map(n => `<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">${escapeHtml(n.channel)} ✓ (${escapeHtml(n.sentAt)})</span>`).join('')}
                </div>
              ` : ''}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// 30-Minute Doctor Availability Calendar & Slot Scheduler
function renderPatientSchedulerTab(patient) {
  const approvedDocs = (state.doctors || []).filter(d => d.status === 'Approved');
  const sch = state.patientScheduler;
  const selectedDocId = sch.doctorId || (approvedDocs[0] ? approvedDocs[0].id : '');
  const selectedDoc = approvedDocs.find(d => d.id === selectedDocId) || approvedDocs[0];
  const dates = getUpcomingCalendarDates(7);
  const selectedDate = sch.date || dates[0].iso;
  const slots = getDoctorSlotsForDate(selectedDocId, selectedDate);
  const allTests = Object.values(TEST_MASTER);

  const selectedTests = sch.selectedTests || [];
  const mrp = selectedTests.reduce((s, c) => s + (TEST_MASTER[c] ? TEST_MASTER[c].price : 0), 0);
  const discount = selectedTests.length >= 3 ? Math.round(mrp * 0.10) : 0;
  const net = mrp - discount;
  const maxFast = selectedTests.length ? Math.max(...selectedTests.map(c => TEST_MASTER[c].fastingHours || 0)) : 0;
  const maxTat = selectedTests.length ? Math.max(...selectedTests.map(c => TEST_MASTER[c].tatHours || 10)) : 0;

  return `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <!-- Left: Doctor Calendar & 30-Min Time Slots -->
      <div class="lg:col-span-7 space-y-4">
        <div class="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-slate-900">1. Choose Approved Doctor & Check Availability</h3>
            <span class="text-[11px] text-teal-700 font-medium">30-Min Consultation & Lab Slots</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            ${approvedDocs.map(d => `
              <button type="button" data-action="sch-select-doctor" data-doc-id="${d.id}" class="text-left p-3 rounded-xl border transition-all ${d.id === selectedDocId ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-300' : 'border-slate-200 hover:border-teal-400'}">
                <div class="font-semibold text-sm text-slate-900">${escapeHtml(d.fullName)}</div>
                <div class="text-xs text-teal-700 font-medium">${escapeHtml(d.specialization)}</div>
                <div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(d.clinicName)} • ${d.experienceYears} yrs exp</div>
              </button>
            `).join('')}
          </div>

          <!-- 7-Day Calendar Strip -->
          <div class="pt-2">
            <div class="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">2. Select Date</div>
            <div class="grid grid-cols-4 sm:grid-cols-7 gap-2">
              ${dates.map(dt => `
                <button type="button" data-action="sch-select-date" data-date="${dt.iso}" class="p-2.5 rounded-xl border text-center transition-all ${dt.iso === selectedDate ? 'bg-slate-900 text-white border-slate-900 shadow-sm' : 'bg-white border-slate-200 text-slate-700 hover:border-teal-500'}">
                  <div class="text-[10px] uppercase ${dt.iso === selectedDate ? 'text-teal-300' : 'text-slate-400'}">${escapeHtml(dt.weekday)}</div>
                  <div class="text-base font-bold tabular-nums mt-0.5">${dt.dayNum}</div>
                  <div class="text-[10px] ${dt.iso === selectedDate ? 'text-slate-300' : 'text-slate-400'}">${escapeHtml(dt.month)}</div>
                </button>
              `).join('')}
            </div>
          </div>

          <!-- 30-Minute Time Slots Grid -->
          <div class="pt-2">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">3. Pick a 30-Minute Slot (${escapeHtml(selectedDoc ? selectedDoc.fullName : '')})</span>
              <div class="flex items-center gap-3 text-[11px]">
                <span class="inline-flex items-center gap-1 text-emerald-700"><span class="w-2 h-2 rounded-full bg-emerald-500"></span> Available</span>
                <span class="inline-flex items-center gap-1 text-slate-400"><span class="w-2 h-2 rounded-full bg-slate-300"></span> Booked</span>
              </div>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              ${slots.map(sl => {
                const isSel = sch.timeSlot === sl.label && !sl.booked;
                return `
                  <button type="button" data-action="sch-select-slot" data-slot="${escapeHtml(sl.label)}" ${sl.booked ? 'disabled' : ''} class="px-2.5 py-2 rounded-lg border text-xs font-semibold tabular-nums transition-all ${sl.booked ? 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed' : isSel ? 'bg-teal-600 text-white border-teal-700 shadow-sm' : 'bg-white text-slate-800 border-slate-200 hover:border-teal-500 hover:bg-teal-50/40'}">
                    ${escapeHtml(sl.label)}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>

      <!-- Right: Select Tests, Collection Mode & Confirm Booking -->
      <div class="lg:col-span-5 space-y-4">
        <div class="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h3 class="text-sm font-bold text-slate-900">4. Select Lab Tests or Health Package</h3>

          ${renderRecommendationsHtml(patient.id, 'patient')}

          <div class="flex flex-wrap gap-1.5">
            ${DIAGNOSTIC_PACKAGES.map(pkg => `
              <button type="button" data-action="sch-apply-pkg" data-pkg="${pkg.id}" class="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100">
                + ${escapeHtml(pkg.name)}
              </button>
            `).join('')}
          </div>

          <div class="max-h-56 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
            ${allTests.map(t => {
              const checked = selectedTests.includes(t.code);
              return `
                <label class="flex items-center justify-between px-3 py-2 text-xs hover:bg-slate-50 cursor-pointer">
                  <div class="flex items-center gap-2">
                    <input type="checkbox" data-action="sch-toggle-test" data-code="${t.code}" ${checked ? 'checked' : ''} class="rounded text-teal-600 focus:ring-teal-500" />
                    <div>
                      <div class="font-medium text-slate-800">${escapeHtml(t.name)}</div>
                      <div class="text-[10px] text-slate-400">${escapeHtml(t.department)} • Ready in ~${t.tatHours}h${t.fastingHours ? ` • ${t.fastingHours}h Fasting` : ''}</div>
                    </div>
                  </div>
                  <span class="font-semibold text-slate-700 tabular-nums">₹${t.price}</span>
                </label>
              `;
            }).join('')}
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Sample Collection Preference</label>
            <select id="patient-sch-collection" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
              <option value="Walk-in Lab" ${sch.collectionMode === 'Walk-in Lab' ? 'selected' : ''}>Walk-in Lab Visit</option>
              <option value="Home Collection" ${sch.collectionMode === 'Home Collection' ? 'selected' : ''}>At-Home Sample Collection (60-Min Cold-Chain)</option>
            </select>
          </div>

          <!-- Booking Summary -->
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
            <div class="flex justify-between"><span class="text-slate-500">Doctor:</span><strong class="text-slate-900">${escapeHtml(selectedDoc ? selectedDoc.fullName : '—')}</strong></div>
            <div class="flex justify-between"><span class="text-slate-500">Date & 30-Min Slot:</span><strong class="text-teal-800">${escapeHtml(selectedDate)} • ${escapeHtml(sch.timeSlot || 'Select a slot')}</strong></div>
            <div class="flex justify-between"><span class="text-slate-500">Tests Selected:</span><strong class="text-slate-900">${selectedTests.length} test(s)</strong></div>
            ${selectedTests.length > 0 ? `<div class="text-[11px] text-amber-800 pt-1">Prep: ${maxFast > 0 ? maxFast + ' hrs Fasting Required' : 'No Fasting Required'} • Reports Ready in ~${maxTat} hrs</div>` : ''}
            <div class="pt-2 border-t border-slate-200 flex justify-between items-baseline">
              <span class="font-semibold text-slate-700">Total Payable${discount > 0 ? ' (10% Bundle OFF)' : ''}:</span>
              <span class="text-base font-extrabold text-slate-900 tabular-nums">₹${net.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <button type="button" data-action="patient-confirm-booking" class="w-full py-2.5 rounded-xl text-sm font-semibold bg-teal-600 text-white hover:bg-teal-700 shadow-sm">
            Confirm Appointment & Reserve 30-Min Slot
          </button>
        </div>
      </div>
    </div>
  `;
}

// Health Trends & Pre-Test Preparation Checklist Tab
function renderPatientTrendsAndPrepTab(patient, myApts, releasedApts) {
  const latestRel = releasedApts[0] || null;
  const trends = latestRel ? getHistoricalParameterComparison(latestRel) : [];
  const upcoming = myApts.filter(a => !a.releasedAt);

  return `
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div class="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <h3 class="text-sm font-bold text-slate-900">Longitudinal Biomarker Trends</h3>
        ${trends.length > 0 ? `
          <p class="text-xs text-slate-500">Comparing your latest released report (${escapeHtml(latestRel.id)}) against prior visit (${escapeHtml(trends[0].prevDate)}):</p>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs border-collapse">
              <thead><tr class="text-slate-500 uppercase border-b border-slate-200"><th class="py-2">Parameter</th><th class="py-2">Prior</th><th class="py-2">Latest</th><th class="py-2">Change</th></tr></thead>
              <tbody class="divide-y divide-slate-100">
                ${trends.map(t => `
                  <tr>
                    <td class="py-2 font-medium text-slate-800">${escapeHtml(t.paramLabel)}</td>
                    <td class="py-2 tabular-nums text-slate-500">${t.prevVal} ${escapeHtml(t.unit)}</td>
                    <td class="py-2 tabular-nums font-bold text-slate-900">${t.currVal} ${escapeHtml(t.unit)}</td>
                    <td class="py-2 font-semibold ${t.diff > 0 ? 'text-amber-700' : t.diff < 0 ? 'text-teal-700' : 'text-slate-500'}">${t.diff > 0 ? '▲ +' + t.diff : t.diff < 0 ? '▼ ' + t.diff : '● Stable'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `<p class="text-xs text-slate-500">Complete at least two visits with overlapping clinical tests to unlock longitudinal biomarker trend charts. (Switch to <strong>Siddharth Menon — PT-1005</strong> after approving APT-2026-006 to view live trends.)</p>`}
      </div>

      <div class="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <h3 class="text-sm font-bold text-slate-900">Pre-Test Preparation Checklist</h3>
        <p class="text-xs text-slate-500">Follow these guidelines before your sample collection for accurate lab results:</p>
        <div class="space-y-2 text-xs text-slate-700">
          <label class="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200"><input type="checkbox" class="mt-0.5 rounded text-teal-600" /><span><strong>Fasting (10–12 Hours):</strong> Required for Lipid Profile and Fasting Blood Sugar; plain water is permitted.</span></label>
          <label class="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200"><input type="checkbox" class="mt-0.5 rounded text-teal-600" /><span><strong>Avoid Alcohol & Caffeine:</strong> Avoid for 24 hours prior to blood collection to prevent liver/glucose skew.</span></label>
          <label class="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200"><input type="checkbox" class="mt-0.5 rounded text-teal-600" /><span><strong>Medications & ID:</strong> Carry your doctor prescription and inform the phlebotomist of any regular morning medications.</span></label>
        </div>
        ${upcoming.length > 0 ? `
          <div class="pt-2 text-xs text-teal-800 bg-teal-50 border border-teal-200 rounded-lg p-3">
            <strong>Active / Upcoming Visits (${upcoming.length}):</strong> ${upcoming.map(u => `${escapeHtml(u.id)} (${escapeHtml(u.date)})`).join(', ')}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

// Family Member Profiles Management Tab
function renderPatientFamilyTab(patient) {
  const members = patient.familyMembers || [];
  return `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div class="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <h3 class="text-sm font-bold text-slate-900">Linked Family Members (${members.length})</h3>
        ${members.length === 0 ? `<p class="text-xs text-slate-500">No family members added yet. Add a spouse, parent, or child to manage their bookings from one account.</p>` : `
          <div class="space-y-2">
            ${members.map(m => `
              <div class="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <div class="font-semibold text-slate-900">${escapeHtml(m.name)} <span class="px-2 py-0.5 ml-1 rounded bg-teal-50 text-teal-700 border border-teal-200 text-[10px]">${escapeHtml(m.relation)}</span></div>
                  <div class="text-slate-500 mt-0.5">${m.age} yrs • ${escapeHtml(m.gender)}</div>
                </div>
                <span class="text-emerald-700 font-medium">Ready to Book</span>
              </div>
            `).join('')}
          </div>
        `}
      </div>
      <div class="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <h3 class="text-sm font-bold text-slate-900">Add Family Member</h3>
        <div class="space-y-2.5 text-xs">
          <div><label class="block font-medium text-slate-700 mb-1">Full Name *</label><input id="fam-name" type="text" placeholder="e.g., Kavya Menon" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          <div class="grid grid-cols-2 gap-2.5">
            <div><label class="block font-medium text-slate-700 mb-1">Relation *</label><select id="fam-relation" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"><option>Spouse</option><option>Mother</option><option>Father</option><option>Child</option><option>Sibling</option></select></div>
            <div><label class="block font-medium text-slate-700 mb-1">Age *</label><input id="fam-age" type="number" min="1" max="120" placeholder="32" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          </div>
          <div><label class="block font-medium text-slate-700 mb-1">Gender *</label><select id="fam-gender" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"><option>Female</option><option>Male</option><option>Other</option></select></div>
          <button type="button" data-action="patient-add-family" class="w-full py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800">Add Family Member</button>
        </div>
      </div>
    </div>
  `;
}

// Customer Support, Direct Contact & Searchable FAQs Tab
function renderPatientSupportTab(patient, myApts) {
  const q = (state.faqSearch || '').trim().toLowerCase();
  const faqs = PATIENT_FAQS.filter(f => !q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q));
  const myTickets = (state.supportTickets || []).filter(t => t.patientId === patient.id);

  return `
    <div class="space-y-5">
      <!-- Quick Contact Channels -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div class="bg-white rounded-2xl border border-orange-100 p-4 shadow-sm flex items-start gap-3">
          <div class="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0"><i data-lucide="phone-call" class="w-5 h-5"></i></div>
          <div>
            <div class="text-xs font-bold text-stone-900">24/7 Patient Helpline</div>
            <div class="text-sm font-bold text-orange-700 mt-0.5">${escapeHtml(LAB_INFO.phone)}</div>
            <div class="text-[11px] text-stone-500">Home Collection: 6 AM – 10 PM</div>
          </div>
        </div>
        <div class="bg-white rounded-2xl border border-emerald-100 p-4 shadow-sm flex items-start gap-3">
          <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0"><i data-lucide="message-circle" class="w-5 h-5"></i></div>
          <div>
            <div class="text-xs font-bold text-stone-900">WhatsApp Care Desk</div>
            <div class="text-sm font-bold text-emerald-700 mt-0.5">+91 90081 11144</div>
            <div class="text-[11px] text-stone-500">Instant booking &amp; report help</div>
          </div>
        </div>
        <div class="bg-white rounded-2xl border border-sky-100 p-4 shadow-sm flex items-start gap-3">
          <div class="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0"><i data-lucide="mail" class="w-5 h-5"></i></div>
          <div>
            <div class="text-xs font-bold text-stone-900">Email Support</div>
            <div class="text-sm font-bold text-sky-700 mt-0.5">${escapeHtml(LAB_INFO.email)}</div>
            <div class="text-[11px] text-stone-500">Replies within 2 business hours</div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <!-- Left: Searchable FAQs -->
        <div class="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-base font-bold text-stone-900">Frequently Asked Questions ${infoTip('Click any question below to view a plain-English answer.')}</h3>
              <p class="text-xs text-stone-500">Quick answers about fasting, home visits, payments, and reports.</p>
            </div>
          </div>
          <div class="relative">
            <i data-lucide="search" class="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
            <input id="patient-faq-search" type="text" value="${escapeHtml(state.faqSearch || '')}" placeholder="Search FAQs (e.g., fasting, download, home collection)..." class="w-full pl-9 pr-3 py-2 text-sm border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500" />
          </div>
          <div class="space-y-2">
            ${faqs.length === 0 ? `<div class="p-6 text-center text-xs text-stone-400">No FAQs matched "${escapeHtml(state.faqSearch)}". Ask us directly using the form on the right!</div>` : faqs.map((f, idx) => `
              <details ${idx === 0 ? 'open' : ''} class="group rounded-xl border border-stone-200 bg-stone-50/50 open:bg-orange-50/40 open:border-orange-200 transition-colors">
                <summary class="cursor-pointer list-none px-4 py-3 flex items-center justify-between gap-2 text-xs font-bold text-stone-900">
                  <span>${escapeHtml(f.q)}</span>
                  <span class="text-orange-600 text-sm group-open:rotate-180 transition-transform">▾</span>
                </summary>
                <div class="px-4 pb-3.5 text-xs text-stone-600 leading-relaxed border-t border-stone-100 pt-2.5">${escapeHtml(f.a)}</div>
              </details>
            `).join('')}
          </div>
        </div>

        <!-- Right: Raise a Query / Callback Form + My Queries -->
        <div class="lg:col-span-5 space-y-4">
          <form id="patient-support-form" class="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-3.5">
            <div>
              <h3 class="text-base font-bold text-stone-900">Contact Support / Request Callback</h3>
              <p class="text-xs text-stone-500 mt-0.5">Have a question about a test, slot, or bill? Send it directly to our care team.</p>
            </div>
            <div>
              <label class="block text-xs font-semibold text-stone-700 mb-1">Topic *</label>
              <select name="category" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white">
                <option value="Booking & Slot Change">Booking &amp; Slot Change</option>
                <option value="Report & Results">Report &amp; Results</option>
                <option value="Billing & Payment">Billing &amp; Payment</option>
                <option value="Home Sample Collection">Home Sample Collection</option>
                <option value="General Query">General Query</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-stone-700 mb-1">Related Appointment (Optional)</label>
              <select name="appointmentId" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white">
                <option value="">Not linked to a specific appointment</option>
                ${myApts.map(a => `<option value="${a.id}">${escapeHtml(a.id)} (${escapeHtml(a.date)})</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-stone-700 mb-1">How can we help? *</label>
              <textarea name="message" rows="3" required placeholder="Type your question or request a callback..." class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"></textarea>
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl text-sm font-bold bg-teal-600 text-white hover:bg-teal-700 shadow-sm">
              Send Query to Support &rarr;
            </button>
          </form>

          <div class="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-3">
            <h3 class="text-sm font-bold text-stone-900">My Support Queries (${myTickets.length})</h3>
            ${myTickets.length === 0 ? `<p class="text-xs text-stone-400">You have not raised any support queries yet.</p>` : `
              <div class="space-y-2.5 text-xs">
                ${myTickets.map(t => `
                  <div class="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-bold text-stone-900 font-mono">${escapeHtml(t.id)} • ${escapeHtml(t.category)}</span>
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold ${t.status === 'Answered' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}">${escapeHtml(t.status)}</span>
                    </div>
                    <p class="text-stone-700">${escapeHtml(t.message)}</p>
                    ${t.reply ? `<div class="p-2 rounded-lg bg-emerald-50/70 border border-emerald-200 text-emerald-900"><strong>Care Team Reply:</strong> ${escapeHtml(t.reply)}</div>` : ''}
                    <div class="text-[10px] text-stone-400">Submitted: ${escapeHtml(t.createdAt)}${t.appointmentId ? ' • ' + escapeHtml(t.appointmentId) : ''}</div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    </div>
  `;
}


function renderPatientBookingsTab(patient, myApts) {
  const activeCount = myApts.filter(a => !a.cancelled && deriveAppointmentStatus(a) !== 'Released').length;
  const completedCount = myApts.filter(a => deriveAppointmentStatus(a) === 'Released').length;
  const cancelledCount = myApts.filter(a => a.cancelled).length;

  const getStepIndex = apt => {
    if (apt.cancelled) return -1;
    const st = deriveAppointmentStatus(apt);
    if (st === 'Released') return 4;
    if (st === 'Signed') return 3;
    if (['Ready for Pathologist Review', 'Under Pathologist Review', 'Resubmitted for Review', 'Correction Required'].includes(st)) return 2;
    if (['Processing', 'Awaiting Reports'].includes(st)) return 1;
    return 0;
  };
  const steps = ['Booked', 'Sample Collected', 'Lab & Review', 'Signed', 'Released'];

  return `
    <div class="space-y-5 fade-in">
      <!-- Section Header -->
      <div class="dynamic-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 class="font-display text-base font-bold text-slate-900">Bookings ${infoTip('Track live status of every scheduled lab or home visit, cancel unstarted visits, or open previous reports.')}</h3>
          <p class="text-xs text-slate-500 mt-0.5">Check your booking status and previous reports in one place.</p>
        </div>
        <button data-action="patient-tab" data-tab="schedule" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold btn-dynamic shrink-0">
          <i data-lucide="calendar-plus" class="w-3.5 h-3.5"></i> Book New Appointment
        </button>
      </div>

      <!-- Summary KPIs -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 stagger-grid">
        <div class="dynamic-card p-4">
          <div class="text-xs text-slate-500">Total Bookings</div>
          <div class="text-2xl font-display font-extrabold text-slate-900 tabular-nums mt-0.5">${myApts.length}</div>
        </div>
        <div class="dynamic-card p-4">
          <div class="text-xs text-slate-500">Upcoming / In Progress</div>
          <div class="text-2xl font-display font-extrabold text-amber-600 tabular-nums mt-0.5">${activeCount}</div>
        </div>
        <div class="dynamic-card p-4">
          <div class="text-xs text-slate-500">Previous Reports Ready</div>
          <div class="text-2xl font-display font-extrabold text-emerald-600 tabular-nums mt-0.5">${completedCount}</div>
        </div>
        <div class="dynamic-card p-4">
          <div class="text-xs text-slate-500">Cancelled</div>
          <div class="text-2xl font-display font-extrabold text-rose-600 tabular-nums mt-0.5">${cancelledCount}</div>
        </div>
      </div>

      <!-- Booking Status Cards -->
      ${myApts.length === 0 ? `
        <div class="dynamic-card p-10 text-center">
          <div class="text-sm font-semibold text-slate-700">No bookings yet</div>
          <p class="text-xs text-slate-500 mt-1">Schedule a 30-minute lab visit or home sample collection to get started.</p>
        </div>
      ` : `
        <div class="space-y-4">
          ${myApts.map(apt => {
            const overall = deriveAppointmentStatus(apt);
            const stepIdx = getStepIndex(apt);
            const isPaid = apt.paymentStatus === 'Paid' && (apt.balanceDue === undefined || apt.balanceDue === 0);
            const canDownload = Boolean(apt.releasedAt && apt.signature && isPaid);
            const canCancel = overall === 'Booked' && !apt.cancelled;
            const testNames = apt.orders.map(o => TEST_MASTER[o.testCode]?.name || o.testCode).join(', ');
            return `
              <div class="dynamic-card overflow-hidden">
                <div class="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="font-mono font-bold text-sm text-slate-900">${escapeHtml(apt.id)}</span>
                      <span class="text-xs text-slate-500">${escapeHtml(apt.date)}${apt.timeSlot ? ` • ${escapeHtml(apt.timeSlot)}` : ''}</span>
                      ${statusBadge(overall)}
                      <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${isPaid ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}">${escapeHtml(apt.paymentStatus || 'Pending')} • ₹${apt.totalAmount.toLocaleString('en-IN')}</span>
                    </div>
                    <div class="text-xs text-slate-600 mt-1">
                      <strong>Doctor:</strong> ${escapeHtml(apt.referringDoctor)} • <strong>Mode:</strong> ${escapeHtml(apt.bookingSource || 'Lab Visit')}
                    </div>
                  </div>
                  <div class="flex flex-wrap items-center gap-2">
                    ${canDownload ? `
                      <button data-action="nav" data-view="pdf" data-apt="${apt.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold btn-dynamic">
                        <i data-lucide="file-text" class="w-3.5 h-3.5"></i> View Report
                      </button>
                      <button data-action="download-patient-report" data-apt="${apt.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700">
                        <i data-lucide="download" class="w-3.5 h-3.5"></i> Download
                      </button>
                    ` : `
                      <span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 text-[11px] font-medium">
                        ${apt.cancelled ? 'Booking Cancelled' : !isPaid ? 'Report Locked (Clear Pending Dues)' : 'Report In Progress'}
                      </span>
                    `}
                    ${canCancel ? `
                      <button data-action="patient-cancel-booking" data-apt="${apt.id}" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100">
                        Cancel Booking
                      </button>
                    ` : ''}
                  </div>
                </div>

                <div class="p-5 space-y-4">
                  <div class="text-xs text-slate-600">
                    <span class="font-semibold text-slate-800">Ordered Tests (${apt.orders.length}):</span> ${escapeHtml(testNames)}
                  </div>

                  ${!apt.cancelled ? `
                    <!-- Live 5-Step Progress Bar -->
                    <div>
                      <div class="grid grid-cols-5 gap-1.5">
                        ${steps.map((lbl, idx) => `
                          <div class="space-y-1">
                            <div class="h-1.5 rounded-full ${idx <= stepIdx ? 'bg-teal-600' : 'bg-slate-200'}"></div>
                            <div class="text-[10px] font-semibold truncate ${idx <= stepIdx ? 'text-teal-700' : 'text-slate-400'}">${lbl}</div>
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;
}

function renderPatientReportsInvoicesTab(patient, myApts) {
  const totalBilled = myApts.reduce((s, a) => s + (a.totalAmount || 0), 0);
  const totalPaid = myApts.reduce((s, a) => s + (a.amountPaid !== undefined ? a.amountPaid : (a.paymentStatus === 'Paid' ? a.totalAmount : 0)), 0);
  const totalDue = Math.max(0, totalBilled - totalPaid);
  const readyReports = myApts.filter(a => a.releasedAt && a.signature && a.paymentStatus === 'Paid' && (a.balanceDue === undefined || a.balanceDue === 0));

  return `
    <div class="space-y-6 fade-in">
      <!-- Header + Billing Summary -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 stagger-grid">
        <div class="dynamic-card p-4">
          <div class="text-xs text-slate-500">Ready Reports</div>
          <div class="text-2xl font-display font-extrabold text-emerald-600 tabular-nums mt-0.5">${readyReports.length}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">Available to view &amp; download</div>
        </div>
        <div class="dynamic-card p-4">
          <div class="text-xs text-slate-500">Total Invoices</div>
          <div class="text-2xl font-display font-extrabold text-slate-900 tabular-nums mt-0.5">${myApts.length}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">All lab &amp; home visits</div>
        </div>
        <div class="dynamic-card p-4">
          <div class="text-xs text-slate-500">Total Paid</div>
          <div class="text-2xl font-display font-extrabold text-emerald-700 tabular-nums mt-0.5">₹${totalPaid.toLocaleString('en-IN')}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">Cleared payments</div>
        </div>
        <div class="dynamic-card p-4">
          <div class="text-xs text-slate-500">Pending Balance</div>
          <div class="text-2xl font-display font-extrabold ${totalDue > 0 ? 'text-rose-600' : 'text-emerald-600'} tabular-nums mt-0.5">₹${totalDue.toLocaleString('en-IN')}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">${totalDue > 0 ? 'Pay at reception to unlock reports' : 'All dues cleared'}</div>
        </div>
      </div>

      <!-- Section 1: Previous Lab Reports -->
      <div class="dynamic-card overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h3 class="font-display text-base font-bold text-slate-900">Previous Lab Reports ${infoTip('View or download your signed & released smart lab reports. Reports unlock automatically once dues are cleared.')}</h3>
            <p class="text-xs text-slate-500 mt-0.5">Consolidated reports and test results from your previous visits.</p>
          </div>
          <span class="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">${readyReports.length} Ready</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead class="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th class="px-4 py-3">Visit ID &amp; Date</th>
                <th class="px-4 py-3">Tests Included</th>
                <th class="px-4 py-3">Doctor</th>
                <th class="px-4 py-3">Status</th>
                <th class="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${myApts.length === 0 ? `
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No reports available yet.</td></tr>
              ` : myApts.map(apt => {
                const overall = deriveAppointmentStatus(apt);
                const isPaid = apt.paymentStatus === 'Paid' && (apt.balanceDue === undefined || apt.balanceDue === 0);
                const canDownload = Boolean(apt.releasedAt && apt.signature && isPaid);
                const testsText = apt.orders.map(o => TEST_MASTER[o.testCode]?.name || o.testCode).join(', ');
                return `
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3">
                      <div class="font-mono font-bold text-slate-900">${escapeHtml(apt.id)}</div>
                      <div class="text-[11px] text-slate-500">${escapeHtml(apt.date)}</div>
                    </td>
                    <td class="px-4 py-3 text-slate-700 max-w-xs">${escapeHtml(testsText)}</td>
                    <td class="px-4 py-3 text-slate-600">${escapeHtml(apt.referringDoctor)}</td>
                    <td class="px-4 py-3">${statusBadge(overall)}</td>
                    <td class="px-4 py-3 text-right">
                      ${canDownload ? `
                        <div class="inline-flex items-center gap-1.5">
                          <button data-action="nav" data-view="pdf" data-apt="${apt.id}" class="px-2.5 py-1 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700">View</button>
                          <button data-action="download-patient-report" data-apt="${apt.id}" class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold hover:bg-emerald-100">Download</button>
                        </div>
                      ` : `<span class="text-[11px] text-slate-400">${!isPaid ? 'Dues Pending' : 'In Progress'}</span>`}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Section 2: Invoices & Payment Receipts -->
      <div class="dynamic-card overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h3 class="font-display text-base font-bold text-slate-900">Invoices &amp; Payment Receipts ${infoTip('Open any invoice to view the itemized bill, print a copy, or download a receipt for reimbursement.')}</h3>
            <p class="text-xs text-slate-500 mt-0.5">Itemized billing history and downloadable receipts for every visit.</p>
          </div>
          <span class="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">${myApts.length} Invoices</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead class="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th class="px-4 py-3">Invoice #</th>
                <th class="px-4 py-3">Date &amp; Visit</th>
                <th class="px-4 py-3 text-right">Net Total</th>
                <th class="px-4 py-3 text-right">Paid</th>
                <th class="px-4 py-3 text-right">Balance</th>
                <th class="px-4 py-3">Payment Status</th>
                <th class="px-4 py-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${myApts.length === 0 ? `
                <tr><td colspan="7" class="px-4 py-8 text-center text-slate-400">No invoices recorded yet.</td></tr>
              ` : myApts.map(apt => {
                const invNo = 'INV-' + apt.id.replace('APT-', '');
                const paid = apt.amountPaid !== undefined ? apt.amountPaid : (apt.paymentStatus === 'Paid' ? apt.totalAmount : 0);
                const due = Math.max(0, apt.totalAmount - paid);
                const payBadge = apt.paymentStatus === 'Paid'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : apt.paymentStatus === 'Partial'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200';
                return `
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3 font-mono font-bold text-slate-900">${escapeHtml(invNo)}</td>
                    <td class="px-4 py-3">
                      <div class="font-semibold text-slate-800">${escapeHtml(apt.date)}</div>
                      <div class="text-[11px] text-slate-500">${escapeHtml(apt.id)} • ${apt.orders.length} test(s)</div>
                    </td>
                    <td class="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">₹${apt.totalAmount.toLocaleString('en-IN')}</td>
                    <td class="px-4 py-3 text-right font-semibold tabular-nums text-emerald-700">₹${paid.toLocaleString('en-IN')}</td>
                    <td class="px-4 py-3 text-right font-semibold tabular-nums ${due > 0 ? 'text-rose-600' : 'text-slate-400'}">₹${due.toLocaleString('en-IN')}</td>
                    <td class="px-4 py-3">
                      <span class="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${payBadge}">${escapeHtml(apt.paymentStatus || 'Pending')}</span>
                    </td>
                    <td class="px-4 py-3 text-right">
                      <div class="inline-flex items-center gap-1.5">
                        <button data-action="open-receipt" data-apt="${apt.id}" class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-teal-50 hover:text-teal-700 font-semibold">View / Print</button>
                        <button data-action="download-receipt" data-apt="${apt.id}" class="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100 font-semibold">Download</button>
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


function renderPatientAddressesTab(patient) {
  const addresses = getPatientAddresses(patient);

  return `
    <div class="space-y-5 fade-in">
      <!-- Header -->
      <div class="dynamic-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 class="font-display text-base font-bold text-slate-900">Saved Addresses ${infoTip('Manage your saved addresses for 60-minute at-home sample collection and report delivery.')}</h3>
          <p class="text-xs text-slate-500 mt-0.5">Add, manage, and set your default address for home sample visits.</p>
        </div>
        <span class="px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-semibold shrink-0">${addresses.length} Saved</span>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <!-- Left: Saved Address Cards -->
        <div class="lg:col-span-7 space-y-3">
          ${addresses.length === 0 ? `
            <div class="dynamic-card p-8 text-center text-xs text-slate-400">No saved addresses yet. Add your first home or office address on the right.</div>
          ` : addresses.map(addr => `
            <div class="dynamic-card p-5 ${addr.isDefault ? 'border-teal-400 ring-1 ring-teal-200/60' : ''}">
              <div class="flex items-start justify-between gap-3">
                <div class="space-y-1 min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200">
                      <i data-lucide="map-pin" class="w-3 h-3"></i> ${escapeHtml(addr.label)}
                    </span>
                    ${addr.isDefault ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Default for Home Visit</span>` : ''}
                  </div>
                  <div class="text-sm font-semibold text-slate-900 pt-1">${escapeHtml(addr.line1)}</div>
                  ${addr.landmark ? `<div class="text-xs text-slate-500">Landmark: ${escapeHtml(addr.landmark)}</div>` : ''}
                  <div class="text-xs font-medium text-slate-600">${escapeHtml(addr.city)} — <span class="font-mono">${escapeHtml(addr.pincode)}</span></div>
                </div>
                <div class="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                  ${!addr.isDefault ? `
                    <button type="button" data-action="patient-set-default-address" data-addr="${escapeHtml(addr.id)}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-colors">
                      Set Default
                    </button>
                  ` : ''}
                  <button type="button" data-action="patient-delete-address" data-addr="${escapeHtml(addr.id)}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors">
                    Remove
                  </button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <!-- Right: Add New Address Form -->
        <div class="lg:col-span-5">
          <div class="dynamic-card p-5 space-y-4">
            <div>
              <h4 class="font-display text-sm font-bold text-slate-900">Add New Address</h4>
              <p class="text-xs text-slate-500 mt-0.5">Save an address for faster 60-minute home sample collection.</p>
            </div>
            <form id="patient-address-form" class="space-y-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Address Label</label>
                <select name="label" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500">
                  <option value="Home">Home</option>
                  <option value="Work">Work / Office</option>
                  <option value="Parents Home">Parents' Home</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Flat / House No., Building &amp; Street</label>
                <input name="line1" type="text" required placeholder="e.g., Flat 402, Palm Grove, 100 Feet Road" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Landmark (Optional)</label>
                <input name="landmark" type="text" placeholder="e.g., Opposite Indiranagar Club" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input name="city" type="text" required value="${escapeHtml(patient.city || 'Bengaluru')}" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">PIN Code</label>
                  <input name="pincode" type="text" required pattern="[0-9]{6}" maxlength="6" placeholder="560038" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
              </div>
              <label class="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
                <input name="isDefault" type="checkbox" class="rounded text-teal-600 focus:ring-teal-500" />
                <span>Set as default home collection address</span>
              </label>
              <button type="submit" class="w-full py-2.5 rounded-xl text-xs font-bold btn-dynamic">
                Save Address
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  `;
}
