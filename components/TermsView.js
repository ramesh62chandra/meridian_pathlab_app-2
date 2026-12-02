// Component: components/TermsView.js
// Role-Specific Terms & Conditions with Per-Persona Acknowledgement Tracking

const PERSONA_TERMS = {
  RECEPTIONIST: {
    version: 'v1.2 • Effective Dec 2026',
    summary: 'Front-desk intake, billing integrity, reminder calls, and patient privacy terms.',
    clauses: [
      { title: '1. Accurate Patient Identity & Registration', body: 'Verify patient full name, age, gender, and contact details before creating an appointment. Once a Pathologist signs a report, patient identity details are locked and cannot be casually edited.' },
      { title: '2. Payment Collection & Pending Dues Policy', body: 'All appointments default to Pending payment unless full or partial payment is collected at booking. Pathologist sign-off and patient report delivery remain locked until 100% of pending dues are cleared and recorded with a valid payment mode.' },
      { title: '3. Friendly Reminder Calls & Calendar Accuracy', body: 'Call patients with scheduled bookings to confirm attendance, reschedule to an open 30-minute slot if requested, or cancel promptly so unused doctor slots return to available inventory.' },
      { title: '4. Confidentiality & Data Protection', body: 'Never share patient contact details, invoices, or diagnostic information with unauthorized third parties. All billing and check-in actions are permanently logged in the Activity & Audit History.' }
    ]
  },
  CLINICIAN: {
    version: 'v1.2 • Effective Dec 2026',
    summary: 'Clinical laboratory testing, sample quality verification, and urgent result escalation terms.',
    clauses: [
      { title: '1. Department Isolation & Authorized Scope', body: 'You may only access and submit reports for Clinical department test orders assigned to your worklist. Attempting to access or modify Biopsy reports or Pathologist sign-offs is strictly prohibited.' },
      { title: '2. Sample Barcode & Quality Verification', body: 'Verify every tube barcode and sample quality before running tests. If a specimen is hemolyzed, clotted, or insufficient, flag a Sample Quality Issue immediately and request a fresh re-collection.' },
      { title: '3. Urgent Critical Result Escalation', body: 'When a parameter triggers an Urgent Critical Result Alert (e.g., severe anemia or critical blood glucose), verify the reading, notify the responsible doctor immediately, and log read-back confirmation.' },
      { title: '4. Version History & Correction Isolation', body: 'Submitted reports are locked. You may edit a submitted report only if a Pathologist issues a test-specific correction request, which preserves prior versions in the audit trail.' }
    ]
  },
  BIOPSY: {
    version: 'v1.2 • Effective Dec 2026',
    summary: 'Histopathology specimen custody, slide imaging attachments, and versioned reporting terms.',
    clauses: [
      { title: '1. Specimen Custody & Accession Accuracy', body: 'Confirm the sample accession ID, collection timestamp, cold-chain integrity, and formalin fixation status before entering gross or microscopic observations.' },
      { title: '2. Supporting Slide Imagery & File Standards', body: 'Attach only verified micrographs or histopathology documents in approved formats (PDF, JPG, PNG up to 5 MB), linked accurately to the patient, appointment, sample, and report version.' },
      { title: '3. Independent Biopsy Workflow', body: 'Biopsy reports remain isolated from Clinical department worklists. Submitting a biopsy report never triggers patient notification until all ordered tests are reviewed and signed off.' },
      { title: '4. Correction Resubmission & Traceability', body: 'When a Pathologist requests a biopsy correction, update only the flagged case and resubmit as a new version while unaffected reports stay preserved and locked.' }
    ]
  },
  PATHOLOGIST: {
    version: 'v1.2 • Effective Dec 2026',
    summary: 'Complete-case review, isolated correction requests, payment-gated sign-off, and report immutability terms.',
    clauses: [
      { title: '1. Complete-Case Eligibility Rule', body: 'You review appointments only after every ordered Clinical and Biopsy test for that visit has been submitted. Never issue partial consolidated sign-offs on incomplete appointments.' },
      { title: '2. Test-Specific Correction Isolation', body: 'When a specific test requires clarification, return only that test with a clear mandatory reason. All other verified reports in the appointment remain preserved and locked.' },
      { title: '3. Single Consolidated Sign-Off & Payment Gate', body: 'One digital sign-off approves the entire consolidated appointment report. Sign-off is enabled only when all corrections are resolved and full payment has been cleared.' },
      { title: '4. Immutability & Doctor Correlation', body: 'Once signed, reports are locked as tamper-proof records and routed automatically to the assigned Doctor for inspection correlation before patient release.' }
    ]
  },
  DOCTOR: {
    version: 'v1.2 • Effective Dec 2026',
    summary: 'Doctor onboarding credential truthfulness, patient inspection correlation, and clinical approval terms.',
    clauses: [
      { title: '1. Authentic Medical Registration & Credentials', body: 'You confirm that your NMC / State Medical Council registration number, medical degrees, specialization, and uploaded certificates submitted for Admin approval are genuine and active.' },
      { title: '2. Pre-Lab Patient Inspection Notes', body: 'Provide accurate physical examination and clinical history notes for assigned patients so lab technicians and Pathologists can correlate findings accurately.' },
      { title: '3. Final Report Verification & Discrepancy Return', body: 'Review Pathologist-signed reports against your patient inspection findings. Approve only when clinically consistent; if a mismatch exists, use Return to Pathologist before the report reaches the patient.' },
      { title: '4. Patient Privacy & Responsible Access', body: 'Access only reports for patients assigned to you and safeguard all diagnostic notifications received via Email or WhatsApp.' }
    ]
  },
  ADMIN: {
    version: 'v1.2 • Effective Dec 2026',
    summary: 'Doctor credentialing governance, operational oversight, and healthcare data compliance terms.',
    clauses: [
      { title: '1. Impartial Doctor Credentialing', body: 'Verify every onboarding doctor’s medical council registration and uploaded certificates before approving. Always record a clear, actionable reason whenever rejecting an application.' },
      { title: '2. Operational & Safety Oversight', body: 'Monitor the live cross-persona operational pipeline, billing dues, and unacknowledged Urgent Critical Result Alerts to ensure timely patient care.' },
      { title: '3. Role-Protected Access & Audit Governance', body: 'Enforce strict separation of duties across all 7 roles and preserve the Activity & Audit History for quality assurance and accreditation reviews.' },
      { title: '4. Cloud Sync & Data Security', body: 'Protect database access credentials and follow applicable Indian healthcare privacy and data-protection standards for all stored patient records.' }
    ]
  },
  PATIENT: {
    version: 'v1.2 • Effective Dec 2026',
    summary: 'Appointment booking, fasting prep, billing dues, report privacy, and clinical guidance terms.',
    clauses: [
      { title: '1. Appointment Scheduling & 30-Minute Slots', body: 'Appointments booked through the Patient Portal reserve a dedicated 30-minute slot with your chosen doctor. You may cancel unstarted bookings online anytime, or ask Reception to reschedule during your friendly reminder call.' },
      { title: '2. Test Preparation & Fasting Guidelines', body: 'Accurate lab results depend on following the fasting and pre-test preparation checklist (such as 10–12 hours fasting for Lipid Profile and Fasting Blood Sugar).' },
      { title: '3. Payment Clearance & Report Release', body: 'All pending lab dues must be cleared in full before your Smart Report can be downloaded or sent to your Email and WhatsApp. Reports also require Pathologist sign-off and Doctor approval before release.' },
      { title: '4. Privacy & Medical Disclaimer', body: 'For your privacy, sensitive test numbers are never placed in ordinary SMS or WhatsApp text messages. Diagnostic reports are meant to support—not replace—consultation with a qualified physician.' }
    ]
  }
};

