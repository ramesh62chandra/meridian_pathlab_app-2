// Service: services/supabaseClient.js
// Live Supabase Cloud Connection, State Sync (Push/Pull/Auto-Sync), & Setup Modal

const DEFAULT_SUPABASE_URL = 'https://jwthvmymvpdyejucipim.supabase.co';
const SUPABASE_STORAGE_KEY = 'meridian_plms_supabase_cfg_v1';
const LOCAL_STATE_STORAGE_KEY = 'meridian_plms_workspace_state_v1';

const supabaseBridge = {
  url: DEFAULT_SUPABASE_URL,
  anonKey: '',
  autoSync: true,
  connected: false,
  statusText: 'Local Mode',
  lastSyncedAt: null,
  lastError: null,
  client: null
};

function loadSavedSupabaseConfig() {
  try {
    const raw = window.localStorage && window.localStorage.getItem(SUPABASE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed.url) supabaseBridge.url = parsed.url;
    if (parsed.anonKey) supabaseBridge.anonKey = parsed.anonKey;
    if (typeof parsed.autoSync === 'boolean') supabaseBridge.autoSync = parsed.autoSync;
  } catch (e) { /* sandbox storage fallback */ }
}

function saveSupabaseConfigToStorage() {
  try {
    if (window.localStorage) {
      window.localStorage.setItem(SUPABASE_STORAGE_KEY, JSON.stringify({
        url: supabaseBridge.url,
        anonKey: supabaseBridge.anonKey,
        autoSync: supabaseBridge.autoSync
      }));
    }
  } catch (e) { /* ignore */ }
}

function getSerializableAppState() {
  return {
    patients: state.patients,
    doctors: state.doctors,
    appointments: state.appointments,
    bookedSlots: state.bookedSlots,
    seenNotifications: state.seenNotifications || [],
    userAccounts: state.userAccounts || [],
    supportTickets: state.supportTickets || [],
    termsAcceptances: state.termsAcceptances || {},
    auditLogs: state.auditLogs
  };
}

function applyHydratedAppState(payload) {
  if (!payload || typeof payload !== 'object') return false;
  if (Array.isArray(payload.patients) && payload.patients.length > 0) state.patients = payload.patients;
  if (Array.isArray(payload.doctors) && payload.doctors.length > 0) state.doctors = payload.doctors;
  if (Array.isArray(payload.appointments) && payload.appointments.length > 0) state.appointments = payload.appointments;
  if (Array.isArray(payload.bookedSlots)) state.bookedSlots = payload.bookedSlots;
  if (Array.isArray(payload.seenNotifications)) state.seenNotifications = payload.seenNotifications;
  if (Array.isArray(payload.userAccounts) && payload.userAccounts.length > 0) state.userAccounts = payload.userAccounts;
  if (Array.isArray(payload.supportTickets)) state.supportTickets = payload.supportTickets;
  if (payload.termsAcceptances && typeof payload.termsAcceptances === 'object') state.termsAcceptances = payload.termsAcceptances;
  if (Array.isArray(payload.auditLogs)) state.auditLogs = payload.auditLogs;
  return true;
}

async function connectToSupabase(url, anonKey, autoSync = true) {
  const cleanUrl = String(url || '').trim().replace(/\/+$/, '');
  const cleanKey = String(anonKey || '').trim();
  if (!cleanUrl || !cleanUrl.startsWith('https://') || !cleanKey) {
    supabaseBridge.lastError = 'Provide a valid https:// Supabase Project URL and Anon Key.';
    showToast(supabaseBridge.lastError, 'error');
    return false;
  }
  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    supabaseBridge.lastError = 'Supabase JS SDK not loaded in browser.';
    showToast(supabaseBridge.lastError, 'error');
    return false;
  }
  try {
    supabaseBridge.url = cleanUrl;
    supabaseBridge.anonKey = cleanKey;
    supabaseBridge.autoSync = Boolean(autoSync);
    saveSupabaseConfigToStorage();

    const client = window.supabase.createClient(cleanUrl, cleanKey);
    const { data, error } = await client
      .from('plms_app_state')
      .select('id, updated_at, state_json')
      .eq('id', 'meridian_primary')
      .maybeSingle();

    if (error) {
      supabaseBridge.connected = false;
      supabaseBridge.client = null;
      supabaseBridge.statusText = 'Schema / Auth Error';
      supabaseBridge.lastError = error.message || 'Could not query plms_app_state. Run the SQL schema first.';
      showToast(`Supabase error: ${supabaseBridge.lastError}`, 'error');
      render();
      return false;
    }

    supabaseBridge.client = client;
    supabaseBridge.connected = true;
    supabaseBridge.statusText = 'Connected';
    supabaseBridge.lastError = null;

    if (data && data.state_json) {
      applyHydratedAppState(data.state_json);
      supabaseBridge.lastSyncedAt = nowTimestamp();
      showToast('Connected to Supabase & synced latest cloud data!', 'success');
    } else {
      await pushStateToSupabase(true);
      showToast('Connected to Supabase & initialized cloud workspace!', 'success');
    }
    addAudit('Supabase Cloud Connected', 'plms_app_state', `Connected live to ${cleanUrl}.`);
    closeModal();
    render();
    return true;
  } catch (err) {
    supabaseBridge.connected = false;
    supabaseBridge.client = null;
    supabaseBridge.statusText = 'Connection Failed';
    supabaseBridge.lastError = err && err.message ? err.message : 'Network error connecting to Supabase.';
    showToast(supabaseBridge.lastError, 'error');
    render();
    return false;
  }
}

