// Component: components/AppShell.js
// Dynamic Glassmorphic App Shell (Sidebar with Live Badges + Topbar with Quick Search & Theme Switcher)
  function renderShell(mainHtml) {
    const role = ROLES[state.currentRole];
    const theme = state.uiTheme || 'coral';

    // Compute live nav badge counters dynamically from state
    const pendingReminders = (state.appointments || []).filter(a => a.reminder && isPatientBookedAppointment(a) && ['Pending Call', 'Retry Needed'].includes(a.reminder.status) && !a.cancelled).length;
    const unpaidBills = (state.appointments || []).filter(a => (a.billing?.balanceDue || 0) > 0 || a.billing?.paymentStatus !== 'Paid').length;
    const pendingDocs = (state.doctors || []).filter(d => d.status === 'Submitted').length;
    const eligiblePathQueue = (state.appointments || []).filter(a => isEligibleForPathologist(a) && ['Ready for Pathologist Review', 'Under Pathologist Review', 'Resubmitted for Review'].includes(deriveAppointmentStatus(a))).length;

    let navItems = [];
    if (state.currentRole === 'DOCTOR') {
      navItems = [
        { id: 'doctor-portal', label: 'Doctor Onboarding Profile', icon: 'stethoscope' },
        { id: 'audit', label: 'Audit History', icon: 'shield-check' }
      ];
    } else if (state.currentRole === 'PATIENT') {
      const curPt = getCurrentPatientProfile();
      const ptAptsCount = curPt ? (state.appointments || []).filter(a => a.patientId === curPt.id).length : 0;
      const ptFamCount = curPt ? (curPt.familyMembers || []).length : 0;
      const ptAddrCount = curPt ? getPatientAddresses(curPt).length : 0;
      navItems = [
        { id: 'account', label: 'My Account', icon: 'user-cog' },
        { id: 'patient-tab-bookings', patientTab: 'bookings', label: `Bookings (${ptAptsCount})`, icon: 'calendar-check-2' },
        { id: 'patient-tab-reports-invoices', patientTab: 'reports-invoices', label: 'Reports & Invoices', icon: 'receipt' },
        { id: 'patient-tab-addresses', patientTab: 'addresses', label: `Addresses (${ptAddrCount})`, icon: 'map-pin' },
        { id: 'patient-tab-history', patientTab: 'history', label: `My Tests & Reports (${ptAptsCount})`, icon: 'file-text' },
        { id: 'patient-tab-schedule', patientTab: 'schedule', label: 'Schedule Appointment (30-Min Slots)', icon: 'calendar-clock' },
        { id: 'patient-tab-trends', patientTab: 'trends', label: 'Health Trends & Prep Guide', icon: 'activity' },
        { id: 'patient-tab-family', patientTab: 'family', label: `Family Members (${ptFamCount})`, icon: 'users' },
        { id: 'patient-tab-support', patientTab: 'support', label: 'Support & FAQs', icon: 'help-circle' },
        { id: 'terms', label: 'Terms & Conditions', icon: 'scroll-text' }
      ];
    } else if (state.currentRole === 'ADMIN') {
      navItems = [
        { id: 'admin-doctors', label: 'Doctor Approvals', icon: 'user-check', badge: pendingDocs },
        { id: 'billing', label: 'Billing & Invoices', icon: 'receipt', badge: unpaidBills },
        { id: 'test-reports', label: 'Test Reports & Time', icon: 'file-bar-chart-2' },
        { id: 'audit', label: 'Audit History', icon: 'shield-check' }
      ];
    } else {
      navItems = [
        { id: 'dashboard', label: `${role.label} Dashboard`, icon: 'layout-dashboard' },
        { id: 'patients', label: state.currentRole === 'PATHOLOGIST' ? 'Eligible Review Queue' : `${role.department} Patient List`, icon: 'users', badge: state.currentRole === 'PATHOLOGIST' ? eligiblePathQueue : 0 }
      ];
      if (state.currentRole === 'RECEPTIONIST') {
        navItems.push({ id: 'book', label: 'New Appointment', icon: 'calendar-plus' });
        navItems.push({ id: 'reminders', label: 'Reminders & Calendar', icon: 'phone-call', badge: pendingReminders });
        navItems.push({ id: 'billing', label: 'Billing & Invoices', icon: 'receipt', badge: unpaidBills });
      }
      navItems.push({ id: 'test-reports', label: 'Test Reports & Time', icon: 'file-bar-chart-2' });
      navItems.push({ id: 'audit', label: 'Audit History', icon: 'shield-check' });
    }
    if (state.currentRole !== 'PATIENT') {
      navItems.push({ id: 'account', label: 'My Account', icon: 'user-cog' });
      navItems.push({ id: 'terms', label: 'Terms & Conditions', icon: 'scroll-text' });
    }

    const navHtml = navItems.map(item => {
      const isPatientTab = Boolean(item.patientTab);
      const active = isPatientTab
        ? (state.currentView === 'patient-portal' && (state.patientTab || 'history') === item.patientTab)
        : (state.currentView === item.id || (item.id === 'patients' && ['detail', 'review', 'pdf'].includes(state.currentView)));
      const actionAttr = isPatientTab
        ? `data-action="patient-tab" data-tab="${item.patientTab}"`
        : `data-action="nav" data-view="${item.id}"`;
      return `
        <button ${actionAttr} class="w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${active ? 'nav-pill-active' : 'text-stone-600 hover:bg-teal-50 hover:text-teal-700 hover:translate-x-0.5'}">
          <span class="flex items-center gap-3 min-w-0">
            <i data-lucide="${item.icon}" class="w-4 h-4 shrink-0"></i>
            <span class="truncate">${escapeHtml(item.label)}</span>
          </span>
          ${item.badge > 0 ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums shrink-0 ${active ? 'bg-white/25 text-white' : 'bg-rose-100 text-rose-700'}">${item.badge}</span>` : ''}
        </button>
      `;
    }).join('');

    return `
      <div class="min-h-screen flex" style="background-color: var(--canvas-bg);">
        <!-- Desktop Sidebar -->
        <aside class="hidden lg:flex lg:flex-col lg:w-64 glass-surface text-stone-800 shrink-0 border-r border-orange-100 no-print sticky top-0 h-screen overflow-y-auto">
          <div class="h-16 px-5 flex items-center gap-2.5 border-b border-orange-100 shrink-0">
            <div class="w-9 h-9 rounded-xl btn-dynamic flex items-center justify-center shrink-0">
              <i data-lucide="microscope" class="w-4 h-4"></i>
            </div>
            <div class="min-w-0">
              <div class="font-display font-extrabold text-sm text-stone-900 truncate">Meridian PathLab</div>
              <div class="text-[11px] text-teal-700 font-semibold truncate flex items-center gap-1.5">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 pulse-live"></span>
                <span>Live NABL • 6-Hr TAT</span>
              </div>
            </div>
          </div>

          <div class="p-3 flex-1 space-y-1">
            <div class="px-3 pt-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Workspace</div>
            ${navHtml}

          </div>

          <div class="p-4 border-t border-orange-100 bg-teal-50/40 shrink-0">
            <button data-action="nav" data-view="account" title="Open My Account to edit your profile details" class="w-full text-left flex items-center gap-3 mb-3 p-1.5 -mx-1.5 rounded-xl hover:bg-teal-50 transition-colors">
              <div class="w-9 h-9 rounded-full ${role.accent} text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm">${role.avatar}</div>
              <div class="min-w-0">
                <div class="text-xs font-bold text-stone-900 truncate">${escapeHtml(role.userName)}</div>
                <div class="text-[11px] text-stone-500 truncate">${escapeHtml(role.label)} • Edit Profile</div>
              </div>
            </button>
            <button data-action="logout" class="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-orange-200 text-stone-700 hover:bg-teal-50 hover:text-teal-700 transition-colors">
              <i data-lucide="log-out" class="w-3.5 h-3.5"></i> Sign Out
            </button>
          </div>
        </aside>

        <!-- Mobile Drawer -->
        ${state.mobileMenuOpen ? `
          <div class="fixed inset-0 z-40 lg:hidden flex">
            <div data-action="toggle-mobile-menu" class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"></div>
            <div class="relative w-64 max-w-[82vw] bg-slate-900 text-white flex flex-col h-full z-50 p-4 fade-in">
              <div class="flex items-center justify-between pb-4 border-b border-slate-800">
                <span class="font-display font-bold text-sm">Meridian PathLab</span>
                <button data-action="toggle-mobile-menu" class="text-slate-400 hover:text-white text-lg">&times;</button>
              </div>
              <div class="py-3 space-y-1 flex-1 overflow-y-auto">${navHtml}</div>
              <div class="pt-3 border-t border-slate-800">
                <button data-action="logout" class="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors">
                  <i data-lucide="log-out" class="w-3.5 h-3.5"></i> Sign Out
                </button>
              </div>
            </div>
          </div>
        ` : ''}

        <!-- Main Column -->
        <div class="flex-1 flex flex-col min-w-0">
          <header class="h-16 glass-surface border-b border-orange-100 px-4 sm:px-6 flex items-center justify-between gap-2 sticky top-0 z-30 no-print">
            <div class="flex items-center gap-3 min-w-0">
              <button data-action="toggle-mobile-menu" class="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100">
                <i data-lucide="menu" class="w-5 h-5"></i>
              </button>
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="font-display text-sm sm:text-base font-bold text-slate-900 truncate">${escapeHtml(getHeaderTitle())}</span>
                  <span class="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${role.badge}">${escapeHtml(role.label)}</span>
                </div>
              </div>
            </div>

            <div class="flex items-center gap-2 shrink-0 relative">
              <!-- Dynamic Quick-Jump Command Palette Trigger (Ctrl+K / ⌘K) -->
              <button data-action="open-command-palette" title="Quickly jump to any patient, appointment, or page (Ctrl+K)" class="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-400 text-xs text-slate-500 hover:text-teal-700 transition-all">
                <i data-lucide="search" class="w-3.5 h-3.5"></i>
                <span>Quick Jump...</span>
                <kbd class="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-500">⌘K</kbd>
              </button>

              <!-- Cloud Sync Button -->
              <button data-action="open-supabase-modal" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${supabaseBridge.connected ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}" title="Connect or sync your lab data with the cloud database so changes stay saved across devices.">
                <span class="w-2 h-2 rounded-full ${supabaseBridge.connected ? 'bg-emerald-500 pulse-live' : 'bg-amber-400'}"></span>
                <span class="hidden lg:inline">${supabaseBridge.connected ? 'Cloud Live' : 'Connect Cloud'}</span>
              </button>

              ${(() => {
                const notifs = getRoleNotifications(state.currentRole);
                return `
                  <div class="relative">
                    <button data-action="toggle-notifs" class="relative p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-400 text-slate-700 transition-all" aria-label="Notifications" title="View pending tasks and alerts for your role. Clicking an alert marks it Done.">
                      <i data-lucide="bell" class="w-4 h-4"></i>
                      ${notifs.length > 0 ? `<span class="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">${notifs.length}</span>` : ''}
                    </button>
                    ${state.notifPanelOpen ? `
                      <div class="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden fade-in">
                        <div class="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                          <span class="text-xs font-bold text-slate-800">${escapeHtml(role.label)} Alerts (${notifs.length})</span>
                          <div class="flex items-center gap-2">
                            ${notifs.length > 0 ? `<button data-action="mark-all-notifs-done" class="text-[11px] font-semibold text-teal-700 hover:underline">Mark All Done</button>` : ''}
                            <button data-action="toggle-notifs" class="text-slate-400 hover:text-slate-700 text-sm">&times;</button>
                          </div>
                        </div>
                        <div class="max-h-72 overflow-y-auto divide-y divide-slate-100">
                          ${notifs.length === 0 ? `<div class="p-4 text-center text-xs text-slate-400">All caught up — no unread notifications.</div>` : notifs.map(n => `
                            <div class="flex items-start justify-between gap-2 px-4 py-2.5 hover:bg-slate-50 transition-colors">
                              <button data-action="open-notif" data-notif-id="${escapeHtml(n.id)}" data-view="${n.view}" data-apt="${n.aptId || ''}" class="flex-1 text-left min-w-0">
                                <div class="text-xs font-semibold text-slate-900">${escapeHtml(n.title)}</div>
                                <div class="text-[11px] text-slate-500 mt-0.5 truncate">${escapeHtml(n.sub)}</div>
                              </button>
                              <button data-action="mark-notif-done" data-notif-id="${escapeHtml(n.id)}" title="Mark Done & Remove" class="shrink-0 px-2 py-1 rounded-lg text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100">Done ✓</button>
                            </div>
                          `).join('')}
                        </div>
                      </div>
                    ` : ''}
                  </div>
                `;
              })()}
              ${state.currentRole === 'RECEPTIONIST' ? `
                <button data-action="nav" data-view="book" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold btn-dynamic">
                  <i data-lucide="plus" class="w-3.5 h-3.5"></i> <span class="hidden sm:inline">Book Visit</span>
                </button>
              ` : ''}
              <button type="button" data-action="cycle-theme" aria-label="Change color theme" title="Switch theme: Coral → Ocean → Midnight (Current: ${theme.charAt(0).toUpperCase() + theme.slice(1)})" class="w-9 h-9 rounded-full border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-400 text-teal-700 flex items-center justify-center transition-all">
                <i data-lucide="${theme === 'midnight' ? 'moon' : theme === 'ocean' ? 'waves' : 'sun'}" class="w-4 h-4"></i>
              </button>
            </div>
          </header>

          <main class="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto fade-in">
            ${mainHtml}
          </main>
        </div>
      </div>
    `;
  }

  function getHeaderTitle() {
    if (state.currentView === 'dashboard') return `${ROLES[state.currentRole].label} Dashboard`;
    if (state.currentView === 'patients') return state.currentRole === 'PATHOLOGIST' ? 'Pathologist Eligible Review Queue' : `${ROLES[state.currentRole].department} Patient Worklist`;
    if (state.currentView === 'detail') return `Appointment Details • ${state.selectedAppointmentId || ''}`;
    if (state.currentView === 'review') return `Consolidated Pathologist Review • ${state.selectedAppointmentId || ''}`;
    if (state.currentView === 'pdf') return `Consolidated Final Report • ${state.selectedAppointmentId || ''}`;
    if (state.currentView === 'patient-portal') {
      const ptLabels = {
        bookings: 'Bookings — Status & Previous Reports',
        'reports-invoices': 'Reports & Invoices',
        addresses: 'Saved Addresses',
        history: 'My Tests & Reports',
        schedule: 'Schedule Appointment (30-Min Slots)',
        trends: 'Health Trends & Prep Guide',
        family: 'Family Members',
        support: 'Support & FAQs'
      };
      return ptLabels[state.patientTab || 'history'] || 'My Patient Portal';
    }
    if (state.currentView === 'doctor-portal') return 'Doctor Onboarding & Credentialing Portal';
    if (state.currentView === 'admin-doctors') return 'Admin Console • Doctor Onboarding Approvals';
    if (state.currentView === 'test-reports') return 'Individual Test Reports & Completion Time';
    if (state.currentView === 'account') return 'My Account & Profile Settings';
    if (state.currentView === 'terms') return `${ROLES[state.currentRole]?.label || ''} Terms & Conditions`;
    if (state.currentView === 'audit') return 'System Audit History';
    if (state.currentView === 'book') return 'Register Patient & Book Appointment';
    if (state.currentView === 'reminders') return 'Appointment Reminder Calls & Calendar';
    if (state.currentView === 'billing') return 'Billing & Patient Invoices';
    return 'Meridian PathLab';
  }