function renderTermsView() {
  const role = ROLES[state.currentRole];
  const terms = PERSONA_TERMS[state.currentRole];
  if (!role || !terms) {
    return `<div class="p-8 text-center text-stone-500 text-sm">Sign in to view your Terms &amp; Conditions.</div>`;
  }

  const acc = getCurrentUserAccount();
  const key = `${state.currentRole}|${acc ? acc.email.toLowerCase() : 'default'}`;
  const acceptedAt = (state.termsAcceptances && state.termsAcceptances[key]) || null;

  return `
    <div class="max-w-3xl mx-auto space-y-5 fade-in">
      <!-- Header Banner -->
      <div class="bg-white rounded-2xl border border-orange-100 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-lg font-bold text-stone-900">${escapeHtml(role.label)} Terms &amp; Conditions</h2>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold border ${role.badge}">${escapeHtml(terms.version)}</span>
          </div>
          <p class="text-xs text-stone-500 mt-1">${escapeHtml(terms.summary)}</p>
        </div>
        ${acceptedAt ? `
          <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
            ✓ Accepted on ${escapeHtml(acceptedAt)}
          </span>
        ` : `
          <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
            Pending Acknowledgement
          </span>
        `}
      </div>

      <!-- Terms Clauses -->
      <div class="bg-white rounded-2xl border border-stone-200 shadow-sm divide-y divide-stone-100 overflow-hidden">
        ${terms.clauses.map(c => `
          <div class="p-5 space-y-1.5">
            <h3 class="text-sm font-bold text-stone-900">${escapeHtml(c.title)}</h3>
            <p class="text-xs text-stone-600 leading-relaxed">${escapeHtml(c.body)}</p>
          </div>
        `).join('')}

        <div class="p-5 bg-orange-50/40 flex flex-wrap items-center justify-between gap-3">
          <div class="text-xs text-stone-600">
            Applies to: <strong>${escapeHtml(acc ? acc.name : role.userName)}</strong> (${escapeHtml(role.label)}) • ${escapeHtml(LAB_INFO.name)}
          </div>
          ${acceptedAt ? `
            <span class="text-xs font-semibold text-emerald-700">You have accepted these terms.</span>
          ` : `
            <button type="button" data-action="accept-persona-terms" class="px-4 py-2 rounded-xl text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 shadow-sm">
              I Read &amp; Accept Terms
            </button>
          `}
        </div>
      </div>
    </div>
  `;
}