async function pushStateToSupabase(silent = false) {
  if (!supabaseBridge.connected || !supabaseBridge.client) {
    if (!silent) showToast('Connect to Supabase first to push changes.', 'warning');
    return false;
  }
  try {
    const { error } = await supabaseBridge.client
      .from('plms_app_state')
      .upsert({
        id: 'meridian_primary',
        state_json: getSerializableAppState(),
        updated_at: new Date().toISOString()
      });
    if (error) {
      supabaseBridge.lastError = error.message;
      if (!silent) showToast(`Sync push failed: ${error.message}`, 'error');
      return false;
    }
    supabaseBridge.lastSyncedAt = nowTimestamp();
    supabaseBridge.lastError = null;
    if (!silent) showToast('Synced local workspace state to Supabase!', 'success');
    return true;
  } catch (err) {
    supabaseBridge.lastError = err.message || 'Push failed';
    if (!silent) showToast(supabaseBridge.lastError, 'error');
    return false;
  }
}

async function pullStateFromSupabase() {
  if (!supabaseBridge.connected || !supabaseBridge.client) {
    showToast('Connect to Supabase first to pull cloud data.', 'warning');
    return false;
  }
  try {
    const { data, error } = await supabaseBridge.client
      .from('plms_app_state')
      .select('state_json, updated_at')
      .eq('id', 'meridian_primary')
      .maybeSingle();
    if (error) {
      showToast(`Pull failed: ${error.message}`, 'error');
      return false;
    }
    if (data && data.state_json) {
      applyHydratedAppState(data.state_json);
      supabaseBridge.lastSyncedAt = nowTimestamp();
      showToast('Pulled latest state from Supabase!', 'success');
      render();
      return true;
    }
    showToast('No cloud snapshot found yet — click Push to save.', 'info');
    return false;
  } catch (err) {
    showToast(err.message || 'Pull failed', 'error');
    return false;
  }
}

function disconnectSupabase() {
  supabaseBridge.connected = false;
  supabaseBridge.client = null;
  supabaseBridge.statusText = 'Local Mode';
  supabaseBridge.lastError = null;
  showToast('Disconnected from Supabase (running in local mode).', 'info');
  closeModal();
  render();
}

function saveLocalAppState() {
  try {
    if (window.localStorage) {
      window.localStorage.setItem(LOCAL_STATE_STORAGE_KEY, JSON.stringify(getSerializableAppState()));
    }
  } catch (e) { /* sandbox or quota fallback */ }
}

