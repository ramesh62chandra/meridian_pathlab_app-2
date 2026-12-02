// Component: components/DoctorPortalView.js
// Doctor Persona: Profile Creation, Credentialing & Onboarding Submission + Referred Reports

function renderDoctorPortalView() {
  if (state.currentRole !== 'DOCTOR') {
    return `<div class="p-8 bg-white rounded-xl border border-rose-200 text-rose-700 text-sm">Access Denied: Sign in with the Doctor role to manage your onboarding profile.</div>`;
  }
  const doc = getCurrentDoctorProfile();
  if (!doc) return `<div class="p-8 text-center text-slate-500">Doctor profile not initialized.</div>`;

  const isLocked = doc.status === 'Pending Review' || doc.status === 'Approved';
  const statusStyles = {
    'Draft': 'bg-amber-50 border-amber-200 text-amber-900',
    'Pending Review': 'bg-indigo-50 border-indigo-200 text-indigo-900',
    'Approved': 'bg-emerald-50 border-emerald-200 text-emerald-900',
    'Rejected': 'bg-rose-50 border-rose-200 text-rose-900'
  };

  // Find any dispatched test reports addressed to this doctor's name
  const myDispatches = [];
  state.appointments.forEach(apt => {
    const patient = getPatient(apt.patientId);
    apt.orders.forEach(order => {
      (order.dispatches || []).forEach(d => {
        if (d.channel === 'Inspecting Doctor' && doc.fullName && d.recipient.toLowerCase().includes(doc.fullName.toLowerCase().replace(/^dr\.?\s*/i, ''))) {
          myDispatches.push({ apt, patient, order, dispatch: d });
        }
      });
    });
  });

  // Pathologist-signed appointments assigned to this doctor (or awaiting doctor approval)
  const pendingApprovalApts = state.appointments.filter(a =>
    a.signature && !a.releasedAt && (a.assignedDoctorId === doc.id || (a.doctorApproval && a.doctorApproval.doctorId === doc.id))
  );
  const approvedByMeApts = state.appointments.filter(a =>
    a.doctorApproval && a.doctorApproval.status === 'Approved' && a.doctorApproval.doctorId === doc.id
  );

  return `
    <div class="max-w-4xl mx-auto space-y-5 fade-in">
      <!-- Doctor Profile Switcher Bar (switch between Onboarding Draft & Approved Doctors) -->
      <div class="bg-white rounded-xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div class="text-xs text-slate-600">
          <span class="font-semibold text-slate-900">Active Doctor Account:</span> ${escapeHtml(doc.fullName)} (${escapeHtml(doc.specialization)})
        </div>
        <select id="doctor-account-switcher" class="text-xs font-medium bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500">
          ${(state.doctors || []).map(d => `<option value="${d.id}" ${d.id === doc.id ? 'selected' : ''}>${escapeHtml(d.fullName)} — ${escapeHtml(d.status)}</option>`).join('')}
        </select>
      </div>

      <!-- Pathologist-Signed Reports Awaiting Doctor Approval Against Patient Inspection -->
      ${doc.status === 'Approved' ? `
        <div class="bg-white rounded-xl border border-cyan-200 shadow-sm overflow-hidden">
          <div class="px-5 py-4 bg-cyan-50/70 border-b border-cyan-200 flex items-center justify-between">
            <div>
              <h2 class="text-base font-semibold text-cyan-950">Pathologist Reports Awaiting Your Inspection Approval (${pendingApprovalApts.length})</h2>
              <p class="text-xs text-cyan-800 mt-0.5">Verify each Pathologist-signed report against your patient inspection report. Approving immediately notifies the patient via Email & WhatsApp.</p>
            </div>
          </div>
          <div class="divide-y divide-slate-100">
            ${pendingApprovalApts.length === 0 ? `
              <div class="p-6 text-center text-xs text-slate-500">No Pathologist-signed reports currently awaiting your approval. (${approvedByMeApts.length} already approved & sent to patients.)</div>
            ` : pendingApprovalApts.map(apt => {
              const p = getPatient(apt.patientId);
              return `
                <div class="p-5 space-y-3">
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div class="flex items-center gap-2 flex-wrap">
                        <span class="font-bold text-sm text-slate-900">${escapeHtml(p.name)} (${escapeHtml(p.id)})</span>
                        <span class="font-mono text-xs text-slate-500">${escapeHtml(apt.id)}</span>
                        ${statusBadge('Awaiting Doctor Approval')}
                      </div>
                      <div class="text-xs text-slate-600 mt-1">Tests: ${apt.orders.map(o => escapeHtml(TEST_MASTER[o.testCode].name)).join(' • ')}</div>
                    </div>
                    <button data-action="nav" data-view="pdf" data-apt="${apt.id}" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50">Inspect Full Smart PDF</button>
                  </div>
                  <div class="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <div><strong>Pathologist Signed By:</strong> ${escapeHtml(apt.signature.signedBy)} (${escapeHtml(apt.signature.signedAt)})</div>
                    <div><strong>Consolidated Key Findings:</strong> ${escapeHtml(apt.pathologistReview.keyFindings)}</div>
                    <div><strong>Interpretation:</strong> ${escapeHtml(apt.pathologistReview.interpretation)}</div>
                  </div>
                  <div class="flex flex-col sm:flex-row gap-2.5">
                    <input id="doc-inspect-note-${apt.id}" type="text" placeholder="Correlation note against patient inspection report (optional)..." class="flex-1 text-xs rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                    <button data-action="doctor-flag-mismatch" data-apt="${apt.id}" class="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 shrink-0">
                      Return to Pathologist
                    </button>
                    <button data-action="doctor-approve-report" data-apt="${apt.id}" class="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shrink-0">
                      <i data-lucide="check-circle-2" class="w-3.5 h-3.5"></i> Approve Report & Notify Patient (Email + WhatsApp)
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      ${doc.status === 'Approved' ? (() => {
        const activePatientsApts = state.appointments.filter(a => !a.signature && a.assignedDoctorId === doc.id);
        if (activePatientsApts.length === 0) return '';
        return `
          <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div class="px-5 py-3.5 bg-slate-50 border-b border-slate-200">
              <h3 class="text-sm font-semibold text-slate-900">Active Assigned Patients — Submit Pre-Lab Inspection Report (${activePatientsApts.length})</h3>
              <p class="text-xs text-slate-500 mt-0.5">Record your clinical inspection findings so Lab Technicians and Pathologists can correlate results accurately.</p>
            </div>
            <div class="divide-y divide-slate-100">
              ${activePatientsApts.map(apt => {
                const p = getPatient(apt.patientId);
                return `
                  <div class="p-4 space-y-2 text-xs">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <div><strong>${escapeHtml(p.name)} (${escapeHtml(p.id)})</strong> • <span class="font-mono text-slate-500">${escapeHtml(apt.id)}</span> (${escapeHtml(apt.date)}${apt.timeSlot ? ' ' + escapeHtml(apt.timeSlot) : ''})</div>
                      ${statusBadge(deriveAppointmentStatus(apt))}
                    </div>
                    <div class="flex flex-col sm:flex-row gap-2">
                      <input id="doc-pre-inspect-${apt.id}" type="text" value="${escapeHtml(apt.doctorInspectionReport ? apt.doctorInspectionReport.notes : '')}" placeholder="Enter chief complaint, vitals & physical examination findings..." class="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                      <button data-action="submit-doc-inspection" data-apt="${apt.id}" class="px-3.5 py-1.5 rounded-lg bg-cyan-700 text-white font-semibold hover:bg-cyan-800 shrink-0">${apt.doctorInspectionReport ? 'Update Inspection Report' : 'Submit Inspection Report'}</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      })() : ''}

      <!-- Onboarding Status Banner -->
      <div class="p-4 rounded-xl border ${statusStyles[doc.status] || statusStyles['Draft']} flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-bold uppercase tracking-wider">Doctor Onboarding Status</span>
            ${statusBadge(doc.status)}
          </div>
          <p class="text-xs mt-1 leading-relaxed">
            ${doc.status === 'Draft' ? 'Complete all required medical registration, specialization, and clinic details below, then submit your profile for Admin verification.' : ''}
            ${doc.status === 'Pending Review' ? `Submitted on ${escapeHtml(doc.submittedAt)}. Your credentials are currently under review by the Lab Administrator.` : ''}
            ${doc.status === 'Approved' ? `Verified and approved by ${escapeHtml(doc.reviewedBy)} on ${escapeHtml(doc.reviewedAt)}. Your profile is active for referrals and report notifications.` : ''}
            ${doc.status === 'Rejected' ? `Application returned by ${escapeHtml(doc.reviewedBy)} on ${escapeHtml(doc.reviewedAt)}. Please address the feedback below and resubmit.` : ''}
          </p>
          ${doc.status === 'Rejected' && doc.reviewReason ? `
            <div class="mt-2 p-2.5 rounded-lg bg-white/80 border border-rose-300 text-xs text-rose-900">
              <strong>Admin Rejection Reason:</strong> ${escapeHtml(doc.reviewReason)}
            </div>
          ` : ''}
        </div>
        ${doc.status === 'Pending Review' ? `
          <button data-action="login" data-role="ADMIN" class="px-3.5 py-2 rounded-lg text-xs font-semibold bg-violet-700 text-white hover:bg-violet-800 shrink-0">Switch to Admin to Review &rarr;</button>
        ` : ''}
      </div>

      <!-- Doctor Onboarding Profile Form -->
      <form id="doctor-onboarding-form" class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 class="text-base font-semibold text-slate-900">Doctor Credentialing & Onboarding Profile</h2>
            <p class="text-xs text-slate-500 mt-0.5">Profile ID: <span class="font-mono font-semibold">${escapeHtml(doc.id)}</span> • Required for receiving lab referrals and diagnostic report alerts.</p>
          </div>
          ${isLocked ? `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-200 text-slate-700 text-xs font-medium"><i data-lucide="lock" class="w-3 h-3"></i> ${doc.status === 'Approved' ? 'Verified Profile' : 'Locked Under Review'}</span>` : ''}
        </div>

        <div class="p-6 space-y-6">
          <div id="doctor-form-errors" class="hidden p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800"></div>

          <!-- Section 1: Personal & Contact -->
          <div>
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">1. Personal & Contact Details</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Full Name (with Title) <span class="text-rose-500">*</span></label>
                <input id="doc-fullName" type="text" value="${escapeHtml(doc.fullName)}" ${isLocked ? 'disabled' : ''} placeholder="Dr. Rohan Deshpande" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500" />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Official Email Address <span class="text-rose-500">*</span></label>
                <input id="doc-email" type="email" value="${escapeHtml(doc.email)}" ${isLocked ? 'disabled' : ''} placeholder="dr.rohan@clinic.in" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500" />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Mobile / WhatsApp Number <span class="text-rose-500">*</span></label>
                <input id="doc-phone" type="text" value="${escapeHtml(doc.phone)}" ${isLocked ? 'disabled' : ''} placeholder="+91 98450 22190" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500" />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">City <span class="text-rose-500">*</span></label>
                <input id="doc-city" type="text" value="${escapeHtml(doc.city)}" ${isLocked ? 'disabled' : ''} placeholder="Bengaluru" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500" />
              </div>
            </div>
          </div>

          <!-- Section 2: Medical Credentials -->
          <div class="pt-4 border-t border-slate-100">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">2. Medical Registration & Qualifications</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">NMC / State Medical Council Reg. No. <span class="text-rose-500">*</span></label>
                <input id="doc-regNo" type="text" value="${escapeHtml(doc.registrationNumber)}" ${isLocked ? 'disabled' : ''} placeholder="e.g., KMC-64219" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500" />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Qualifications / Degrees <span class="text-rose-500">*</span></label>
                <input id="doc-qualification" type="text" value="${escapeHtml(doc.qualification)}" ${isLocked ? 'disabled' : ''} placeholder="e.g., MBBS, MD (Internal Medicine)" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500" />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Primary Specialization <span class="text-rose-500">*</span></label>
                <select id="doc-specialization" ${isLocked ? 'disabled' : ''} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500">
                  ${['Internal Medicine', 'Cardiology', 'Gastroenterology', 'Surgical Oncology', 'General Physician', 'Endocrinology', 'Dermatology', 'Gynaecology', 'Breast Surgery'].map(sp => `<option value="${sp}" ${doc.specialization === sp ? 'selected' : ''}>${sp}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Years of Clinical Experience <span class="text-rose-500">*</span></label>
                <input id="doc-experience" type="number" min="0" max="60" value="${escapeHtml(doc.experienceYears)}" ${isLocked ? 'disabled' : ''} placeholder="8" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500" />
              </div>
            </div>
          </div>

          <!-- Section 3: Clinic & Notification Preferences -->
          <div class="pt-4 border-t border-slate-100">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">3. Clinic / Hospital Affiliation & Preferences</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Clinic / Hospital Name <span class="text-rose-500">*</span></label>
                <input id="doc-clinicName" type="text" value="${escapeHtml(doc.clinicName)}" ${isLocked ? 'disabled' : ''} placeholder="Indiranagar Specialty Clinic" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500" />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Preferred Report Alert Channel</label>
                <select id="doc-notifyChannel" ${isLocked ? 'disabled' : ''} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100">
                  ${['Email + WhatsApp', 'Email Only', 'Portal + WhatsApp'].map(ch => `<option value="${ch}" ${doc.preferredChannel === ch ? 'selected' : ''}>${ch}</option>`).join('')}
                </select>
              </div>
              <div class="sm:col-span-2">
                <label class="block text-xs font-medium text-slate-700 mb-1">Clinic / Hospital Address</label>
                <input id="doc-clinicAddress" type="text" value="${escapeHtml(doc.clinicAddress)}" ${isLocked ? 'disabled' : ''} placeholder="12th Main, HAL 2nd Stage, Indiranagar, Bengaluru" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500" />
              </div>
            </div>
          </div>

          <!-- Section 4: Verification Documents -->
          <div class="pt-4 border-t border-slate-100">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500">4. Credential Verification Documents</h3>
                <p class="text-[11px] text-slate-400">Upload Medical Council Registration Certificate & Degree Proof (PDF, JPG, PNG • Max 5 MB)</p>
              </div>
              ${!isLocked ? `
                <button type="button" data-action="attach-sample-doc-cert" class="text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 px-2.5 py-1 rounded-md">+ Attach Sample NMC Certificate PDF</button>
              ` : ''}
            </div>
            ${!isLocked ? `
              <div class="flex flex-wrap items-center gap-2 mb-3">
                <input id="doc-cert-input" type="file" accept=".pdf,.jpg,.jpeg,.png" class="text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-slate-200 file:text-slate-700" />
                <button type="button" data-action="upload-doc-cert" class="px-3 py-1.5 rounded-md text-xs font-semibold bg-slate-800 text-white hover:bg-slate-900">Upload Document</button>
              </div>
            ` : ''}
            <div class="space-y-1.5">
              ${(doc.documents && doc.documents.length) ? doc.documents.map(d => `
                <div class="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 text-xs">
                  <div class="flex items-center gap-2 min-w-0">
                    <i data-lucide="file-check" class="w-3.5 h-3.5 text-cyan-700 shrink-0"></i>
                    <span class="font-medium text-slate-800 truncate">${escapeHtml(d.name)}</span>
                    <span class="text-slate-400">(${d.sizeKB} KB • ${escapeHtml(d.uploadedAt)})</span>
                  </div>
                  ${!isLocked ? `<button type="button" data-action="remove-doc-cert" data-doc-file="${d.id}" class="text-rose-600 hover:underline ml-2">Remove</button>` : ''}
                </div>
              `).join('') : '<div class="text-xs text-slate-400 italic">No verification documents attached yet.</div>'}
            </div>
          </div>

          ${!isLocked ? `
            <div class="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5">
              <button type="button" data-action="save-doctor-profile" data-submit="false" class="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50">Save Draft</button>
              <button type="button" data-action="save-doctor-profile" data-submit="true" class="px-5 py-2 rounded-lg text-sm font-semibold bg-cyan-700 text-white hover:bg-cyan-800 shadow-sm">
                ${doc.status === 'Rejected' ? 'Resubmit Profile for Admin Review' : 'Submit Details for Admin Approval'}
              </button>
            </div>
          ` : ''}
        </div>
      </form>

      ${myDispatches.length > 0 ? `
        <div class="bg-white rounded-xl border border-slate-200 p-5">
          <h3 class="text-sm font-semibold text-slate-900 mb-3">Patient Test Reports Notified to You (${myDispatches.length})</h3>
          <div class="space-y-2 text-xs">
            ${myDispatches.map(m => `
              <div class="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <div class="font-semibold text-slate-900">${escapeHtml(TEST_MASTER[m.order.testCode].name)} — ${escapeHtml(m.patient.name)} (${escapeHtml(m.apt.id)})</div>
                  <div class="text-slate-600 mt-0.5">${escapeHtml(m.dispatch.summary)}</div>
                </div>
                <span class="text-slate-400 font-mono shrink-0">${escapeHtml(m.dispatch.sentAt)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}
