// Module: Core Workflow Engine, RBAC Authorization & State Mutations
function nowTimestamp() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function addAudit(action, record, details) {
    const roleObj = ROLES[state.currentRole] || { userName: 'System', label: 'System' };
    state.auditLogs.unshift({
      id: 'AUD-' + (100 + state.auditLogs.length + 1),
      timestamp: nowTimestamp(),
      actor: roleObj.userName,
      role: roleObj.label,
      action,
      record,
      details
    });
    if (typeof scheduleSupabaseAutoSync === 'function') scheduleSupabaseAutoSync();
  }

  function showToast(message, type = 'success') {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const colors = {
      success: 'bg-emerald-900 text-white border-emerald-700',
      error: 'bg-rose-900 text-white border-rose-700',
      info: 'bg-slate-900 text-white border-slate-700',
      warning: 'bg-amber-900 text-white border-amber-700'
    };
    const el = document.createElement('div');
    el.className = `pointer-events-auto border rounded-lg shadow-lg px-4 py-3 text-sm flex items-start gap-2.5 fade-in ${colors[type] || colors.info}`;
    el.innerHTML = `<span class="mt-0.5 shrink-0">${type === 'error' ? '✕' : type === 'warning' ? '⚠' : '✓'}</span><span class="leading-snug">${escapeHtml(message)}</span>`;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, 3600);
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getPatient(patientId) {
    return state.patients.find(p => p.id === patientId);
  }

  function getAppointment(aptId) {
    return state.appointments.find(a => a.id === aptId);
  }

  // Derive Appointment Status strictly from individual test report states + review/release events (Section 10.2)
  function deriveAppointmentStatus(apt) {
    if (apt.cancelled) return 'Cancelled';
    if (apt.releasedAt) return 'Released';
    if (apt.signature && apt.doctorApproval && apt.doctorApproval.status === 'Pending Doctor Approval') return 'Awaiting Doctor Approval';
    if (apt.signature) return 'Signed';
    const statuses = apt.orders.map(o => o.status);
    if (statuses.some(s => s === 'Correction Required')) return 'Correction Required';
    const allComplete = statuses.length > 0 && statuses.every(s => ['Submitted', 'Resubmitted', 'Approved', 'Locked'].includes(s));
    if (allComplete) {
      if (statuses.some(s => s === 'Resubmitted')) return 'Resubmitted for Review';
      if (apt.reviewStarted) return 'Under Pathologist Review';
      return 'Ready for Pathologist Review';
    }
    const anyStarted = statuses.some(s => ['In Progress', 'Draft', 'Submitted', 'Resubmitted', 'Locked'].includes(s));
    const anySubmitted = statuses.some(s => ['Submitted', 'Resubmitted', 'Locked'].includes(s));
    if (anySubmitted) return 'Awaiting Reports';
    if (anyStarted) return 'Processing';
    return 'Booked';
  }

  // Critical Rule 8.2: Is appointment eligible for Pathologist review queue?
  function isEligibleForPathologist(apt) {
    const status = deriveAppointmentStatus(apt);
    return [
      'Ready for Pathologist Review',
      'Under Pathologist Review',
      'Correction Required',
      'Resubmitted for Review',
      'Awaiting Doctor Approval',
      'Signed',
      'Released'
    ].includes(status);
  }

  // RBAC: Filter appointments visible to logged-in role (Section 3, 5.1, 8.2)
  function getAuthorizedAppointments(role) {
    if (role === 'RECEPTIONIST' || role === 'ADMIN') return state.appointments;
    if (role === 'CLINICIAN') return state.appointments.filter(a => a.orders.some(o => o.department === 'Clinical'));
    if (role === 'BIOPSY') return state.appointments.filter(a => a.orders.some(o => o.department === 'Biopsy'));
    if (role === 'PATHOLOGIST') return state.appointments.filter(a => isEligibleForPathologist(a));
    if (role === 'PATIENT') return state.appointments.filter(a => a.patientId === state.currentPatientId);
    return [];
  }

  // RBAC: Filter test orders visible/editable for a role inside an appointment
  function getRoleOrders(apt, role) {
    if (role === 'CLINICIAN') return apt.orders.filter(o => o.department === 'Clinical');
    if (role === 'BIOPSY') return apt.orders.filter(o => o.department === 'Biopsy');
    return apt.orders;
  }

  // Check if order is editable by current role
  function canEditOrder(apt, order, role) {
    if (apt.signature) return false; // Immutable after sign-off
    if (role === 'CLINICIAN' && order.department !== 'Clinical') return false;
    if (role === 'BIOPSY' && order.department !== 'Biopsy') return false;
    if (role !== 'CLINICIAN' && role !== 'BIOPSY') return false;
    return ['Assigned', 'Pending', 'In Progress', 'Draft', 'Correction Required'].includes(order.status);
  }

  // Strict authorization gate
  function assertAuthorized(allowedRoles, actionLabel) {
    if (!allowedRoles.includes(state.currentRole)) {
      addAudit('Unauthorized Action Blocked', actionLabel, `Role ${state.currentRole} attempted unauthorized operation.`);
      showToast(`Access denied: Your role cannot perform "${actionLabel}".`, 'error');
      return false;
    }
    return true;
  }

  // Status badge styling helper
  function statusBadge(status) {
    const map = {
      'Booked': 'bg-slate-100 text-slate-700 border-slate-200',
      'Assigned': 'bg-slate-100 text-slate-700 border-slate-200',
      'Pending': 'bg-slate-100 text-slate-700 border-slate-200',
      'Processing': 'bg-sky-50 text-sky-700 border-sky-200',
      'In Progress': 'bg-sky-50 text-sky-700 border-sky-200',
      'Awaiting Reports': 'bg-amber-50 text-amber-700 border-amber-200',
      'Draft': 'bg-amber-50 text-amber-700 border-amber-200',
      'Submitted': 'bg-teal-50 text-teal-700 border-teal-200',
      'Ready for Pathologist Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',
      'Under Pathologist Review': 'bg-violet-50 text-violet-700 border-violet-200',
      'Correction Required': 'bg-rose-50 text-rose-700 border-rose-200',
      'Resubmitted': 'bg-cyan-50 text-cyan-700 border-cyan-200',
      'Resubmitted for Review': 'bg-cyan-50 text-cyan-700 border-cyan-200',
      'Pending Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',
      'Awaiting Doctor Approval': 'bg-cyan-50 text-cyan-800 border-cyan-300',
      'Pending Doctor Approval': 'bg-cyan-50 text-cyan-800 border-cyan-300',
      'Rejected': 'bg-rose-50 text-rose-700 border-rose-200',
      'Cancelled': 'bg-stone-100 text-stone-600 border-stone-300',
      'Approved': 'bg-emerald-50 text-emerald-700 border-emerald-200',
      'Locked': 'bg-slate-100 text-slate-600 border-slate-300',
      'Signed': 'bg-emerald-50 text-emerald-800 border-emerald-300',
      'Released': 'bg-emerald-600 text-white border-emerald-700'
    };
    const cls = map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
    return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls} whitespace-nowrap">${escapeHtml(status)}</span>`;
  }

  function deptBadge(dept) {
    if (dept === 'Clinical') return `<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-teal-50 text-teal-700 border border-teal-200">Clinical</span>`;
    if (dept === 'Biopsy') return `<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">Biopsy</span>`;
    return `<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700">${escapeHtml(dept)}</span>`;
  }

  function checkNumericFlag(param, val) {
    if (param.type !== 'number' || val === '' || val === null || val === undefined) return null;
    const num = parseFloat(val);
    if (isNaN(num)) return null;
    if (param.panicLow !== undefined && param.panicLow > 0 && num <= param.panicLow) {
      return { label: 'CRITICAL LOW', critical: true, cls: 'text-white bg-rose-700 border-rose-800' };
    }
    if (param.panicHigh !== undefined && num >= param.panicHigh) {
      return { label: 'CRITICAL HIGH', critical: true, cls: 'text-white bg-rose-700 border-rose-800' };
    }
    if (num < param.min) return { label: 'LOW', critical: false, cls: 'text-sky-700 bg-sky-50 border-sky-200' };
    if (num > param.max) return { label: 'HIGH', critical: false, cls: 'text-rose-700 bg-rose-50 border-rose-200' };
    return { label: 'NORMAL', critical: false, cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
  }

function verifyBarcodeScan(aptId, orderId) {
    const apt = getAppointment(aptId);
    const order = apt && apt.orders.find(o => o.id === orderId);
    if (!apt || !order) return;
    order.barcodeScanned = true;
    addAudit('Smart Barcode Verified', `${order.sampleId} / ${apt.id}`, `Scanned and verified pre-analytical sample barcode for ${TEST_MASTER[order.testCode].name}.`);
    showToast(`Barcode ${order.sampleId} verified & linked to ${apt.id}.`, 'success');
    render();
  }

// Redcliffe-inspired Wellness / Clinical Parameter Health Score (0-100) for Smart Report
  function computeClinicalHealthScore(apt) {
    let totalParams = 0;
    let normalParams = 0;
    apt.orders.filter(o => o.department === 'Clinical').forEach(order => {
      const tm = TEST_MASTER[order.testCode];
      const latest = order.versions[order.versions.length - 1] || order.currentDraft;
      if (!latest || !latest.values) return;
      tm.parameters.filter(p => p.type === 'number').forEach(p => {
        const val = latest.values[p.key];
        if (val !== '' && val !== undefined && val !== null) {
          totalParams++;
          const fl = checkNumericFlag(p, val);
          if (fl && fl.label === 'NORMAL') normalParams++;
        }
      });
    });
    if (totalParams === 0) return null;
    const score = Math.round((normalParams / totalParams) * 100);
    return { score, normalParams, totalParams };
  }

function confirmSampleRejection(aptId, orderId) {
    if (!assertAuthorized(['CLINICIAN', 'BIOPSY'], 'Confirm Sample Rejection')) return;
    const apt = getAppointment(aptId);
    const order = apt && apt.orders.find(o => o.id === orderId);
    const reasonEl = document.getElementById('reject-sample-reason');
    if (!apt || !order || !reasonEl) return;
    order.sampleRejected = { reason: reasonEl.value, flaggedAt: nowTimestamp(), flaggedBy: ROLES[state.currentRole].userName };
    order.barcodeScanned = false;
    addAudit('Sample Rejected (Re-Collection Requested)', `${order.sampleId} / ${apt.id}`, `Reason: ${reasonEl.value}. Priority re-collection requested.`);
    closeModal();
    showToast(`Sample ${order.sampleId} flagged (${reasonEl.value}). Re-collection requested.`, 'warning');
    render();
  }

  function logSampleRecollection(aptId, orderId) {
    if (!assertAuthorized(['RECEPTIONIST', 'CLINICIAN', 'BIOPSY'], 'Log Sample Re-Collection')) return;
    const apt = getAppointment(aptId);
    const order = apt && apt.orders.find(o => o.id === orderId);
    if (!apt || !order) return;
    const oldId = order.sampleId;
    order.sampleId = oldId.replace(/-R\d+$/, '') + '-R2';
    order.sampleRejected = null;
    order.barcodeScanned = true;
    order.receivedDate = nowTimestamp();
    addAudit('Sample Re-Collected & Barcoded', `${order.sampleId} / ${apt.id}`, `Replaced rejected sample ${oldId} with fresh cold-chain verified barcode ${order.sampleId}.`);
    showToast(`Fresh sample ${order.sampleId} logged and barcode verified.`, 'success');
    render();
  }

function loginAs(roleId) {
    if (!ROLES[roleId]) return;
    state.currentRole = roleId;
    state.currentView = roleId === 'DOCTOR' ? 'doctor-portal' : roleId === 'ADMIN' ? 'admin-doctors' : roleId === 'PATIENT' ? 'patient-portal' : 'dashboard';
    state.selectedAppointmentId = null;
    state.selectedOrderId = null;
    state.filters = { search: '', status: 'ALL', department: 'ALL' };
    state.mobileMenuOpen = false;
    addAudit('User Login', `Session (${ROLES[roleId].label})`, `${ROLES[roleId].userName} signed in with ${ROLES[roleId].label} permissions.`);
    render();
    showToast(`Signed in as ${ROLES[roleId].userName} (${ROLES[roleId].label})`, 'info');
  }

  function logout() {
    state.currentRole = null;
    state.currentView = 'dashboard';
    state.selectedAppointmentId = null;
    state.selectedOrderId = null;
    render();
  }

  function navigate(view, aptId = null, orderId = null) {
    state.currentView = view;
    if (aptId !== null) state.selectedAppointmentId = aptId;
    if (orderId !== null) state.selectedOrderId = orderId;
    else if (view !== 'detail') state.selectedOrderId = null;
    state.mobileMenuOpen = false;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Receptionist: Register patient & book appointment
  function handleBookAppointment(e) {
    e.preventDefault();
    if (!assertAuthorized(['RECEPTIONIST'], 'Book Appointment')) return;
    const form = e.target;
    const mode = form.patientMode.value;
    let patientId = form.existingPatientId ? form.existingPatientId.value : '';

    if (mode === 'new') {
      const name = form.newName.value.trim();
      const age = parseInt(form.newAge.value, 10);
      const gender = form.newGender.value;
      const phone = form.newPhone.value.trim();
      const email = form.newEmail.value.trim();
      if (!name || !age || age < 1 || age > 120 || !phone) {
        showToast('Please enter valid patient name, age (1–120), and phone number.', 'error');
        return;
      }
      patientId = 'PT-' + (1000 + state.patients.length + 1);
      state.patients.push({
        id: patientId, name, age, gender, phone, email: email || 'patient@example.in', city: 'Bengaluru', bloodGroup: form.newBloodGroup.value || 'O+'
      });
      addAudit('Patient Registered', patientId, `Registered new patient ${name} (${age}${gender[0]}).`);
    }

    const selectedTests = Array.from(form.querySelectorAll('input[name="testCodes"]:checked')).map(cb => cb.value);
    if (selectedTests.length === 0) {
      showToast('Select at least one test to book the appointment.', 'error');
      return;
    }

    const aptNum = String(state.appointments.length + 1).padStart(3, '0');
    const aptId = `APT-2026-${aptNum}`;
    const assignedDoc = autoAssignDoctorForTests(selectedTests, form.assignedDoctorId ? form.assignedDoctorId.value : '');
    const refDoc = form.referringDoctor.value.trim() || (assignedDoc ? `${assignedDoc.fullName} (${assignedDoc.specialization})` : 'Walk-In Consultation (Auto-Assigned)');
    const paymentStatus = form.paymentStatus.value;
    const paymentMode = paymentStatus === 'Pending' ? null : (form.paymentMode ? form.paymentMode.value : 'UPI');
    const transactionRef = form.transactionRef ? form.transactionRef.value.trim() : '';
    const paymentNotes = form.paymentNotes ? form.paymentNotes.value.trim() : '';
    const clinicalHistory = form.clinicalHistory.value.trim();
    const collectionMode = form.collectionMode ? form.collectionMode.value : 'Walk-in Lab';
    const phlebotomist = collectionMode === 'Home Collection' ? (form.phlebotomistName && form.phlebotomistName.value.trim() ? form.phlebotomistName.value.trim() : 'Raghavendra K. (60-Min Cold-Chain)') : null;
    const rxInput = document.getElementById('rx-upload-input');
    const prescriptionFile = rxInput && rxInput.files && rxInput.files[0] ? rxInput.files[0].name : null;

    let totalAmount = 0;
    const orders = selectedTests.map((code, idx) => {
      const tm = TEST_MASTER[code];
      totalAmount += tm.price;
      const ordId = 'ORD-' + String(Math.floor(100 + Math.random() * 899)) + idx;
      const sampleId = tm.department === 'Biopsy'
        ? `ACC-BP-2026-${110 + state.appointments.length + idx}`
        : `SMP-26-${String(20 + state.appointments.length + idx).padStart(3, '0')}`;
      return {
        id: ordId,
        testCode: code,
        department: tm.department,
        sampleId,
        collectionDate: nowTimestamp(),
        receivedDate: nowTimestamp(),
        clinicalHistory: tm.department === 'Biopsy' ? (clinicalHistory || 'Clinical history pending referring physician note.') : undefined,
        status: 'Pending',
        currentDraft: tm.department === 'Clinical'
          ? { values: {}, observations: '' }
          : { gross: '', microscopic: '', stains: '', observations: '', attachments: [] },
        versions: [],
        correctionRequests: []
      };
    });

    const customDiscount = selectedTests.length >= 3 ? Math.round(totalAmount * 0.10) : 0;
    const netTotal = totalAmount - customDiscount;
    const rawPaid = form.amountPaid ? parseFloat(form.amountPaid.value) : 0;
    let finalPayStatus = paymentStatus;
    let amountPaid = 0;
    if (finalPayStatus === 'Paid') {
      amountPaid = netTotal;
    } else if (finalPayStatus === 'Pending') {
      amountPaid = 0;
    } else {
      if (isNaN(rawPaid) || rawPaid <= 0) {
        showToast('For Partial payment, enter an amount received greater than ₹0.', 'error');
        return;
      }
      if (rawPaid >= netTotal) {
        finalPayStatus = 'Paid';
        amountPaid = netTotal;
      } else {
        amountPaid = rawPaid;
      }
    }
    const balanceDue = Math.max(0, netTotal - amountPaid);

    const newApt = {
      id: aptId,
      patientId,
      date: nowTimestamp().split(' ')[0],
      bookingSource: collectionMode === 'Home Collection' ? 'Home Sample Collection (60-Min Slot)' : 'Walk-in Reception',
      collectionMode,
      phlebotomist,
      prescriptionFile,
      assignedDoctorId: assignedDoc ? assignedDoc.id : null,
      referringDoctor: refDoc,
      paymentStatus: finalPayStatus,
      paymentMode: finalPayStatus === 'Pending' ? null : paymentMode,
      amountPaid,
      balanceDue,
      transactionRef,
      paymentNotes,
      paidAt: finalPayStatus === 'Paid' ? nowTimestamp() : null,
      totalAmount: netTotal,
      reviewStarted: false,
      reminder: null,
      pathologistReview: { keyFindings: '', interpretation: '', recommendations: '', testComments: {} },
      signature: null,
      releasedAt: null,
      releasedBy: null,
      notifications: [],
      orders
    };

    state.appointments.unshift(newApt);
    addAudit('Appointment Created & Doctor Assigned', `${aptId} (${patientId})`, `Booked ${selectedTests.length} test(s): ${selectedTests.join(', ')}. Auto-assigned ${refDoc}. Payment: ${paymentStatus}${paymentMode ? ' via ' + paymentMode : ''} (Paid ₹${amountPaid}, Due ₹${balanceDue}${transactionRef ? ', Ref: ' + transactionRef : ''}).`);
    showToast(`Appointment ${aptId} created & assigned to ${refDoc}.`, 'success');
    navigate('detail', aptId);
  }

  // Clinician: Save Draft or Submit Clinical Report
  function saveClinicalOrder(aptId, orderId, isSubmit) {
    if (!assertAuthorized(['CLINICIAN'], isSubmit ? 'Submit Clinical Report' : 'Save Clinical Draft')) return;
    const apt = getAppointment(aptId);
    const order = apt && apt.orders.find(o => o.id === orderId);
    if (!order || !canEditOrder(apt, order, state.currentRole)) {
      showToast('This report is locked and cannot be edited.', 'error');
      return;
    }

    const tm = TEST_MASTER[order.testCode];
    const values = {};
    const errors = [];

    tm.parameters.forEach(p => {
      const el = document.getElementById(`param-${p.key}`);
      const val = el ? el.value.trim() : '';
      values[p.key] = val;
      if (isSubmit && p.required && !val) {
        errors.push(`${p.label} is mandatory.`);
      }
      if (val && p.type === 'number') {
        const num = parseFloat(val);
        if (isNaN(num) || num < p.validMin || num > p.validMax) {
          errors.push(`${p.label} must be between ${p.validMin} and ${p.validMax} ${p.unit}.`);
        }
      }
    });

    const obsEl = document.getElementById('clinical-observations');
    const observations = obsEl ? obsEl.value.trim() : '';

    if (isSubmit && errors.length > 0) {
      showToast(errors[0], 'error');
      const errBox = document.getElementById('form-validation-errors');
      if (errBox) {
        errBox.classList.remove('hidden');
        errBox.innerHTML = `<div class="font-semibold mb-1">Please fix the following before submitting:</div><ul class="list-disc pl-4 space-y-0.5">${errors.map(er => `<li>${escapeHtml(er)}</li>`).join('')}</ul>`;
      }
      return;
    }

    order.currentDraft = { values, observations };

    if (!isSubmit) {
      if (order.status !== 'Correction Required') order.status = 'Draft';
      addAudit('Clinical Draft Saved', `${order.id} / ${apt.id}`, `Saved draft for ${tm.name}.`);
      showToast(`Draft saved for ${tm.name}.`, 'info');
      render();
      return;
    }

    const wasCorrection = order.status === 'Correction Required';
    const nextVersion = order.versions.length + 1;
    order.versions.push({
      version: nextVersion,
      submittedAt: nowTimestamp(),
      submittedBy: ROLES.CLINICIAN.userName,
      values: { ...values },
      observations
    });

    if (wasCorrection) {
      order.status = 'Resubmitted';
      order.correctionRequests.forEach(cr => { if (!cr.resolved) { cr.resolved = true; cr.resolvedAt = nowTimestamp(); } });
      addAudit('Corrected Clinical Report Resubmitted', `${order.id} / ${apt.id}`, `Resubmitted ${tm.name} as Version ${nextVersion}.`);
    } else {
      order.status = 'Submitted';
      addAudit('Clinical Report Submitted', `${order.id} / ${apt.id}`, `Submitted ${tm.name} (Version ${nextVersion}).`);
    }

    const eligible = isEligibleForPathologist(apt);
    showToast(
      eligible
        ? `${tm.name} submitted (v${nextVersion}). All ordered tests are complete — appointment is now in the Pathologist Review Queue!`
        : `${tm.name} submitted (v${nextVersion}). Appointment awaits remaining department report(s).`,
      'success'
    );
    render();
  }

  // Biopsy: Attachment upload validation (PDF, JPG, PNG; max 5MB)
  function handleBiopsyAttachmentAdd(aptId, orderId) {
    if (!assertAuthorized(['BIOPSY'], 'Upload Biopsy Attachment')) return;
    const apt = getAppointment(aptId);
    const order = apt && apt.orders.find(o => o.id === orderId);
    if (!order || !canEditOrder(apt, order, state.currentRole)) {
      showToast('Report is locked; attachments cannot be modified.', 'error');
      return;
    }
    const fileInput = document.getElementById('biopsy-file-input');
    const file = fileInput && fileInput.files && fileInput.files[0];
    if (!file) {
      showToast('Choose a file first to attach.', 'warning');
      return;
    }
    const allowedExt = ['.pdf', '.jpg', '.jpeg', '.png'];
    const lowerName = file.name.toLowerCase();
    const validType = allowedExt.some(ext => lowerName.endsWith(ext));
    if (!validType) {
      showToast('Unsupported file type. Only PDF, JPG, and PNG files are permitted.', 'error');
      fileInput.value = '';
      return;
    }
    const sizeKB = Math.max(1, Math.round(file.size / 1024));
    if (file.size > 5 * 1024 * 1024) {
      showToast('File exceeds the 5 MB maximum upload limit and was rejected.', 'error');
      fileInput.value = '';
      return;
    }
    // Preserve current text fields before re-rendering
    captureBiopsyDraftInputs(order);
    order.currentDraft.attachments.push({
      id: 'ATT-' + String(Math.floor(100 + Math.random() * 899)),
      name: file.name,
      type: file.type || 'application/octet-stream',
      sizeKB,
      uploadedAt: nowTimestamp(),
      reportVersion: order.versions.length + 1
    });
    addAudit('Biopsy Attachment Linked', `${order.id} / ${apt.id}`, `Linked ${file.name} (${sizeKB} KB) to sample ${order.sampleId}.`);
    showToast(`Attached ${file.name} to sample ${order.sampleId}.`, 'success');
    render();
  }

  function addSampleBiopsySlide(aptId, orderId) {
    if (!assertAuthorized(['BIOPSY'], 'Attach Sample Slide')) return;
    const apt = getAppointment(aptId);
    const order = apt && apt.orders.find(o => o.id === orderId);
    if (!order || !canEditOrder(apt, order, state.currentRole)) return;
    captureBiopsyDraftInputs(order);
    const fname = `${order.sampleId}_40x_Micrograph_v${order.versions.length + 1}.jpg`;
    order.currentDraft.attachments.push({
      id: 'ATT-' + String(Math.floor(100 + Math.random() * 899)),
      name: fname,
      type: 'image/jpeg',
      sizeKB: 384,
      uploadedAt: nowTimestamp(),
      reportVersion: order.versions.length + 1
    });
    addAudit('Biopsy Attachment Linked', `${order.id} / ${apt.id}`, `Attached sample slide ${fname} to ${order.sampleId}.`);
    showToast(`Attached ${fname}.`, 'success');
    render();
  }

  function removeBiopsyAttachment(aptId, orderId, attId) {
    if (!assertAuthorized(['BIOPSY'], 'Remove Attachment')) return;
    const apt = getAppointment(aptId);
    const order = apt && apt.orders.find(o => o.id === orderId);
    if (!order || !canEditOrder(apt, order, state.currentRole)) return;
    captureBiopsyDraftInputs(order);
    order.currentDraft.attachments = order.currentDraft.attachments.filter(a => a.id !== attId);
    render();
  }

  function captureBiopsyDraftInputs(order) {
    const gross = document.getElementById('biopsy-gross');
    const micro = document.getElementById('biopsy-microscopic');
    const stains = document.getElementById('biopsy-stains');
    const obs = document.getElementById('biopsy-observations');
    if (gross) order.currentDraft.gross = gross.value;
    if (micro) order.currentDraft.microscopic = micro.value;
    if (stains) order.currentDraft.stains = stains.value;
    if (obs) order.currentDraft.observations = obs.value;
  }

  // Biopsy: Save Draft or Submit Report
  function saveBiopsyOrder(aptId, orderId, isSubmit) {
    if (!assertAuthorized(['BIOPSY'], isSubmit ? 'Submit Biopsy Report' : 'Save Biopsy Draft')) return;
    const apt = getAppointment(aptId);
    const order = apt && apt.orders.find(o => o.id === orderId);
    if (!order || !canEditOrder(apt, order, state.currentRole)) {
      showToast('This biopsy report is locked and cannot be modified.', 'error');
      return;
    }

    captureBiopsyDraftInputs(order);
    const d = order.currentDraft;
    const errors = [];
    if (isSubmit) {
      if (!d.gross.trim()) errors.push('Gross Examination is required.');
      if (!d.microscopic.trim()) errors.push('Microscopic Findings are required.');
      if (!d.observations.trim()) errors.push('Impression / Observations are required.');
    }
    if (isSubmit && errors.length > 0) {
      showToast(errors[0], 'error');
      const errBox = document.getElementById('form-validation-errors');
      if (errBox) {
        errBox.classList.remove('hidden');
        errBox.innerHTML = `<div class="font-semibold mb-1">Please complete required biopsy fields:</div><ul class="list-disc pl-4 space-y-0.5">${errors.map(er => `<li>${escapeHtml(er)}</li>`).join('')}</ul>`;
      }
      return;
    }

    const tm = TEST_MASTER[order.testCode];
    if (!isSubmit) {
      if (order.status !== 'Correction Required') order.status = 'Draft';
      addAudit('Biopsy Draft Saved', `${order.id} / ${apt.id}`, `Saved biopsy draft for ${tm.name} (${order.sampleId}).`);
      showToast(`Biopsy draft saved for ${order.sampleId}.`, 'info');
      render();
      return;
    }

    const wasCorrection = order.status === 'Correction Required';
    const nextVersion = order.versions.length + 1;
    order.versions.push({
      version: nextVersion,
      submittedAt: nowTimestamp(),
      submittedBy: ROLES.BIOPSY.userName,
      gross: d.gross.trim(),
      microscopic: d.microscopic.trim(),
      stains: d.stains.trim(),
      observations: d.observations.trim(),
      attachments: d.attachments.map(a => ({ ...a }))
    });

    if (wasCorrection) {
      order.status = 'Resubmitted';
      order.correctionRequests.forEach(cr => { if (!cr.resolved) { cr.resolved = true; cr.resolvedAt = nowTimestamp(); } });
      addAudit('Corrected Biopsy Report Resubmitted', `${order.id} / ${apt.id}`, `Resubmitted ${tm.name} as Version ${nextVersion}.`);
    } else {
      order.status = 'Submitted';
      addAudit('Biopsy Report Submitted', `${order.id} / ${apt.id}`, `Submitted ${tm.name} (Version ${nextVersion}) with ${d.attachments.length} attachment(s).`);
    }

    const eligible = isEligibleForPathologist(apt);
    showToast(
      eligible
        ? `${tm.name} submitted (v${nextVersion}). Appointment is now eligible in the Pathologist Review Queue!`
        : `${tm.name} submitted (v${nextVersion}). Appointment awaits remaining department report(s).`,
      'success'
    );
    render();
  }

  // Pathologist: Open Review Workspace
  function openPathologistReview(aptId) {
    if (!assertAuthorized(['PATHOLOGIST'], 'Open Consolidated Review')) return;
    const apt = getAppointment(aptId);
    if (!apt || !isEligibleForPathologist(apt)) {
      showToast('Appointment is not eligible for review until all ordered test reports are submitted.', 'error');
      return;
    }
    if (!apt.reviewStarted && !apt.signature) {
      apt.reviewStarted = true;
      addAudit('Pathologist Review Started', apt.id, `Opened consolidated review workspace (${apt.orders.length} reports).`);
    }
    navigate('review', aptId);
  }

  // Pathologist: Save Review Notes
  function savePathologistNotes(aptId, silent = false) {
    if (!assertAuthorized(['PATHOLOGIST'], 'Save Review Findings')) return;
    const apt = getAppointment(aptId);
    if (!apt || apt.signature) return;
    const kf = document.getElementById('path-key-findings');
    const interp = document.getElementById('path-interpretation');
    const rec = document.getElementById('path-recommendations');
    if (kf) apt.pathologistReview.keyFindings = kf.value.trim();
    if (interp) apt.pathologistReview.interpretation = interp.value.trim();
    if (rec) apt.pathologistReview.recommendations = rec.value.trim();
    apt.orders.forEach(o => {
      const cEl = document.getElementById(`test-comment-${o.id}`);
      if (cEl) apt.pathologistReview.testComments[o.id] = cEl.value.trim();
    });
    if (typeof saveLocalAppState === 'function') saveLocalAppState();
    if (!silent) {
      addAudit('Pathologist Findings Saved', apt.id, 'Updated appointment-level findings and interpretation.');
      showToast('Consolidated review notes saved.', 'info');
      render();
    }
  }

  // Pathologist: Open Correction Request Modal (UI-013)
  function openCorrectionModal(aptId, orderId) {
    if (!assertAuthorized(['PATHOLOGIST'], 'Request Test Correction')) return;
    const apt = getAppointment(aptId);
    const order = apt && apt.orders.find(o => o.id === orderId);
    if (!apt || !order || apt.signature) return;
    savePathologistNotes(aptId, true);
    const tm = TEST_MASTER[order.testCode];
    const modalRoot = document.getElementById('modal-root');
    modalRoot.innerHTML = `
      <div class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 fade-in">
        <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-rose-50/70">
            <div>
              <h3 class="text-base font-semibold text-slate-900">Request Test-Specific Correction</h3>
              <p class="text-xs text-slate-600 mt-0.5">${escapeHtml(tm.name)} • ${escapeHtml(order.department)} Department</p>
            </div>
            <button data-action="close-modal" class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70">&times;</button>
          </div>
          <div class="p-6 space-y-4">
            <div class="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              <strong>Correction Isolation Rule:</strong> Only <strong>${escapeHtml(tm.name)}</strong> (${escapeHtml(order.id)}) will be returned to the <strong>${escapeHtml(order.department)}</strong> department. All other submitted reports in ${escapeHtml(apt.id)} will remain preserved and locked.
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1.5">Mandatory Correction Reason <span class="text-rose-600">*</span></label>
              <textarea id="correction-reason-input" rows="4" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500" placeholder="Specify exact parameter, stain, margin, or observation that requires correction..."></textarea>
            </div>
          </div>
          <div class="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2.5">
            <button data-action="close-modal" class="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50">Cancel</button>
            <button data-action="confirm-correction" data-apt="${escapeHtml(aptId)}" data-order="${escapeHtml(orderId)}" class="px-4 py-2 rounded-lg text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 shadow-sm">Return Report for Correction</button>
          </div>
        </div>
      </div>
    `;
  }

  function submitCorrectionRequest(aptId, orderId) {
    if (!assertAuthorized(['PATHOLOGIST'], 'Submit Correction Request')) return;
    const reasonEl = document.getElementById('correction-reason-input');
    const reason = reasonEl ? reasonEl.value.trim() : '';
    if (!reason) {
      showToast('A correction reason is mandatory.', 'error');
      return;
    }
    const apt = getAppointment(aptId);
    const order = apt && apt.orders.find(o => o.id === orderId);
    if (!apt || !order || apt.signature) return;

    // Correction Isolation: only target order becomes Correction Required; all other submitted/resubmitted orders become Locked/Preserved!
    apt.orders.forEach(o => {
      if (o.id === orderId) {
        o.status = 'Correction Required';
        o.correctionRequests.push({
          id: 'CR-' + String(Math.floor(100 + Math.random() * 899)),
          requestedBy: ROLES.PATHOLOGIST.userName,
          requestedAt: nowTimestamp(),
          reason,
          resolved: false
        });
      } else if (['Submitted', 'Resubmitted'].includes(o.status)) {
        o.status = 'Locked';
      }
    });

    const tm = TEST_MASTER[order.testCode];
    const preservedCount = apt.orders.filter(o => o.id !== orderId).length;
    addAudit('Correction Requested', `${order.id} / ${apt.id}`, `Returned ${tm.name} to ${order.department}. Reason: "${reason}". ${preservedCount} unaffected report(s) preserved & locked.`);
    closeModal();
    showToast(`Correction requested for ${tm.name}. ${preservedCount} unaffected report(s) preserved & locked.`, 'warning');
    render();
  }

  // Pathologist: Single Consolidated Sign-Off (Section 8.5)
  function performConsolidatedSignOff(aptId) {
    if (!assertAuthorized(['PATHOLOGIST'], 'Consolidated Appointment Sign-Off')) return;
    const apt = getAppointment(aptId);
    if (!apt) return;
    if (apt.signature) {
      showToast('This appointment is already signed and immutable.', 'error');
      return;
    }
    savePathologistNotes(aptId, true);

    if (apt.paymentStatus !== 'Paid') {
      addAudit('Sign-Off Blocked (Payment Pending)', apt.id, `Blocked Pathologist sign-off because payment status is ${apt.paymentStatus} (₹${apt.totalAmount} due).`);
      showToast(`Sign-off blocked: Payment is ${apt.paymentStatus} (₹${apt.totalAmount.toLocaleString('en-IN')} due). Receptionist must complete payment first.`, 'error');
      return;
    }
    const unresolved = apt.orders.filter(o => o.status === 'Correction Required');
    if (unresolved.length > 0) {
      showToast('Sign-off blocked: One or more test reports have an unresolved correction request.', 'error');
      return;
    }
    const incomplete = apt.orders.filter(o => !['Submitted', 'Resubmitted', 'Locked', 'Approved'].includes(o.status));
    if (incomplete.length > 0) {
      showToast('Sign-off blocked: Not all ordered test reports have been submitted.', 'error');
      return;
    }
    if (!apt.pathologistReview.keyFindings || !apt.pathologistReview.interpretation) {
      showToast('Please enter Consolidated Key Findings and Clinical Interpretation before signing off.', 'error');
      return;
    }

    const reportId = `RPT-${apt.id.replace('APT-', '')}-V1`;
    const code = 'MP-VER-' + Math.floor(1000 + Math.random() * 9000) + '-' + Math.random().toString(36).substring(2, 6).toUpperCase();
    apt.signature = {
      signedBy: ROLES.PATHOLOGIST.userName,
      credentials: ROLES.PATHOLOGIST.credentials,
      signedAt: nowTimestamp(),
      reportId,
      verificationCode: code
    };
    apt.orders.forEach(o => { o.status = 'Approved'; });
    const assignedDoc = (state.doctors || []).find(d => d.id === apt.assignedDoctorId)
      || autoAssignDoctorForTests(apt.orders.map(o => o.testCode));
    if (assignedDoc) {
      apt.assignedDoctorId = assignedDoc.id;
      apt.doctorApproval = {
        status: 'Pending Doctor Approval',
        doctorId: assignedDoc.id,
        doctorName: assignedDoc.fullName,
        doctorEmail: assignedDoc.email,
        notifiedAt: nowTimestamp(),
        inspectionNotes: '',
        approvedAt: null,
        approvedBy: null
      };
    }

    addAudit('Consolidated Sign-Off & Doctor Notified', apt.id, `Single sign-off by ${ROLES.PATHOLOGIST.userName}. Generated PDF ${reportId}. Notified assigned doctor ${assignedDoc ? assignedDoc.fullName : apt.referringDoctor} to verify against patient inspection report.`);
    showToast(`Appointment ${apt.id} signed! Assigned doctor ${assignedDoc ? assignedDoc.fullName : ''} notified for approval.`, 'success');
    navigate('pdf', aptId);
  }

  // Release Final Report & Trigger Patient Notifications (Section 9.2)
  function releaseFinalReport(aptId) {
    if (!assertAuthorized(['PATHOLOGIST', 'RECEPTIONIST'], 'Release Final Report')) return;
    const apt = getAppointment(aptId);
    if (!apt) return;
    if (apt.paymentStatus !== 'Paid') {
      showToast(`Release blocked: Payment is ${apt.paymentStatus}. Full payment is required before report release.`, 'error');
      return;
    }
    if (!apt.signature) {
      showToast('Release blocked: Appointment must be signed by the Pathologist first.', 'error');
      return;
    }
    if (apt.releasedAt) {
      showToast('Final report has already been released.', 'info');
      return;
    }

    const patient = getPatient(apt.patientId);
    const roleObj = ROLES[state.currentRole];
    apt.releasedAt = nowTimestamp();
    apt.releasedBy = roleObj.userName;

    // Trigger SMS & Email without sensitive diagnostic results in message text (Section 9.2)
    apt.notifications.push(
      {
        id: 'NTF-' + Math.floor(100 + Math.random() * 899),
        channel: 'SMS',
        recipient: patient.phone,
        status: 'Delivered',
        sentAt: apt.releasedAt,
        message: `Meridian PathLab: Your consolidated lab report for Appointment ${apt.id} is ready. Access securely via your patient portal link.`
      },
      {
        id: 'NTF-E' + Math.floor(100 + Math.random() * 899),
        channel: 'Email',
        recipient: patient.email,
        status: 'Delivered',
        sentAt: apt.releasedAt,
        message: `Dear ${patient.name}, your signed report (${apt.signature.reportId}) for Appointment ${apt.id} has been released. For privacy, clinical results are not included in this email.`
      },
      {
        id: 'NTF-W' + Math.floor(100 + Math.random() * 899),
        channel: 'WhatsApp',
        recipient: patient.phone,
        status: 'Delivered',
        sentAt: apt.releasedAt,
        message: `Meridian PathLab: Your MD-verified Smart Report (${apt.signature.reportId}) for ${apt.id} is ready for secure portal download. No diagnostic results are shared in chat.`
      }
    );

    addAudit('Final Report Released & Patient Notified', apt.id, `Released ${apt.signature.reportId}. SMS & Email notifications dispatched to ${patient.name} (no sensitive results in text).`);
    showToast(`Final report released and patient notifications sent to ${patient.name}.`, 'success');
    render();
  }

  // Helper: Parse 'YYYY-MM-DD HH:MM' timestamp into epoch ms
  function parseLocalTimestamp(ts) {
    if (!ts) return null;
    const m = String(ts).trim().match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5])).getTime();
  }

  // Compute exact technician / clinician time taken to complete an individual test
  function computeOrderCompletionTime(order) {
    const latest = order.versions && order.versions.length > 0 ? order.versions[order.versions.length - 1] : null;
    if (!latest) {
      return {
        completed: false,
        minutes: 0,
        label: order.status === 'Draft' ? 'In Progress (Draft)' : 'Pending Completion',
        completedBy: order.department === 'Clinical' ? ROLES.CLINICIAN.userName : ROLES.BIOPSY.userName,
        submittedAt: null
      };
    }
    const startMs = parseLocalTimestamp(order.receivedDate || order.collectionDate);
    const endMs = parseLocalTimestamp(latest.submittedAt);
    let mins = 45;
    if (startMs && endMs && endMs >= startMs) {
      mins = Math.max(1, Math.round((endMs - startMs) / 60000));
    }
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    const label = hrs > 0 ? `${hrs}h ${rem}m` : `${rem}m`;
    return {
      completed: true,
      minutes: mins,
      label,
      completedBy: latest.submittedBy || (order.department === 'Clinical' ? ROLES.CLINICIAN.userName : ROLES.BIOPSY.userName),
      submittedAt: latest.submittedAt
    };
  }

  function getDoctorEmail(referringDoctor) {
    const clean = String(referringDoctor || 'referring.doctor')
      .replace(/\(.*?\)/g, '')
      .replace(/^Dr\.?\s*/i, '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.|\.$/g, '');
    return `dr.${clean || 'physician'}@meridianreferrals.in`;
  }

  // Generate individual test report and notify Inspecting Doctor + Patient Email + Patient WhatsApp
  function generateAndDispatchTestReport(aptId, orderId, opts = {}) {
    const apt = getAppointment(aptId);
    const order = apt && apt.orders.find(o => o.id === orderId);
    const patient = apt && getPatient(apt.patientId);
    if (!apt || !order || !patient) return;

    const tm = TEST_MASTER[order.testCode];
    const timing = computeOrderCompletionTime(order);
    const sendDoctor = opts.sendDoctor !== undefined ? opts.sendDoctor : (document.getElementById('dispatch-doctor-cb')?.checked ?? true);
    const sendEmail = opts.sendEmail !== undefined ? opts.sendEmail : (document.getElementById('dispatch-email-cb')?.checked ?? true);
    const sendWhatsApp = opts.sendWhatsApp !== undefined ? opts.sendWhatsApp : (document.getElementById('dispatch-whatsapp-cb')?.checked ?? true);

    if (!sendDoctor && !sendEmail && !sendWhatsApp) {
      showToast('Select at least one notification recipient (Doctor, Email, or WhatsApp).', 'warning');
      return false;
    }

    const hasPendingDues = apt.paymentStatus !== 'Paid' || (apt.balanceDue || 0) > 0;
    if (hasPendingDues && (sendEmail || sendWhatsApp)) {
      const dueAmt = apt.balanceDue || apt.totalAmount || 0;
      addAudit('Patient Report Dispatch Blocked (Pending Dues)', `${order.id} / ${apt.id}`, `Blocked sending ${tm.name} report to patient Email/WhatsApp because ₹${dueAmt} dues are still ${apt.paymentStatus}.`);
      showToast(`Cannot send report to patient: ₹${dueAmt.toLocaleString('en-IN')} pending dues must be cleared first.`, 'error');
      return false;
    }

    const reportId = `TRPT-${order.id}-V${Math.max(1, order.versions.length)}`;
    order.individualReportId = reportId;
    if (!order.dispatches) order.dispatches = [];
    const ts = nowTimestamp();
    const docEmail = getDoctorEmail(apt.referringDoctor);
    const sentChannels = [];

    if (sendDoctor) {
      order.dispatches.push({
        id: 'DSP-D-' + Math.floor(100 + Math.random() * 899),
        channel: 'Inspecting Doctor',
        recipient: `${apt.referringDoctor} (${docEmail})`,
        status: 'Notified',
        sentAt: ts,
        summary: `Test ${tm.name} (${reportId}) for ${patient.name} (${patient.id}) — Status: ${order.status}, Completed in ${timing.label} by ${timing.completedBy}.`
      });
      sentChannels.push('Inspecting Doctor');
    }
    if (sendEmail) {
      order.dispatches.push({
        id: 'DSP-E-' + Math.floor(100 + Math.random() * 899),
        channel: 'Patient Email',
        recipient: patient.email,
        status: 'Delivered',
        sentAt: ts,
        summary: `Individual test report ${reportId} for ${tm.name} (${apt.id}) sent securely to ${patient.email}.`
      });
      sentChannels.push('Patient Email');
    }
    if (sendWhatsApp) {
      order.dispatches.push({
        id: 'DSP-W-' + Math.floor(100 + Math.random() * 899),
        channel: 'Patient WhatsApp',
        recipient: patient.phone,
        status: 'Delivered',
        sentAt: ts,
        summary: `Individual test report ${reportId} for ${tm.name} (${apt.id}) sent securely to WhatsApp ${patient.phone}.`
      });
      sentChannels.push('Patient WhatsApp');
    }

    addAudit(
      'Individual Test Report Dispatched',
      `${reportId} (${order.id} / ${apt.id})`,
      `Generated ${tm.name} report (Status: ${order.status}, Time Taken: ${timing.label} by ${timing.completedBy}). Dispatched to: ${sentChannels.join(', ')}.`
    );
    showToast(`Test report ${reportId} generated & sent to ${sentChannels.join(', ')}.`, 'success');
    render();
    openTestReportModal(aptId, orderId);
  }

  // =========================================================================
  // DOCTOR ONBOARDING & ADMIN CREDENTIALING APPROVAL WORKFLOW
  // =========================================================================
  function getCurrentDoctorProfile() {
    return (state.doctors || []).find(d => d.id === state.currentDoctorId) || (state.doctors || [])[0] || null;
  }

  function captureDoctorFormDraft() {
    const doc = getCurrentDoctorProfile();
    if (!doc) return null;
    const val = id => { const el = document.getElementById(id); return el ? el.value.trim() : null; };
    if (val('doc-fullName') !== null) doc.fullName = val('doc-fullName');
    if (val('doc-email') !== null) doc.email = val('doc-email');
    if (val('doc-phone') !== null) doc.phone = val('doc-phone');
    if (val('doc-city') !== null) doc.city = val('doc-city');
    if (val('doc-regNo') !== null) doc.registrationNumber = val('doc-regNo');
    if (val('doc-qualification') !== null) doc.qualification = val('doc-qualification');
    if (val('doc-specialization') !== null) doc.specialization = val('doc-specialization');
    if (val('doc-experience') !== null) doc.experienceYears = parseInt(val('doc-experience'), 10) || 0;
    if (val('doc-clinicName') !== null) doc.clinicName = val('doc-clinicName');
    if (val('doc-clinicAddress') !== null) doc.clinicAddress = val('doc-clinicAddress');
    if (val('doc-notifyChannel') !== null) doc.preferredChannel = val('doc-notifyChannel');
    return doc;
  }

  function handleDoctorCertUpload() {
    if (!assertAuthorized(['DOCTOR'], 'Upload Verification Document')) return;
    const doc = captureDoctorFormDraft();
    const input = document.getElementById('doc-cert-input');
    const file = input && input.files && input.files[0];
    if (!doc || !file) { showToast('Choose a PDF, JPG, or PNG file first.', 'warning'); return; }
    const lower = file.name.toLowerCase();
    if (!['.pdf', '.jpg', '.jpeg', '.png'].some(ext => lower.endsWith(ext))) {
      showToast('Unsupported file type. Only PDF, JPG, and PNG are allowed.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('File exceeds 5 MB limit.', 'error');
      return;
    }
    doc.documents.push({
      id: 'DF-' + Math.floor(200 + Math.random() * 799),
      name: file.name,
      sizeKB: Math.max(1, Math.round(file.size / 1024)),
      uploadedAt: nowTimestamp()
    });
    addAudit('Doctor Document Uploaded', doc.id, `Attached ${file.name} to onboarding profile.`);
    showToast(`Attached ${file.name}.`, 'success');
    render();
  }

  function attachSampleDoctorCert() {
    if (!assertAuthorized(['DOCTOR'], 'Attach Sample NMC Certificate')) return;
    const doc = captureDoctorFormDraft();
    if (!doc) return;
    const reg = doc.registrationNumber || 'KMC-64219';
    const fname = `NMC_Registration_${reg.replace(/[^A-Za-z0-9]/g, '_')}.pdf`;
    doc.documents.push({
      id: 'DF-' + Math.floor(200 + Math.random() * 799),
      name: fname,
      sizeKB: 264,
      uploadedAt: nowTimestamp()
    });
    showToast(`Attached ${fname}.`, 'success');
    render();
  }

  function removeDoctorCert(fileId) {
    if (!assertAuthorized(['DOCTOR'], 'Remove Verification Document')) return;
    const doc = captureDoctorFormDraft();
    if (!doc) return;
    doc.documents = doc.documents.filter(f => f.id !== fileId);
    render();
  }

  function saveOrSubmitDoctorProfile(isSubmit) {
    if (!assertAuthorized(['DOCTOR'], isSubmit ? 'Submit Doctor Onboarding Profile' : 'Save Doctor Draft')) return;
    const doc = captureDoctorFormDraft();
    if (!doc) return;
    if (doc.status === 'Pending Review' || doc.status === 'Approved') {
      showToast('Profile is currently locked and cannot be edited.', 'error');
      return;
    }

    if (isSubmit) {
      const errs = [];
      if (!doc.fullName) errs.push('Full Name is required.');
      if (!doc.email) errs.push('Official Email is required.');
      if (!doc.phone) errs.push('Mobile / WhatsApp number is required.');
      if (!doc.registrationNumber) errs.push('NMC / State Medical Registration Number is required.');
      if (!doc.qualification) errs.push('Medical Qualification is required.');
      if (!doc.clinicName) errs.push('Clinic / Hospital Name is required.');
      if (errs.length > 0) {
        showToast(errs[0], 'error');
        const box = document.getElementById('doctor-form-errors');
        if (box) {
          box.classList.remove('hidden');
          box.innerHTML = `<div class="font-semibold mb-1">Please complete required onboarding fields:</div><ul class="list-disc pl-4 space-y-0.5">${errs.map(e => `<li>${escapeHtml(e)}</li>`).join('')}</ul>`;
        }
        return;
      }
      doc.status = 'Pending Review';
      doc.submittedAt = nowTimestamp();
      doc.reviewReason = '';
      ROLES.DOCTOR.userName = doc.fullName;
      addAudit('Doctor Onboarding Submitted', `${doc.id} (${doc.fullName})`, `Submitted medical registration ${doc.registrationNumber} (${doc.specialization}, ${doc.clinicName}) for Admin review.`);
      showToast('Doctor onboarding profile submitted! Pending Admin review.', 'success');
    } else {
      addAudit('Doctor Profile Draft Saved', doc.id, `Saved onboarding draft for ${doc.fullName || 'Doctor'}.`);
      showToast('Doctor onboarding draft saved.', 'info');
    }
    render();
  }

  function adminDecideDoctor(docId, decision, explicitReason = null) {
    if (!assertAuthorized(['ADMIN'], `Admin ${decision} Doctor`)) return;
    const doc = (state.doctors || []).find(d => d.id === docId);
    if (!doc) return;
    const remarksEl = document.getElementById('admin-doctor-remarks');
    const reason = explicitReason !== null ? explicitReason.trim() : (remarksEl ? remarksEl.value.trim() : '');

    if (decision === 'Rejected' && !reason) {
      showToast('Please provide a clear rejection reason before rejecting a doctor.', 'error');
      return;
    }

    doc.status = decision;
    doc.reviewedBy = ROLES.ADMIN.userName;
    doc.reviewedAt = nowTimestamp();
    doc.reviewReason = reason || (decision === 'Approved' ? 'Credentials verified and approved by Lab Administration.' : '');

    addAudit(
      `Doctor Onboarding ${decision}`,
      `${doc.id} (${doc.fullName})`,
      `${decision} by ${ROLES.ADMIN.userName}. Reg: ${doc.registrationNumber}. Note: ${doc.reviewReason}`
    );
    closeModal();
    showToast(`${doc.fullName} has been ${decision.toLowerCase()}.`, decision === 'Approved' ? 'success' : 'warning');
    render();
  }

  // Auto-assign an Admin-Approved Doctor based on the patient's selected tests
  function autoAssignDoctorForTests(testCodes, overrideDocId = '') {
    const approvedDocs = (state.doctors || []).filter(d => d.status === 'Approved');
    if (approvedDocs.length === 0) return null;
    if (overrideDocId) {
      const manual = approvedDocs.find(d => d.id === overrideDocId);
      if (manual) return manual;
    }
    const desiredSpecs = (testCodes || []).map(c => TEST_MASTER[c] && TEST_MASTER[c].recommendedSpecialization).filter(Boolean);
    // Prioritize specialty biopsy / oncology / cardiology / gastro match first, then Internal Medicine
    for (const sp of desiredSpecs) {
      if (sp !== 'Internal Medicine') {
        const match = approvedDocs.find(d => d.specialization === sp);
        if (match) return match;
      }
    }
    for (const sp of desiredSpecs) {
      const match = approvedDocs.find(d => d.specialization === sp);
      if (match) return match;
    }
    return approvedDocs[0];
  }

  function switchDoctorProfile(docId) {
    const doc = (state.doctors || []).find(d => d.id === docId);
    if (!doc) return;
    state.currentDoctorId = doc.id;
    ROLES.DOCTOR.userName = doc.fullName;
    showToast(`Switched Doctor view to ${doc.fullName} (${doc.status}).`, 'info');
    render();
  }

  // Doctor approves Pathologist-signed report against patient inspection -> auto-notifies Patient via Email & WhatsApp
  function approveReportAsDoctor(aptId, explicitNotes = null) {
    if (!assertAuthorized(['DOCTOR'], 'Approve Report Against Patient Inspection')) return;
    const doc = getCurrentDoctorProfile();
    if (!doc || doc.status !== 'Approved') {
      showToast('Only Admin-Approved doctors can approve patient reports for release.', 'error');
      return;
    }
    const apt = getAppointment(aptId);
    if (!apt || !apt.signature) {
      showToast('Pathologist must sign the consolidated report before Doctor approval.', 'error');
      return;
    }
    if (apt.paymentStatus !== 'Paid') {
      showToast(`Approval blocked: Payment is ${apt.paymentStatus}. Full payment must be completed before release.`, 'error');
      return;
    }
    const notesEl = document.getElementById(`doc-inspect-note-${aptId}`);
    const notes = explicitNotes !== null ? explicitNotes.trim() : (notesEl ? notesEl.value.trim() : '');
    const ts = nowTimestamp();
    const patient = getPatient(apt.patientId);

    apt.doctorApproval = {
      status: 'Approved',
      doctorId: doc.id,
      doctorName: doc.fullName,
      notifiedAt: (apt.doctorApproval && apt.doctorApproval.notifiedAt) || ts,
      inspectionNotes: notes || 'Verified accurate and consistent with patient physical inspection report.',
      approvedAt: ts,
      approvedBy: doc.fullName
    };
    apt.releasedAt = ts;
    apt.releasedBy = `${doc.fullName} (Doctor Approved)`;

    // Notify Patient automatically via Email and WhatsApp (privacy-safe)
    apt.notifications.push(
      {
        id: 'NTF-E-' + Math.floor(100 + Math.random() * 899),
        channel: 'Email',
        recipient: patient.email,
        status: 'Delivered',
        sentAt: ts,
        message: `Dear ${patient.name}, your consolidated report (${apt.signature.reportId}) for ${apt.id} has been verified by ${doc.fullName} and is ready on your secure portal.`
      },
      {
        id: 'NTF-W-' + Math.floor(100 + Math.random() * 899),
        channel: 'WhatsApp',
        recipient: patient.phone,
        status: 'Delivered',
        sentAt: ts,
        message: `Meridian PathLab: Your report (${apt.signature.reportId}) for ${apt.id} has been approved by ${doc.fullName}. Download securely from your patient link. (No clinical values in chat for privacy.)`
      }
    );

    addAudit(
      'Doctor Approved Report & Patient Notified',
      `${apt.id} (${patient.id})`,
      `${doc.fullName} approved ${apt.signature.reportId} against patient inspection report. Automated Email (${patient.email}) & WhatsApp (${patient.phone}) notifications delivered to patient.`
    );
    showToast(`Report ${apt.signature.reportId} approved! Patient ${patient.name} notified via Email & WhatsApp.`, 'success');
    render();
  }

  // =========================================================================
  // PATIENT PORTAL: HISTORY, DOWNLOAD, 30-MIN DOCTOR SLOT SCHEDULER & FAMILY
  // =========================================================================
  function getCurrentPatientProfile() {
    return state.patients.find(p => p.id === state.currentPatientId) || state.patients[0] || null;
  }

  function switchPatientProfile(patientId) {
    const p = state.patients.find(pt => pt.id === patientId);
    if (!p) return;
    state.currentPatientId = p.id;
    ROLES.PATIENT.userName = p.name;
    showToast(`Switched Patient view to ${p.name} (${p.id}).`, 'info');
    render();
  }

  function getUpcomingCalendarDates(count = 7) {
    const base = new Date(2026, 10, 30); // Start from Mon, 2026-11-30
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const out = [];
    for (let i = 0; i < count; i++) {
      const d = new Date(base.getTime() + i * 86400000);
      const pad = n => String(n).padStart(2, '0');
      out.push({
        iso: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
        weekday: days[d.getDay()],
        dayNum: d.getDate(),
        month: months[d.getMonth()]
      });
    }
    return out;
  }

  function getDoctorSlotsForDate(doctorId, isoDate) {
    const bookedSet = new Set(state.bookedSlots || []);
    return DOCTOR_SLOTS_30MIN.map(label => ({
      label,
      booked: bookedSet.has(`${doctorId}|${isoDate}|${label}`)
    }));
  }

  function confirmPatientScheduledBooking() {
    if (!assertAuthorized(['PATIENT'], 'Schedule Appointment')) return;
    const patient = getCurrentPatientProfile();
    const sch = state.patientScheduler;
    const approvedDocs = (state.doctors || []).filter(d => d.status === 'Approved');
    const doc = approvedDocs.find(d => d.id === sch.doctorId) || approvedDocs[0];
    if (!patient || !doc) return;

    if (!sch.date || !sch.timeSlot) {
      showToast('Please select a date and an available 30-minute time slot.', 'error');
      return;
    }
    if (!sch.selectedTests || sch.selectedTests.length === 0) {
      showToast('Please select at least one lab test or package.', 'error');
      return;
    }
    const slotKey = `${doc.id}|${sch.date}|${sch.timeSlot}`;
    if ((state.bookedSlots || []).includes(slotKey)) {
      showToast('That 30-minute slot is already booked. Please pick another slot.', 'error');
      return;
    }

    const colSel = document.getElementById('patient-sch-collection');
    const collectionMode = colSel ? colSel.value : (sch.collectionMode || 'Walk-in Lab');
    const aptNum = String(state.appointments.length + 1).padStart(3, '0');
    const aptId = `APT-2026-${aptNum}`;
    const mrp = sch.selectedTests.reduce((s, c) => s + TEST_MASTER[c].price, 0);
    const discount = sch.selectedTests.length >= 3 ? Math.round(mrp * 0.10) : 0;
    const totalAmount = mrp - discount;

    const orders = sch.selectedTests.map((code, idx) => {
      const tm = TEST_MASTER[code];
      const ordId = 'ORD-' + String(Math.floor(200 + Math.random() * 799)) + idx;
      const sampleId = tm.department === 'Biopsy'
        ? `ACC-BP-2026-${130 + state.appointments.length + idx}`
        : `SMP-26-${String(40 + state.appointments.length + idx).padStart(3, '0')}`;
      return {
        id: ordId,
        testCode: code,
        department: tm.department,
        sampleId,
        collectionDate: `${sch.date} ${sch.timeSlot}`,
        receivedDate: null,
        clinicalHistory: tm.department === 'Biopsy' ? 'Patient self-scheduled biopsy workup.' : undefined,
        status: 'Pending',
        currentDraft: tm.department === 'Clinical'
          ? { values: {}, observations: '' }
          : { gross: '', microscopic: '', stains: '', observations: '', attachments: [] },
        versions: [],
        correctionRequests: []
      };
    });

    state.bookedSlots.push(slotKey);
    state.appointments.unshift({
      id: aptId,
      patientId: patient.id,
      date: sch.date,
      timeSlot: sch.timeSlot,
      bookingSource: collectionMode === 'Home Collection' ? 'Patient Portal (Home Collection)' : 'Patient Portal (Self-Scheduled)',
      collectionMode,
      phlebotomist: collectionMode === 'Home Collection' ? 'Raghavendra K. (Cold-Chain Kit #14)' : null,
      assignedDoctorId: doc.id,
      referringDoctor: `${doc.fullName} (${doc.specialization})`,
      paymentStatus: 'Pending',
      amountPaid: 0,
      balanceDue: totalAmount,
      totalAmount,
      reviewStarted: false,
      reminder: {
        status: 'Pending Call',
        createdAt: nowTimestamp(),
        callNotes: '',
        lastUpdatedAt: null,
        outcome: null
      },
      pathologistReview: { keyFindings: '', interpretation: '', recommendations: '', testComments: {} },
      signature: null,
      releasedAt: null,
      releasedBy: null,
      notifications: [],
      orders
    });

    sch.timeSlot = '';
    state.patientTab = 'history';
    addAudit('Patient Self-Scheduled Appointment', `${aptId} (${patient.id})`, `Booked ${sch.selectedTests.length} test(s) with ${doc.fullName} for ${sch.date} at ${slotKey.split('|')[2]} (30-min slot).`);
    showToast(`Appointment ${aptId} confirmed for ${sch.date} (${slotKey.split('|')[2]}) with ${doc.fullName}!`, 'success');
    render();
  }

  function downloadPatientReportFile(aptId) {
    const apt = getAppointment(aptId);
    if (!apt || !apt.signature) {
      showToast('Report download is only available after Pathologist sign-off.', 'error');
      return false;
    }
    if (state.currentRole === 'PATIENT' && !apt.releasedAt) {
      showToast('Report download is only available after Pathologist sign-off and Doctor approval.', 'error');
      return false;
    }
    if (apt.paymentStatus !== 'Paid' || (apt.balanceDue || 0) > 0) {
      showToast('Report download blocked: Please clear all pending dues first.', 'error');
      return false;
    }
    const patient = getPatient(apt.patientId);
    const filename = `${apt.signature.reportId}_${patient.name.replace(/[^A-Za-z0-9]+/g, '_')}.html`;
    const rowsHtml = apt.orders.map(o => {
      const tm = TEST_MASTER[o.testCode];
      const latest = o.versions[o.versions.length - 1] || o.currentDraft;
      if (o.department === 'Clinical') {
        const params = tm.parameters.map(p => `<tr><td>${escapeHtml(p.label)}</td><td><strong>${escapeHtml((latest.values && latest.values[p.key]) || '—')} ${escapeHtml(p.unit)}</strong></td><td>${escapeHtml(p.refText)}</td></tr>`).join('');
        return `<h3>${escapeHtml(tm.name)}</h3><table border="1" cellpadding="6" cellspacing="0" width="100%"><tr><th>Parameter</th><th>Result</th><th>Reference Range</th></tr>${params}</table>`;
      }
      return `<h3>${escapeHtml(tm.name)}</h3><p><strong>Gross:</strong> ${escapeHtml(latest.gross)}</p><p><strong>Microscopic:</strong> ${escapeHtml(latest.microscopic)}</p><p><strong>Impression:</strong> ${escapeHtml(latest.observations)}</p>`;
    }).join('');

    const docHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(apt.signature.reportId)}</title><style>body{font-family:Arial,sans-serif;max-width:800px;margin:24px auto;color:#0f172a;line-height:1.5}h1{color:#0f766e}table{border-collapse:collapse;margin:10px 0}th{background:#f1f5f9;text-align:left}</style></head><body><h1>${escapeHtml(LAB_INFO.name)}</h1><p>${escapeHtml(LAB_INFO.accreditation)} • Report ID: <strong>${escapeHtml(apt.signature.reportId)}</strong> • Verify: ${escapeHtml(apt.signature.verificationCode)}</p><hr><p><strong>Patient:</strong> ${escapeHtml(patient.name)} (${escapeHtml(patient.id)}) • ${patient.age}Y/${escapeHtml(patient.gender)}<br><strong>Appointment:</strong> ${escapeHtml(apt.id)} (${escapeHtml(apt.date)}) • <strong>Doctor:</strong> ${escapeHtml(apt.referringDoctor)}</p>${rowsHtml}<h3>Pathologist Consolidated Findings</h3><p>${escapeHtml(apt.pathologistReview.keyFindings)}</p><p>${escapeHtml(apt.pathologistReview.interpretation)}</p><p><em>Signed by ${escapeHtml(apt.signature.signedBy)} (${escapeHtml(apt.signature.credentials)}) on ${escapeHtml(apt.signature.signedAt)}</em></p></body></html>`;

    if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof document !== 'undefined' && document.body) {
      try {
        const blob = new Blob([docHtml], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (err) { /* headless fallback */ }
    }
    addAudit('Patient Report Downloaded', `${apt.signature.reportId} (${apt.id})`, `Downloaded consolidated report ${filename}.`);
    showToast(`Downloaded ${filename}.`, 'success');
    return true;
  }

  function addPatientFamilyMember() {
    if (!assertAuthorized(['PATIENT'], 'Add Family Member')) return;
    const patient = getCurrentPatientProfile();
    const name = document.getElementById('fam-name')?.value.trim();
    const relation = document.getElementById('fam-relation')?.value;
    const age = parseInt(document.getElementById('fam-age')?.value, 10);
    const gender = document.getElementById('fam-gender')?.value;
    if (!name || !age || age < 1 || age > 120) {
      showToast('Enter a valid family member name and age (1–120).', 'error');
      return;
    }
    if (!patient.familyMembers) patient.familyMembers = [];
    patient.familyMembers.push({ id: 'FAM-' + (patient.familyMembers.length + 1), name, relation, age, gender });
    addAudit('Family Member Added', patient.id, `Added ${name} (${relation}, ${age}y) to ${patient.name}'s account.`);
    showToast(`Added ${name} (${relation}) to your family list.`, 'success');
    render();
  }

  // =========================================================================
  // CROSS-PERSONA CORRELATION ENGINE (Check-In, Slot Cancel, Doctor Inspection, NABL Panic Read-Back)
  // =========================================================================
  function receptionistCheckInAppointment(aptId) {
    if (!assertAuthorized(['RECEPTIONIST'], 'Check-In & Accession Samples')) return;
    const apt = getAppointment(aptId);
    if (!apt) return;
    const ts = nowTimestamp();
    apt.checkedInAt = ts;
    apt.orders.forEach(o => {
      if (!o.receivedDate) o.receivedDate = ts;
      o.barcodeScanned = true;
      if (o.status === 'Pending') o.status = 'In Progress';
    });
    addAudit('Patient Checked-In & Samples Accessioned', apt.id, `Receptionist checked in patient, verified ${apt.orders.length} tube barcode(s), and started technician TAT clock.`);
    showToast(`Checked in ${apt.id} — all sample barcodes verified & TAT clock started!`, 'success');
    render();
  }

  function cancelPatientBooking(aptId) {
    if (!assertAuthorized(['PATIENT', 'RECEPTIONIST'], 'Cancel Booking')) return;
    const idx = state.appointments.findIndex(a => a.id === aptId);
    if (idx < 0) return false;
    const apt = state.appointments[idx];
    const st = deriveAppointmentStatus(apt);
    if (st !== 'Booked') {
      showToast('Only unstarted Booked appointments can be cancelled online.', 'error');
      return false;
    }
    if (apt.assignedDoctorId && apt.date && apt.timeSlot) {
      const slotKey = `${apt.assignedDoctorId}|${apt.date}|${apt.timeSlot}`;
      state.bookedSlots = (state.bookedSlots || []).filter(k => k !== slotKey);
    }
    state.appointments.splice(idx, 1);
    addAudit('Appointment Cancelled & Slot Released', apt.id, `Cancelled ${apt.id} prior to sample collection and freed 30-min doctor slot ${apt.timeSlot || ''}.`);
    showToast(`Appointment ${apt.id} cancelled and 30-min slot released.`, 'info');
    render();
    return true;
  }

  function submitDoctorInspectionReport(aptId, explicitNotes = null) {
    if (!assertAuthorized(['DOCTOR'], 'Submit Patient Inspection Report')) return;
    const doc = getCurrentDoctorProfile();
    const apt = getAppointment(aptId);
    if (!doc || !apt) return;
    const el = document.getElementById(`doc-pre-inspect-${aptId}`);
    const notes = explicitNotes !== null ? explicitNotes.trim() : (el ? el.value.trim() : '');
    if (!notes) {
      showToast('Enter clinical examination / inspection findings before submitting.', 'error');
      return;
    }
    apt.doctorInspectionReport = {
      submittedBy: doc.fullName,
      doctorId: doc.id,
      submittedAt: nowTimestamp(),
      notes
    };
    addAudit('Doctor Patient Inspection Submitted', apt.id, `${doc.fullName} submitted clinical inspection report for lab & pathologist correlation.`);
    showToast(`Patient inspection report saved for ${apt.id} — now visible to Lab & Pathologist.`, 'success');
    render();
  }

  function getAppointmentPanicAlerts(apt) {
    const alerts = [];
    apt.orders.filter(o => o.department === 'Clinical').forEach(order => {
      const tm = TEST_MASTER[order.testCode];
      const latest = order.versions.length > 0 ? order.versions[order.versions.length - 1] : order.currentDraft;
      if (!latest || !latest.values) return;
      tm.parameters.forEach(p => {
        const val = latest.values[p.key];
        const flag = checkNumericFlag(p, val);
        if (flag && flag.critical) {
          const ack = (apt.criticalAcks || []).find(a => a.orderId === order.id && a.paramKey === p.key);
          alerts.push({ orderId: order.id, testName: tm.name, paramKey: p.key, label: p.label, val, unit: p.unit, flag, ack: ack || null });
        }
      });
    });
    return alerts;
  }

  function acknowledgeCriticalAlert(aptId, orderId, paramKey) {
    if (!assertAuthorized(['CLINICIAN', 'PATHOLOGIST', 'DOCTOR'], 'Log Critical Value Read-Back')) return;
    const apt = getAppointment(aptId);
    if (!apt) return;
    if (!apt.criticalAcks) apt.criticalAcks = [];
    const roleObj = ROLES[state.currentRole];
    const ts = nowTimestamp();
    apt.criticalAcks.push({
      orderId,
      paramKey,
      acknowledgedBy: `${roleObj.userName} (${roleObj.label})`,
      acknowledgedAt: ts
    });
    addAudit('NABL Critical Value Read-Back Logged', `${orderId} / ${apt.id}`, `Closed-loop verbal read-back confirmed for ${paramKey} by ${roleObj.userName} at ${ts}.`);
    showToast(`Critical value read-back confirmed and logged for NABL compliance.`, 'success');
    render();
  }

  // =========================================================================
  // WAVE 2 CORRELATION: DOCTOR MISMATCH RETURN, BILLING RECEIPT & LIVE BELL
  // =========================================================================
  function doctorFlagMismatch(aptId, explicitReason = null) {
    if (!assertAuthorized(['DOCTOR'], 'Return Report to Pathologist')) return false;
    const doc = getCurrentDoctorProfile();
    const apt = getAppointment(aptId);
    if (!doc || doc.status !== 'Approved' || !apt || !apt.signature || apt.releasedAt) return false;
    const notesEl = document.getElementById(`doc-inspect-note-${aptId}`);
    const reason = explicitReason !== null ? explicitReason.trim() : (notesEl ? notesEl.value.trim() : '');
    if (!reason) {
      showToast('Enter a discrepancy note explaining the mismatch with your patient inspection report.', 'error');
      return false;
    }
    const ts = nowTimestamp();
    apt.doctorMismatchNote = {
      flaggedBy: doc.fullName,
      flaggedAt: ts,
      reason
    };
    // Re-open Pathologist review (revoking un-released sign-off so Pathologist can review discrepancy)
    apt.signature = null;
    apt.doctorApproval = null;
    apt.reviewStarted = true;
    apt.orders.forEach(o => { if (o.status === 'Approved') o.status = 'Submitted'; });

    addAudit('Doctor Flagged Clinical Mismatch', apt.id, `${doc.fullName} returned report to Pathologist before patient release. Reason: "${reason}".`);
    showToast(`Report ${apt.id} returned to Pathologist for discrepancy review.`, 'warning');
    render();
    return true;
  }

  function collectAppointmentPayment(aptId, mode = 'UPI') {
    if (!assertAuthorized(['RECEPTIONIST'], 'Collect Payment')) return false;
    const apt = getAppointment(aptId);
    if (!apt) return false;
    apt.paymentStatus = 'Paid';
    apt.paymentMode = mode;
    apt.amountPaid = apt.totalAmount;
    apt.balanceDue = 0;
    apt.paidAt = nowTimestamp();
    addAudit('Payment Collected', apt.id, `Collected ₹${apt.totalAmount.toLocaleString('en-IN')} via ${mode}.`);
    showToast(`Payment of ₹${apt.totalAmount.toLocaleString('en-IN')} recorded (${mode}).`, 'success');
    render();
    return true;
  }

  function openInvoiceReceiptModal(aptId) {
    const apt = getAppointment(aptId);
    const patient = apt && getPatient(apt.patientId);
    if (!apt || !patient) return;
    const invoiceNo = 'INV-' + apt.id.replace('APT-', '');
    const subtotal = apt.orders.reduce((s, o) => s + (TEST_MASTER[o.testCode]?.price || 0), 0);
    const discount = Math.max(0, subtotal - apt.totalAmount);

    document.getElementById('modal-root').innerHTML = `
      <div class="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4 fade-in">
        <div id="receipt-print-sheet" class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-xl w-full overflow-hidden">
          <div class="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 class="text-base font-bold text-slate-900">Diagnostic Billing Receipt</h3>
              <div class="text-xs text-slate-500 font-mono">${escapeHtml(invoiceNo)} • ${escapeHtml(apt.id)} (${escapeHtml(apt.date)})</div>
            </div>
            <button data-action="close-modal" class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200">&times;</button>
          </div>
          <div class="p-6 space-y-4 text-xs">
            <div class="flex justify-between items-start border-b border-slate-200 pb-3">
              <div>
                <div class="font-bold text-sm text-teal-800">${escapeHtml(LAB_INFO.name)}</div>
                <div class="text-slate-500">${escapeHtml(LAB_INFO.address)}</div>
              </div>
              <span class="px-2.5 py-1 rounded-full font-bold ${apt.paymentStatus === 'Paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}">${escapeHtml(apt.paymentStatus)}${apt.paymentMode ? ' • ' + escapeHtml(apt.paymentMode) : ''}</span>
            </div>
            <div class="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div><span class="text-slate-400 block">Patient</span><strong>${escapeHtml(patient.name)} (${escapeHtml(patient.id)})</strong></div>
              <div><span class="text-slate-400 block">Assigned Doctor</span><strong>${escapeHtml(apt.referringDoctor)}</strong></div>
            </div>
            <table class="w-full text-left border-collapse">
              <thead><tr class="border-b border-slate-200 text-slate-500 uppercase text-[10px]"><th class="py-1.5">Test / Investigation</th><th class="py-1.5">Dept</th><th class="py-1.5 text-right">Amount</th></tr></thead>
              <tbody class="divide-y divide-slate-100">
                ${apt.orders.map(o => {
                  const tm = TEST_MASTER[o.testCode];
                  return `<tr><td class="py-2 font-medium text-slate-800">${escapeHtml(tm.name)}</td><td class="py-2 text-slate-500">${escapeHtml(o.department)}</td><td class="py-2 text-right tabular-nums">₹${tm.price.toLocaleString('en-IN')}</td></tr>`;
                }).join('')}
              </tbody>
            </table>
            <div class="border-t border-slate-200 pt-3 space-y-1 text-right">
              <div class="text-slate-500">Subtotal: <span class="tabular-nums font-medium text-slate-800">₹${subtotal.toLocaleString('en-IN')}</span></div>
              ${discount > 0 ? `<div class="text-emerald-700">Package / Bundle Discount: <span class="tabular-nums font-semibold">-₹${discount.toLocaleString('en-IN')}</span></div>` : ''}
              <div class="text-slate-500">GST (Diagnostic Healthcare Exempt 0%): <span class="tabular-nums">₹0</span></div>
              <div class="text-base font-extrabold text-slate-900 pt-1">Net Total: <span class="tabular-nums">₹${apt.totalAmount.toLocaleString('en-IN')}</span></div>
              ${apt.amountPaid !== undefined ? `<div class="text-slate-600">Amount Paid: <span class="tabular-nums font-semibold text-emerald-700">₹${apt.amountPaid.toLocaleString('en-IN')}</span> • Balance Due: <span class="tabular-nums font-semibold ${(apt.balanceDue || 0) > 0 ? 'text-rose-700' : 'text-slate-700'}">₹${(apt.balanceDue || 0).toLocaleString('en-IN')}</span></div>` : ''}
              ${apt.transactionRef ? `<div class="text-slate-500 font-mono">Txn Ref: ${escapeHtml(apt.transactionRef)}</div>` : ''}
              ${apt.paymentNotes ? `<div class="text-slate-500 italic">Note: ${escapeHtml(apt.paymentNotes)}</div>` : ''}
            </div>
          </div>
          <div class="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 no-print">
            <button data-action="close-modal" class="px-4 py-2 rounded-lg text-xs font-medium bg-white border border-slate-300 text-slate-700">Close</button>
            <div class="flex flex-wrap items-center gap-2">
              ${state.currentRole === 'RECEPTIONIST' && apt.paymentStatus !== 'Paid' ? `
                <select id="receipt-pay-mode" class="text-xs rounded-lg border border-slate-300 px-2.5 py-2 bg-white">
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Cash">Cash</option>
                  <option value="Net Banking">Net Banking</option>
                </select>
                <button data-action="collect-payment" data-apt="${apt.id}" class="px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700">Collect Balance & Mark Paid</button>
              ` : ''}
              <button data-action="download-receipt" data-apt="${apt.id}" class="px-3.5 py-2 rounded-lg text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700">Download Receipt</button>
              <button data-action="print-pdf" data-print-target="receipt-print-sheet" class="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800">Print Receipt</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function getRoleNotifications(role) {
    const items = [];
    const seen = new Set(state.seenNotifications || []);
    const pushIfUnseen = item => {
      if (!seen.has(item.id)) items.push(item);
    };

    if (role === 'RECEPTIONIST') {
      state.appointments.forEach(a => {
        if (a.reminder && isPatientBookedAppointment(a) && ['Pending Call', 'Retry Needed'].includes(a.reminder.status) && !a.cancelled) {
          pushIfUnseen({ id: `REC|rem|${a.id}`, title: `Reminder Call: ${getPatient(a.patientId)?.name || a.patientId}`, sub: `${a.id} scheduled ${a.date} ${a.timeSlot || ''} — Call to confirm visit`, view: 'reminders', aptId: null, tone: 'orange' });
        }
        if (deriveAppointmentStatus(a) === 'Booked') {
          pushIfUnseen({ id: `REC|checkin|${a.id}`, title: `Check-In Needed: ${a.id}`, sub: `${getPatient(a.patientId)?.name || ''} • ${a.date} ${a.timeSlot || ''}`, view: 'detail', aptId: a.id, tone: 'sky' });
        }
        if (a.paymentStatus !== 'Paid') {
          pushIfUnseen({ id: `REC|pay|${a.id}`, title: `Pending Payment: ${a.id}`, sub: `₹${a.totalAmount} due`, view: 'detail', aptId: a.id, tone: 'amber' });
        }
      });
    } else if (role === 'CLINICIAN' || role === 'BIOPSY') {
      const dept = role === 'CLINICIAN' ? 'Clinical' : 'Biopsy';
      state.appointments.forEach(a => {
        a.orders.filter(o => o.department === dept && (o.status === 'Correction Required' || o.sampleRejected)).forEach(o => {
          const kind = o.sampleRejected ? 'reject' : 'corr';
          pushIfUnseen({ id: `${role}|${kind}|${a.id}|${o.id}`, title: `${o.sampleRejected ? 'Sample Rejected' : 'Correction Required'}: ${TEST_MASTER[o.testCode].name}`, sub: `${a.id} • ${o.sampleId}`, view: 'detail', aptId: a.id, tone: 'rose' });
        });
      });
    } else if (role === 'PATHOLOGIST') {
      state.appointments.forEach(a => {
        const st = deriveAppointmentStatus(a);
        if (['Ready for Pathologist Review', 'Resubmitted for Review'].includes(st)) {
          pushIfUnseen({ id: `PATH|${st}|${a.id}`, title: `${st}: ${a.id}`, sub: `${getPatient(a.patientId)?.name || ''} • ${a.orders.length} report(s)`, view: 'review', aptId: a.id, tone: 'indigo' });
        }
        if (a.doctorMismatchNote && !a.signature) {
          pushIfUnseen({ id: `PATH|mismatch|${a.id}|${a.doctorMismatchNote.flaggedAt}`, title: `Doctor Discrepancy Note: ${a.id}`, sub: a.doctorMismatchNote.reason.slice(0, 60), view: 'review', aptId: a.id, tone: 'amber' });
        }
      });
    } else if (role === 'DOCTOR') {
      const doc = getCurrentDoctorProfile();
      if (doc) {
        state.appointments.filter(a => a.signature && !a.releasedAt && (a.assignedDoctorId === doc.id || a.doctorApproval?.doctorId === doc.id)).forEach(a => {
          pushIfUnseen({ id: `DOC|approve|${doc.id}|${a.id}`, title: `Approve Report: ${a.id}`, sub: `${getPatient(a.patientId)?.name || ''} • Signed by Pathologist`, view: 'doctor-portal', aptId: a.id, tone: 'cyan' });
        });
      }
    } else if (role === 'ADMIN') {
      (state.doctors || []).filter(d => d.status === 'Pending Review').forEach(d => {
        pushIfUnseen({ id: `ADM|doc|${d.id}|${d.submittedAt || 'v1'}`, title: `Doctor Onboarding Pending`, sub: `${d.fullName} (${d.registrationNumber})`, view: 'admin-doctors', aptId: null, tone: 'violet' });
      });
      state.appointments.forEach(a => {
        const openPanics = getAppointmentPanicAlerts(a).filter(p => !p.ack);
        if (openPanics.length > 0) {
          pushIfUnseen({ id: `ADM|panic|${a.id}|${openPanics[0].paramKey}`, title: `Unacknowledged NABL Panic Alert: ${a.id}`, sub: `${openPanics[0].label}: ${openPanics[0].val} ${openPanics[0].unit}`, view: 'admin-doctors', aptId: null, tone: 'rose' });
        }
      });
    } else if (role === 'PATIENT') {
      const pt = getCurrentPatientProfile();
      if (pt) {
        state.appointments.filter(a => a.patientId === pt.id && a.releasedAt && a.signature).forEach(a => {
          pushIfUnseen({ id: `PAT|report|${pt.id}|${a.id}`, title: `Smart Report Ready: ${a.id}`, sub: `Approved by ${a.doctorApproval?.approvedBy || a.referringDoctor}`, view: 'pdf', aptId: a.id, tone: 'emerald' });
        });
      }
    }
    return items;
  }

  function markNotificationDone(notifId, silent = false) {
    if (!notifId) return;
    if (!Array.isArray(state.seenNotifications)) state.seenNotifications = [];
    if (!state.seenNotifications.includes(notifId)) {
      state.seenNotifications.push(notifId);
      if (typeof scheduleSupabaseAutoSync === 'function') scheduleSupabaseAutoSync();
      if (!silent) showToast('Notification marked Done and cleared.', 'info');
    }
  }

  function markAllNotificationsDone(role) {
    const active = getRoleNotifications(role || state.currentRole);
    if (active.length === 0) return;
    if (!Array.isArray(state.seenNotifications)) state.seenNotifications = [];
    active.forEach(n => {
      if (!state.seenNotifications.includes(n.id)) state.seenNotifications.push(n.id);
    });
    state.notifPanelOpen = false;
    if (typeof scheduleSupabaseAutoSync === 'function') scheduleSupabaseAutoSync();
    showToast(`Marked ${active.length} notification(s) as Done.`, 'success');
    render();
  }

  function recordBillPayment(aptId, explicitAmt = null, explicitMode = null, explicitRef = null, explicitNotes = null) {
    if (!assertAuthorized(['RECEPTIONIST'], 'Record Bill Payment')) return false;
    const apt = getAppointment(aptId);
    if (!apt) return false;
    const net = Number(apt.totalAmount) || 0;
    const prevPaid = apt.amountPaid !== undefined ? Number(apt.amountPaid) : (apt.paymentStatus === 'Paid' ? net : 0);
    const prevDue = Math.max(0, net - prevPaid);

    const amtInput = explicitAmt !== null ? Number(explicitAmt) : Number(document.getElementById('bill-pay-amount')?.value);
    const mode = explicitMode !== null ? explicitMode : (document.getElementById('bill-pay-mode')?.value || 'UPI');
    const txnRef = explicitRef !== null ? explicitRef.trim() : (document.getElementById('bill-pay-ref')?.value.trim() || '');
    const notes = explicitNotes !== null ? explicitNotes.trim() : (document.getElementById('bill-pay-notes')?.value.trim() || '');

    if (isNaN(amtInput) || amtInput <= 0) {
      showToast('Enter a valid payment amount greater than ₹0.', 'error');
      return false;
    }

    const added = Math.min(prevDue, amtInput);
    const newPaid = prevPaid + added;
    const newDue = Math.max(0, net - newPaid);

    apt.amountPaid = newPaid;
    apt.balanceDue = newDue;
    apt.paymentMode = mode;
    if (txnRef) apt.transactionRef = txnRef;
    if (notes) apt.paymentNotes = notes;
    apt.paymentStatus = newDue === 0 ? 'Paid' : 'Partial';
    if (newDue === 0) apt.paidAt = nowTimestamp();

    addAudit(
      'Bill Payment Recorded',
      `INV-${apt.id.replace('APT-', '')} (${apt.id})`,
      `Collected ₹${added.toLocaleString('en-IN')} via ${mode}. Status: ${apt.paymentStatus} (Total Paid: ₹${newPaid.toLocaleString('en-IN')}, Balance Due: ₹${newDue.toLocaleString('en-IN')}).`
    );
    closeModal();
    showToast(
      newDue === 0
        ? `Full payment cleared (₹${newPaid.toLocaleString('en-IN')} via ${mode}) — Sign-off & patient reports unlocked!`
        : `Partial payment of ₹${added.toLocaleString('en-IN')} recorded. Remaining due: ₹${newDue.toLocaleString('en-IN')}.`,
      'success'
    );
    render();
    return true;
  }

  // =========================================================================
  // RECEPTIONIST REMINDER CALLS & CALENDAR UPDATE ENGINE
  // =========================================================================
  function isPatientBookedAppointment(apt) {
    if (!apt) return false;
    return String(apt.bookingSource || '').toLowerCase().includes('patient portal');
  }

  function getReceptionistReminders() {
    const rank = { 'Pending Call': 0, 'Retry Needed': 1, 'Rescheduled': 2, 'Confirmed Visit': 3, 'Cancelled': 4 };
    return (state.appointments || [])
      .filter(a => Boolean(a.reminder) && isPatientBookedAppointment(a))
      .slice()
      .sort((a, b) => (rank[a.reminder.status] ?? 9) - (rank[b.reminder.status] ?? 9));
  }

  function recordReminderCallOutcome(aptId, outcome, newDate = null, newTimeSlot = null, explicitNotes = null) {
    if (!assertAuthorized(['RECEPTIONIST'], 'Record Reminder Call Outcome')) return false;
    const apt = getAppointment(aptId);
    if (!apt || !apt.reminder) return false;

    const noteEl = document.getElementById(`rem-note-${aptId}`) || document.getElementById('rem-reschedule-note');
    const notes = explicitNotes !== null ? explicitNotes.trim() : (noteEl ? noteEl.value.trim() : apt.reminder.callNotes || '');
    const ts = nowTimestamp();
    const docId = apt.assignedDoctorId || (state.doctors.find(d => d.status === 'Approved')?.id || 'DOC-101');

    if (outcome === 'Confirmed Visit') {
      apt.reminder.status = 'Confirmed Visit';
      apt.reminder.outcome = 'Confirmed Visit';
      apt.reminder.callNotes = notes || 'Patient confirmed they are planning to visit as scheduled.';
      apt.reminder.lastUpdatedAt = ts;
      addAudit('Reminder Call — Visit Confirmed', apt.id, `Receptionist called ${getPatient(apt.patientId)?.name || apt.patientId}; patient confirmed attendance for ${apt.date} ${apt.timeSlot || ''}.`);
      showToast(`Confirmed visit for ${apt.id}.`, 'success');
      render();
      return true;
    }

    if (outcome === 'No Answer') {
      apt.reminder.status = 'Retry Needed';
      apt.reminder.outcome = 'No Answer';
      apt.reminder.callNotes = notes || 'No answer on first friendly reminder call; retry scheduled.';
      apt.reminder.lastUpdatedAt = ts;
      addAudit('Reminder Call — No Answer', apt.id, `Logged no-answer for ${apt.id}; marked for retry.`);
      showToast(`Marked ${apt.id} for retry.`, 'info');
      render();
      return true;
    }

    if (outcome === 'Rescheduled') {
      if (!newDate || !newTimeSlot) {
        showToast('Select a new date and an available 30-minute time slot.', 'error');
        return false;
      }
      const newKey = `${docId}|${newDate}|${newTimeSlot}`;
      const oldKey = apt.timeSlot ? `${docId}|${apt.date}|${apt.timeSlot}` : null;
      if (newKey !== oldKey && (state.bookedSlots || []).includes(newKey)) {
        showToast('Selected 30-minute slot is already booked. Pick another slot.', 'error');
        return false;
      }
      if (oldKey) state.bookedSlots = (state.bookedSlots || []).filter(k => k !== oldKey);
      if (!state.bookedSlots.includes(newKey)) state.bookedSlots.push(newKey);

      const oldDesc = `${apt.date} ${apt.timeSlot || ''}`.trim();
      apt.date = newDate;
      apt.timeSlot = newTimeSlot;
      apt.orders.forEach(o => { o.collectionDate = `${newDate} ${newTimeSlot}`; });
      apt.reminder.status = 'Rescheduled';
      apt.reminder.outcome = 'Rescheduled';
      apt.reminder.callNotes = notes || `Calendar updated from ${oldDesc} to ${newDate} ${newTimeSlot}.`;
      apt.reminder.lastUpdatedAt = ts;

      addAudit('Appointment Rescheduled via Reminder Call', apt.id, `Updated calendar from ${oldDesc} to ${newDate} ${newTimeSlot}.`);
      closeModal();
      showToast(`Calendar updated for ${apt.id} -> ${newDate} at ${newTimeSlot}.`, 'success');
      render();
      return true;
    }

    if (outcome === 'Cancelled') {
      if (apt.timeSlot) {
        const oldKey = `${docId}|${apt.date}|${apt.timeSlot}`;
        state.bookedSlots = (state.bookedSlots || []).filter(k => k !== oldKey);
      }
      apt.cancelled = true;
      apt.cancelledAt = ts;
      apt.reminder.status = 'Cancelled';
      apt.reminder.outcome = 'Cancelled';
      apt.reminder.callNotes = notes || 'Patient confirmed they are not visiting; appointment cancelled & slot freed.';
      apt.reminder.lastUpdatedAt = ts;

      addAudit('Appointment Cancelled via Reminder Call', apt.id, `Patient not planning to visit; cancelled ${apt.id} and freed 30-min slot.`);
      showToast(`Cancelled ${apt.id} and freed the 30-min calendar slot.`, 'warning');
      render();
      return true;
    }

    return false;
  }

  // =========================================================================
  // REPEAT-PATIENT HISTORY CHECK & SMART TEST RECOMMENDATION ENGINE
  // =========================================================================
  function getPatientTestRecommendations(patientId) {
    const patient = getPatient(patientId);
    if (!patient) return { visitCount: 0, lastVisitDate: null, recommendations: [] };

    const historyApts = (state.appointments || [])
      .filter(a => a.patientId === patientId && !a.cancelled)
      .sort((a, b) => b.date.localeCompare(a.date));

    if (historyApts.length === 0) {
      return { visitCount: 0, lastVisitDate: null, recommendations: [] };
    }

    const recMap = new Map();
    const addRec = (testCode, priority, reason, basedOnAptId, basedOnDate) => {
      const tm = TEST_MASTER[testCode];
      if (!tm) return;
      const existing = recMap.get(testCode);
      if (!existing || (existing.priority !== 'High' && priority === 'High')) {
        recMap.set(testCode, {
          testCode,
          testName: tm.name,
          price: tm.price,
          department: tm.department,
          priority,
          reason,
          basedOnAptId,
          basedOnDate
        });
      }
    };

    const doneTestCodes = new Set();
    historyApts.forEach(apt => {
      apt.orders.forEach(o => {
        doneTestCodes.add(o.testCode);
        const latest = o.versions && o.versions.length > 0 ? o.versions[o.versions.length - 1] : o.currentDraft;
        const vals = (latest && latest.values) || {};

        if (o.testCode === 'LIPID') {
          const tc = parseFloat(vals.tc), ldl = parseFloat(vals.ldl), tg = parseFloat(vals.tg);
          if ((!isNaN(tc) && tc > 200) || (!isNaN(ldl) && ldl > 100) || (!isNaN(tg) && tg > 150)) {
            addRec('LIPID', 'High', `Prior Lipid Profile (${apt.date}) showed elevated markers (TC: ${vals.tc || '—'}, LDL: ${vals.ldl || '—'}, TG: ${vals.tg || '—'}).`, apt.id, apt.date);
            addRec('SUGAR', 'Routine', `Cardiometabolic co-screening recommended alongside elevated lipid markers (${apt.id}).`, apt.id, apt.date);
          }
        }
        if (o.testCode === 'SUGAR') {
          const fbs = parseFloat(vals.fbs), hba1c = parseFloat(vals.hba1c);
          if ((!isNaN(fbs) && fbs > 99) || (!isNaN(hba1c) && hba1c > 5.6)) {
            addRec('SUGAR', 'High', `Prior glycemic check (${apt.date}) was above normal (FBS: ${vals.fbs || '—'} mg/dL, HbA1c: ${vals.hba1c || '—'}%).`, apt.id, apt.date);
            addRec('LIPID', 'Routine', `Routine lipid follow-up advised for patients with elevated blood glucose (${apt.id}).`, apt.id, apt.date);
          }
        }
        if (o.testCode === 'THYROID') {
          const tsh = parseFloat(vals.tsh);
          if (!isNaN(tsh) && (tsh > 4.2 || tsh < 0.4)) {
            addRec('THYROID', 'High', `Prior Thyroid Panel (${apt.date}) showed out-of-range TSH (${vals.tsh} µIU/mL) — repeat monitoring advised.`, apt.id, apt.date);
          }
        }
        if (o.testCode === 'CBC') {
          const hb = parseFloat(vals.hb), wbc = parseFloat(vals.wbc);
          const minHb = patient.gender === 'Female' ? 12.0 : 13.0;
          if ((!isNaN(hb) && hb < minHb) || (!isNaN(wbc) && wbc > 11000)) {
            addRec('CBC', 'High', `Prior CBC (${apt.date}) flagged abnormal hematology (Hb: ${vals.hb || '—'} g/dL, WBC: ${vals.wbc || '—'}).`, apt.id, apt.date);
          }
        }
        if (o.department === 'Biopsy' && (o.versions?.length > 0 || o.status === 'Approved')) {
          addRec('CBC', 'Routine', `Follow-up baseline hematology advised after ${TEST_MASTER[o.testCode]?.name || 'Biopsy'} (${apt.date}).`, apt.id, apt.date);
        }
      });
    });

    // Suggest missing core preventive screenings the patient hasn't done yet
    const corePanels = [
      { code: 'CBC', why: 'No Complete Blood Count on file in past checkups — recommended annual baseline.' },
      { code: 'LIPID', why: 'No Lipid Profile recorded in past visits — recommended cardiovascular baseline.' },
      { code: 'SUGAR', why: 'No HbA1c / Blood Sugar screening on file — recommended diabetes baseline.' },
      { code: 'THYROID', why: 'No Thyroid Function Panel in history — recommended metabolic baseline.' },
      { code: 'LFT', why: 'No Liver Function Test in history — recommended hepatic baseline.' }
    ];
    corePanels.forEach(cp => {
      if (!doneTestCodes.has(cp.code) && recMap.size < 4) {
        addRec(cp.code, 'Routine', cp.why, historyApts[0].id, historyApts[0].date);
      }
    });

    const list = Array.from(recMap.values()).sort((a, b) => (a.priority === 'High' ? -1 : 1) - (b.priority === 'High' ? -1 : 1));
    return {
      visitCount: historyApts.length,
      lastVisitDate: historyApts[0].date,
      recommendations: list
    };
  }

  function renderRecommendationsHtml(patientId, target = 'receptionist') {
    const info = getPatientTestRecommendations(patientId);
    if (!info || info.visitCount === 0 || info.recommendations.length === 0) return '';
    return `
      <div class="p-4 rounded-xl bg-orange-50/70 border border-orange-200 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-xs font-bold uppercase tracking-wider text-orange-900">Smart Recommendations Based on Patient History</div>
            <div class="text-[11px] text-stone-600">${info.visitCount} prior visit(s) found (Last: ${escapeHtml(info.lastVisitDate)}) — suggested follow-ups & missing baselines:</div>
          </div>
          <button type="button" data-action="${target === 'patient' ? 'sch-add-all-recs' : 'book-add-all-recs'}" data-patient="${escapeHtml(patientId)}" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-teal-600 text-white hover:bg-teal-700 shadow-sm">
            + Add All Recommended
          </button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${info.recommendations.map(r => `
            <div class="bg-white rounded-lg border border-orange-200 p-2.5 flex items-start justify-between gap-2 text-xs">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="font-semibold text-stone-900">${escapeHtml(r.testName)}</span>
                  <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${r.priority === 'High' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-sky-50 text-sky-700 border border-sky-200'}">${escapeHtml(r.priority)}</span>
                </div>
                <div class="text-[11px] text-stone-500 mt-0.5 leading-snug">${escapeHtml(r.reason)}</div>
              </div>
              <button type="button" data-action="${target === 'patient' ? 'sch-add-rec' : 'book-add-rec'}" data-code="${r.testCode}" class="shrink-0 px-2 py-1 rounded-md text-[11px] font-semibold bg-orange-50 text-orange-800 border border-orange-200 hover:bg-orange-100">
                + ₹${r.price}
              </button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // =========================================================================
  // UNIVERSAL PRINT & DOWNLOAD HELPERS (Consolidated Report, Receipt, Test Report)
  // =========================================================================
  function triggerHtmlFileDownload(filename, htmlContent) {
    if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof document !== 'undefined' && document.body) {
      try {
        const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (e) { /* headless fallback */ }
    }
    return true;
  }

  function printPrintableSheet(targetId) {
    try {
      if (typeof document !== 'undefined' && document.querySelectorAll) {
        document.querySelectorAll('.print-active-target').forEach(el => el.classList.remove('print-active-target'));
      }
      const el = (targetId && document.getElementById(targetId))
        || document.getElementById('receipt-print-sheet')
        || document.getElementById('test-report-print-sheet')
        || document.getElementById('pdf-print-sheet');
      if (!el) {
        showToast('Open a report or receipt first before printing.', 'warning');
        return false;
      }

      // Build clean standalone print-ready HTML from the exact sheet (stripping action toolbars)
      let cleanHtml = el.innerHTML || '';
      if (typeof el.cloneNode === 'function') {
        const clone = el.cloneNode(true);
        if (clone.querySelectorAll) {
          clone.querySelectorAll('.no-print, button').forEach(node => node.remove());
        }
        cleanHtml = clone.innerHTML;
      }

      const printDoc = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Meridian PathLab — Print Document</title><script src="https://cdn.tailwindcss.com/3.4.17"><\/script><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet"><style>body{font-family:'Inter',system-ui,sans-serif;background:#fff;color:#1c1917;padding:24px;max-width:860px;margin:0 auto}h1,h2,h3,.font-display{font-family:'Plus Jakarta Sans','Inter',sans-serif}@media print{.print-bar{display:none!important}body{padding:0}}</style></head><body><div class="print-bar" style="display:flex;justify-content:flex-end;gap:8px;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid #e7e5e4"><button onclick="window.print()" style="background:#ea580c;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:600;cursor:pointer">Print / Save as PDF</button></div><div>${cleanHtml}</div></body></html>`;

      // 1. Try opening a dedicated clean print tab/window (works reliably on Cloudflare Pages & desktop browsers)
      let openedWin = null;
      try {
        if (typeof window !== 'undefined' && typeof window.open === 'function') {
          openedWin = window.open('', '_blank', 'width=920,height=740');
        }
      } catch (e) { openedWin = null; }

      if (openedWin && openedWin.document) {
        openedWin.document.open();
        openedWin.document.write(printDoc);
        openedWin.document.close();
        setTimeout(() => {
          try { openedWin.focus(); openedWin.print(); } catch (e) {}
        }, 450);
        showToast('Opened print preview — choose your printer or Save as PDF.', 'success');
        return true;
      }

      // 2. Fallback for sandboxed preview or blocked popups: trigger native print + save a print-ready HTML file
      el.classList.add('print-active-target');
      try {
        if (typeof window !== 'undefined' && typeof window.print === 'function') {
          window.print();
        }
      } catch (e) {}
      setTimeout(() => { try { el.classList.remove('print-active-target'); } catch (e) {} }, 800);

      const fname = `Meridian_Print_${(targetId || 'Document').replace(/[^A-Za-z0-9_-]/g, '')}.html`;
      triggerHtmlFileDownload(fname, printDoc);
      showToast('Print-ready file downloaded! Open it in your browser and press Ctrl+P / Cmd+P to print or Save as PDF.', 'info');
      return true;
    } catch (e) {
      showToast('Could not open print dialog — use the Download button instead.', 'warning');
      return false;
    }
  }

  function downloadInvoiceReceiptFile(aptId) {
    const apt = getAppointment(aptId);
    const patient = apt && getPatient(apt.patientId);
    if (!apt || !patient) return false;
    const invNo = 'INV-' + apt.id.replace('APT-', '');
    const subtotal = apt.orders.reduce((s, o) => s + (TEST_MASTER[o.testCode]?.price || 0), 0);
    const discount = Math.max(0, subtotal - apt.totalAmount);
    const paid = apt.amountPaid !== undefined ? apt.amountPaid : (apt.paymentStatus === 'Paid' ? apt.totalAmount : 0);
    const due = Math.max(0, apt.totalAmount - paid);
    const rows = apt.orders.map(o => {
      const tm = TEST_MASTER[o.testCode];
      return `<tr><td>${escapeHtml(tm.name)}</td><td>${escapeHtml(o.department)}</td><td style="text-align:right">₹${tm.price.toLocaleString('en-IN')}</td></tr>`;
    }).join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(invNo)}</title><style>body{font-family:Arial,sans-serif;max-width:720px;margin:24px auto;color:#1c1917;line-height:1.5}h1{color:#ea580c;margin-bottom:4px}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{border:1px solid #e7e5e4;padding:8px;text-align:left}th{background:#fff7ed}</style></head><body><h1>${escapeHtml(LAB_INFO.name)}</h1><p>${escapeHtml(LAB_INFO.address)} • ${escapeHtml(LAB_INFO.phone)}</p><hr><p><strong>Invoice No:</strong> ${escapeHtml(invNo)} • <strong>Appointment:</strong> ${escapeHtml(apt.id)} (${escapeHtml(apt.date)})<br><strong>Patient:</strong> ${escapeHtml(patient.name)} (${escapeHtml(patient.id)}) • <strong>Payment Status:</strong> ${escapeHtml(apt.paymentStatus)}${apt.paymentMode ? ' (' + escapeHtml(apt.paymentMode) + ')' : ''}</p><table><tr><th>Test / Investigation</th><th>Department</th><th style="text-align:right">Amount</th></tr>${rows}</table><p style="text-align:right">Subtotal: ₹${subtotal.toLocaleString('en-IN')}<br>${discount > 0 ? 'Discount: -₹' + discount.toLocaleString('en-IN') + '<br>' : ''}<strong>Net Total: ₹${apt.totalAmount.toLocaleString('en-IN')}</strong><br>Paid: ₹${paid.toLocaleString('en-IN')} • Balance Due: ₹${due.toLocaleString('en-IN')}${apt.transactionRef ? '<br>Txn Ref: ' + escapeHtml(apt.transactionRef) : ''}</p></body></html>`;
    const filename = `${invNo}_${patient.name.replace(/[^A-Za-z0-9]+/g, '_')}.html`;
    triggerHtmlFileDownload(filename, html);
    addAudit('Billing Receipt Downloaded', `${invNo} (${apt.id})`, `Downloaded itemized billing receipt ${filename}.`);
    showToast(`Downloaded receipt ${filename}.`, 'success');
    return true;
  }

  function downloadIndividualTestReport(aptId, orderId) {
    const apt = getAppointment(aptId);
    const order = apt && apt.orders.find(o => o.id === orderId);
    const patient = apt && getPatient(apt.patientId);
    if (!apt || !order || !patient) return false;
    if (state.currentRole === 'PATIENT' && (apt.paymentStatus !== 'Paid' || (apt.balanceDue || 0) > 0)) {
      showToast('Clear pending dues before downloading test report.', 'error');
      return false;
    }
    const tm = TEST_MASTER[order.testCode];
    const timing = computeOrderCompletionTime(order);
    const latest = order.versions.length > 0 ? order.versions[order.versions.length - 1] : order.currentDraft;
    const reportCode = order.individualReportId || `TRPT-${order.id}-V${Math.max(1, order.versions.length)}`;
    let body = '';
    if (order.department === 'Clinical') {
      const rows = tm.parameters.map(p => `<tr><td>${escapeHtml(p.label)}</td><td><strong>${escapeHtml((latest.values && latest.values[p.key]) || '—')} ${escapeHtml(p.unit)}</strong></td><td>${escapeHtml(p.refText)}</td></tr>`).join('');
      body = `<table><tr><th>Parameter</th><th>Result</th><th>Reference Range</th></tr>${rows}</table><p><strong>Observations:</strong> ${escapeHtml(latest.observations || 'None')}</p>`;
    } else {
      body = `<p><strong>Gross:</strong> ${escapeHtml(latest.gross || 'Pending')}</p><p><strong>Microscopic:</strong> ${escapeHtml(latest.microscopic || 'Pending')}</p><p><strong>Stains:</strong> ${escapeHtml(latest.stains || 'Routine H&E')}</p><p><strong>Impression:</strong> ${escapeHtml(latest.observations || 'Pending')}</p>`;
    }
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(reportCode)}</title><style>body{font-family:Arial,sans-serif;max-width:760px;margin:24px auto;color:#1c1917;line-height:1.5}h1{color:#ea580c}table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #e7e5e4;padding:8px;text-align:left}th{background:#fff7ed}</style></head><body><h1>${escapeHtml(LAB_INFO.name)}</h1><p><strong>Individual Test Report:</strong> ${escapeHtml(tm.name)} (${escapeHtml(reportCode)}) • Status: <strong>${escapeHtml(order.status)}</strong></p><p><strong>Patient:</strong> ${escapeHtml(patient.name)} (${escapeHtml(patient.id)}) • <strong>Appointment:</strong> ${escapeHtml(apt.id)}<br><strong>Doctor:</strong> ${escapeHtml(apt.referringDoctor)} • <strong>Technician Completion Time:</strong> ${escapeHtml(timing.label)} (By ${escapeHtml(timing.completedBy)})</p><hr>${body}</body></html>`;
    const filename = `${reportCode}_${tm.code}.html`;
    triggerHtmlFileDownload(filename, html);
    addAudit('Individual Test Report Downloaded', `${reportCode} (${order.id})`, `Downloaded ${filename}.`);
    showToast(`Downloaded ${filename}.`, 'success');
    return true;
  }

  // =========================================================================
  // EMAIL + PASSWORD AUTHENTICATION & SELF-SIGNUP FOR ALL 7 PERSONAS
  // =========================================================================
  function authenticateWithEmailPassword(emailInput, passwordInput) {
    const email = String(emailInput || '').trim().toLowerCase();
    const password = String(passwordInput || '');
    if (!email || !password) {
      showToast('Please enter both your email address and password.', 'error');
      return false;
    }
    const account = (state.userAccounts || []).find(u => u.email.toLowerCase() === email && u.password === password);
    if (!account) {
      showToast('Invalid email or password. Check your credentials or sign up for a new account.', 'error');
      const errEl = document.getElementById('auth-form-error');
      if (errEl) {
        errEl.textContent = 'Invalid email or password. Try again or expand Demo Accounts below.';
        errEl.classList.remove('hidden');
      }
      return false;
    }
    state.currentUserEmail = account.email;
    if (ROLES[account.role]) {
      ROLES[account.role].userName = account.name;
    }
    if (account.role === 'DOCTOR' && account.doctorId) {
      state.currentDoctorId = account.doctorId;
    }
    if (account.role === 'PATIENT' && account.patientId) {
      state.currentPatientId = account.patientId;
    }
    loginAs(account.role);
    return true;
  }

  function registerNewUserAccount(payload) {
    const name = String(payload.name || '').trim();
    const email = String(payload.email || '').trim().toLowerCase();
    const password = String(payload.password || '');
    const role = payload.role || 'PATIENT';
    const phone = String(payload.phone || '').trim() || '+91 98450 00000';

    if (!name || !email || !email.includes('@')) {
      showToast('Please enter your full name and a valid email address.', 'error');
      return false;
    }
    if (password.length < 6) {
      showToast('Password must be at least 6 characters long.', 'error');
      return false;
    }
    if ((state.userAccounts || []).some(u => u.email.toLowerCase() === email)) {
      showToast('An account with this email already exists. Please sign in instead.', 'error');
      return false;
    }
    if (!ROLES[role]) {
      showToast('Please select a valid role.', 'error');
      return false;
    }

    const newAcc = { email, password, role, name };

    // Auto-create linked Patient or Doctor profile on signup
    if (role === 'PATIENT') {
      const ptId = 'PT-' + (1000 + state.patients.length + 1);
      state.patients.push({
        id: ptId,
        name,
        age: parseInt(payload.age, 10) || 30,
        gender: payload.gender || 'Other',
        phone,
        email,
        city: 'Bengaluru',
        bloodGroup: 'O+',
        familyMembers: []
      });
      newAcc.patientId = ptId;
      state.currentPatientId = ptId;
    } else if (role === 'DOCTOR') {
      const docId = 'DOC-' + (100 + (state.doctors || []).length + 1);
      state.doctors.push({
        id: docId,
        fullName: name.startsWith('Dr.') ? name : `Dr. ${name}`,
        email,
        phone,
        city: 'Bengaluru',
        registrationNumber: '',
        qualification: '',
        specialization: 'Internal Medicine',
        experienceYears: 0,
        clinicName: '',
        clinicAddress: '',
        preferredChannel: 'Email + WhatsApp',
        status: 'Draft',
        submittedAt: null,
        reviewedBy: null,
        reviewedAt: null,
        reviewReason: '',
        documents: []
      });
      newAcc.doctorId = docId;
      state.currentDoctorId = docId;
    }

    state.userAccounts.push(newAcc);
    state.currentUserEmail = email;
    ROLES[role].userName = name;
    addAudit('New Account Registered', `${email} (${ROLES[role].label})`, `Created new ${ROLES[role].label} account for ${name}.`);
    if (typeof saveLocalAppState === 'function') saveLocalAppState();
    loginAs(role);
    showToast(`Welcome, ${name}! Your ${ROLES[role].label} account is ready.`, 'success');
    return true;
  }

  // =========================================================================
  // UNIVERSAL MY ACCOUNT UPDATE (ALL 7 PERSONAS)
  // =========================================================================
  function updateCurrentUserAccount(payload) {
    if (!state.currentRole) return false;
    const acc = getCurrentUserAccount();
    if (!acc) return false;

    const name = String(payload.name || '').trim();
    const email = String(payload.email || '').trim().toLowerCase();
    const phone = String(payload.phone || '').trim();
    const city = String(payload.city || '').trim() || 'Bengaluru';
    const credentials = String(payload.credentials || '').trim();
    const notifyPref = payload.notifyPref || 'Email + WhatsApp';
    const newPassword = String(payload.newPassword || '');
    const confirmPassword = String(payload.confirmPassword || '');

    if (!name || !email || !email.includes('@')) {
      showToast('Please enter a valid full name and email address.', 'error');
      return false;
    }
    if (!phone) {
      showToast('Please enter a valid phone / WhatsApp number.', 'error');
      return false;
    }
    const emailConflict = (state.userAccounts || []).some(u => u !== acc && u.email.toLowerCase() === email);
    if (emailConflict) {
      showToast('Another user account is already registered with that email address.', 'error');
      return false;
    }
    if (newPassword || confirmPassword) {
      if (newPassword.length < 6) {
        showToast('New password must be at least 6 characters long.', 'error');
        return false;
      }
      if (newPassword !== confirmPassword) {
        showToast('New password and confirmation do not match.', 'error');
        return false;
      }
      acc.password = newPassword;
    }

    acc.name = name;
    acc.email = email;
    acc.phone = phone;
    acc.city = city;
    acc.credentials = credentials;
    acc.notifyPref = notifyPref;
    state.currentUserEmail = email;

    // Sync active Role display name, credentials & initials avatar
    const role = ROLES[state.currentRole];
    if (role) {
      role.userName = name;
      if (credentials) role.credentials = credentials;
      const initials = name.replace(/^Dr\.?\s*/i, '').split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toUpperCase();
      if (initials) role.avatar = initials;
    }

    // Sync linked Patient or Doctor profile if applicable
    if (state.currentRole === 'PATIENT') {
      const pt = getCurrentPatientProfile();
      if (pt) {
        pt.name = name;
        pt.email = email;
        pt.phone = phone;
        pt.city = city;
        if (payload.ptAge) {
          const parsedAge = parseInt(payload.ptAge, 10);
          if (parsedAge >= 1 && parsedAge <= 120) pt.age = parsedAge;
        }
        if (payload.ptGender) pt.gender = payload.ptGender;
        if (payload.ptBlood) pt.bloodGroup = payload.ptBlood;
      }
    } else if (state.currentRole === 'DOCTOR') {
      const doc = getCurrentDoctorProfile();
      if (doc) {
        doc.fullName = name;
        doc.email = email;
        doc.phone = phone;
        doc.city = city;
        doc.preferredChannel = notifyPref;
      }
    }

    addAudit('Account Profile Updated', `${email} (${role ? role.label : state.currentRole})`, `Updated account details for ${name}${newPassword ? ' (including password)' : ''}.`);
    if (typeof saveLocalAppState === 'function') saveLocalAppState();
    showToast('Your account details have been saved.', 'success');
    render();
    return true;
  }

  // =========================================================================
  // PATIENT CUSTOMER SUPPORT & FAQS
  // =========================================================================
  const PATIENT_FAQS = [
    {
      q: 'How long does it take to receive my lab test reports?',
      a: 'Most routine blood tests (CBC, Sugar, Lipid, Thyroid, LFT) are ready within 6 to 12 hours after sample collection. Biopsy reports typically take 36 to 48 hours.'
    },
    {
      q: 'Do I need to fast before my blood test?',
      a: 'Fasting for 10 to 12 hours (only plain water allowed) is required for Lipid Profile and Fasting Blood Sugar. Tests like CBC and Thyroid do not require fasting.'
    },
    {
      q: 'Why is my Download Report button locked?',
      a: 'Reports unlock automatically once three steps are complete: (1) all pending dues are cleared, (2) our Pathologist signs the report, and (3) your assigned Doctor approves it.'
    },
    {
      q: 'How do I book or reschedule a 30-minute doctor & lab slot?',
      a: 'Open the Schedule Appointment tab to pick an approved doctor, date, and available 30-minute time slot. You can cancel unstarted bookings directly from My Tests & Reports, or ask Reception to reschedule during your reminder call.'
    },
    {
      q: 'How does 60-minute home sample collection work?',
      a: 'Choose At-Home Sample Collection while booking. A trained phlebotomist arrives with barcoded tubes and a temperature-controlled 2–8°C cold-chain kit to keep your sample safe.'
    },
    {
      q: 'Will my test results be exposed in SMS or WhatsApp messages?',
      a: 'No. For your privacy, we never put sensitive medical numbers inside SMS or WhatsApp text. You receive a secure notification letting you know your report is ready to view or download.'
    }
  ];

  function submitPatientSupportTicket(payload) {
    if (!assertAuthorized(['PATIENT'], 'Submit Support Query')) return false;
    const patient = getCurrentPatientProfile();
    if (!patient) return false;
    const category = payload.category || 'General Query';
    const appointmentId = payload.appointmentId || '';
    const message = String(payload.message || '').trim();
    if (!message || message.length < 5) {
      showToast('Please describe your question (at least 5 characters) before sending.', 'error');
      return false;
    }
    if (!Array.isArray(state.supportTickets)) state.supportTickets = [];
    const ticketId = 'SUP-' + (100 + state.supportTickets.length + 1);
    state.supportTickets.unshift({
      id: ticketId,
      patientId: patient.id,
      category,
      appointmentId,
      message,
      status: 'Open — Callback Requested',
      reply: '',
      createdAt: nowTimestamp()
    });
    addAudit('Patient Support Query Raised', `${ticketId} (${patient.id})`, `${patient.name} raised a ${category} query${appointmentId ? ' for ' + appointmentId : ''}.`);
    if (typeof saveLocalAppState === 'function') saveLocalAppState();
    showToast(`Support ticket ${ticketId} submitted! Our care team will contact you shortly.`, 'success');
    render();
    return true;
  }

  function acceptCurrentPersonaTerms() {
    if (!state.currentRole) return false;
    const acc = getCurrentUserAccount();
    const role = ROLES[state.currentRole];
    const key = `${state.currentRole}|${acc ? acc.email.toLowerCase() : 'default'}`;
    if (!state.termsAcceptances || typeof state.termsAcceptances !== 'object') state.termsAcceptances = {};
    const ts = nowTimestamp();
    state.termsAcceptances[key] = ts;
    addAudit('Terms & Conditions Accepted', `${role ? role.label : state.currentRole} (${acc ? acc.email : 'user'})`, `Acknowledged ${role ? role.label : ''} Terms & Conditions on ${ts}.`);
    if (typeof saveLocalAppState === 'function') saveLocalAppState();
    showToast(`${role ? role.label : ''} Terms & Conditions accepted.`, 'success');
    render();
    return true;
  }

  // =========================================================================
  // PATIENT SAVED ADDRESSES ENGINE (Home Sample Collection & Delivery)
  // =========================================================================
  function getPatientAddresses(patient) {
    if (!patient) return [];
    if (!Array.isArray(patient.addresses)) {
      patient.addresses = [
        {
          id: `ADDR-${patient.id}-1`,
          label: 'Home',
          line1: `12th Main Road, Indiranagar`,
          landmark: 'Near Metro Station',
          city: patient.city || 'Bengaluru',
          pincode: '560038',
          isDefault: true
        }
      ];
    }
    return patient.addresses;
  }

  function addPatientAddress({ label, line1, landmark, city, pincode, isDefault }) {
    if (!assertAuthorized(['PATIENT'], 'Add Saved Address')) return false;
    const patient = getCurrentPatientProfile();
    if (!patient) return false;
    const cleanLine1 = (line1 || '').trim();
    const cleanCity = (city || '').trim();
    const cleanPin = (pincode || '').trim();
    if (!cleanLine1 || !cleanCity || !cleanPin) {
      showToast('Please enter street address, city, and PIN code.', 'error');
      return false;
    }
    const list = getPatientAddresses(patient);
    const makeDefault = Boolean(isDefault) || list.length === 0;
    if (makeDefault) list.forEach(a => { a.isDefault = false; });
    const newAddr = {
      id: `ADDR-${Date.now().toString().slice(-5)}`,
      label: (label || 'Home').trim(),
      line1: cleanLine1,
      landmark: (landmark || '').trim(),
      city: cleanCity,
      pincode: cleanPin,
      isDefault: makeDefault
    };
    list.push(newAddr);
    addAudit('Patient Address Added', patient.id, `Added ${newAddr.label} address (${newAddr.city} - ${newAddr.pincode}).`);
    showToast(`Saved "${newAddr.label}" address.`, 'success');
    render();
    return true;
  }

  function setDefaultPatientAddress(addrId) {
    if (!assertAuthorized(['PATIENT'], 'Set Default Address')) return false;
    const patient = getCurrentPatientProfile();
    if (!patient) return false;
    const list = getPatientAddresses(patient);
    if (!list.some(a => a.id === addrId)) return false;
    list.forEach(a => { a.isDefault = a.id === addrId; });
    addAudit('Default Address Updated', patient.id, `Updated default home collection address (${addrId}).`);
    showToast('Default address updated.', 'success');
    render();
    return true;
  }

  function deletePatientAddress(addrId) {
    if (!assertAuthorized(['PATIENT'], 'Delete Saved Address')) return false;
    const patient = getCurrentPatientProfile();
    if (!patient) return false;
    const list = getPatientAddresses(patient);
    const idx = list.findIndex(a => a.id === addrId);
    if (idx === -1) return false;
    const removed = list.splice(idx, 1)[0];
    if (removed.isDefault && list.length > 0) list[0].isDefault = true;
    addAudit('Patient Address Removed', patient.id, `Removed ${removed.label} address.`);
    showToast(`Removed "${removed.label}" address.`, 'info');
    render();
    return true;
  }

  // =========================================================================
  // HOMEPAGE CALL NOW / MOBILE BOOKING CALLBACK MODAL
  // =========================================================================
  function openCallBookingModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    const dialNum = (LAB_INFO.phone || (LAB_INFO.phone || LAB_INFO.helpline || '+91 80 4123 9800') || '+91 80 4123 9800').replace(/[^0-9+]/g, '');
    root.innerHTML = `
      <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 fade-in">
        <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
          <div class="px-5 py-4 bg-emerald-600 text-white flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                <i data-lucide="phone-call" class="w-5 h-5"></i>
              </div>
              <div>
                <h3 class="font-display text-sm font-bold">Call Now to Book Lab Tests</h3>
                <p class="text-[11px] text-emerald-100">24/7 Bengaluru Booking Desk • 60-Min Home Collection</p>
              </div>
            </div>
            <button type="button" data-action="close-modal" class="text-white/80 hover:text-white text-xl leading-none">&times;</button>
          </div>

          <div class="p-5 space-y-4">
            <!-- Direct Dial Box -->
            <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
              <div>
                <div class="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Direct Booking Helpline</div>
                <div class="font-mono text-base font-extrabold text-emerald-950 mt-0.5">${escapeHtml((LAB_INFO.phone || LAB_INFO.helpline || '+91 80 4123 9800'))}</div>
              </div>
              <div class="flex items-center gap-1.5">
                <a href="tel:${escapeHtml(dialNum)}" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs">
                  <i data-lucide="phone" class="w-3.5 h-3.5"></i> Dial
                </a>
                <button type="button" data-action="copy-helpline" class="px-2.5 py-1.5 rounded-lg bg-white border border-emerald-200 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold">Copy</button>
              </div>
            </div>

            <!-- Or Request Instant 2-Min Callback -->
            <div class="relative flex items-center py-1">
              <div class="flex-grow border-t border-slate-200"></div>
              <span class="shrink mx-3 text-[11px] font-semibold text-slate-400 uppercase">Or get a callback in 2 mins</span>
              <div class="flex-grow border-t border-slate-200"></div>
            </div>

            <form id="home-callback-form" class="space-y-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Your Mobile Number</label>
                <input name="mobile" type="tel" required placeholder="+91 98450 00000" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input name="name" type="text" required placeholder="e.g., Priya Nair" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Test / Package Interested In</label>
                <select name="testInterest" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500">
                  <option value="60-Min Home Sample Collection">60-Min Home Sample Collection</option>
                  <option value="Full Body Preventive Checkup">Full Body Preventive Checkup</option>
                  <option value="CBC / Thyroid / HbA1c / Lipid Profile">CBC / Thyroid / HbA1c / Lipid Profile</option>
                  <option value="Biopsy / Histopathology Consultation">Biopsy / Histopathology Consultation</option>
                  <option value="General Booking Assistance">General Booking Assistance</option>
                </select>
              </div>
              <button type="submit" class="w-full py-2.5 rounded-xl text-xs font-bold btn-dynamic">
                Request Instant Callback &rarr;
              </button>
            </form>
          </div>
        </div>
      </div>
    `;
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
    const cbForm = document.getElementById('home-callback-form');
    if (cbForm) {
      cbForm.addEventListener('submit', e => {
        e.preventDefault();
        submitHomeCallbackRequest({
          mobile: cbForm.mobile.value,
          name: cbForm.name.value,
          testInterest: cbForm.testInterest.value
        });
      });
    }
  }

  function submitHomeCallbackRequest({ mobile, name, testInterest }) {
    const cleanMobile = (mobile || '').trim();
    const cleanName = (name || '').trim();
    if (!cleanMobile || !cleanName) {
      showToast('Please enter your name and mobile number.', 'error');
      return false;
    }
    if (!Array.isArray(state.callbackRequests)) state.callbackRequests = [];
    const req = {
      id: `CB-${Date.now().toString().slice(-5)}`,
      name: cleanName,
      mobile: cleanMobile,
      testInterest: testInterest || 'General Booking Assistance',
      createdAt: nowTimestamp(),
      status: 'Callback Requested'
    };
    state.callbackRequests.unshift(req);
    addAudit('Mobile Callback Requested', req.id, `${req.name} (${req.mobile}) requested booking callback for ${req.testInterest}.`);
    closeModal();
    showToast(`Callback requested! Our desk will call ${req.mobile} within 2 minutes.`, 'success');
    return true;
  }

  function copyHelplineNumber() {
    const text = (LAB_INFO.phone || LAB_INFO.helpline || '+91 80 4123 9800');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(`Copied ${text} to clipboard.`, 'info')).catch(() => fallbackCopyText(text));
    } else {
      fallbackCopyText(text);
    }
  }

  function fallbackCopyText(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(`Copied ${text} to clipboard.`, 'info');
    } catch (e) {
      showToast(`Helpline: ${text}`, 'info');
    }
  }
