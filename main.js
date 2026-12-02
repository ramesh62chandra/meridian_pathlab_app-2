// Entry: App Router, Dynamic Listeners & Event Delegation
// Dynamic Theme & Quick-Jump Command Palette Helpers
  function applyUiTheme(themeName, persist = true) {
    const valid = ['coral', 'ocean', 'midnight'];
    const t = valid.includes(themeName) ? themeName : 'coral';
    state.uiTheme = t;
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.setAttribute('data-theme', t);
    }
    if (persist) {
      try { localStorage.setItem('meridian_plms_theme', t); } catch (e) {}
    }
  }

  function loadSavedUiTheme() {
    try {
      const saved = localStorage.getItem('meridian_plms_theme');
      if (saved) applyUiTheme(saved, false);
      else applyUiTheme('coral', false);
    } catch (e) {
      applyUiTheme('coral', false);
    }
  }

  function cycleUiTheme() {
    const order = ['coral', 'ocean', 'midnight'];
    const idx = order.indexOf(state.uiTheme || 'coral');
    const next = order[(idx + 1) % order.length];
    applyUiTheme(next, true);
    showToast(`Theme switched to ${next.charAt(0).toUpperCase() + next.slice(1)} mode.`, 'info');
    render();
  }

  function renderCommandPaletteResults(query = '') {
    const q = (query || '').trim().toLowerCase();
    const role = state.currentRole;
    const pages = [
      { label: 'My Account & Profile Settings', sub: 'Edit profile details and password', view: 'account', icon: 'user-cog' },
      { label: 'Terms & Conditions', sub: 'Role-specific service agreement', view: 'terms', icon: 'scroll-text' }
    ];
    if (role === 'PATIENT') {
      pages.unshift({ label: 'My Patient Portal', sub: 'Reports, 30-min booking, support & FAQs', view: 'patient-portal', icon: 'heart-pulse' });
    } else if (role === 'DOCTOR') {
      pages.unshift({ label: 'Doctor Onboarding Profile', sub: 'Credentials, reviews & approvals', view: 'doctor-portal', icon: 'stethoscope' });
      pages.push({ label: 'Audit History', sub: 'Compliance activity log', view: 'audit', icon: 'shield-check' });
    } else if (role === 'ADMIN') {
      pages.unshift({ label: 'Doctor Approvals', sub: 'Verify credentials & approve doctors', view: 'admin-doctors', icon: 'user-check' });
      pages.push({ label: 'Billing & Invoices', sub: 'Collect payments & print receipts', view: 'billing', icon: 'receipt' });
      pages.push({ label: 'Test Reports & Time', sub: 'Individual test turnaround logs', view: 'test-reports', icon: 'file-bar-chart-2' });
    } else {
      pages.unshift({ label: `${ROLES[role]?.label || ''} Dashboard`, sub: 'Live KPIs & diagnostic pipeline', view: 'dashboard', icon: 'layout-dashboard' });
      pages.push({ label: 'Patient Worklist', sub: 'Search & filter all appointments', view: 'patients', icon: 'users' });
      if (role === 'RECEPTIONIST') {
        pages.push({ label: 'Book New Appointment', sub: 'Register patient & select tests', view: 'book', icon: 'calendar-plus' });
        pages.push({ label: 'Reminders & Calendar', sub: 'Friendly reminder calls & rescheduling', view: 'reminders', icon: 'phone-call' });
        pages.push({ label: 'Billing & Invoices', sub: 'Payments, pending dues & receipts', view: 'billing', icon: 'receipt' });
      }
      pages.push({ label: 'Test Reports & Time', sub: 'Individual test completion times', view: 'test-reports', icon: 'file-bar-chart-2' });
      pages.push({ label: 'Audit History', sub: 'System compliance log', view: 'audit', icon: 'shield-check' });
    }

    const matchedPages = pages.filter(p => !q || p.label.toLowerCase().includes(q) || p.sub.toLowerCase().includes(q));
    const authApts = role ? getAuthorizedAppointments(role) : [];
    const matchedApts = authApts.filter(a => {
      const pt = getPatient(a.patientId);
      const hay = `${a.id} ${pt?.name || ''} ${pt?.id || ''} ${deriveAppointmentStatus(a)}`.toLowerCase();
      return !q || hay.includes(q);
    }).slice(0, 6);

    return `
      <div class="space-y-3">
        ${matchedPages.length > 0 ? `
          <div>
            <div class="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Pages &amp; Views</div>
            <div class="space-y-1">
              ${matchedPages.map(p => `
                <button type="button" data-action="cmd-jump" data-view="${p.view}" class="w-full text-left px-3 py-2 rounded-xl hover:bg-teal-50 flex items-center justify-between gap-2 transition-colors">
                  <div>
                    <div class="text-xs font-bold text-slate-900">${escapeHtml(p.label)}</div>
                    <div class="text-[11px] text-slate-500">${escapeHtml(p.sub)}</div>
                  </div>
                  <span class="text-[11px] font-semibold text-teal-700">Open →</span>
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}
        ${matchedApts.length > 0 && role !== 'PATIENT' && role !== 'DOCTOR' && role !== 'ADMIN' ? `
          <div>
            <div class="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Appointments &amp; Patients</div>
            <div class="space-y-1">
              ${matchedApts.map(a => {
                const pt = getPatient(a.patientId);
                return `
                  <button type="button" data-action="cmd-jump" data-view="${role === 'PATHOLOGIST' ? 'review' : 'detail'}" data-apt="${escapeHtml(a.id)}" class="w-full text-left px-3 py-2 rounded-xl hover:bg-teal-50 flex items-center justify-between gap-2 transition-colors">
                    <div>
                      <div class="text-xs font-bold text-slate-900">${escapeHtml(pt?.name || a.patientId)} <span class="font-mono font-normal text-slate-400">(${escapeHtml(a.id)})</span></div>
                      <div class="text-[11px] text-slate-500">${escapeHtml(a.date)} • ${escapeHtml(deriveAppointmentStatus(a))}</div>
                    </div>
                    <span class="text-[11px] font-semibold text-teal-700">Inspect →</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}
        ${matchedPages.length === 0 && matchedApts.length === 0 ? `<div class="py-6 text-center text-xs text-slate-400">No matching pages or appointments for "${escapeHtml(query)}".</div>` : ''}
      </div>
    `;
  }

  function openCommandPalette() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 bg-slate-900/60 backdrop-blur-xs p-4">
        <div class="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden fade-in">
          <div class="px-4 py-3 border-b border-slate-200 flex items-center gap-2.5">
            <i data-lucide="search" class="w-4 h-4 text-teal-700 shrink-0"></i>
            <input id="cmd-palette-input" type="text" placeholder="Search patients, appointment IDs, or pages..." class="flex-1 text-sm bg-transparent border-0 focus:outline-none text-slate-900" />
            <button type="button" data-action="close-modal" class="px-2 py-0.5 rounded-lg bg-slate-100 text-[11px] font-semibold text-slate-500 hover:text-slate-800">ESC</button>
          </div>
          <div id="cmd-palette-results" class="p-3 max-h-80 overflow-y-auto">
            ${renderCommandPaletteResults('')}
          </div>
        </div>
      </div>
    `;
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
    const inp = document.getElementById('cmd-palette-input');
    const res = document.getElementById('cmd-palette-results');
    if (inp && res) {
      inp.focus();
      inp.addEventListener('input', () => {
        res.innerHTML = renderCommandPaletteResults(inp.value);
      });
    }
  }

  let homeReelTimer = null;
  function syncHomeReelTimer() {
    if (homeReelTimer && typeof clearInterval === 'function') { clearInterval(homeReelTimer); homeReelTimer = null; }
    if (!state.currentRole && state.homeReelPlaying !== false && typeof setInterval === 'function') {
      homeReelTimer = setInterval(() => {
        if (state.currentRole || state.homeReelPlaying === false) return;
        const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
        if (activeEl && ['INPUT', 'SELECT', 'TEXTAREA'].includes(activeEl.tagName)) return;
        state.homeReelSlide = ((state.homeReelSlide || 0) + 1) % 3;
        render();
      }, 5000);
    }
  }

function render() {
    const app = document.getElementById('app');
    if (!state.currentRole) {
      app.innerHTML = renderLoginScreen();
    } else {
      let content = '';
      if (state.currentView === 'dashboard') content = renderDashboard();
      else if (state.currentView === 'patients') content = renderPatientsView();
      else if (state.currentView === 'detail') content = renderAppointmentDetail();
      else if (state.currentView === 'review') content = renderPathologistReview();
      else if (state.currentView === 'pdf') content = renderPdfViewer();
      else if (state.currentView === 'book') content = renderBookAppointment();
      else if (state.currentView === 'reminders') content = renderRemindersView();
      else if (state.currentView === 'billing') content = renderBillingView();
      else if (state.currentView === 'patient-portal') content = renderPatientPortalView();
      else if (state.currentView === 'doctor-portal') content = renderDoctorPortalView();
      else if (state.currentView === 'admin-doctors') content = renderAdminReviewView();
      else if (state.currentView === 'test-reports') content = renderTestReportsView();
      else if (state.currentView === 'account') content = renderAccountView();
      else if (state.currentView === 'terms') content = renderTermsView();
      else if (state.currentView === 'audit') content = renderAuditHistory();
      app.innerHTML = renderShell(content);
    }

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
    bindDynamicInputs();
    syncHomeReelTimer();
  }

  function bindDynamicInputs() {
    const loginForm = document.getElementById('auth-login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', e => {
        e.preventDefault();
        authenticateWithEmailPassword(loginForm.email.value, loginForm.password.value);
      });
    }
    const signupForm = document.getElementById('auth-signup-form');
    if (signupForm) {
      signupForm.addEventListener('submit', e => {
        e.preventDefault();
        registerNewUserAccount({
          role: signupForm.role.value,
          name: signupForm.name.value,
          phone: signupForm.phone.value,
          email: signupForm.email.value,
          password: signupForm.password.value
        });
      });
    }
    const accForm = document.getElementById('user-account-form');
    if (accForm) {
      accForm.addEventListener('submit', e => {
        e.preventDefault();
        updateCurrentUserAccount({
          name: accForm.name.value,
          email: accForm.email.value,
          phone: accForm.phone.value,
          city: accForm.city.value,
          credentials: accForm.credentials.value,
          notifyPref: accForm.notifyPref.value,
          newPassword: accForm.newPassword.value,
          confirmPassword: accForm.confirmPassword.value,
          ptAge: accForm.ptAge ? accForm.ptAge.value : null,
          ptGender: accForm.ptGender ? accForm.ptGender.value : null,
          ptBlood: accForm.ptBlood ? accForm.ptBlood.value : null
        });
      });
    }
    const docSwitcher = document.getElementById('doctor-account-switcher');
    if (docSwitcher) {
      docSwitcher.addEventListener('change', e => switchDoctorProfile(e.target.value));
    }
    const patCol = document.getElementById('patient-sch-collection');
    if (patCol) {
      patCol.addEventListener('change', e => { state.patientScheduler.collectionMode = e.target.value; });
    }
    const faqInput = document.getElementById('patient-faq-search');
    if (faqInput) {
      faqInput.addEventListener('input', e => {
        state.faqSearch = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const fresh = document.getElementById('patient-faq-search');
        if (fresh) { fresh.focus(); fresh.setSelectionRange(pos, pos); }
      });
    }
    const addrForm = document.getElementById('patient-address-form');
    if (addrForm) {
      addrForm.addEventListener('submit', e => {
        e.preventDefault();
        addPatientAddress({
          label: addrForm.label.value,
          line1: addrForm.line1.value,
          landmark: addrForm.landmark.value,
          city: addrForm.city.value,
          pincode: addrForm.pincode.value,
          isDefault: addrForm.isDefault.checked
        });
      });
    }
    const supForm = document.getElementById('patient-support-form');
    if (supForm) {
      supForm.addEventListener('submit', e => {
        e.preventDefault();
        submitPatientSupportTicket({
          category: supForm.category.value,
          appointmentId: supForm.appointmentId.value,
          message: supForm.message.value
        });
      });
    }
    const searchInput = document.getElementById('worklist-search');
    if (searchInput) {
      searchInput.addEventListener('input', e => {
        state.filters.search = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const fresh = document.getElementById('worklist-search');
        if (fresh) { fresh.focus(); fresh.setSelectionRange(pos, pos); }
      });
    }
    const statusFilter = document.getElementById('worklist-status-filter');
    if (statusFilter) {
      statusFilter.addEventListener('change', e => { state.filters.status = e.target.value; render(); });
    }
    const deptFilter = document.getElementById('worklist-dept-filter');
    if (deptFilter) {
      deptFilter.addEventListener('change', e => { state.filters.department = e.target.value; render(); });
    }
    const billSearch = document.getElementById('billing-search-input');
    if (billSearch) {
      billSearch.addEventListener('input', e => {
        if (!state.billingFilters) state.billingFilters = { search: '', status: 'ALL' };
        state.billingFilters.search = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const fresh = document.getElementById('billing-search-input');
        if (fresh) { fresh.focus(); fresh.setSelectionRange(pos, pos); }
      });
    }
    const billStatus = document.getElementById('billing-status-select');
    if (billStatus) {
      billStatus.addEventListener('change', e => {
        if (!state.billingFilters) state.billingFilters = { search: '', status: 'ALL' };
        state.billingFilters.status = e.target.value;
        render();
      });
    }
    const bookForm = document.getElementById('book-appointment-form');
    if (bookForm) {
      bookForm.addEventListener('submit', handleBookAppointment);
      bookForm.querySelectorAll('input[name="patientMode"]').forEach(r => {
        r.addEventListener('change', () => {
          const isNew = bookForm.patientMode.value === 'new';
          document.getElementById('existing-patient-fields').classList.toggle('hidden', isNew);
          document.getElementById('new-patient-fields').classList.toggle('hidden', !isNew);
        });
      });
      const patSelect = document.getElementById('existing-patient-select');
      const recBox = document.getElementById('booking-history-recommendations');
      if (patSelect && recBox) {
        patSelect.addEventListener('change', () => {
          recBox.innerHTML = renderRecommendationsHtml(patSelect.value, 'receptionist');
        });
      }
      const colSel = document.getElementById('booking-collection-mode');
      if (colSel) {
        colSel.addEventListener('change', () => {
          const pf = document.getElementById('phlebotomist-field');
          if (pf) pf.classList.toggle('hidden', colSel.value !== 'Home Collection');
        });
      }
      const updatePrepSummary = () => {
        const banner = document.getElementById('booking-prep-banner');
        if (!banner) return;
        const checked = Array.from(bookForm.querySelectorAll('input[name="testCodes"]:checked')).map(c => TEST_MASTER[c.value]);
        if (checked.length === 0) { banner.classList.add('hidden'); return; }
        const maxFast = Math.max(...checked.map(t => t.fastingHours || 0));
        const maxTat = Math.max(...checked.map(t => t.tatHours || 12));
        const mrp = checked.reduce((s, t) => s + t.price, 0);
        const customDiscount = checked.length >= 3 ? Math.round(mrp * 0.10) : 0;
        const netTotal = mrp - customDiscount;
        banner.classList.remove('hidden');
        banner.innerHTML = `<span><strong>Test Preparation Guide (${checked.length} tests):</strong> ${maxFast > 0 ? maxFast + ' hrs Fasting Required' : 'No Fasting Required'} • Reports Ready in: <strong>~${maxTat} Hours</strong>${customDiscount > 0 ? ' • <span class="text-emerald-700 font-semibold">10% Bundle Savings Applied</span>' : ''}</span><span class="font-bold text-slate-900 tabular-nums">Total: ₹${netTotal.toLocaleString('en-IN')}${customDiscount > 0 ? ` <span class="text-slate-400 line-through font-normal">₹${mrp.toLocaleString('en-IN')}</span>` : ''}</span>`;
        const docBanner = document.getElementById('booking-auto-doctor-banner');
        if (docBanner) {
          const matchedDoc = autoAssignDoctorForTests(checked.map(t => t.code));
          if (matchedDoc) {
            docBanner.classList.remove('hidden');
            docBanner.innerHTML = `<span><strong>Auto-Assigned Doctor (based on selected tests):</strong> ${escapeHtml(matchedDoc.fullName)} — <em>${escapeHtml(matchedDoc.specialization)}</em> (${escapeHtml(matchedDoc.registrationNumber)})</span><span class="text-cyan-700 font-medium">Will be notified once Pathologist signs report</span>`;
          }
        }
      };
      const syncPaymentFields = () => {
        const checked = Array.from(bookForm.querySelectorAll('input[name="testCodes"]:checked')).map(c => TEST_MASTER[c.value]);
        const mrp = checked.reduce((s, t) => s + t.price, 0);
        const disc = checked.length >= 3 ? Math.round(mrp * 0.10) : 0;
        const net = mrp - disc;
        const statusEl = document.getElementById('booking-payment-status');
        const paidEl = document.getElementById('booking-amount-paid');
        const dueEl = document.getElementById('booking-balance-due');
        const modeWrap = document.getElementById('booking-pay-mode-wrap');
        const gateNote = document.getElementById('booking-payment-gate-note');
        if (!statusEl || !paidEl || !dueEl) return;
        const st = statusEl.value;
        if (st === 'Paid') {
          paidEl.value = net;
          paidEl.readOnly = true;
          if (modeWrap) modeWrap.classList.remove('opacity-50');
          if (gateNote) gateNote.classList.add('hidden');
        } else if (st === 'Pending') {
          paidEl.value = 0;
          paidEl.readOnly = true;
          if (modeWrap) modeWrap.classList.add('opacity-50');
          if (gateNote) gateNote.classList.remove('hidden');
        } else {
          paidEl.readOnly = false;
          if (modeWrap) modeWrap.classList.remove('opacity-50');
          if (gateNote) gateNote.classList.remove('hidden');
        }
        const paid = Math.max(0, Math.min(net, parseFloat(paidEl.value) || 0));
        dueEl.value = '₹' + Math.max(0, net - paid).toLocaleString('en-IN');
      };
      bookForm.querySelectorAll('input[name="testCodes"]').forEach(cb => {
        cb.addEventListener('change', () => { updatePrepSummary(); syncPaymentFields(); });
      });
      const payStEl = document.getElementById('booking-payment-status');
      const payAmtEl = document.getElementById('booking-amount-paid');
      if (payStEl) payStEl.addEventListener('change', syncPaymentFields);
      if (payAmtEl) payAmtEl.addEventListener('input', syncPaymentFields);
      syncPaymentFields();
    }
  }

  // Global click delegation for all data-action controls
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === 'auth-mode') { state.authMode = btn.dataset.mode || 'login'; return render(); }
    if (action === 'toggle-demo-creds') { state.showDemoCreds = !state.showDemoCreds; return render(); }
    if (action === 'fill-demo-login') {
      const em = document.getElementById('login-email');
      const pw = document.getElementById('login-password');
      if (em) em.value = btn.dataset.email || '';
      if (pw) pw.value = btn.dataset.password || '';
      showToast('Demo credentials filled — click Sign In to continue.', 'info');
      return;
    }
    if (action === 'login') return loginAs(btn.dataset.role);
    if (action === 'logout') return logout();
    if (action === 'toggle-mobile-menu') { state.mobileMenuOpen = !state.mobileMenuOpen; return render(); }
    if (action === 'nav') return navigate(btn.dataset.view, btn.dataset.apt || null, btn.dataset.order || null);
    if (action === 'kpi-filter') {
      state.filters.status = btn.dataset.status || 'ALL';
      return navigate('patients');
    }
    if (action === 'clear-filters') {
      state.filters = { search: '', status: 'ALL', department: 'ALL' };
      return render();
    }
    if (action === 'select-order') {
      // Preserve in-progress form edits before switching to another test in the same appointment
      const curApt = getAppointment(state.selectedAppointmentId);
      const curOrd = curApt && curApt.orders.find(o => o.id === state.selectedOrderId);
      if (curOrd && canEditOrder(curApt, curOrd, state.currentRole)) {
        if (curOrd.department === 'Clinical') {
          const tm = TEST_MASTER[curOrd.testCode];
          if (!curOrd.currentDraft.values) curOrd.currentDraft.values = {};
          tm.parameters.forEach(p => {
            const el = document.getElementById(`param-${p.key}`);
            if (el) curOrd.currentDraft.values[p.key] = el.value.trim();
          });
          const obsEl = document.getElementById('clinical-observations');
          if (obsEl) curOrd.currentDraft.observations = obsEl.value.trim();
        } else {
          captureBiopsyDraftInputs(curOrd);
        }
        saveLocalAppState();
      }
      state.selectedOrderId = btn.dataset.order;
      return render();
    }
    if (action === 'accept-persona-terms') return acceptCurrentPersonaTerms();
    if (action === 'reset-demo-data') return resetDemoWorkspaceData();
    if (action === 'save-clinical') return saveClinicalOrder(btn.dataset.apt, btn.dataset.order, btn.dataset.submit === 'true');
    if (action === 'save-biopsy') return saveBiopsyOrder(btn.dataset.apt, btn.dataset.order, btn.dataset.submit === 'true');
    if (action === 'upload-biopsy-file') return handleBiopsyAttachmentAdd(btn.dataset.apt, btn.dataset.order);
    if (action === 'attach-sample-slide') return addSampleBiopsySlide(btn.dataset.apt, btn.dataset.order);
    if (action === 'remove-attachment') return removeBiopsyAttachment(btn.dataset.apt, btn.dataset.order, btn.dataset.att);
    if (action === 'preview-report') return openReportPreviewModal(btn.dataset.apt, btn.dataset.order);
    if (action === 'open-test-report-modal') return openTestReportModal(btn.dataset.apt, btn.dataset.order);
    if (action === 'dispatch-test-report') return generateAndDispatchTestReport(btn.dataset.apt, btn.dataset.order);
    if (action === 'save-doctor-profile') return saveOrSubmitDoctorProfile(btn.dataset.submit === 'true');
    if (action === 'upload-doc-cert') return handleDoctorCertUpload();
    if (action === 'attach-sample-doc-cert') return attachSampleDoctorCert();
    if (action === 'remove-doc-cert') return removeDoctorCert(btn.dataset.docFile);
    if (action === 'admin-filter-doctors') { state.adminDoctorFilter = btn.dataset.status || 'ALL'; return render(); }
    if (action === 'open-admin-doctor-modal') return openAdminDoctorReviewModal(btn.dataset.docId);
    if (action === 'admin-decide-doctor') return adminDecideDoctor(btn.dataset.docId, btn.dataset.decision);
    if (action === 'doctor-approve-report') return approveReportAsDoctor(btn.dataset.apt);
    if (action === 'patient-tab') { state.currentView = 'patient-portal'; state.mobileMenuOpen = false; state.patientTab = btn.dataset.tab; return render(); }
    if (action === 'download-patient-report') return downloadPatientReportFile(btn.dataset.apt);
    if (action === 'sch-select-doctor') { state.patientScheduler.doctorId = btn.dataset.docId; state.patientScheduler.timeSlot = ''; return render(); }
    if (action === 'sch-select-date') { state.patientScheduler.date = btn.dataset.date; state.patientScheduler.timeSlot = ''; return render(); }
    if (action === 'sch-select-slot') { state.patientScheduler.timeSlot = btn.dataset.slot; return render(); }
    if (action === 'sch-toggle-test') {
      const code = btn.dataset.code;
      const list = state.patientScheduler.selectedTests;
      const idx = list.indexOf(code);
      if (idx >= 0) list.splice(idx, 1); else list.push(code);
      return render();
    }
    if (action === 'book-add-rec') {
      const form = document.getElementById('book-appointment-form');
      const cb = form && form.querySelector(`input[name="testCodes"][value="${btn.dataset.code}"]`);
      if (cb) {
        cb.checked = true;
        cb.dispatchEvent(new Event('change'));
        showToast(`Added recommended test ${TEST_MASTER[btn.dataset.code]?.name || btn.dataset.code}.`, 'info');
      }
      return;
    }
    if (action === 'book-add-all-recs') {
      const form = document.getElementById('book-appointment-form');
      const info = getPatientTestRecommendations(btn.dataset.patient);
      if (form && info) {
        info.recommendations.forEach(r => {
          const cb = form.querySelector(`input[name="testCodes"][value="${r.testCode}"]`);
          if (cb) cb.checked = true;
        });
        const firstCb = form.querySelector('input[name="testCodes"]');
        if (firstCb) firstCb.dispatchEvent(new Event('change'));
        showToast(`Added ${info.recommendations.length} recommended test(s) based on patient history.`, 'success');
      }
      return;
    }
    if (action === 'sch-add-rec') {
      const code = btn.dataset.code;
      if (code && !state.patientScheduler.selectedTests.includes(code)) {
        state.patientScheduler.selectedTests.push(code);
        showToast(`Added ${TEST_MASTER[code]?.name || code} to booking.`, 'info');
        return render();
      }
      return;
    }
    if (action === 'sch-add-all-recs') {
      const info = getPatientTestRecommendations(btn.dataset.patient);
      if (info) {
        info.recommendations.forEach(r => {
          if (!state.patientScheduler.selectedTests.includes(r.testCode)) state.patientScheduler.selectedTests.push(r.testCode);
        });
        showToast(`Added ${info.recommendations.length} recommended test(s).`, 'success');
        return render();
      }
    }
    if (action === 'sch-apply-pkg') {
      const pkg = DIAGNOSTIC_PACKAGES.find(p => p.id === btn.dataset.pkg);
      if (pkg) { state.patientScheduler.selectedTests = [...pkg.tests]; showToast(`Selected ${pkg.name}`, 'info'); return render(); }
    }
    if (action === 'patient-confirm-booking') return confirmPatientScheduledBooking();
    if (action === 'patient-add-family') return addPatientFamilyMember();
    if (action === 'patient-set-default-address') return setDefaultPatientAddress(btn.dataset.addr);
    if (action === 'patient-delete-address') return deletePatientAddress(btn.dataset.addr);
    if (action === 'receptionist-checkin') return receptionistCheckInAppointment(btn.dataset.apt);
    if (action === 'patient-cancel-booking') return cancelPatientBooking(btn.dataset.apt);
    if (action === 'submit-doc-inspection') return submitDoctorInspectionReport(btn.dataset.apt);
    if (action === 'ack-critical') return acknowledgeCriticalAlert(btn.dataset.apt, btn.dataset.order, btn.dataset.param);
    if (action === 'doctor-flag-mismatch') return doctorFlagMismatch(btn.dataset.apt);
    if (action === 'open-receipt') return openInvoiceReceiptModal(btn.dataset.apt);
    if (action === 'billing-filter-status') {
      if (!state.billingFilters) state.billingFilters = { search: '', status: 'ALL' };
      state.billingFilters.status = btn.dataset.status || 'ALL';
      return render();
    }
    if (action === 'billing-clear-filters') {
      state.billingFilters = { search: '', status: 'ALL' };
      return render();
    }
    if (action === 'open-manage-bill') return openManageBillModal(btn.dataset.apt);
    if (action === 'submit-bill-payment') return recordBillPayment(btn.dataset.apt);
    if (action === 'rem-confirm') return recordReminderCallOutcome(btn.dataset.apt, 'Confirmed Visit');
    if (action === 'rem-no-answer') return recordReminderCallOutcome(btn.dataset.apt, 'No Answer');
    if (action === 'rem-cancel') return recordReminderCallOutcome(btn.dataset.apt, 'Cancelled');
    if (action === 'open-rem-reschedule') { state.rescheduleDraft = null; return openRescheduleCalendarModal(btn.dataset.apt); }
    if (action === 'rem-pick-date') {
      if (state.rescheduleDraft) { state.rescheduleDraft.date = btn.dataset.date; state.rescheduleDraft.timeSlot = ''; }
      return openRescheduleCalendarModal(btn.dataset.apt);
    }
    if (action === 'rem-pick-slot') {
      if (state.rescheduleDraft) state.rescheduleDraft.timeSlot = btn.dataset.slot;
      return openRescheduleCalendarModal(btn.dataset.apt);
    }
    if (action === 'confirm-rem-reschedule') {
      const d = state.rescheduleDraft || {};
      const rNote = document.getElementById('rem-reschedule-note')?.value || '';
      return recordReminderCallOutcome(btn.dataset.apt, 'Rescheduled', d.date, d.timeSlot, rNote);
    }
    if (action === 'collect-payment') {
      const modeEl = document.getElementById('receipt-pay-mode');
      return collectAppointmentPayment(btn.dataset.apt, modeEl ? modeEl.value : 'UPI');
    }
    if (action === 'open-supabase-modal') return openSupabaseModal();
    if (action === 'copy-sb-sql') return copySupabaseSql();
    if (action === 'sb-connect') {
      const u = document.getElementById('sb-url-input')?.value || '';
      const k = document.getElementById('sb-key-input')?.value || '';
      const a = document.getElementById('sb-autosync-cb')?.checked ?? true;
      return connectToSupabase(u, k, a);
    }
    if (action === 'sb-push') return pushStateToSupabase(false);
    if (action === 'sb-pull') return pullStateFromSupabase();
    if (action === 'sb-disconnect') return disconnectSupabase();
    if (action === 'toggle-notifs') { state.notifPanelOpen = !state.notifPanelOpen; return render(); }
    if (action === 'open-notif') {
      if (btn.dataset.notifId) markNotificationDone(btn.dataset.notifId, true);
      state.notifPanelOpen = false;
      const v = btn.dataset.view;
      const a = btn.dataset.apt || null;
      if (v === 'review' && a) return openPathologistReview(a);
      return navigate(v, a);
    }
    if (action === 'mark-notif-done') {
      markNotificationDone(btn.dataset.notifId, false);
      return render();
    }
    if (action === 'mark-all-notifs-done') return markAllNotificationsDone(state.currentRole);
    if (action === 'open-review') return openPathologistReview(btn.dataset.apt);
    if (action === 'save-path-notes') return savePathologistNotes(btn.dataset.apt, false);
    if (action === 'open-correction-modal') return openCorrectionModal(btn.dataset.apt, btn.dataset.order);
    if (action === 'confirm-correction') return submitCorrectionRequest(btn.dataset.apt, btn.dataset.order);
    if (action === 'sign-off') return performConsolidatedSignOff(btn.dataset.apt);
    if (action === 'release-report') return releaseFinalReport(btn.dataset.apt);
    if (action === 'verify-barcode') return verifyBarcodeScan(btn.dataset.apt, btn.dataset.order);
    if (action === 'reject-sample') return openSampleRejectionModal(btn.dataset.apt, btn.dataset.order);
    if (action === 'confirm-sample-reject') return confirmSampleRejection(btn.dataset.apt, btn.dataset.order);
    if (action === 'recollect-sample') return logSampleRecollection(btn.dataset.apt, btn.dataset.order);
    if (action === 'verify-authenticity') return openAuthenticityModal(btn.dataset.apt);
    if (action === 'apply-package') {
      const pkg = DIAGNOSTIC_PACKAGES.find(p => p.id === btn.dataset.pkg);
      const form = document.getElementById('book-appointment-form');
      if (pkg && form) {
        form.querySelectorAll('input[name="testCodes"]').forEach(cb => { cb.checked = pkg.tests.includes(cb.value); });
        const firstCb = form.querySelector('input[name="testCodes"]');
        if (firstCb) firstCb.dispatchEvent(new Event('change'));
        showToast(`Applied ${pkg.name} (${pkg.tests.length} tests auto-selected).`, 'info');
      }
      return;
    }
    if (action === 'download-receipt') return downloadInvoiceReceiptFile(btn.dataset.apt);
    if (action === 'download-test-report') return downloadIndividualTestReport(btn.dataset.apt, btn.dataset.order);
    if (action === 'print-pdf') return printPrintableSheet(btn.dataset.printTarget || null);
    if (action === 'open-call-booking-modal') return openCallBookingModal();
    if (action === 'copy-helpline') return copyHelplineNumber();
    if (action === 'reel-toggle-play') {
      state.homeReelPlaying = state.homeReelPlaying === false ? true : false;
      return render();
    }
    if (action === 'reel-select-slide') {
      state.homeReelSlide = parseInt(btn.dataset.slide, 10) || 0;
      return render();
    }
    if (action === 'home-flow-stage') {
      state.homeFlowStage = parseInt(btn.dataset.stage, 10) || 0;
      return render();
    }
    if (action === 'set-theme') {
      applyUiTheme(btn.dataset.theme, true);
      return render();
    }
    if (action === 'cycle-theme') return cycleUiTheme();
    if (action === 'toggle-password-visibility') {
      const inp = document.getElementById(btn.dataset.target);
      if (inp) {
        const isPw = inp.type === 'password';
        inp.type = isPw ? 'text' : 'password';
        btn.textContent = isPw ? 'Hide' : 'Show';
      }
      return;
    }
    if (action === 'open-command-palette') return openCommandPalette();
    if (action === 'cmd-jump') {
      closeModal();
      const v = btn.dataset.view;
      const a = btn.dataset.apt || null;
      if (v === 'review' && a) return openPathologistReview(a);
      return navigate(v, a);
    }
    if (action === 'close-modal') return closeModal();
  });

  // Boot app: hydrate local persisted state first, then silently reconnect Supabase if configured
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K') && state.currentRole) {
        e.preventDefault();
        openCommandPalette();
      } else if (e.key === 'Escape') {
        closeModal();
      }
    });
  }
  loadSavedUiTheme();
  loadSavedSupabaseConfig();
  loadLocalAppState();
  render();
  autoReconnectSupabaseOnBoot();
