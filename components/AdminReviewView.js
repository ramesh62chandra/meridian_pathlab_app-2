// Component: components/AdminReviewView.js
// Admin Persona: Review Doctor Onboarding Applications, Inspect Credentials, Approve or Reject

function renderAdminReviewView() {
  if (state.currentRole !== 'ADMIN') {
    return `<div class="p-8 bg-white rounded-xl border border-rose-200 text-rose-700 text-sm">Access Denied: Only Lab Administrators can review and approve doctor onboarding applications.</div>`;
  }

  const allDocs = state.doctors || [];
  const filterStatus = state.adminDoctorFilter || 'ALL';
  const filtered = filterStatus === 'ALL' ? allDocs : allDocs.filter(d => d.status === filterStatus);

  const counts = {
    total: allDocs.length,
    pending: allDocs.filter(d => d.status === 'Pending Review').length,
    approved: allDocs.filter(d => d.status === 'Approved').length,
    rejected: allDocs.filter(d => d.status === 'Rejected').length
  };

  return `
    <div class="space-y-5 fade-in">
      <!-- Cross-Persona Operational Funnel & NABL Critical Monitor (CrelioHealth MIS Pattern) -->
      ${(() => {
        const allApts = state.appointments || [];
        const sts = allApts.map(a => deriveAppointmentStatus(a));
        const totalPanics = allApts.reduce((s, a) => s + getAppointmentPanicAlerts(a).filter(p => !p.ack).length, 0);
        const funnel = [
          { label: 'Booked (Check-In)', val: sts.filter(s => s === 'Booked').length, cls: 'text-slate-700' },
          { label: 'Dept Processing', val: sts.filter(s => ['Processing', 'Awaiting Reports'].includes(s)).length, cls: 'text-sky-700' },
          { label: 'Pathologist Queue', val: sts.filter(s => ['Ready for Pathologist Review', 'Under Pathologist Review', 'Resubmitted for Review', 'Correction Required'].includes(s)).length, cls: 'text-indigo-700' },
          { label: 'Doctor Approval', val: sts.filter(s => s === 'Awaiting Doctor Approval').length, cls: 'text-cyan-700' },
          { label: 'Released', val: sts.filter(s => s === 'Released').length, cls: 'text-emerald-700' },
          { label: 'Open Panic Alerts', val: totalPanics, cls: totalPanics > 0 ? 'text-rose-700' : 'text-slate-400' }
        ];
        return `
          <div class="bg-white rounded-xl border border-slate-200 p-4">
            <div class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Live Cross-Persona Operational Pipeline</div>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              ${funnel.map(f => `
                <div class="p-3 rounded-lg bg-slate-50 border border-slate-200 text-center">
                  <div class="text-xl font-extrabold tabular-nums ${f.cls}">${f.val}</div>
                  <div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(f.label)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      })()}

      <!-- KPI Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button data-action="admin-filter-doctors" data-status="ALL" class="text-left bg-white rounded-xl border ${filterStatus === 'ALL' ? 'border-violet-500 ring-1 ring-violet-200' : 'border-slate-200'} p-4 hover:border-violet-400">
          <div class="text-xs text-slate-500">Total Doctor Profiles</div>
          <div class="text-2xl font-bold text-slate-900 tabular-nums mt-1">${counts.total}</div>
        </button>
        <button data-action="admin-filter-doctors" data-status="Pending Review" class="text-left bg-white rounded-xl border ${filterStatus === 'Pending Review' ? 'border-indigo-500 ring-1 ring-indigo-200' : 'border-slate-200'} p-4 hover:border-indigo-400">
          <div class="text-xs text-slate-500">Pending Admin Review</div>
          <div class="text-2xl font-bold text-indigo-700 tabular-nums mt-1">${counts.pending}</div>
        </button>
        <button data-action="admin-filter-doctors" data-status="Approved" class="text-left bg-white rounded-xl border ${filterStatus === 'Approved' ? 'border-emerald-500 ring-1 ring-emerald-200' : 'border-slate-200'} p-4 hover:border-emerald-400">
          <div class="text-xs text-slate-500">Approved & Active</div>
          <div class="text-2xl font-bold text-emerald-700 tabular-nums mt-1">${counts.approved}</div>
        </button>
        <button data-action="admin-filter-doctors" data-status="Rejected" class="text-left bg-white rounded-xl border ${filterStatus === 'Rejected' ? 'border-rose-500 ring-1 ring-rose-200' : 'border-slate-200'} p-4 hover:border-rose-400">
          <div class="text-xs text-slate-500">Rejected Applications</div>
          <div class="text-2xl font-bold text-rose-700 tabular-nums mt-1">${counts.rejected}</div>
        </button>
      </div>

      <!-- Doctor Applications Table -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-semibold text-slate-900">Doctor Onboarding & Credentialing Queue</h2>
            <p class="text-xs text-slate-500 mt-0.5">Verify NMC/State medical registration numbers, qualifications, and uploaded certificates before approving or rejecting.</p>
          </div>
          ${filterStatus !== 'ALL' ? `<button data-action="admin-filter-doctors" data-status="ALL" class="text-xs font-medium text-violet-700 hover:underline">Show All Applications</button>` : ''}
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th class="py-3 px-4">Doctor & Registration</th>
                <th class="py-3 px-4">Specialization & Clinic</th>
                <th class="py-3 px-4">Contact & Docs</th>
                <th class="py-3 px-4">Onboarding Status</th>
                <th class="py-3 px-4 text-right">Admin Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-xs">
              ${filtered.length === 0 ? `
                <tr><td colspan="5" class="py-8 text-center text-slate-400">No doctor applications in this status.</td></tr>
              ` : filtered.map(d => `
                <tr class="hover:bg-slate-50/80">
                  <td class="py-3.5 px-4">
                    <div class="font-semibold text-slate-900 text-sm">${escapeHtml(d.fullName)}</div>
                    <div class="text-[11px] text-slate-500 font-mono mt-0.5">${escapeHtml(d.id)} • Reg: ${escapeHtml(d.registrationNumber || 'Pending')}</div>
                    <div class="text-[11px] text-slate-500">${escapeHtml(d.qualification || '—')} (${d.experienceYears || 0} yrs)</div>
                  </td>
                  <td class="py-3.5 px-4">
                    <div class="font-medium text-slate-800">${escapeHtml(d.specialization)}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(d.clinicName || '—')} • ${escapeHtml(d.city || '—')}</div>
                  </td>
                  <td class="py-3.5 px-4">
                    <div class="text-slate-700">${escapeHtml(d.email)}</div>
                    <div class="text-slate-500">${escapeHtml(d.phone)}</div>
                    <div class="text-[11px] text-cyan-700 font-medium mt-0.5">${(d.documents || []).length} document(s) attached</div>
                  </td>
                  <td class="py-3.5 px-4">
                    ${statusBadge(d.status)}
                    ${d.submittedAt ? `<div class="text-[10px] text-slate-400 mt-1">Submitted: ${escapeHtml(d.submittedAt)}</div>` : ''}
                    ${d.status === 'Rejected' && d.reviewReason ? `<div class="text-[10px] text-rose-700 mt-0.5 max-w-xs truncate" title="${escapeHtml(d.reviewReason)}">Reason: ${escapeHtml(d.reviewReason)}</div>` : ''}
                  </td>
                  <td class="py-3.5 px-4 text-right whitespace-nowrap">
                    <button data-action="open-admin-doctor-modal" data-doc-id="${d.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${d.status === 'Pending Review' ? 'bg-violet-700 text-white hover:bg-violet-800' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'}">
                      ${d.status === 'Pending Review' ? 'Review & Decide' : 'Inspect Profile'}
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// Admin Inspection Modal for Approving or Rejecting a Doctor
function openAdminDoctorReviewModal(docId) {
  if (!assertAuthorized(['ADMIN'], 'Inspect Doctor Onboarding Application')) return;
  const doc = (state.doctors || []).find(d => d.id === docId);
  if (!doc) return;
  const canDecide = doc.status === 'Pending Review' || doc.status === 'Rejected';

  document.getElementById('modal-root').innerHTML = `
    <div class="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4 fade-in">
      <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div class="px-6 py-4 bg-violet-50 border-b border-violet-200 flex items-center justify-between">
          <div>
            <div class="flex items-center gap-2">
              <h3 class="text-base font-bold text-violet-950">Doctor Credentialing Review — ${escapeHtml(doc.fullName)}</h3>
              ${statusBadge(doc.status)}
            </div>
            <div class="text-xs text-violet-800 mt-0.5 font-mono">${escapeHtml(doc.id)} • Reg. No: ${escapeHtml(doc.registrationNumber || 'Not Provided')}</div>
          </div>
          <button data-action="close-modal" class="p-1.5 rounded-lg text-slate-500 hover:bg-violet-100">&times;</button>
        </div>

        <div class="p-6 overflow-y-auto space-y-4 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div><span class="text-slate-400 uppercase font-semibold text-[10px] block">Full Name</span><span class="font-bold text-slate-900 text-sm">${escapeHtml(doc.fullName)}</span></div>
            <div><span class="text-slate-400 uppercase font-semibold text-[10px] block">Medical Registration No.</span><span class="font-mono font-bold text-slate-900">${escapeHtml(doc.registrationNumber || '—')}</span></div>
            <div><span class="text-slate-400 uppercase font-semibold text-[10px] block">Qualifications</span><span class="font-semibold text-slate-800">${escapeHtml(doc.qualification || '—')}</span></div>
            <div><span class="text-slate-400 uppercase font-semibold text-[10px] block">Specialization & Experience</span><span class="font-semibold text-slate-800">${escapeHtml(doc.specialization)} • ${doc.experienceYears || 0} yrs</span></div>
            <div><span class="text-slate-400 uppercase font-semibold text-[10px] block">Clinic / Hospital</span><span class="font-semibold text-slate-800">${escapeHtml(doc.clinicName || '—')}</span><div class="text-slate-500">${escapeHtml(doc.clinicAddress || '')}</div></div>
            <div><span class="text-slate-400 uppercase font-semibold text-[10px] block">Contact & Alerts</span><div class="text-slate-800">${escapeHtml(doc.email)}</div><div class="text-slate-600">${escapeHtml(doc.phone)} (${escapeHtml(doc.preferredChannel)})</div></div>
          </div>

          <div>
            <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Submitted Verification Documents (${(doc.documents || []).length})</div>
            ${(doc.documents && doc.documents.length) ? `
              <div class="space-y-1.5">
                ${doc.documents.map(f => `<div class="px-3 py-2 rounded-lg bg-cyan-50/60 border border-cyan-200 text-cyan-950 flex items-center justify-between"><span class="font-medium">${escapeHtml(f.name)}</span><span class="text-cyan-700">${f.sizeKB} KB • ${escapeHtml(f.uploadedAt)}</span></div>`).join('')}
              </div>
            ` : '<div class="text-slate-400 italic">No verification documents uploaded.</div>'}
          </div>

          ${doc.reviewReason ? `
            <div class="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900">
              <strong>Previous Decision Note:</strong> ${escapeHtml(doc.reviewReason)}
            </div>
          ` : ''}

          ${canDecide ? `
            <div class="pt-2 border-t border-slate-200">
              <label class="block text-xs font-semibold text-slate-700 mb-1.5">Admin Review Remarks / Rejection Reason (Mandatory if Rejecting)</label>
              <textarea id="admin-doctor-remarks" rows="3" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" placeholder="Enter approval note or specific rejection reason (e.g., missing NMC certificate)..."></textarea>
            </div>
          ` : ''}
        </div>

        <div class="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button data-action="close-modal" class="px-4 py-2 rounded-lg text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-100">Close</button>
          ${canDecide ? `
            <div class="flex items-center gap-2">
              <button data-action="admin-decide-doctor" data-doc-id="${doc.id}" data-decision="Rejected" class="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 shadow-sm">Reject Doctor</button>
              <button data-action="admin-decide-doctor" data-doc-id="${doc.id}" data-decision="Approved" class="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm">Approve & Activate Doctor</button>
            </div>
          ` : ''}
        </div>
      </div>
    </div>
  `;
}
