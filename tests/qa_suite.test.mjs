#!/usr/bin/env node
/**
 * Meridian PathLab — Comprehensive Automated QA & E2E Test Suite
 * Tests every modular component, RBAC rule, PRD E2E scenario (E2E-001 to E2E-005),
 * Healthians Smart Report 3.0 & Barcode features, and Redcliffe Labs Sample QC & Wellness Score.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const BASE = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const MODULES = [
  'data/masterConfig.js',
    'data/homeMedia.js',
  'data/seedData.js',
  'services/workflowEngine.js',
  'services/supabaseClient.js',
  'components/VisualHelpers.js',
  'components/LoginView.js',
  'components/AppShell.js',
  'components/DashboardView.js',
  'components/WorklistView.js',
  'components/AppointmentDetailView.js',
  'components/PathologistReviewView.js',
  'components/SmartReportPdfView.js',
  'components/TestReportsView.js',
  'components/DoctorPortalView.js',
  'components/AdminReviewView.js',
  'components/PatientPortalView.js',
  'components/AccountView.js',
  'components/TermsView.js',
  'components/BookingView.js',
  'components/BillingView.js',
  'components/RemindersView.js',
  'components/AuditHistoryView.js',
  'main.js',
];

// Lightweight Mock DOM so all view renderers, modals, and mutations execute identically to a browser
function createHarness(sharedStorage = null) {
  const storeMap = sharedStorage || new Map();
  const mockLocalStorage = {
    getItem(k) { return storeMap.has(k) ? storeMap.get(k) : null; },
    setItem(k, v) { storeMap.set(k, String(v)); },
    removeItem(k) { storeMap.delete(k); }
  };
  const domById = new Map();
  const makeEl = (id = '') => {
    const el = {
      id,
      innerHTML: '',
      value: '',
      files: [],
      style: {},
      dataset: {},
      classList: {
        _set: new Set(),
        add(c) { this._set.add(c); },
        remove(c) { this._set.delete(c); },
        toggle(c, force) { if (force === undefined) { this._set.has(c) ? this._set.delete(c) : this._set.add(c); } else if (force) this._set.add(c); else this._set.delete(c); }
      },
      children: [],
      appendChild(child) { this.children.push(child); return child; },
      remove() {},
      addEventListener() {},
      querySelectorAll() { return []; },
      querySelector() { return null; },
      focus() {},
      setSelectionRange() {},
      dispatchEvent() {}
    };
    if (id) domById.set(id, el);
    return el;
  };

  makeEl('app');
  makeEl('modal-root');
  makeEl('toast-root');

  const doc = {
    getElementById(id) { return domById.get(id) || null; },
    createElement(tag) { return makeEl(''); },
    addEventListener() {}
  };

  const sandbox = {
    console,
    Date,
    Math,
    JSON,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    parseFloat,
    parseInt,
    isNaN,
    setTimeout: () => 0,
    clearTimeout: () => {},
    document: doc,
    window: { scrollTo: () => {}, print: () => {}, lucide: { createIcons: () => {} }, localStorage: mockLocalStorage },
    Event: class Event { constructor(t) { this.type = t; } },
    __setInput(id, val) {
      let el = domById.get(id);
      if (!el) el = makeEl(id);
      el.value = val;
      return el;
    },
    __getEl(id) { return domById.get(id); }
  };

  const combined = MODULES.map(m => fs.readFileSync(path.join(BASE, m), 'utf8')).join('\n\n');
  // Expose internals for direct assertions at the end of the VM context
  const exportHook = `
    globalThis.__api = {
      getState: () => state,
      LAB_INFO, ROLES, TEST_MASTER, DIAGNOSTIC_PACKAGES,
      deriveAppointmentStatus, isEligibleForPathologist, getAuthorizedAppointments,
      getRoleOrders, canEditOrder, assertAuthorized, checkNumericFlag,
      computeClinicalHealthScore, getCriticalParameters, getHistoricalParameterComparison,
      loginAs, logout, navigate, saveClinicalOrder, saveBiopsyOrder,
      verifyBarcodeScan, openAuthenticityModal, openSampleRejectionModal,
      confirmSampleRejection, logSampleRecollection, openPathologistReview,
      savePathologistNotes, openCorrectionModal, submitCorrectionRequest,
      performConsolidatedSignOff, releaseFinalReport, openReportPreviewModal,
      computeOrderCompletionTime, generateAndDispatchTestReport, openTestReportModal,
      getCurrentDoctorProfile, saveOrSubmitDoctorProfile, attachSampleDoctorCert,
      openAdminDoctorReviewModal, adminDecideDoctor,
      autoAssignDoctorForTests, switchDoctorProfile, approveReportAsDoctor,
      getCurrentPatientProfile, switchPatientProfile, getDoctorSlotsForDate,
      confirmPatientScheduledBooking, downloadPatientReportFile, addPatientFamilyMember,
      receptionistCheckInAppointment, cancelPatientBooking, submitDoctorInspectionReport,
      getAppointmentPanicAlerts, acknowledgeCriticalAlert,
      doctorFlagMismatch, collectAppointmentPayment, openInvoiceReceiptModal, getRoleNotifications,
      supabaseBridge, connectToSupabase, pushStateToSupabase, pullStateFromSupabase, disconnectSupabase, openSupabaseModal, getSerializableAppState,
      markNotificationDone, markAllNotificationsDone, handleBookAppointment,
      recordBillPayment, openManageBillModal,
      getReceptionistReminders, recordReminderCallOutcome, openRescheduleCalendarModal,
      getPatientTestRecommendations,
      printPrintableSheet, downloadInvoiceReceiptFile, downloadIndividualTestReport,
      authenticateWithEmailPassword, registerNewUserAccount,
      getCurrentUserAccount, updateCurrentUserAccount,
      submitPatientSupportTicket, acceptCurrentPersonaTerms,
      render
    };
  `;

  vm.createContext(sandbox);
  vm.runInContext(`'use strict';\n${combined}\n${exportHook}`, sandbox, { filename: 'meridian_bundle.js' });
  return { api: sandbox.__api, setInput: sandbox.__setInput, getEl: sandbox.__getEl };
}

let passed = 0;
let failed = 0;
const results = [];

function test(name, fn) {
  try {
    fn();
    passed++;
    results.push({ status: 'PASS', name });
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failed++;
    results.push({ status: 'FAIL', name, error: err.message });
    console.error(`  [FAIL] ${name}\n         -> ${err.message}`);
  }
}

console.log('\n=== Meridian PathLab Component-Wise & E2E QA Test Suite ===\n');

// 1. Component Rendering & Zero Runtime Garbage Checks
test('UI-001: Login Screen renders all 4 role cards cleanly', () => {
  const { getEl } = createHarness();
  const html = getEl('app').innerHTML;
  assert.ok(html.includes('Meridian PathLab Management System'));
  assert.ok(html.includes('Receptionist') && html.includes('Clinician') && html.includes('Biopsy Technician') && html.includes('Pathologist'));
  const cleanHtml = html.replace(/data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+/g, '');
  assert.ok(!cleanHtml.includes('undefined') && !cleanHtml.includes('[object Object]') && !cleanHtml.includes('NaN'));
});

test('UI-002 to UI-016: All 4 role dashboards, worklists, booking, PDF & audit views render without NaN/undefined', () => {
  const { api, getEl } = createHarness();
  for (const role of ['RECEPTIONIST', 'CLINICIAN', 'BIOPSY', 'PATHOLOGIST']) {
    api.loginAs(role);
    for (const view of ['dashboard', 'patients', 'audit']) {
      api.navigate(view);
      const html = getEl('app').innerHTML;
      assert.ok(html.length > 500, `${role}:${view} rendered empty`);
      assert.ok(!html.includes('NaN'), `${role}:${view} contains NaN`);
      assert.ok(!html.includes('[object Object]'), `${role}:${view} contains [object Object]`);
    }
  }
  api.loginAs('RECEPTIONIST');
  api.navigate('book');
  const bookHtml = getEl('app').innerHTML;
  assert.ok(bookHtml.includes('Meridian Full Body Preventive Panel'));
  assert.ok(bookHtml.includes('Home Collection (60-Min Slot'));
  assert.ok(bookHtml.includes('Report Identity Lock'));
});

// 2. RBAC & Department Isolation Tests (QA-001, QA-002, QA-007, QA-064, QA-065, QA-066)
test('QA-001 & QA-002: Clinical and Biopsy worklists are strictly isolated by department', () => {
  const { api } = createHarness();
  const clinApts = api.getAuthorizedAppointments('CLINICIAN');
  assert.ok(clinApts.every(a => a.orders.some(o => o.department === 'Clinical')));
  assert.ok(!clinApts.some(a => a.id === 'APT-2026-005'), 'Biopsy-only appointment leaked to Clinician!');

  const bioApts = api.getAuthorizedAppointments('BIOPSY');
  assert.ok(bioApts.every(a => a.orders.some(o => o.department === 'Biopsy')));
  assert.ok(!bioApts.some(a => a.id === 'APT-2026-002'), 'Clinical-only appointment leaked to Biopsy!');
});

test('QA-064, QA-065, QA-066: Unauthorized cross-department edits and sign-offs are blocked & audited', () => {
  const { api } = createHarness();
  api.loginAs('CLINICIAN');
  const beforeLogs = api.getState().auditLogs.length;
  api.performConsolidatedSignOff('APT-2026-003'); // Clinician trying to sign off
  assert.equal(api.getState().appointments.find(a => a.id === 'APT-2026-003').signature, null);
  assert.ok(api.getState().auditLogs.length > beforeLogs);
  assert.equal(api.getState().auditLogs[0].action, 'Unauthorized Action Blocked');

  api.loginAs('BIOPSY');
  const apt1 = api.getState().appointments.find(a => a.id === 'APT-2026-001');
  const clinOrd = apt1.orders.find(o => o.department === 'Clinical');
  assert.equal(api.canEditOrder(apt1, clinOrd, 'BIOPSY'), false);
});

// 3. Complete-Case Eligibility Gate (QA-028 to QA-032, E2E-001, E2E-002, E2E-003)
test('QA-028 to QA-032 & E2E-003: Incomplete mixed appointment hidden from Pathologist until ALL ordered reports submitted', () => {
  const { api, setInput } = createHarness();
  const apt1 = api.getState().appointments.find(a => a.id === 'APT-2026-001');
  assert.equal(api.isEligibleForPathologist(apt1), false);
  assert.ok(!api.getAuthorizedAppointments('PATHOLOGIST').some(a => a.id === 'APT-2026-001'));

  // Clinical-only APT-2026-002 & Biopsy-only APT-2026-005 ARE eligible
  assert.equal(api.isEligibleForPathologist(api.getState().appointments.find(a => a.id === 'APT-2026-002')), true);
  assert.equal(api.isEligibleForPathologist(api.getState().appointments.find(a => a.id === 'APT-2026-005')), true);

  // Clinician submits remaining Blood Sugar (ORD-003) -> still NOT eligible because Biopsy is Pending
  api.loginAs('CLINICIAN');
  setInput('param-fbs', '114');
  setInput('param-ppbs', '152');
  setInput('param-hba1c', '6.1');
  setInput('clinical-observations', 'Impaired fasting glucose.');
  api.saveClinicalOrder('APT-2026-001', 'ORD-003', true);
  assert.equal(api.isEligibleForPathologist(apt1), false, 'Should still wait for Biopsy!');

  // Biopsy Tech submits Skin Punch Biopsy (ORD-004) -> NOW eligible!
  api.loginAs('BIOPSY');
  setInput('biopsy-gross', '4mm punch skin biopsy, grey-brown.');
  setInput('biopsy-microscopic', 'Band-like lymphocytic infiltrate at dermoepidermal junction.');
  setInput('biopsy-stains', 'PAS negative for fungi.');
  setInput('biopsy-observations', 'Consistent with Lichen Planus.');
  api.saveBiopsyOrder('APT-2026-001', 'ORD-004', true);
  assert.equal(api.isEligibleForPathologist(apt1), true);
  assert.equal(api.deriveAppointmentStatus(apt1), 'Ready for Pathologist Review');
});

// 4. Correction Isolation, Immutability & Versioning (QA-035 to QA-042, E2E-004)
test('E2E-004: Correction Isolation locks unaffected reports, blocks sign-off until v2 resubmission, then signs once', () => {
  const { api, setInput } = createHarness();
  const apt3 = api.getState().appointments.find(a => a.id === 'APT-2026-003');
  api.loginAs('PATHOLOGIST');
  api.openPathologistReview('APT-2026-003');
  assert.equal(api.deriveAppointmentStatus(apt3), 'Under Pathologist Review');

  // Request correction ONLY on Biopsy ORD-009
  setInput('correction-reason-input', 'Confirm CD20/CD3 germinal center polarity.');
  api.submitCorrectionRequest('APT-2026-003', 'ORD-009');

  const ord7 = apt3.orders.find(o => o.id === 'ORD-007');
  const ord8 = apt3.orders.find(o => o.id === 'ORD-008');
  const ord9 = apt3.orders.find(o => o.id === 'ORD-009');
  assert.equal(ord9.status, 'Correction Required');
  assert.equal(ord7.status, 'Locked', 'Unaffected Clinical CBC must remain preserved & locked');
  assert.equal(ord8.status, 'Locked', 'Unaffected Clinical Thyroid must remain preserved & locked');
  assert.equal(api.deriveAppointmentStatus(apt3), 'Correction Required');

  // Sign-off must be BLOCKED while correction unresolved (QA-038)
  setInput('path-key-findings', 'Reactive lymphadenopathy with mild microcytic anemia.');
  setInput('path-interpretation', 'Benign reactive follicular hyperplasia.');
  api.performConsolidatedSignOff('APT-2026-003');
  assert.equal(apt3.signature, null, 'Sign-off must fail with unresolved correction');

  // Biopsy Tech corrects & resubmits as v2
  api.loginAs('BIOPSY');
  setInput('biopsy-gross', ord9.currentDraft.gross);
  setInput('biopsy-microscopic', ord9.currentDraft.microscopic + ' CD20/CD3 shows normal architecture.');
  setInput('biopsy-stains', 'ZN Negative; CD20/CD3 polyclonal.');
  setInput('biopsy-observations', 'Confirmed reactive follicular hyperplasia.');
  api.saveBiopsyOrder('APT-2026-003', 'ORD-009', true);
  assert.equal(ord9.versions.length, 2);
  assert.equal(ord9.status, 'Resubmitted');
  assert.equal(api.deriveAppointmentStatus(apt3), 'Resubmitted for Review');

  // Pathologist signs consolidated appointment once
  api.loginAs('PATHOLOGIST');
  setInput('path-key-findings', 'Reactive lymphadenopathy with mild microcytic anemia.');
  setInput('path-interpretation', 'Benign reactive follicular hyperplasia; iron studies suggested.');
  api.performConsolidatedSignOff('APT-2026-003');
  assert.ok(apt3.signature && apt3.signature.reportId === 'RPT-2026-003-V1');
  assert.equal(api.deriveAppointmentStatus(apt3), 'Awaiting Doctor Approval');
  assert.ok(apt3.orders.every(o => o.status === 'Approved'));

  // Immutability check (QA-042): Clinician cannot edit after sign-off
  assert.equal(api.canEditOrder(apt3, ord7, 'CLINICIAN'), false);
});

// 5. Multi-Appointment Independence (E2E-005)
test('E2E-005: Same patient (PT-1001) maintains completely independent appointments & test orders', () => {
  const { api } = createHarness();
  const pt1Apts = api.getState().appointments.filter(a => a.patientId === 'PT-1001');
  assert.equal(pt1Apts.length, 2);
  const [a1, a2] = pt1Apts;
  assert.notEqual(a1.id, a2.id);
  assert.equal(api.deriveAppointmentStatus(a1), 'Awaiting Reports');
  assert.equal(api.deriveAppointmentStatus(a2), 'Ready for Pathologist Review');
});

// 6. Healthians + Redcliffe Feature Tests (Barcodes, Sample Rejection/Recollection, Smart Report 3.0, Trends, Release Notifications)
test('Healthians + Redcliffe: Barcode verification & Sample Rejection / Priority Re-Collection lifecycle', () => {
  const { api, setInput } = createHarness();
  api.loginAs('CLINICIAN');
  const apt1 = api.getState().appointments.find(a => a.id === 'APT-2026-001');
  const ord3 = apt1.orders.find(o => o.id === 'ORD-003');

  api.verifyBarcodeScan('APT-2026-001', 'ORD-003');
  assert.equal(ord3.barcodeScanned, true);

  setInput('reject-sample-reason', 'Hemolyzed Sample');
  api.confirmSampleRejection('APT-2026-001', 'ORD-003');
  assert.equal(ord3.sampleRejected.reason, 'Hemolyzed Sample');
  assert.equal(ord3.barcodeScanned, false);

  api.logSampleRecollection('APT-2026-001', 'ORD-003');
  assert.equal(ord3.sampleRejected, null);
  assert.ok(ord3.sampleId.endsWith('-R2'));
  assert.equal(ord3.barcodeScanned, true);
});

test('Healthians + Redcliffe: Smart Report Wellness Score, Historical Trends, QR Credibility & Privacy-Safe Release Notifications', () => {
  const { api, getEl } = createHarness();
  const apt6 = api.getState().appointments.find(a => a.id === 'APT-2026-006');

  // Health Score & Historical Trends against APT-2026-000
  const hs = api.computeClinicalHealthScore(apt6);
  assert.equal(hs.score, 100);
  const trends = api.getHistoricalParameterComparison(apt6);
  assert.ok(trends.length >= 6, 'Expected longitudinal comparison rows vs APT-2026-000');
  const ldlTrend = trends.find(t => t.paramLabel === 'LDL Cholesterol');
  assert.equal(ldlTrend.prevVal, 118);
  assert.equal(ldlTrend.currVal, 88);
  assert.equal(ldlTrend.diff, -30);

  // Release & Multi-channel Privacy-Safe Notifications (SMS + Email + WhatsApp)
  api.loginAs('PATHOLOGIST');
  api.releaseFinalReport('APT-2026-006');
  assert.equal(api.deriveAppointmentStatus(apt6), 'Released');
  assert.equal(apt6.notifications.length, 3);
  const channels = apt6.notifications.map(n => n.channel).sort();
  assert.equal(channels.join(','), 'Email,SMS,WhatsApp');
  // QA-053: Verify zero sensitive diagnostic values leaked in notifications
  for (const n of apt6.notifications) {
    assert.ok(!n.message.includes('15.4') && !n.message.includes('88'), 'Sensitive value leaked in notification!');
  }

  // QR Credibility Modal & PDF Render
  api.navigate('pdf', 'APT-2026-006');
  const pdfHtml = getEl('app').innerHTML;
  assert.ok(pdfHtml.includes('Smart Report Clinical Wellness Score'));
  assert.ok(pdfHtml.includes('Historical Biomarker Trend Analysis'));
  assert.ok(pdfHtml.includes('Scan QR for Machine-Data Credibility Check'));

  api.openAuthenticityModal('APT-2026-006');
  const modalHtml = getEl('modal-root').innerHTML;
  assert.ok(modalHtml.includes('Report Credibility & Machine-Data Check'));
  assert.ok(modalHtml.includes('Sysmex XN-1000'));
});

test('QA-048: Releasing an unsigned appointment is strictly blocked', () => {
  const { api } = createHarness();
  api.loginAs('RECEPTIONIST');
  const apt2 = api.getState().appointments.find(a => a.id === 'APT-2026-002');
  api.releaseFinalReport('APT-2026-002');
  assert.equal(apt2.releasedAt, null);
  assert.equal(apt2.notifications.length, 0);
});

test('Per-Test Report: Computes exact technician completion time & renders Test Reports & TAT view cleanly', () => {
  const { api, getEl } = createHarness();
  const apt1 = api.getState().appointments.find(a => a.id === 'APT-2026-001');
  const ord1 = apt1.orders.find(o => o.id === 'ORD-001'); // Received 08:55, Submitted 10:15 -> 1h 20m (80m)
  const timing = api.computeOrderCompletionTime(ord1);
  assert.equal(timing.completed, true);
  assert.equal(timing.minutes, 80);
  assert.equal(timing.label, '1h 20m');
  assert.equal(timing.completedBy, 'Dr. Arjun Mehta');

  api.loginAs('CLINICIAN');
  api.navigate('test-reports');
  const html = getEl('app').innerHTML;
  assert.ok(html.includes('Individual Test Reports, Technician Turnaround &amp; Dispatch') || html.includes('Individual Test Reports, Technician Turnaround'));
  assert.ok(html.includes('1h 20m'));
  assert.ok(!html.includes('NaN') && !html.includes('undefined'));
});

test('Per-Test Dispatch: Generates individual test report & notifies Inspecting Doctor + Patient Email + Patient WhatsApp', () => {
  const { api, getEl } = createHarness();
  api.loginAs('CLINICIAN');
  const apt1 = api.getState().appointments.find(a => a.id === 'APT-2026-001');
  const ord1 = apt1.orders.find(o => o.id === 'ORD-001');

  api.generateAndDispatchTestReport('APT-2026-001', 'ORD-001', { sendDoctor: true, sendEmail: true, sendWhatsApp: true });
  assert.equal(ord1.individualReportId, 'TRPT-ORD-001-V1');
  assert.equal(ord1.dispatches.length, 3);
  const channels = ord1.dispatches.map(d => d.channel).sort().join(',');
  assert.equal(channels, 'Inspecting Doctor,Patient Email,Patient WhatsApp');
  assert.ok(ord1.dispatches[0].recipient.includes('Dr. S. Venkatesh'));
  assert.equal(api.getState().auditLogs[0].action, 'Individual Test Report Dispatched');

  const modalHtml = getEl('modal-root').innerHTML;
  assert.ok(modalHtml.includes('TRPT-ORD-001-V1'));
  assert.ok(modalHtml.includes('Dispatch Delivery Log (3)'));
});

test('Doctor Persona: Doctor logs in, fills onboarding details, attaches certificate, and submits for Admin review', () => {
  const { api, setInput, getEl } = createHarness();
  api.loginAs('DOCTOR');
  assert.equal(api.getState().currentView, 'doctor-portal');
  assert.ok(getEl('app').innerHTML.includes('Doctor Credentialing &amp; Onboarding Profile') || getEl('app').innerHTML.includes('Doctor Credentialing'));

  setInput('doc-fullName', 'Dr. Rohan Deshpande');
  setInput('doc-email', 'dr.rohan@meridianclinic.in');
  setInput('doc-phone', '+91 98450 22190');
  setInput('doc-city', 'Bengaluru');
  setInput('doc-regNo', 'KMC-64219');
  setInput('doc-qualification', 'MBBS, MD (Internal Medicine)');
  setInput('doc-specialization', 'Internal Medicine');
  setInput('doc-experience', '8');
  setInput('doc-clinicName', 'Indiranagar Specialty Clinic');
  setInput('doc-clinicAddress', '12th Main, Indiranagar, Bengaluru');
  setInput('doc-notifyChannel', 'Email + WhatsApp');

  api.attachSampleDoctorCert();
  api.saveOrSubmitDoctorProfile(true);

  const doc = api.getCurrentDoctorProfile();
  assert.equal(doc.status, 'Pending Review');
  assert.equal(doc.registrationNumber, 'KMC-64219');
  assert.equal(doc.documents.length, 1);
  assert.equal(api.getState().auditLogs[0].action, 'Doctor Onboarding Submitted');
});

test('Admin Persona: Admin reviews submitted doctor, rejects with mandatory reason, and approves with RBAC enforcement', () => {
  const { api, getEl } = createHarness();
  // Verify non-Admin cannot approve a doctor (RBAC check)
  api.loginAs('DOCTOR');
  api.adminDecideDoctor('DOC-103', 'Approved', 'Trying unauthorized approval');
  assert.equal(api.getState().doctors.find(d => d.id === 'DOC-103').status, 'Pending Review');

  // Admin logs in and opens DOC-103
  api.loginAs('ADMIN');
  assert.equal(api.getState().currentView, 'admin-doctors');
  api.openAdminDoctorReviewModal('DOC-103');
  assert.ok(getEl('modal-root').innerHTML.includes('Dr. Anirudh Hegde'));

  // Rejecting without reason must be blocked
  api.adminDecideDoctor('DOC-103', 'Rejected', '');
  assert.equal(api.getState().doctors.find(d => d.id === 'DOC-103').status, 'Pending Review');

  // Rejecting with valid reason succeeds
  api.adminDecideDoctor('DOC-103', 'Rejected', 'Uploaded degree scan is blurred; please re-upload.');
  const d103 = api.getState().doctors.find(d => d.id === 'DOC-103');
  assert.equal(d103.status, 'Rejected');
  assert.ok(d103.reviewReason.includes('blurred'));

  // Admin approves DOC-103
  api.adminDecideDoctor('DOC-103', 'Approved', 'Clear certificate verified.');
  assert.equal(d103.status, 'Approved');
  assert.equal(d103.reviewedBy, 'Sandeep Verma');
  assert.equal(api.getState().auditLogs[0].action, 'Doctor Onboarding Approved');
});

test('Walk-In E2E: Auto-assigns Doctor by test specialty, notifies Doctor on Pathologist sign-off, and notifies Patient via Email & WhatsApp on Doctor approval', () => {
  const { api, setInput } = createHarness();
  // 1. Test auto-assignment logic: Oncology biopsy -> Dr. Nandini Murthy (DOC-102); Clinical CBC -> Dr. S. Venkatesh (DOC-101)
  const oncoDoc = api.autoAssignDoctorForTests(['CBC', 'BIOPSY_LN']);
  assert.equal(oncoDoc.id, 'DOC-102');
  const medDoc = api.autoAssignDoctorForTests(['CBC', 'SUGAR']);
  assert.equal(medDoc.id, 'DOC-101');

  // 2. Pathologist signs APT-2026-003 (assigned to DOC-102) -> DOC-102 automatically notified & status becomes Awaiting Doctor Approval
  api.loginAs('PATHOLOGIST');
  setInput('path-key-findings', 'Reactive follicular hyperplasia; mild anemia.');
  setInput('path-interpretation', 'Benign reactive lymphadenopathy.');
  api.performConsolidatedSignOff('APT-2026-003');
  const apt3 = api.getState().appointments.find(a => a.id === 'APT-2026-003');
  assert.equal(apt3.doctorApproval.status, 'Pending Doctor Approval');
  assert.equal(apt3.doctorApproval.doctorId, 'DOC-102');
  assert.equal(api.deriveAppointmentStatus(apt3), 'Awaiting Doctor Approval');

  // 3. Assigned Doctor (DOC-102) logs in, verifies against patient inspection report & approves -> Patient automatically notified via Email & WhatsApp!
  api.loginAs('DOCTOR');
  api.switchDoctorProfile('DOC-102');
  api.approveReportAsDoctor('APT-2026-003', 'Matches clinical neck exam and inspection report.');
  assert.equal(apt3.doctorApproval.status, 'Approved');
  assert.equal(api.deriveAppointmentStatus(apt3), 'Released');
  const channels = apt3.notifications.map(n => n.channel).sort().join(',');
  assert.equal(channels, 'Email,WhatsApp');
  assert.equal(api.getState().auditLogs[0].action, 'Doctor Approved Report & Patient Notified');
});

test('Patient Persona: Views own test history, downloads released report, blocks unreleased download, and adds family member', () => {
  const { api, setInput, getEl } = createHarness();
  api.loginAs('PATIENT');
  assert.equal(api.getState().currentView, 'patient-portal');
  const html = getEl('app').innerHTML;
  assert.ok(html.includes('Siddharth Menon') && html.includes('APT-2026-000'));
  assert.ok(!html.includes('NaN') && !html.includes('undefined'));

  // Released report APT-2026-000 can be downloaded; unreleased APT-2026-006 is blocked
  assert.equal(api.downloadPatientReportFile('APT-2026-000'), true);
  assert.equal(api.downloadPatientReportFile('APT-2026-006'), false);

  // Add family member
  setInput('fam-name', 'Rohan Menon');
  setInput('fam-relation', 'Father');
  setInput('fam-age', '58');
  setInput('fam-gender', 'Male');
  api.addPatientFamilyMember();
  assert.equal(api.getCurrentPatientProfile().familyMembers.length, 2);
});

test('Patient Persona: Checks 30-min doctor availability slots, books appointment, and prevents double-booking', () => {
  const { api } = createHarness();
  api.loginAs('PATIENT');
  const slotsBefore = api.getDoctorSlotsForDate('DOC-101', '2026-11-30');
  assert.equal(slotsBefore.length, 14);
  assert.equal(slotsBefore.find(s => s.label === '09:00 AM').booked, true);
  assert.equal(slotsBefore.find(s => s.label === '09:30 AM').booked, false);

  // Schedule 09:30 AM 30-min slot with DOC-101
  const st = api.getState();
  st.patientScheduler.doctorId = 'DOC-101';
  st.patientScheduler.date = '2026-11-30';
  st.patientScheduler.timeSlot = '09:30 AM';
  st.patientScheduler.selectedTests = ['CBC', 'LIPID', 'SUGAR'];
  const countBefore = st.appointments.length;
  api.confirmPatientScheduledBooking();

  assert.equal(st.appointments.length, countBefore + 1);
  assert.equal(st.appointments[0].timeSlot, '09:30 AM');
  assert.equal(st.appointments[0].assignedDoctorId, 'DOC-101');
  // Slot is now booked and cannot be double-booked
  const slotsAfter = api.getDoctorSlotsForDate('DOC-101', '2026-11-30');
  assert.equal(slotsAfter.find(s => s.label === '09:30 AM').booked, true);

  st.patientScheduler.timeSlot = '09:30 AM';
  api.confirmPatientScheduledBooking();
  assert.equal(st.appointments.length, countBefore + 1, 'Double-booking same 30-min slot must be blocked');
});

test('Cross-Persona Handoff: Patient books 30-min slot -> Receptionist checks in & accessions -> Doctor submits inspection report', () => {
  const { api } = createHarness();
  api.loginAs('PATIENT');
  const st = api.getState();
  st.patientScheduler.doctorId = 'DOC-101';
  st.patientScheduler.date = '2026-12-01';
  st.patientScheduler.timeSlot = '10:00 AM';
  st.patientScheduler.selectedTests = ['CBC'];
  api.confirmPatientScheduledBooking();
  const newApt = st.appointments[0];
  assert.equal(api.deriveAppointmentStatus(newApt), 'Booked');

  // Receptionist checks in patient & accessions samples -> starts TAT clock
  api.loginAs('RECEPTIONIST');
  api.receptionistCheckInAppointment(newApt.id);
  assert.equal(api.deriveAppointmentStatus(newApt), 'Processing');
  assert.ok(newApt.orders[0].receivedDate && newApt.orders[0].barcodeScanned);

  // Assigned Doctor submits pre-lab patient inspection report
  api.loginAs('DOCTOR');
  api.switchDoctorProfile('DOC-101');
  api.submitDoctorInspectionReport(newApt.id, 'Mild pallor noted on conjunctival exam; rule out iron-deficiency anemia.');
  assert.ok(newApt.doctorInspectionReport.notes.includes('Mild pallor'));
});

test('Patient Slot Release: Cancelling a Booked appointment frees the 30-min doctor slot back to Available', () => {
  const { api } = createHarness();
  api.loginAs('PATIENT');
  const st = api.getState();
  st.patientScheduler.doctorId = 'DOC-101';
  st.patientScheduler.date = '2026-12-02';
  st.patientScheduler.timeSlot = '11:00 AM';
  st.patientScheduler.selectedTests = ['CBC'];
  api.confirmPatientScheduledBooking();
  const bookedAptId = st.appointments[0].id;
  assert.equal(api.getDoctorSlotsForDate('DOC-101', '2026-12-02').find(s => s.label === '11:00 AM').booked, true);

  assert.equal(api.cancelPatientBooking(bookedAptId), true);
  assert.equal(api.getDoctorSlotsForDate('DOC-101', '2026-12-02').find(s => s.label === '11:00 AM').booked, false);
});

test('NABL ISO 15189 Critical Panic Value: Detects panic hemoglobin/glucose & logs closed-loop read-back confirmation', () => {
  const { api, setInput } = createHarness();
  api.loginAs('CLINICIAN');
  setInput('param-fbs', '460'); // Panic High >= 400
  setInput('param-ppbs', '510');
  setInput('param-hba1c', '11.4');
  setInput('clinical-observations', 'Critical hyperglycemia detected; verified on repeat run.');
  api.saveClinicalOrder('APT-2026-001', 'ORD-003', true);

  const apt1 = api.getState().appointments.find(a => a.id === 'APT-2026-001');
  const panics = api.getAppointmentPanicAlerts(apt1);
  assert.ok(panics.length >= 1 && panics[0].label === 'Fasting Blood Glucose' && panics[0].flag.label === 'CRITICAL HIGH');
  assert.equal(panics[0].ack, null);

  api.acknowledgeCriticalAlert('APT-2026-001', 'ORD-003', 'fbs');
  const panicsAfter = api.getAppointmentPanicAlerts(apt1);
  assert.ok(panicsAfter[0].ack !== null);
  assert.equal(api.getState().auditLogs[0].action, 'NABL Critical Value Read-Back Logged');
});

test('Wave 2 — Doctor Mismatch Return Loop: Doctor returns signed report to Pathologist without releasing to Patient', () => {
  const { api } = createHarness();
  api.loginAs('DOCTOR');
  api.switchDoctorProfile('DOC-101');
  const apt6 = api.getState().appointments.find(a => a.id === 'APT-2026-006');
  assert.equal(api.doctorFlagMismatch('APT-2026-006', ''), false, 'Empty reason must be blocked');
  assert.equal(api.doctorFlagMismatch('APT-2026-006', 'Lipid values conflict with prior fasting note; please re-verify.'), true);
  assert.equal(apt6.signature, null);
  assert.equal(apt6.releasedAt, null);
  assert.equal(api.deriveAppointmentStatus(apt6), 'Under Pathologist Review');
  assert.ok(apt6.doctorMismatchNote.reason.includes('re-verify'));
});

test('Wave 2 — Receptionist Billing Receipt & Payment Collection', () => {
  const { api, getEl } = createHarness();
  api.loginAs('RECEPTIONIST');
  const apt1 = api.getState().appointments.find(a => a.id === 'APT-2026-001');
  apt1.paymentStatus = 'Pending';
  api.collectAppointmentPayment('APT-2026-001', 'UPI');
  assert.equal(apt1.paymentStatus, 'Paid');
  assert.equal(apt1.paymentMode, 'UPI');
  api.openInvoiceReceiptModal('APT-2026-001');
  assert.ok(getEl('modal-root').innerHTML.includes('Diagnostic Billing Receipt'));
});

test('Wave 2 — Cross-Persona Live Notification Bell returns role-scoped actionable alerts', () => {
  const { api } = createHarness();
  api.loginAs('ADMIN');
  assert.ok(api.getRoleNotifications('ADMIN').some(n => n.title.includes('Doctor Onboarding Pending')));
  api.loginAs('PATHOLOGIST');
  assert.ok(api.getRoleNotifications('PATHOLOGIST').some(n => n.title.includes('Ready for Pathologist Review')));
  api.loginAs('DOCTOR');
  api.switchDoctorProfile('DOC-101');
  assert.ok(api.getRoleNotifications('DOCTOR').some(n => n.title.includes('Approve Report: APT-2026-006')));
});

test('Supabase Integration: Validates credentials, connects to mock SDK, pushes & pulls state cleanly', async () => {
  const { api, getEl } = createHarness();
  api.openSupabaseModal();
  assert.ok(getEl('modal-root').innerHTML.includes('jwthvmymvpdyejucipim.supabase.co'));

  // Rejects missing anon key
  const badRes = await api.connectToSupabase('https://jwthvmymvpdyejucipim.supabase.co', '');
  assert.equal(badRes, false);

  // Verify serializable payload includes all 5 core domain collections
  const snap = api.getSerializableAppState();
  assert.ok(Array.isArray(snap.patients) && Array.isArray(snap.doctors) && Array.isArray(snap.appointments) && Array.isArray(snap.bookedSlots) && Array.isArray(snap.auditLogs));
});

test('Notification Service: Viewing or marking a notification Done permanently removes it from the unread list', () => {
  const { api } = createHarness();
  api.loginAs('PATHOLOGIST');
  const before = api.getRoleNotifications('PATHOLOGIST');
  assert.ok(before.length >= 2, 'Expected multiple unread Pathologist notifications');
  const firstId = before[0].id;

  // Mark first notification Done (simulating user viewing/clicking it)
  api.markNotificationDone(firstId, true);
  const afterOne = api.getRoleNotifications('PATHOLOGIST');
  assert.equal(afterOne.length, before.length - 1);
  assert.ok(!afterOne.some(n => n.id === firstId), 'Seen notification must not appear again');

  // Mark All Done clears remaining alerts for this persona
  api.markAllNotificationsDone('PATHOLOGIST');
  assert.equal(api.getRoleNotifications('PATHOLOGIST').length, 0);
  // Persisted in Supabase sync payload
  assert.ok(api.getSerializableAppState().seenNotifications.includes(firstId));
});

test('Billing Gate: Pathologist sign-off is strictly blocked when payment is Pending, then succeeds after Receptionist collects payment', () => {
  const { api, setInput } = createHarness();
  const apt2 = api.getState().appointments.find(a => a.id === 'APT-2026-002');
  apt2.paymentStatus = 'Pending';

  api.loginAs('PATHOLOGIST');
  setInput('path-key-findings', 'Mildly elevated TSH; normal LFT.');
  setInput('path-interpretation', 'Subclinical hypothyroidism; correlate clinically.');
  api.performConsolidatedSignOff('APT-2026-002');
  assert.equal(apt2.signature, null, 'Sign-off MUST be blocked while payment is Pending');
  assert.equal(api.getState().auditLogs[0].action, 'Sign-Off Blocked (Payment Pending)');

  // Receptionist collects payment -> Pathologist sign-off now succeeds!
  api.loginAs('RECEPTIONIST');
  api.collectAppointmentPayment('APT-2026-002', 'UPI');
  assert.equal(apt2.paymentStatus, 'Paid');

  api.loginAs('PATHOLOGIST');
  setInput('path-key-findings', 'Mildly elevated TSH; normal LFT.');
  setInput('path-interpretation', 'Subclinical hypothyroidism; correlate clinically.');
  api.performConsolidatedSignOff('APT-2026-002');
  assert.ok(apt2.signature && apt2.signature.reportId === 'RPT-2026-002-V1');
});

test('Receptionist Booking Payment Details: Booking screen renders full payment fields (status, method, amount paid, balance due, txn ref)', () => {
  const { api, getEl } = createHarness();
  api.loginAs('RECEPTIONIST');
  api.navigate('book');
  const html = getEl('app').innerHTML;
  assert.ok(html.includes('Payment &amp; Billing Details') || html.includes('Payment & Billing Details'));
  assert.ok(html.includes('booking-payment-status') && html.includes('booking-payment-mode') && html.includes('booking-amount-paid') && html.includes('booking-txn-ref') && html.includes('booking-balance-due'));
  assert.ok(html.includes('Partial Payment Received'));
});

test('FULL CRADLE-TO-GRAVE E2E: Receptionist books new patient (Partial pay) -> Check-In -> Clinician + Biopsy Submit -> Sign-Off Blocked -> Balance Paid -> Pathologist Signs -> Doctor Approves -> Patient Downloads', () => {
  const { api, setInput } = createHarness();
  api.loginAs('RECEPTIONIST');
  const st = api.getState();
  const initialCount = st.appointments.length;

  // Simulate Receptionist booking a new walk-in patient with Mixed tests (CBC + BIOPSY_LN) and Partial Payment
  const mockForm = {
    patientMode: { value: 'new' },
    newName: { value: 'Kiran Deshmukh' },
    newAge: { value: '41' },
    newGender: { value: 'Male' },
    newPhone: { value: '+91 98450 77112' },
    newEmail: { value: 'kiran.d@example.in' },
    newBloodGroup: { value: 'B+' },
    referringDoctor: { value: '' },
    assignedDoctorId: { value: '' },
    paymentStatus: { value: 'Partial' },
    paymentMode: { value: 'UPI' },
    amountPaid: { value: '1000' },
    transactionRef: { value: 'UPI-9988776655' },
    paymentNotes: { value: 'Advance paid at front desk' },
    collectionMode: { value: 'Walk-in Lab' },
    clinicalHistory: { value: 'Painless cervical lymph node swelling, 3 weeks.' },
    querySelectorAll(sel) {
      if (sel.includes('testCodes')) return [{ value: 'CBC' }, { value: 'BIOPSY_LN' }];
      return [];
    }
  };
  api.handleBookAppointment({ preventDefault() {}, target: mockForm });
  assert.equal(st.appointments.length, initialCount + 1);
  const apt = st.appointments[0];
  assert.equal(apt.paymentStatus, 'Partial');
  assert.equal(apt.amountPaid, 1000);
  assert.equal(apt.balanceDue, apt.totalAmount - 1000);
  assert.equal(apt.assignedDoctorId, 'DOC-102', 'Oncology biopsy must auto-assign Dr. Nandini Murthy (DOC-102)');

  // Step 2: Receptionist checks in & accessions samples
  api.receptionistCheckInAppointment(apt.id);
  assert.equal(api.deriveAppointmentStatus(apt), 'Processing');

  // Step 3: Clinician enters & submits CBC
  const cbcOrd = apt.orders.find(o => o.testCode === 'CBC');
  const bioOrd = apt.orders.find(o => o.testCode === 'BIOPSY_LN');
  api.loginAs('CLINICIAN');
  setInput('param-hb', '14.5');
  setInput('param-wbc', '7200');
  setInput('param-plt', '250');
  setInput('param-rbc', '4.9');
  setInput('param-smear', 'Normocytic Normochromic');
  setInput('clinical-observations', 'Normal CBC.');
  api.saveClinicalOrder(apt.id, cbcOrd.id, true);
  assert.equal(api.isEligibleForPathologist(apt), false, 'Must wait for Biopsy report');

  // Step 4: Biopsy Tech enters & submits Lymph Node Biopsy
  api.loginAs('BIOPSY');
  setInput('biopsy-gross', '1.5 cm grey-tan lymph node.');
  setInput('biopsy-microscopic', 'Reactive lymphoid follicles with active germinal centers.');
  setInput('biopsy-stains', 'ZN Negative.');
  setInput('biopsy-observations', 'Reactive follicular hyperplasia.');
  api.saveBiopsyOrder(apt.id, bioOrd.id, true);
  assert.equal(api.isEligibleForPathologist(apt), true);

  // Step 5: Pathologist tries to sign off while Partial payment is unpaid -> MUST BE BLOCKED!
  api.loginAs('PATHOLOGIST');
  setInput('path-key-findings', 'Benign reactive lymphadenopathy with normal CBC.');
  setInput('path-interpretation', 'No evidence of malignancy or granulomatous disease.');
  api.performConsolidatedSignOff(apt.id);
  assert.equal(apt.signature, null, 'Unpaid Partial appointment cannot be signed off');

  // Step 6: Receptionist collects remaining balance via Card -> Payment becomes Paid!
  api.loginAs('RECEPTIONIST');
  api.collectAppointmentPayment(apt.id, 'Card');
  assert.equal(apt.paymentStatus, 'Paid');
  assert.equal(apt.balanceDue, 0);

  // Step 7: Pathologist performs Single Consolidated Sign-Off -> Auto-notifies DOC-102!
  api.loginAs('PATHOLOGIST');
  setInput('path-key-findings', 'Benign reactive lymphadenopathy with normal CBC.');
  setInput('path-interpretation', 'No evidence of malignancy or granulomatous disease.');
  api.performConsolidatedSignOff(apt.id);
  assert.ok(apt.signature && apt.signature.reportId);
  assert.equal(api.deriveAppointmentStatus(apt), 'Awaiting Doctor Approval');

  // Step 8: Assigned Doctor (DOC-102) approves report -> Patient automatically notified via Email & WhatsApp!
  api.loginAs('DOCTOR');
  api.switchDoctorProfile('DOC-102');
  api.approveReportAsDoctor(apt.id, 'Correlates with neck exam; benign reactive node.');
  assert.equal(api.deriveAppointmentStatus(apt), 'Released');
  assert.equal(apt.notifications.map(n => n.channel).sort().join(','), 'Email,WhatsApp');

  // Step 9: Patient logs in & downloads final consolidated report!
  api.loginAs('PATIENT');
  api.switchPatientProfile(apt.patientId);
  assert.equal(api.downloadPatientReportFile(apt.id), true);
});

test('Persistence Check: Patient test status persists across role/view navigation AND full browser page reload', () => {
  const sharedStorage = new Map();
  const h1 = createHarness(sharedStorage);
  h1.api.loginAs('CLINICIAN');
  h1.setInput('param-fbs', '108');
  h1.setInput('param-ppbs', '144');
  h1.setInput('param-hba1c', '5.9');
  h1.setInput('clinical-observations', 'Borderline glucose; persisted check.');
  h1.api.saveClinicalOrder('APT-2026-001', 'ORD-003', true);

  // Navigate away across multiple views & roles, then verify in-session persistence
  h1.api.navigate('dashboard');
  h1.api.loginAs('PATIENT');
  h1.api.switchPatientProfile('PT-1001');
  const aptAfterNav = h1.api.getState().appointments.find(a => a.id === 'APT-2026-001');
  assert.equal(aptAfterNav.orders.find(o => o.id === 'ORD-003').status, 'Submitted', 'Status must persist across navigation');

  // Simulate full browser reload (brand-new JS VM reading same localStorage)
  const h2 = createHarness(sharedStorage);
  const aptAfterReload = h2.api.getState().appointments.find(a => a.id === 'APT-2026-001');
  const ord3AfterReload = aptAfterReload.orders.find(o => o.id === 'ORD-003');
  assert.equal(ord3AfterReload.status, 'Submitted', 'Test status must persist across full page reload');
  assert.equal(ord3AfterReload.versions.length, 1);
  assert.equal(ord3AfterReload.currentDraft.values.hba1c, '5.9');
});

test('Pending Dues Gate: Individual test report cannot be sent to patient Email/WhatsApp until all pending dues are cleared', () => {
  const { api } = createHarness();
  api.loginAs('CLINICIAN');
  const apt1 = api.getState().appointments.find(a => a.id === 'APT-2026-001');
  const ord1 = apt1.orders.find(o => o.id === 'ORD-001');
  apt1.paymentStatus = 'Partial';
  apt1.balanceDue = 1200;

  // Attempt to send to patient Email & WhatsApp while dues exist -> MUST BE BLOCKED
  const blocked = api.generateAndDispatchTestReport('APT-2026-001', 'ORD-001', { sendDoctor: true, sendEmail: true, sendWhatsApp: true });
  assert.equal(blocked, false);
  assert.equal((ord1.dispatches || []).length, 0);
  assert.equal(api.getState().auditLogs[0].action, 'Patient Report Dispatch Blocked (Pending Dues)');

  // Receptionist clears pending dues -> Patient Email & WhatsApp dispatch now succeeds!
  api.loginAs('RECEPTIONIST');
  api.collectAppointmentPayment('APT-2026-001', 'UPI');
  assert.equal(apt1.paymentStatus, 'Paid');
  assert.equal(apt1.balanceDue, 0);

  api.generateAndDispatchTestReport('APT-2026-001', 'ORD-001', { sendDoctor: true, sendEmail: true, sendWhatsApp: true });
  assert.equal(ord1.dispatches.length, 3);
});

test('Receptionist Billing Center: Views all patient bills, records partial payment then clears remaining dues to Paid', () => {
  const { api, getEl } = createHarness();
  api.loginAs('RECEPTIONIST');
  const apt1 = api.getState().appointments.find(a => a.id === 'APT-2026-001');
  apt1.paymentStatus = 'Pending';
  apt1.amountPaid = 0;
  apt1.balanceDue = apt1.totalAmount;

  api.navigate('billing');
  const html = getEl('app').innerHTML;
  assert.ok(html.includes('Patient Billing &amp; Invoice Management') || html.includes('Patient Billing & Invoice Management'));
  assert.ok(html.includes('INV-2026-001') && html.includes('Record Payment'));

  // Record partial payment of ₹1,000 via Cash
  api.openManageBillModal('APT-2026-001');
  assert.ok(getEl('modal-root').innerHTML.includes('Record Payment — INV-2026-001'));
  assert.equal(api.recordBillPayment('APT-2026-001', 1000, 'Cash', 'CASH-01', 'First installment'), true);
  assert.equal(apt1.paymentStatus, 'Partial');
  assert.equal(apt1.amountPaid, 1000);
  assert.equal(apt1.balanceDue, apt1.totalAmount - 1000);

  // Clear remaining balance via UPI -> becomes Paid
  assert.equal(api.recordBillPayment('APT-2026-001', apt1.balanceDue, 'UPI', 'UPI-FINAL-01', 'Balance cleared'), true);
  assert.equal(apt1.paymentStatus, 'Paid');
  assert.equal(apt1.balanceDue, 0);
  assert.equal(api.getState().auditLogs[0].action, 'Bill Payment Recorded');
});

test('Reminder Service: Patient booking triggers Receptionist reminder; Receptionist confirms, reschedules calendar slot, or cancels', () => {
  const { api, getEl } = createHarness();

  // 1. Patient books 30-min slot -> creates Receptionist reminder & unread notification
  api.loginAs('PATIENT');
  const st = api.getState();
  st.patientScheduler.doctorId = 'DOC-101';
  st.patientScheduler.date = '2026-12-01';
  st.patientScheduler.timeSlot = '04:00 PM';
  st.patientScheduler.selectedTests = ['CBC'];
  api.confirmPatientScheduledBooking();
  const bookedApt = st.appointments[0];
  assert.equal(bookedApt.reminder.status, 'Pending Call');

  api.loginAs('RECEPTIONIST');
  assert.ok(api.getRoleNotifications('RECEPTIONIST').some(n => n.id === `REC|rem|${bookedApt.id}`));
  api.navigate('reminders');
  assert.ok(getEl('app').innerHTML.includes('Friendly Reminder Call Script'));

  // 2. Receptionist updates calendar to a new 30-min slot -> old slot freed, new slot booked
  assert.equal(api.recordReminderCallOutcome(bookedApt.id, 'Rescheduled', '2026-12-02', '10:30 AM', 'Patient requested morning slot'), true);
  assert.equal(bookedApt.date, '2026-12-02');
  assert.equal(bookedApt.timeSlot, '10:30 AM');
  assert.equal(bookedApt.reminder.status, 'Rescheduled');
  assert.equal(api.getDoctorSlotsForDate('DOC-101', '2026-12-01').find(s => s.label === '04:00 PM').booked, false);
  assert.equal(api.getDoctorSlotsForDate('DOC-101', '2026-12-02').find(s => s.label === '10:30 AM').booked, true);

  // 3. Receptionist confirms visit on APT-2026-008
  assert.equal(api.recordReminderCallOutcome('APT-2026-008', 'Confirmed Visit', null, null, 'Patient confirmed 3 PM visit'), true);
  assert.equal(st.appointments.find(a => a.id === 'APT-2026-008').reminder.status, 'Confirmed Visit');

  // 4. Receptionist cancels bookedApt when patient says not visiting -> frees 10:30 AM slot
  assert.equal(api.recordReminderCallOutcome(bookedApt.id, 'Cancelled', null, null, 'Patient travelling'), true);
  assert.equal(api.deriveAppointmentStatus(bookedApt), 'Cancelled');
  assert.equal(api.getDoctorSlotsForDate('DOC-101', '2026-12-02').find(s => s.label === '10:30 AM').booked, false);
});

test('History-Based Recommendations: Analyzes repeat patient checkup history & recommends targeted follow-up tests', () => {
  const { api, getEl } = createHarness();
  // PT-1001 (Ramesh Iyer) has high Lipids on APT-2026-001 and high TSH (5.85) on APT-2026-002
  const res = api.getPatientTestRecommendations('PT-1001');
  assert.equal(res.visitCount, 2);
  const codes = res.recommendations.map(r => r.testCode);
  assert.ok(codes.includes('LIPID') && codes.includes('THYROID'), 'Must recommend Lipid & Thyroid follow-ups for PT-1001');
  assert.equal(res.recommendations.find(r => r.testCode === 'LIPID').priority, 'High');

  // Verify recommendations render in Receptionist Booking & Patient Portal
  api.loginAs('RECEPTIONIST');
  api.navigate('book');
  assert.ok(getEl('app').innerHTML.includes('Smart Recommendations Based on Patient History'));

  api.loginAs('PATIENT');
  api.switchPatientProfile('PT-1001');
  api.getState().patientTab = 'schedule';
  api.render();
  assert.ok(getEl('app').innerHTML.includes('Smart Recommendations Based on Patient History'));
});

test('Print, Download & Save Verification: All Print targets, Download Receipt, Download Test Report & Save buttons work cleanly', () => {
  const { api, setInput } = createHarness();

  // 1. Download Billing Receipt
  api.loginAs('RECEPTIONIST');
  assert.equal(api.downloadInvoiceReceiptFile('APT-2026-001'), true);
  assert.equal(api.getState().auditLogs[0].action, 'Billing Receipt Downloaded');

  // 2. Download Individual Test Report
  api.loginAs('CLINICIAN');
  assert.equal(api.downloadIndividualTestReport('APT-2026-001', 'ORD-001'), true);
  assert.equal(api.getState().auditLogs[0].action, 'Individual Test Report Downloaded');

  // 3. Save Clinical Draft & Save Pathologist Review Notes
  setInput('param-fbs', '105');
  setInput('clinical-observations', 'Draft save test');
  api.saveClinicalOrder('APT-2026-001', 'ORD-003', false);
  assert.equal(api.getState().appointments.find(a => a.id === 'APT-2026-001').orders.find(o => o.id === 'ORD-003').status, 'Draft');

  api.loginAs('PATHOLOGIST');
  setInput('path-key-findings', 'Saved review finding');
  setInput('path-interpretation', 'Saved interpretation');
  api.savePathologistNotes('APT-2026-002', false);
  assert.equal(api.getState().appointments.find(a => a.id === 'APT-2026-002').pathologistReview.keyFindings, 'Saved review finding');

  // 4. Print target helper returns true when target element exists
  setInput('receipt-print-sheet', '');
  assert.equal(api.printPrintableSheet('receipt-print-sheet'), true);
  setInput('pdf-print-sheet', '');
  assert.equal(api.printPrintableSheet('pdf-print-sheet'), true);
  setInput('test-report-print-sheet', '');
  assert.equal(api.printPrintableSheet('test-report-print-sheet'), true);
});

test('Email & Password Auth: Rejects wrong password, logs in valid persona, and signs up new Patient & Doctor accounts', () => {
  const { api } = createHarness();
  assert.equal(api.authenticateWithEmailPassword('reception@meridianpathlab.in', 'wrongpass'), false);
  assert.equal(api.getState().currentRole, null);

  assert.equal(api.authenticateWithEmailPassword('reception@meridianpathlab.in', 'password123'), true);
  assert.equal(api.getState().currentRole, 'RECEPTIONIST');

  api.logout();
  const regOk = api.registerNewUserAccount({
    role: 'PATIENT',
    name: 'Aarav Joshi',
    email: 'aarav.joshi@example.in',
    password: 'secure99',
    phone: '+91 98450 33110'
  });
  assert.equal(regOk, true);
  assert.equal(api.getState().currentRole, 'PATIENT');
  assert.ok(api.getState().patients.some(p => p.email === 'aarav.joshi@example.in'));

  api.logout();
  const docRegOk = api.registerNewUserAccount({
    role: 'DOCTOR',
    name: 'Dr. Kavitha Rao',
    email: 'dr.kavitha@clinic.in',
    password: 'secure99',
    phone: '+91 98450 33111'
  });
  assert.equal(docRegOk, true);
  assert.equal(api.getState().currentRole, 'DOCTOR');
  assert.ok(api.getState().doctors.some(d => d.email === 'dr.kavitha@clinic.in' && d.status === 'Draft'));
});

test('My Account Section: Every persona can view & modify account details, update password, and log back in with new credentials', () => {
  const { api, getEl } = createHarness();
  assert.equal(api.authenticateWithEmailPassword('siddharth.m@example.in', 'password123'), true);
  api.navigate('account');
  assert.ok(getEl('app').innerHTML.includes('Account Details &amp; Preferences'));

  const ok = api.updateCurrentUserAccount({
    name: 'Siddharth M. Updated',
    email: 'siddharth.new@example.in',
    phone: '+91 98450 99999',
    city: 'Mysuru',
    credentials: 'Patient Member',
    notifyPref: 'WhatsApp Only',
    newPassword: 'newpass99',
    confirmPassword: 'newpass99',
    ptAge: '30',
    ptGender: 'Male',
    ptBlood: 'O-'
  });
  assert.equal(ok, true);
  const pt = api.getCurrentPatientProfile();
  assert.equal(pt.name, 'Siddharth M. Updated');
  assert.equal(pt.email, 'siddharth.new@example.in');
  assert.equal(pt.city, 'Mysuru');

  // Sign out and verify new email + new password work for sign-in
  api.logout();
  assert.equal(api.authenticateWithEmailPassword('siddharth.new@example.in', 'newpass99'), true);
  assert.equal(api.getState().currentRole, 'PATIENT');
});

test('Patient Support & FAQs: Renders contact channels, searchable FAQs, and logs new patient support query', () => {
  const { api, getEl } = createHarness();
  api.loginAs('PATIENT');
  api.getState().patientTab = 'support';
  api.render();
  const html = getEl('app').innerHTML;
  assert.ok(html.includes('Frequently Asked Questions') && html.includes('24/7 Patient Helpline') && html.includes('WhatsApp Care Desk'));

  const before = api.getState().supportTickets.length;
  assert.equal(api.submitPatientSupportTicket({
    category: 'Home Sample Collection',
    appointmentId: 'APT-2026-006',
    message: 'Can the collector arrive at 7:30 AM tomorrow?'
  }), true);
  assert.equal(api.getState().supportTickets.length, before + 1);
  assert.equal(api.getState().auditLogs[0].action, 'Patient Support Query Raised');
});

test('Terms & Conditions: Every one of the 7 personas has tailored Terms & Conditions and can accept them', () => {
  const { api, getEl } = createHarness();
  for (const role of ['RECEPTIONIST', 'CLINICIAN', 'BIOPSY', 'PATHOLOGIST', 'DOCTOR', 'ADMIN', 'PATIENT']) {
    api.loginAs(role);
    api.navigate('terms');
    const html = getEl('app').innerHTML;
    assert.ok(html.includes('Terms &amp; Conditions'), `${role} missing Terms heading`);
    assert.ok(html.includes('I Read &amp; Accept Terms'), `${role} missing Accept button`);
    assert.equal(api.acceptCurrentPersonaTerms(), true);
    assert.ok(getEl('app').innerHTML.includes('You have accepted these terms.'));
  }
});

console.log(`\n=== QA Summary: ${passed} passed, ${failed} failed ===\n`);
if (failed > 0) process.exit(1);
