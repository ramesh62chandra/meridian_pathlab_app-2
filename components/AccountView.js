// Component: components/AccountView.js
// Universal My Account & Profile Settings View for all 7 Personas

function getCurrentUserAccount() {
  const accounts = state.userAccounts || [];
  let acc = null;
  if (state.currentUserEmail) {
    acc = accounts.find(u => u.email.toLowerCase() === state.currentUserEmail.toLowerCase());
  }
  if (!acc && state.currentRole === 'DOCTOR') {
    const doc = getCurrentDoctorProfile();
    if (doc) acc = accounts.find(u => u.doctorId === doc.id || u.email.toLowerCase() === (doc.email || '').toLowerCase());
  }
  if (!acc && state.currentRole === 'PATIENT') {
    const pt = getCurrentPatientProfile();
    if (pt) acc = accounts.find(u => u.patientId === pt.id || u.email.toLowerCase() === (pt.email || '').toLowerCase());
  }
  if (!acc && state.currentRole) {
    acc = accounts.find(u => u.role === state.currentRole);
  }
  if (!acc && state.currentRole) {
    const r = ROLES[state.currentRole];
    acc = {
      email: `${state.currentRole.toLowerCase()}@meridianpathlab.in`,
      password: 'password123',
      role: state.currentRole,
      name: r.userName,
      phone: '+91 98450 00000',
      city: 'Bengaluru',
      credentials: r.credentials,
      notifyPref: 'Email + WhatsApp'
    };
    state.userAccounts.push(acc);
  }
  return acc;
}

function renderAccountView() {
  const role = ROLES[state.currentRole];
  const acc = getCurrentUserAccount();
  if (!role || !acc) {
    return `<div class="p-8 text-center text-stone-500 text-sm">Sign in to view your account details.</div>`;
  }

  const linkedPatient = state.currentRole === 'PATIENT' ? getCurrentPatientProfile() : null;
  const linkedDoctor = state.currentRole === 'DOCTOR' ? getCurrentDoctorProfile() : null;

  const displayPhone = acc.phone || (linkedPatient && linkedPatient.phone) || (linkedDoctor && linkedDoctor.phone) || '+91 98450 00000';
  const displayCity = acc.city || (linkedPatient && linkedPatient.city) || (linkedDoctor && linkedDoctor.city) || 'Bengaluru';
  const displayCreds = acc.credentials || role.credentials || '';
  const displayNotify = acc.notifyPref || (linkedDoctor && linkedDoctor.preferredChannel) || 'Email + WhatsApp';

  return `
    <div class="max-w-3xl mx-auto space-y-5 fade-in">
      <!-- Account Header Card -->
      <div class="bg-white rounded-2xl border border-orange-100 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <div class="w-14 h-14 rounded-2xl ${role.accent} text-white font-bold flex items-center justify-center text-lg shadow-sm shrink-0">${escapeHtml(role.avatar)}</div>
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <h2 class="text-lg font-bold text-stone-900">${escapeHtml(acc.name)}</h2>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold border ${role.badge}">${escapeHtml(role.label)}</span>
            </div>
            <div class="text-xs text-stone-500 mt-0.5">${escapeHtml(acc.email)} • ${escapeHtml(role.department)}</div>
          </div>
        </div>
        <button type="button" data-action="logout" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700">Sign Out</button>
      </div>

      <!-- Editable Account Form -->
      <form id="user-account-form" class="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div class="px-6 py-4 bg-orange-50/50 border-b border-orange-100 flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-stone-900">Account Details &amp; Preferences ${infoTip('Changes you save here update your profile across the app and sync to your cloud database.')}</h3>
            <p class="text-xs text-stone-500 mt-0.5">Keep your contact details, role credentials, and login password up to date.</p>
          </div>
        </div>

        <div class="p-6 space-y-5">
          <!-- Basic Identity -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-stone-700 mb-1">Full Name *</label>
              <input id="acc-name" name="name" type="text" required value="${escapeHtml(acc.name)}" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-stone-700 mb-1">Login Email Address *</label>
              <input id="acc-email" name="email" type="email" required value="${escapeHtml(acc.email)}" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-stone-700 mb-1">Phone / WhatsApp *</label>
              <input id="acc-phone" name="phone" type="text" required value="${escapeHtml(displayPhone)}" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-stone-700 mb-1">City</label>
              <input id="acc-city" name="city" type="text" value="${escapeHtml(displayCity)}" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-stone-700 mb-1">Role / Designation</label>
              <input id="acc-credentials" name="credentials" type="text" value="${escapeHtml(displayCreds)}" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-stone-700 mb-1">Notification Preference</label>
              <select id="acc-notify" name="notifyPref" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500">
                ${['Email + WhatsApp', 'Email Only', 'WhatsApp Only', 'In-App Only'].map(opt => `<option value="${opt}" ${displayNotify === opt ? 'selected' : ''}>${opt}</option>`).join('')}
              </select>
            </div>
          </div>

          ${linkedPatient ? `
            <div class="pt-4 border-t border-stone-100">
              <div class="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">Patient Health Details (${escapeHtml(linkedPatient.id)})</div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-stone-700 mb-1">Age *</label>
                  <input id="acc-pt-age" name="ptAge" type="number" min="1" max="120" value="${linkedPatient.age}" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-stone-700 mb-1">Gender *</label>
                  <select id="acc-pt-gender" name="ptGender" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white">
                    ${['Male', 'Female', 'Other'].map(g => `<option value="${g}" ${linkedPatient.gender === g ? 'selected' : ''}>${g}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-stone-700 mb-1">Blood Group</label>
                  <select id="acc-pt-blood" name="ptBlood" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white">
                    ${['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => `<option value="${bg}" ${linkedPatient.bloodGroup === bg ? 'selected' : ''}>${bg}</option>`).join('')}
                  </select>
                </div>
              </div>
            </div>
          ` : ''}

          ${linkedDoctor ? `
            <div class="pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-cyan-50/70 border border-cyan-200 text-xs">
              <div>
                <div class="font-bold text-cyan-950">Doctor Onboarding Profile (${escapeHtml(linkedDoctor.id)}) • ${escapeHtml(linkedDoctor.status)}</div>
                <div class="text-cyan-800 mt-0.5">Specialization: ${escapeHtml(linkedDoctor.specialization)} • Reg: ${escapeHtml(linkedDoctor.registrationNumber || 'Not set yet')}</div>
              </div>
              <button type="button" data-action="nav" data-view="doctor-portal" class="px-3 py-1.5 rounded-lg bg-cyan-700 text-white font-semibold hover:bg-cyan-800">Edit Medical Credentials &rarr;</button>
            </div>
          ` : ''}

          <!-- Password Change Section -->
          <div class="pt-4 border-t border-stone-100">
            <div class="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">Security &amp; Password ${infoTip('Leave blank if you want to keep your current password.')}</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-stone-700 mb-1">New Password (Optional, min. 6 chars)</label>
                <input id="acc-new-password" name="newPassword" type="password" placeholder="Leave blank to keep current" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-stone-700 mb-1">Confirm New Password</label>
                <input id="acc-confirm-password" name="confirmPassword" type="password" placeholder="Re-enter new password" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
            </div>
          </div>

          <div class="pt-4 border-t border-stone-200 flex justify-end gap-2.5">
            <button type="submit" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-teal-600 text-white hover:bg-teal-700 shadow-sm">
              Save Account Changes
            </button>
          </div>
        </div>
      </form>
    </div>
  `;
}
