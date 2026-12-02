// Component: components/DashboardView.js
// UI-002, UI-007, UI-011: Dynamic Role-Specific Dashboards with Interactive Live Pipeline
  function renderDashboard() {
    const role = state.currentRole;
    const roleMeta = ROLES[role];
    const authApts = getAuthorizedAppointments(role);
    let kpis = [];

    if (role === 'CLINICIAN') {
      const orders = authApts.flatMap(a => a.orders.filter(o => o.department === 'Clinical'));
      kpis = [
        { label: 'Assigned Visits', value: authApts.length, total: Math.max(authApts.length, 1), icon: 'users', tone: 'text-slate-900', bar: 'bg-sky-500', filter: 'ALL' },
        { label: 'Pending Tests', value: orders.filter(o => ['Pending', 'Assigned'].includes(o.status)).length, total: Math.max(orders.length, 1), icon: 'clock', tone: 'text-slate-700', bar: 'bg-slate-400', filter: 'ALL' },
        { label: 'Draft Reports', value: orders.filter(o => o.status === 'Draft').length, total: Math.max(orders.length, 1), icon: 'file-edit', tone: 'text-amber-600', bar: 'bg-amber-500', filter: 'ALL' },
        { label: 'Submitted', value: orders.filter(o => ['Submitted', 'Resubmitted'].includes(o.status)).length, total: Math.max(orders.length, 1), icon: 'send', tone: 'text-teal-700', bar: 'bg-orange-500', filter: 'ALL' },
        { label: 'Needs Correction', value: orders.filter(o => o.status === 'Correction Required').length, total: Math.max(orders.length, 1), icon: 'alert-triangle', tone: 'text-rose-600', bar: 'bg-rose-500', filter: 'Correction Required' },
        { label: 'Approved / Locked', value: orders.filter(o => ['Approved', 'Locked'].includes(o.status)).length, total: Math.max(orders.length, 1), icon: 'check-circle-2', tone: 'text-emerald-600', bar: 'bg-emerald-500', filter: 'ALL' }
      ];
    } else if (role === 'BIOPSY') {
      const orders = authApts.flatMap(a => a.orders.filter(o => o.department === 'Biopsy'));
      kpis = [
        { label: 'Biopsy Cases', value: authApts.length, total: Math.max(authApts.length, 1), icon: 'users', tone: 'text-slate-900', bar: 'bg-indigo-500', filter: 'ALL' },
        { label: 'Pending Samples', value: orders.filter(o => ['Pending', 'Assigned'].includes(o.status)).length, total: Math.max(orders.length, 1), icon: 'flask-conical', tone: 'text-indigo-600', bar: 'bg-indigo-500', filter: 'ALL' },
        { label: 'Draft Reports', value: orders.filter(o => o.status === 'Draft').length, total: Math.max(orders.length, 1), icon: 'file-edit', tone: 'text-amber-600', bar: 'bg-amber-500', filter: 'ALL' },
        { label: 'Submitted', value: orders.filter(o => ['Submitted', 'Resubmitted'].includes(o.status)).length, total: Math.max(orders.length, 1), icon: 'send', tone: 'text-teal-700', bar: 'bg-orange-500', filter: 'ALL' },
        { label: 'Needs Correction', value: orders.filter(o => o.status === 'Correction Required').length, total: Math.max(orders.length, 1), icon: 'alert-triangle', tone: 'text-rose-600', bar: 'bg-rose-500', filter: 'Correction Required' },
        { label: 'Completed Cases', value: orders.filter(o => ['Approved', 'Locked'].includes(o.status)).length, total: Math.max(orders.length, 1), icon: 'check-circle-2', tone: 'text-emerald-600', bar: 'bg-emerald-500', filter: 'ALL' }
      ];
    } else if (role === 'PATHOLOGIST') {
      const statuses = authApts.map(a => deriveAppointmentStatus(a));
      const total = Math.max(statuses.length, 1);
      kpis = [
        { label: 'Pending Review', value: statuses.filter(s => s === 'Ready for Pathologist Review').length, total, icon: 'inbox', tone: 'text-indigo-600', bar: 'bg-indigo-500', filter: 'Ready for Pathologist Review' },
        { label: 'Under Review', value: statuses.filter(s => s === 'Under Pathologist Review').length, total, icon: 'eye', tone: 'text-violet-600', bar: 'bg-violet-500', filter: 'Under Pathologist Review' },
        { label: 'Needs Correction', value: statuses.filter(s => s === 'Correction Required').length, total, icon: 'rotate-ccw', tone: 'text-rose-600', bar: 'bg-rose-500', filter: 'Correction Required' },
        { label: 'Resubmitted', value: statuses.filter(s => s === 'Resubmitted for Review').length, total, icon: 'refresh-cw', tone: 'text-cyan-600', bar: 'bg-cyan-500', filter: 'Resubmitted for Review' },
        { label: 'Signed (Ready)', value: statuses.filter(s => s === 'Signed').length, total, icon: 'file-check', tone: 'text-emerald-600', bar: 'bg-emerald-500', filter: 'Signed' },
        { label: 'Released Reports', value: statuses.filter(s => s === 'Released').length, total, icon: 'send', tone: 'text-emerald-700', bar: 'bg-emerald-600', filter: 'Released' }
      ];
    } else {
      const statuses = authApts.map(a => deriveAppointmentStatus(a));
      const total = Math.max(statuses.length, 1);
      kpis = [
        { label: 'Total Patients', value: state.patients.length, total: Math.max(state.patients.length, 1), icon: 'users', tone: 'text-slate-900', bar: 'bg-sky-500', filter: 'ALL' },
        { label: 'Total Visits', value: authApts.length, total, icon: 'calendar', tone: 'text-sky-600', bar: 'bg-sky-500', filter: 'ALL' },
        { label: 'In Lab Processing', value: statuses.filter(s => ['Booked', 'Processing', 'Awaiting Reports'].includes(s)).length, total, icon: 'activity', tone: 'text-amber-600', bar: 'bg-amber-500', filter: 'ALL' },
        { label: 'Pathologist Queue', value: statuses.filter(s => ['Ready for Pathologist Review', 'Under Pathologist Review', 'Resubmitted for Review', 'Correction Required'].includes(s)).length, total, icon: 'microscope', tone: 'text-indigo-600', bar: 'bg-indigo-500', filter: 'ALL' },
        { label: 'Signed (Release)', value: statuses.filter(s => s === 'Signed').length, total, icon: 'file-check', tone: 'text-emerald-600', bar: 'bg-emerald-500', filter: 'Signed' },
        { label: 'Released & Sent', value: statuses.filter(s => s === 'Released').length, total, icon: 'check-circle-2', tone: 'text-emerald-700', bar: 'bg-emerald-600', filter: 'Released' }
      ];
    }

    // Live 5-Stage Diagnostic Pipeline Counts
    const allStatuses = authApts.map(a => deriveAppointmentStatus(a));
    const totalPipe = Math.max(allStatuses.length, 1);
    const stages = [
      { label: 'Booked / Processing', count: allStatuses.filter(s => ['Booked', 'Processing', 'Awaiting Reports'].includes(s)).length, filter: 'ALL', color: 'bg-amber-500', dot: 'bg-amber-500' },
      { label: 'Ready for Review', count: allStatuses.filter(s => ['Ready for Pathologist Review', 'Under Pathologist Review', 'Resubmitted for Review'].includes(s)).length, filter: 'Ready for Pathologist Review', color: 'bg-indigo-500', dot: 'bg-indigo-500' },
      { label: 'Needs Correction', count: allStatuses.filter(s => s === 'Correction Required').length, filter: 'Correction Required', color: 'bg-rose-500', dot: 'bg-rose-500' },
      { label: 'Signed', count: allStatuses.filter(s => s === 'Signed').length, filter: 'Signed', color: 'bg-teal-600', dot: 'bg-orange-500' },
      { label: 'Released', count: allStatuses.filter(s => s === 'Released').length, filter: 'Released', color: 'bg-emerald-500', dot: 'bg-emerald-500' }
    ];

    const hr = new Date().getHours();
    const greeting = hr < 12 ? 'Good Morning' : hr < 17 ? 'Good Afternoon' : 'Good Evening';
    const heldBackCount = state.appointments.length - state.appointments.filter(a => isEligibleForPathologist(a)).length;

    return `
      <div class="space-y-6 fade-in">
        <!-- Dynamic Personalized Hero Banner + Live Pipeline Bar -->
        <div class="rounded-2xl p-5 sm:p-6 border border-orange-200/80 shadow-md relative overflow-hidden" style="background: var(--hero-grad);">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
            <div>
              <div class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/80 border border-orange-200 text-[11px] font-semibold text-teal-800 mb-2">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 pulse-live"></span>
                <span>${escapeHtml(roleMeta.department)} Operations Live</span>
              </div>
              <h1 class="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                ${greeting}, ${escapeHtml(roleMeta.userName)}
              </h1>
              <p class="text-xs sm:text-sm text-slate-600 mt-1">
                Tracking <strong>${authApts.length}</strong> active appointment${authApts.length === 1 ? '' : 's'} in your workspace. Click any pipeline stage or KPI tile below to filter instantly.
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2 shrink-0">
              ${role === 'RECEPTIONIST' ? `
                <button data-action="nav" data-view="book" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold btn-dynamic">
                  <i data-lucide="calendar-plus" class="w-3.5 h-3.5"></i> Book New Visit
                </button>
                <button data-action="nav" data-view="reminders" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 hover:border-teal-400 text-slate-700 transition-all">
                  <i data-lucide="phone-call" class="w-3.5 h-3.5 text-teal-700"></i> Reminder Calls
                </button>
              ` : `
                <button data-action="nav" data-view="patients" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold btn-dynamic">
                  <i data-lucide="list-checks" class="w-3.5 h-3.5"></i> Open Full Worklist
                </button>
              `}
              <button data-action="open-command-palette" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 hover:border-teal-400 text-slate-700 transition-all">
                <i data-lucide="search" class="w-3.5 h-3.5 text-teal-700"></i> Quick Jump
              </button>
            </div>
          </div>

          <!-- Interactive 5-Stage Live Pipeline Visualizer -->
          <div class="mt-5 pt-4 border-t border-orange-200/60 relative z-10">
            <div class="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-2">
              <span>Live Diagnostic Pipeline ${infoTip('Shows how appointments are distributed across lab stages. Click any stage pill to filter the list.')}</span>
              <span class="tabular-nums">${authApts.length} Total Visits</span>
            </div>
            <div class="h-2.5 w-full rounded-full bg-white/80 border border-slate-200/70 overflow-hidden flex bar-shimmer">
              ${stages.map(st => {
                const pct = Math.round((st.count / totalPipe) * 100);
                return pct > 0 ? `<div class="${st.color} h-full transition-all duration-500" style="width:${pct}%" title="${escapeHtml(st.label)}: ${st.count}"></div>` : '';
              }).join('')}
            </div>
            <div class="flex flex-wrap items-center gap-2 mt-2.5">
              ${stages.map(st => `
                <button data-action="kpi-filter" data-status="${escapeHtml(st.filter)}" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 border border-slate-200 hover:border-teal-400 text-[11px] font-semibold text-slate-700 transition-all">
                  <span class="w-2 h-2 rounded-full ${st.dot}"></span>
                  <span>${escapeHtml(st.label)}</span>
                  <span class="font-bold tabular-nums text-slate-900">${st.count}</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>

        ${role === 'PATHOLOGIST' ? `
          <div class="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-indigo-900">
            <div class="flex items-center gap-2">
              <i data-lucide="shield-alert" class="w-4 h-4 text-indigo-600 shrink-0"></i>
              <span><strong>Complete-Case Eligibility Gate Active:</strong> Only appointments where <em>every</em> ordered test report is submitted appear in your queue. (${heldBackCount} incomplete appointment currently held back in departments.)</span>
            </div>
            <button data-action="nav" data-view="patients" class="text-indigo-700 font-semibold hover:underline shrink-0">Open Review Queue &rarr;</button>
          </div>
        ` : ''}

        <!-- Dynamic Staggered KPI Cards -->
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 stagger-grid">
          ${kpis.map(k => {
            const pct = Math.min(100, Math.round((k.value / Math.max(k.total, 1)) * 100));
            return `
              <button data-action="kpi-filter" data-status="${escapeHtml(k.filter)}" class="text-left dynamic-card p-4 group">
                <div class="flex items-center justify-between mb-2.5">
                  <span class="w-8 h-8 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <i data-lucide="${k.icon}" class="w-4 h-4"></i>
                  </span>
                  <span class="text-[10px] font-bold text-slate-400 tabular-nums">${pct}%</span>
                </div>
                <div class="text-2xl font-display font-extrabold tabular-nums ${k.tone}">${k.value}</div>
                <div class="text-xs font-medium text-slate-500 mt-0.5 leading-tight">${escapeHtml(k.label)}</div>
                <div class="mt-3 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div class="${k.bar} h-full rounded-full transition-all duration-500" style="width:${Math.max(pct, k.value > 0 ? 12 : 0)}%"></div>
                </div>
              </button>
            `;
          }).join('')}
        </div>

        <!-- Embedded Patient Worklist Table -->
        <div class="dynamic-card overflow-hidden">
          <div class="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 class="font-display text-base font-bold text-slate-900">${role === 'PATHOLOGIST' ? 'Eligible Appointments Queue' : `${ROLES[role].department} Appointment Worklist`}</h2>
              <p class="text-xs text-slate-500 mt-0.5">One row per appointment — repeat visits by the same patient remain clearly distinguishable.</p>
            </div>
            <button data-action="nav" data-view="patients" class="text-xs font-bold text-teal-700 hover:underline">View Full Search &amp; Filters &rarr;</button>
          </div>
          ${renderAppointmentTable(authApts, true)}
        </div>
      </div>
    `;
  }
