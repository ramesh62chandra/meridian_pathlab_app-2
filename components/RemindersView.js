// Component: components/RemindersView.js
// Receptionist Reminder Calls & Calendar Rescheduling Center

function renderRemindersView() {
  if (!['RECEPTIONIST', 'ADMIN'].includes(state.currentRole)) {
    return `<div class="p-8 bg-white rounded-xl border border-rose-200 text-rose-700 text-sm">Access Denied: Only Receptionists and Administrators can manage patient appointment reminders.</div>`;
  }

  const reminders = getReceptionistReminders();
  const pendingCount = reminders.filter(a => ['Pending Call', 'Retry Needed'].includes(a.reminder.status)).length;
  const confirmedCount = reminders.filter(a => a.reminder.status === 'Confirmed Visit').length;
  const rescheduledCount = reminders.filter(a => a.reminder.status === 'Rescheduled').length;
  const cancelledCount = reminders.filter(a => a.reminder.status === 'Cancelled').length;

  return `
    <div class="space-y-5 fade-in">
      <!-- KPI Summary -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div class="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
          <div class="text-xs text-stone-500">Pending Reminder Calls</div>
          <div class="text-2xl font-extrabold text-orange-600 tabular-nums mt-1">${pendingCount}</div>
          <div class="text-[11px] text-stone-400 mt-0.5">Awaiting friendly confirmation call</div>
        </div>
        <div class="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
          <div class="text-xs text-stone-500">Confirmed Visits</div>
          <div class="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">${confirmedCount}</div>
          <div class="text-[11px] text-emerald-700 mt-0.5">Patient planning to visit</div>
        </div>
        <div class="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
          <div class="text-xs text-stone-500">Rescheduled on Calendar</div>
          <div class="text-2xl font-extrabold text-indigo-700 tabular-nums mt-1">${rescheduledCount}</div>
          <div class="text-[11px] text-stone-400 mt-0.5">Moved to new 30-min slot</div>
        </div>
        <div class="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
          <div class="text-xs text-stone-500">Cancelled (Slot Freed)</div>
          <div class="text-2xl font-extrabold text-rose-700 tabular-nums mt-1">${cancelledCount}</div>
          <div class="text-[11px] text-stone-400 mt-0.5">Patient not visiting</div>
        </div>
      </div>

      <!-- Reminder Call Queue -->
      <div class="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div class="px-5 py-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-bold text-stone-900">Patient Appointment Reminder Calls & Calendar Updates</h2>
            <p class="text-xs text-stone-500 mt-0.5">Call scheduled patients to confirm visits or update their slot ${infoTip('Confirming keeps the slot; Update Calendar moves the patient to a new 30-minute slot and frees the old one.')}</p>
          </div>
          <span class="text-xs font-semibold text-stone-600 bg-stone-100 px-2.5 py-1 rounded-full">${reminders.length} Scheduled</span>
        </div>

        <div class="divide-y divide-stone-100">
          ${reminders.length === 0 ? `
            <div class="p-10 text-center text-xs text-stone-400">No scheduled patient reminder calls right now.</div>
          ` : reminders.map(apt => {
            const p = getPatient(apt.patientId);
            const rem = apt.reminder;
            const testsList = apt.orders.map(o => TEST_MASTER[o.testCode]?.name || o.testCode).join(', ');
            const isClosed = rem.status === 'Cancelled';
            const badgeCls = rem.status === 'Confirmed Visit'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : rem.status === 'Rescheduled'
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                : rem.status === 'Cancelled'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200';

            return `
              <div class="p-5 space-y-3 ${isClosed ? 'opacity-70 bg-stone-50/50' : ''}">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2.5 flex-wrap">
                      <span class="font-bold text-sm text-stone-900">${escapeHtml(p ? p.name : apt.patientId)}</span>
                      <span class="font-mono text-xs text-stone-500">${escapeHtml(apt.id)}</span>
                      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeCls}">${escapeHtml(rem.status)}</span>
                    </div>
                    <div class="text-xs text-stone-600 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span><strong>Phone:</strong> <span class="font-mono text-stone-900">${escapeHtml(p ? p.phone : '—')}</span></span>
                      <span><strong>Scheduled:</strong> <span class="text-orange-700 font-semibold">${escapeHtml(apt.date)}${apt.timeSlot ? ' at ' + escapeHtml(apt.timeSlot) : ''}</span></span>
                      <span><strong>Doctor:</strong> ${escapeHtml(apt.referringDoctor)}</span>
                    </div>
                    <div class="text-[11px] text-stone-500 mt-1"><strong>Tests:</strong> ${escapeHtml(testsList)}</div>
                  </div>
                  ${rem.lastUpdatedAt ? `<div class="text-[11px] text-stone-400">Updated: ${escapeHtml(rem.lastUpdatedAt)}</div>` : ''}
                </div>

                <!-- Friendly Call Script -->
                <div class="p-3 rounded-xl bg-orange-50/70 border border-orange-200 text-xs text-stone-800 leading-relaxed">
                  <span class="font-bold text-orange-800 uppercase text-[10px] tracking-wider block mb-0.5">Friendly Reminder Call Script</span>
                  "Hello ${escapeHtml(p ? p.name : 'Patient')}, this is Meridian PathLab calling with a friendly reminder that you have an appointment scheduled for <strong>${escapeHtml(apt.date)}</strong>${apt.timeSlot ? ` at <strong>${escapeHtml(apt.timeSlot)}</strong>` : ''} with <strong>${escapeHtml(apt.referringDoctor)}</strong>. Are you planning to visit as scheduled?"
                </div>

                ${rem.callNotes ? `
                  <div class="text-xs text-stone-600 bg-stone-50 px-3 py-2 rounded-lg border border-stone-200">
                    <strong>Call Notes:</strong> ${escapeHtml(rem.callNotes)}
                  </div>
                ` : ''}

                ${state.currentRole === 'RECEPTIONIST' && !isClosed ? `
                  <div class="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
                    <input id="rem-note-${apt.id}" type="text" value="${escapeHtml(rem.callNotes || '')}" placeholder="Log patient response or call notes..." class="flex-1 text-xs rounded-lg border border-stone-300 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500" />
                    <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button data-action="rem-confirm" data-apt="${apt.id}" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm">Confirmed Visit</button>
                      <button data-action="open-rem-reschedule" data-apt="${apt.id}" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm">Update Calendar</button>
                      <button data-action="rem-no-answer" data-apt="${apt.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100">No Answer</button>
                      <button data-action="rem-cancel" data-apt="${apt.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100">Not Visiting (Cancel)</button>
                    </div>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}

// Modal: Receptionist Calendar Rescheduler (updates date & 30-min doctor slot)
function openRescheduleCalendarModal(aptId) {
  if (!assertAuthorized(['RECEPTIONIST'], 'Update Appointment Calendar')) return;
  const apt = getAppointment(aptId);
  const p = apt && getPatient(apt.patientId);
  if (!apt || !p) return;

  const docId = apt.assignedDoctorId || (state.doctors.find(d => d.status === 'Approved')?.id || 'DOC-101');
  const doc = state.doctors.find(d => d.id === docId);
  const dates = getUpcomingCalendarDates(7);
  const selDate = state.rescheduleDraft?.aptId === aptId ? state.rescheduleDraft.date : (dates.some(d => d.iso === apt.date) ? apt.date : dates[0].iso);
  const selSlot = state.rescheduleDraft?.aptId === aptId ? state.rescheduleDraft.timeSlot : '';
  state.rescheduleDraft = { aptId, doctorId: docId, date: selDate, timeSlot: selSlot };

  const slots = getDoctorSlotsForDate(docId, selDate);

  document.getElementById('modal-root').innerHTML = `
    <div class="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4 fade-in">
      <div class="bg-white rounded-2xl shadow-2xl border border-stone-200 max-w-xl w-full overflow-hidden">
        <div class="px-6 py-4 bg-indigo-50 border-b border-indigo-200 flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-indigo-950">Update Appointment Calendar — ${escapeHtml(apt.id)}</h3>
            <p class="text-xs text-indigo-800 mt-0.5">${escapeHtml(p.name)} • ${escapeHtml(doc ? doc.fullName : apt.referringDoctor)}</p>
          </div>
          <button data-action="close-modal" class="p-1.5 rounded-lg text-stone-500 hover:bg-indigo-100">&times;</button>
        </div>

        <div class="p-6 space-y-4 text-xs">
          <div class="p-3 rounded-lg bg-stone-50 border border-stone-200">
            <strong>Current Schedule:</strong> ${escapeHtml(apt.date)} ${apt.timeSlot ? 'at ' + escapeHtml(apt.timeSlot) : ''}
          </div>

          <div>
            <div class="font-semibold text-stone-700 uppercase tracking-wider text-[11px] mb-2">1. Select New Date</div>
            <div class="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
              ${dates.map(dt => `
                <button type="button" data-action="rem-pick-date" data-apt="${apt.id}" data-date="${dt.iso}" class="p-2 rounded-lg border text-center ${dt.iso === selDate ? 'bg-stone-900 text-white border-stone-900' : 'bg-white border-stone-200 text-stone-700 hover:border-indigo-400'}">
                  <div class="text-[10px] opacity-75">${escapeHtml(dt.weekday)}</div>
                  <div class="font-bold text-sm tabular-nums">${dt.dayNum}</div>
                </button>
              `).join('')}
            </div>
          </div>

          <div>
            <div class="font-semibold text-stone-700 uppercase tracking-wider text-[11px] mb-2">2. Pick Available 30-Min Time Slot</div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              ${slots.map(sl => {
                const isCurrent = sl.label === apt.timeSlot && selDate === apt.date;
                const isSel = selSlot === sl.label && !sl.booked;
                return `
                  <button type="button" data-action="rem-pick-slot" data-apt="${apt.id}" data-slot="${escapeHtml(sl.label)}" ${sl.booked ? 'disabled' : ''} class="px-2 py-2 rounded-lg border text-xs font-semibold tabular-nums ${sl.booked ? 'bg-stone-100 text-stone-400 border-stone-200 line-through cursor-not-allowed' : isSel ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-white text-stone-800 border-stone-200 hover:border-indigo-400'}">
                    ${escapeHtml(sl.label)}${isCurrent ? ' (Current)' : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div>
            <label class="block font-semibold text-stone-700 mb-1">Reschedule Reason / Call Notes</label>
            <input id="rem-reschedule-note" type="text" placeholder="e.g., Patient requested afternoon slot due to traffic..." class="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
        </div>

        <div class="px-6 py-3.5 bg-stone-50 border-t border-stone-200 flex justify-end gap-2">
          <button data-action="close-modal" class="px-4 py-2 rounded-lg text-xs font-medium bg-white border border-stone-300 text-stone-700">Cancel</button>
          <button data-action="confirm-rem-reschedule" data-apt="${apt.id}" class="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm">Save Calendar Update</button>
        </div>
      </div>
    </div>
  `;
}
