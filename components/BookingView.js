// Component: components/BookingView.js
// Receptionist: Register Patient & Book Appointment
  function renderBookAppointment() {
    if (state.currentRole !== 'RECEPTIONIST') {
      return `<div class="p-8 bg-white rounded-xl border border-rose-200 text-rose-700 text-sm">Access Denied: Only Receptionists can register patients and book appointments.</div>`;
    }
    const clinicalTests = Object.values(TEST_MASTER).filter(t => t.department === 'Clinical');
    const biopsyTests = Object.values(TEST_MASTER).filter(t => t.department === 'Biopsy');

    return `
      <form id="book-appointment-form" class="max-w-4xl mx-auto space-y-5 fade-in">
        <div class="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 class="text-base font-semibold text-slate-900">1. Patient Selection</h2>
          <div class="flex gap-4 text-sm">
            <label class="inline-flex items-center gap-2 cursor-pointer">
              <input type="radio" name="patientMode" value="existing" checked class="text-teal-600 focus:ring-teal-500" />
              <span class="font-medium">Existing Patient (Repeat Visit)</span>
            </label>
            <label class="inline-flex items-center gap-2 cursor-pointer">
              <input type="radio" name="patientMode" value="new" class="text-teal-600 focus:ring-teal-500" />
              <span class="font-medium">Register New Patient</span>
            </label>
          </div>

          <div id="existing-patient-fields" class="space-y-3">
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Select Registered Patient</label>
              <select id="existing-patient-select" name="existingPatientId" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500">
              ${state.patients.map(p => `<option value="${p.id}">${escapeHtml(p.id)} — ${escapeHtml(p.name)} (${p.age}y / ${escapeHtml(p.gender)})</option>`).join('')}
              </select>
            </div>
            <div id="booking-history-recommendations">${state.patients[0] ? renderRecommendationsHtml(state.patients[0].id, 'receptionist') : ''}</div>
          </div>

          <div id="new-patient-fields" class="hidden space-y-3 pt-2">
            <div class="p-2.5 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900">
              <strong>Report Identity Lock:</strong> Enter patient name, age, and gender carefully — details appear on the signed medical report and cannot be altered after sign-off.
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div><label class="block text-xs font-medium text-slate-600 mb-1">Full Name *</label><input name="newName" type="text" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="e.g. Suresh Kulkarni" /></div>
            <div><label class="block text-xs font-medium text-slate-600 mb-1">Age *</label><input name="newAge" type="number" min="1" max="120" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="42" /></div>
            <div><label class="block text-xs font-medium text-slate-600 mb-1">Gender *</label><select name="newGender" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"><option>Male</option><option>Female</option><option>Other</option></select></div>
            <div><label class="block text-xs font-medium text-slate-600 mb-1">Phone *</label><input name="newPhone" type="text" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="+91 98450 00000" /></div>
            <div><label class="block text-xs font-medium text-slate-600 mb-1">Email</label><input name="newEmail" type="email" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="name@example.in" /></div>
            <div><label class="block text-xs font-medium text-slate-600 mb-1">Blood Group</label><select name="newBloodGroup" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"><option>O+</option><option>A+</option><option>B+</option><option>AB+</option><option>O-</option><option>A-</option></select></div>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-semibold text-slate-900">2. Quick-Select Diagnostic Packages or Individual Tests</h2>
              <p class="text-xs text-slate-500 mt-0.5">Select a curated preventive package to auto-map tests, fasting instructions, and turnaround SLA.</p>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            ${DIAGNOSTIC_PACKAGES.map(pkg => {
              const mrp = pkg.tests.reduce((s, c) => s + TEST_MASTER[c].price, 0);
              const net = Math.round(mrp * (1 - pkg.discountPct / 100));
              return `
                <button type="button" data-action="apply-package" data-pkg="${pkg.id}" class="text-left p-3.5 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 transition-all">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-bold text-slate-900">${escapeHtml(pkg.name)}</span>
                    <span class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">${pkg.discountPct}% OFF</span>
                  </div>
                  <div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(pkg.tagline)}</div>
                  <div class="mt-2 flex items-center gap-2 text-[11px] text-slate-600">
                    <span>${escapeHtml(pkg.fastingText)}</span>
                    <span>•</span>
                    <span>${escapeHtml(pkg.tatText)}</span>
                  </div>
                  <div class="mt-2 flex items-baseline gap-2">
                    <span class="text-sm font-bold text-teal-800 tabular-nums">₹${net}</span>
                    <span class="text-xs text-slate-400 line-through tabular-nums">₹${mrp}</span>
                  </div>
                </button>
              `;
            }).join('')}
          </div>

          <div id="booking-prep-banner" class="hidden p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2"></div>
          <div id="booking-auto-doctor-banner" class="hidden p-3.5 rounded-lg bg-cyan-50 border border-cyan-200 text-xs text-cyan-950 flex flex-wrap items-center justify-between gap-2"></div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <div class="text-xs font-semibold uppercase tracking-wider text-teal-700 mb-2">Clinical Department Tests</div>
              <div class="space-y-2">
                ${clinicalTests.map(t => `
                  <label class="flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:bg-teal-50/40 cursor-pointer">
                    <div class="flex items-center gap-2.5">
                      <input type="checkbox" name="testCodes" value="${t.code}" class="rounded text-teal-600 focus:ring-teal-500" />
                      <span class="text-sm font-medium text-slate-800">${escapeHtml(t.name)}</span>
                    </div>
                    <span class="text-xs font-semibold text-slate-600 tabular-nums">₹${t.price}</span>
                  </label>
                `).join('')}
              </div>
            </div>
            <div>
              <div class="text-xs font-semibold uppercase tracking-wider text-indigo-700 mb-2">Biopsy Department Tests</div>
              <div class="space-y-2">
                ${biopsyTests.map(t => `
                  <label class="flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:bg-indigo-50/40 cursor-pointer">
                    <div class="flex items-center gap-2.5">
                      <input type="checkbox" name="testCodes" value="${t.code}" class="rounded text-indigo-600 focus:ring-indigo-500" />
                      <span class="text-sm font-medium text-slate-800">${escapeHtml(t.name)}</span>
                    </div>
                    <span class="text-xs font-semibold text-slate-600 tabular-nums">₹${t.price}</span>
                  </label>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Sample Collection Mode</label>
              <select id="booking-collection-mode" name="collectionMode" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                <option value="Walk-in Lab">Walk-in Laboratory Collection</option>
                <option value="Home Collection">Home Collection (60-Min Slot • Cold-Chain)</option>
              </select>
            </div>
            <div id="phlebotomist-field" class="hidden">
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Assigned Phlebotomist</label>
              <input name="phlebotomistName" type="text" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value="Raghavendra K. (Cold-Chain Kit #14)" />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Doctor Prescription (Optional)</label>
              <input id="rx-upload-input" type="file" accept=".pdf,.jpg,.jpeg,.png" class="w-full text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-slate-100 file:text-slate-700" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Assigned Inspecting Doctor (Auto-Matched)</label>
              <select id="booking-assigned-doctor" name="assignedDoctorId" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                <option value="">Auto-assign based on selected tests</option>
                ${(state.doctors || []).filter(d => d.status === 'Approved').map(d => `<option value="${d.id}">${escapeHtml(d.fullName)} — ${escapeHtml(d.specialization)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">External Referring Doctor (Optional)</label>
              <input name="referringDoctor" type="text" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Auto-filled from assigned doctor" />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Payment Status *</label>
              <select id="booking-payment-status" name="paymentStatus" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500">
                <option value="Pending" selected>Pending (Pay Later)</option>
                <option value="Partial">Partial Payment Received</option>
                <option value="Paid">Paid (Full Payment Received)</option>
              </select>
            </div>
          </div>

          <!-- Section 3: Payment Details -->
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">3. Payment & Billing Details</h3>
              <span id="booking-payment-gate-note" class="hidden text-[11px] font-semibold text-amber-800 bg-amber-100 border border-amber-200 px-2.5 py-0.5 rounded-full">⚠ Pathologist sign-off stays blocked until Paid in full</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div id="booking-pay-mode-wrap">
                <label class="block text-xs font-medium text-slate-600 mb-1">Payment Method</label>
                <select id="booking-payment-mode" name="paymentMode" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                  <option value="UPI">UPI</option>
                  <option value="Card">Debit / Credit Card</option>
                  <option value="Cash">Cash</option>
                  <option value="Net Banking">Net Banking</option>
                  <option value="Corporate / Insurance">Corporate / Insurance</option>
                </select>
              </div>
              <div id="booking-amount-paid-wrap">
                <label class="block text-xs font-medium text-slate-600 mb-1">Amount Paid (₹)</label>
                <input id="booking-amount-paid" name="amountPaid" type="number" min="0" step="1" value="0" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums bg-white" />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-600 mb-1">Transaction / Receipt Ref</label>
                <input id="booking-txn-ref" name="transactionRef" type="text" placeholder="e.g., UPI-4334918201" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono bg-white" />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-600 mb-1">Balance Due (₹)</label>
                <input id="booking-balance-due" type="text" readonly value="₹0" class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold tabular-nums bg-slate-100 text-slate-800" />
              </div>
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-600 mb-1">Billing / Payment Notes (Optional)</label>
              <input name="paymentNotes" type="text" placeholder="e.g., Paid via GPay at reception counter #2, senior citizen discount..." class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Clinical History (For Biopsy Orders)</label>
            <input name="clinicalHistory" type="text" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Relevant site, duration, or clinical suspicion..." />
          </div>
        </div>

        <div class="flex justify-end gap-3">
          <button type="button" data-action="nav" data-view="dashboard" class="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" class="px-5 py-2 rounded-lg text-sm font-semibold bg-teal-600 text-white hover:bg-teal-700 shadow-sm">Create Appointment & Dispatch to Departments</button>
        </div>
      </form>
    `;
  }
