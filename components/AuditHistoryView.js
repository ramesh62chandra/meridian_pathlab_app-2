// Component: components/AuditHistoryView.js
// UI-016: Audit History
  function renderAuditHistory() {
    return `
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden fade-in">
        <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 class="text-base font-semibold text-slate-900">Activity &amp; Audit History ${infoTip('A permanent log of who did what and when across bookings, payments, lab reports, and approvals.')}</h2>
          </div>
          <span class="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">${state.auditLogs.length} Events</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th class="py-3 px-4">Timestamp</th>
                <th class="py-3 px-4">Actor / Role</th>
                <th class="py-3 px-4">Action</th>
                <th class="py-3 px-4">Affected Record</th>
                <th class="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-xs">
              ${state.auditLogs.map(log => `
                <tr class="hover:bg-slate-50/70">
                  <td class="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">${escapeHtml(log.timestamp)}</td>
                  <td class="py-3 px-4 whitespace-nowrap"><span class="font-semibold text-slate-900">${escapeHtml(log.actor)}</span> <span class="text-slate-500">(${escapeHtml(log.role)})</span></td>
                  <td class="py-3 px-4 font-semibold text-teal-800 whitespace-nowrap">${escapeHtml(log.action)}</td>
                  <td class="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">${escapeHtml(log.record)}</td>
                  <td class="py-3 px-4 text-slate-600">${escapeHtml(log.details)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