function loadLocalAppState() {
  try {
    if (!window.localStorage) return false;
    const raw = window.localStorage.getItem(LOCAL_STATE_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return applyHydratedAppState(parsed);
  } catch (e) {
    return false;
  }
}

function resetDemoWorkspaceData() {
  try {
    if (window.localStorage) window.localStorage.removeItem(LOCAL_STATE_STORAGE_KEY);
  } catch (e) { /* ignore */ }
  const fresh = createInitialState();
  fresh.currentRole = state.currentRole;
  fresh.currentView = state.currentView;
  state = fresh;
  if (supabaseBridge.connected && supabaseBridge.autoSync) scheduleSupabaseAutoSync();
  closeModal();
  showToast('Workspace reset to default demo records.', 'info');
  render();
}

async function autoReconnectSupabaseOnBoot() {
  if (!supabaseBridge.url || !supabaseBridge.anonKey) return false;
  if (!window.supabase || typeof window.supabase.createClient !== 'function') return false;
  try {
    const client = window.supabase.createClient(supabaseBridge.url, supabaseBridge.anonKey);
    const { data, error } = await client
      .from('plms_app_state')
      .select('state_json, updated_at')
      .eq('id', 'meridian_primary')
      .maybeSingle();
    if (error) return false;
    supabaseBridge.client = client;
    supabaseBridge.connected = true;
    supabaseBridge.statusText = 'Connected';
    supabaseBridge.lastError = null;
    if (data && data.state_json) {
      applyHydratedAppState(data.state_json);
      saveLocalAppState();
      supabaseBridge.lastSyncedAt = nowTimestamp();
    }
    render();
    return true;
  } catch (e) {
    return false;
  }
}

function scheduleSupabaseAutoSync() {
  saveLocalAppState();
  if (!supabaseBridge.connected || !supabaseBridge.autoSync) return;
  if (supabaseBridge._timer) clearTimeout(supabaseBridge._timer);
  supabaseBridge._timer = setTimeout(() => { pushStateToSupabase(true); }, 600);
}

const SUPABASE_QUICK_SQL = `-- Run in Supabase SQL Editor (Project: jwthvmymvpdyejucipim)
create table if not exists public.plms_app_state (
  id text primary key default 'meridian_primary',
  state_json jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.plms_app_state enable row level security;
drop policy if exists "plms_state_read" on public.plms_app_state;
create policy "plms_state_read" on public.plms_app_state for select using (true);
drop policy if exists "plms_state_write" on public.plms_app_state;
create policy "plms_state_write" on public.plms_app_state for all using (true) with check (true);`;

function openSupabaseModal() {
  document.getElementById('modal-root').innerHTML = `
    <div class="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4 fade-in">
      <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div class="px-6 py-4 bg-emerald-950 text-white flex items-center justify-between">
          <div>
            <div class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full ${supabaseBridge.connected ? 'bg-emerald-400' : 'bg-amber-400'}"></span>
              <h3 class="text-base font-bold">Supabase Cloud Database Connection</h3>
            </div>
            <p class="text-xs text-emerald-200 mt-0.5">Status: ${escapeHtml(supabaseBridge.statusText)}${supabaseBridge.lastSyncedAt ? ' • Last synced: ' + escapeHtml(supabaseBridge.lastSyncedAt) : ''}</p>
          </div>
          <button data-action="close-modal" class="p-1.5 rounded-lg text-emerald-200 hover:bg-emerald-900">&times;</button>
        </div>

        <div class="p-6 overflow-y-auto space-y-4 text-xs">
          ${supabaseBridge.lastError ? `
            <div class="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
              <strong>Connection Notice:</strong> ${escapeHtml(supabaseBridge.lastError)}
            </div>
          ` : ''}

          <div class="space-y-3">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Supabase Project URL</label>
              <input id="sb-url-input" type="url" value="${escapeHtml(supabaseBridge.url)}" placeholder="https://jwthvmymvpdyejucipim.supabase.co" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Supabase Publishable / Anon Key</label>
              <input id="sb-key-input" type="password" value="${escapeHtml(supabaseBridge.anonKey)}" placeholder="Paste your Supabase anon/publishable key (eyJ...)" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              <p class="text-[11px] text-slate-500 mt-1">Stored locally in your browser only. Never hardcode secret service-role keys in frontend apps.</p>
            </div>
            <label class="inline-flex items-center gap-2 cursor-pointer">
              <input id="sb-autosync-cb" type="checkbox" ${supabaseBridge.autoSync ? 'checked' : ''} class="rounded text-emerald-600" />
              <span class="font-medium text-slate-700">Auto-sync mutations to Supabase (bookings, test submissions, sign-offs, approvals)</span>
            </label>
          </div>

          <div class="pt-3 border-t border-slate-200 space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-bold uppercase tracking-wider text-[11px] text-slate-600">Step 1: Run Once in Supabase SQL Editor</span>
              <button data-action="copy-sb-sql" class="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px]">Copy SQL</button>
            </div>
            <pre class="p-3 rounded-lg bg-slate-900 text-emerald-300 text-[11px] font-mono overflow-x-auto leading-relaxed">${escapeHtml(SUPABASE_QUICK_SQL)}</pre>
            <p class="text-[11px] text-slate-500">Full normalized relational schema (<code>patients</code>, <code>doctors</code>, <code>appointments</code>, <code>test_orders</code>, <code>booked_slots</code>, <code>audit_logs</code>) is also included in <code>supabase/schema.sql</code> inside the modular source zip.</p>
          </div>
        </div>

        <div class="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            ${supabaseBridge.connected ? `
              <button data-action="sb-pull" class="px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100">Pull from Cloud</button>
              <button data-action="sb-push" class="px-3 py-2 rounded-lg text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700">Push Now</button>
              <button data-action="sb-disconnect" class="px-3 py-2 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50">Disconnect</button>
            ` : `<button data-action="close-modal" class="px-4 py-2 rounded-lg text-xs font-medium bg-white border border-slate-300 text-slate-700">Cancel</button>`}
            <button data-action="reset-demo-data" class="px-3 py-2 rounded-lg text-xs font-medium text-stone-600 hover:bg-stone-100 border border-stone-200">Reset Demo Data</button>
          </div>
          <button data-action="sb-connect" class="px-5 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm">
            ${supabaseBridge.connected ? 'Reconnect & Verify' : 'Connect to Supabase'}
          </button>
        </div>
      </div>
    </div>
  `;
}

function copySupabaseSql() {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(SUPABASE_QUICK_SQL);
    } else {
      const ta = document.createElement('textarea');
      ta.value = SUPABASE_QUICK_SQL;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast('Copied Supabase setup SQL to clipboard!', 'success');
  } catch (e) {
    showToast('Copy failed — select SQL text manually.', 'warning');
  }
}
