// Component: components/LoginView.js
  // UI-001: Realistic, Dynamic Meridian PathLab Homepage with Interactive Lab Video Reel, Visual Workflow & Sign In
  function renderLoginScreen() {
    const mode = state.authMode || 'login';
    const showDemo = Boolean(state.showDemoCreds);
    const demoList = state.userAccounts || [];
    const theme = state.uiTheme || 'coral';
    const activeSlide = Number.isInteger(state.homeReelSlide) ? state.homeReelSlide : 0;
    const isPlaying = state.homeReelPlaying !== false;
    const activeStage = Number.isInteger(state.homeFlowStage) ? state.homeFlowStage : 0;

    const reelScenes = [
      {
        title: 'NABL ISO 15189 In-House Pathology Lab',
        subtitle: 'Automated hematology, biochemistry & histopathology reviewed under senior pathologist supervision.',
        badge: 'LIVE LAB FLOOR',
        metric: '99.94% QC Precision',
        img: HOME_MEDIA.labHero
      },
      {
        title: '60-Minute Cold-Chain Home Collection',
        subtitle: 'Trained phlebotomists arrive with sterile barcoded kits and 2–8°C digital temperature boxes.',
        badge: 'HOME COLLECTION',
        metric: '4.1°C Monitored Transit',
        img: HOME_MEDIA.homeVisit
      },
      {
        title: 'Smart Digital Reports & Dual Verification',
        subtitle: 'Every report is signed by our Pathologist and verified by your Doctor with color-coded trends.',
        badge: '6-HR SMART REPORT',
        metric: '6-Hr Avg Turnaround',
        img: HOME_MEDIA.smartReport
      }
    ];
    const currentScene = reelScenes[activeSlide] || reelScenes[0];

    const flowStages = [
      {
        step: '01',
        title: 'Book in 30 Seconds',
        time: '30-Min Slots',
        icon: 'calendar-clock',
        desc: 'Choose individual tests or curated wellness packages online with instant doctor & slot confirmation.'
      },
      {
        step: '02',
        title: '60-Min Sample Visit',
        time: '2–8°C Cold Chain',
        icon: 'home',
        desc: 'A certified collector visits your home or receives you at our Bengaluru lab using barcoded vials.'
      },
      {
        step: '03',
        title: 'Automated Lab Testing',
        time: 'NABL Quality Checks',
        icon: 'microscope',
        desc: 'Clinical & Biopsy departments process each sample independently with urgent critical-value alerts.'
      },
      {
        step: '04',
        title: 'Verified Smart Report',
        time: 'Within 6 Hours',
        icon: 'file-check-2',
        desc: 'Pathologist sign-off + Doctor approval unlock your color-coded report with historical biomarker trends.'
      }
    ];

    return `
      <div class="min-h-screen aurora-bg flex flex-col justify-between p-4 sm:p-6 lg:p-8 relative">
        <!-- Clean Realistic Top Navigation Bar -->
        <header class="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-orange-100/80 relative z-10">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl btn-dynamic flex items-center justify-center shadow-md">
              <i data-lucide="microscope" class="w-5 h-5"></i>
            </div>
            <div>
              <div class="font-display font-extrabold text-base text-stone-900 leading-tight flex items-center gap-2">
                <span>Meridian PathLab</span>
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 pulse-live"></span> NABL ACCREDITED
                </span>
              </div>
              <div class="text-[11px] text-stone-500">Bengaluru • 60-Min Home Collection &amp; 6-Hr Smart Reports</div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <a href="#how-pathlab-works" class="hidden sm:inline-flex text-xs font-semibold text-stone-600 hover:text-teal-700 px-2.5 py-1.5 rounded-lg hover:bg-white/60 transition-colors">How It Works</a>
            <a href="#lab-visual-showcase" class="hidden sm:inline-flex text-xs font-semibold text-stone-600 hover:text-teal-700 px-2.5 py-1.5 rounded-lg hover:bg-white/60 transition-colors">Inside Our Lab</a>
            <button type="button" data-action="open-call-booking-modal" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all">
              <i data-lucide="phone-call" class="w-3.5 h-3.5"></i>
              <span>Call Now</span>
              <span class="hidden md:inline font-mono text-[11px] opacity-90">• ${escapeHtml((LAB_INFO.phone || LAB_INFO.helpline || '+91 80 4123 9800'))}</span>
            </button>
            <!-- Compact Icon-Only Theme Switcher (Coral / Ocean / Midnight) -->
            <button type="button" data-action="cycle-theme" aria-label="Change color theme" title="Switch theme: Coral → Ocean → Midnight (Current: ${theme.charAt(0).toUpperCase() + theme.slice(1)})" class="w-9 h-9 rounded-full glass-surface border border-slate-200 hover:border-teal-400 shadow-sm flex items-center justify-center text-teal-700 hover:scale-105 transition-all">
              <i data-lucide="${theme === 'midnight' ? 'moon' : theme === 'ocean' ? 'waves' : 'sun'}" class="w-4 h-4"></i>
            </button>
          </div>
        </header>

        <!-- Main Hero: Visual Lab Tour Reel + Focused Sign In / Create Account -->
        <section class="max-w-6xl w-full mx-auto py-7 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center fade-in relative z-10">
          <!-- Left: Realistic PathLab Summary + Dynamic Animated Video Reel -->
          <div class="lg:col-span-7 space-y-5">
            <div class="space-y-2.5">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-surface border border-orange-200 text-teal-800 text-xs font-semibold shadow-xs">
                <i data-lucide="shield-check" class="w-3.5 h-3.5"></i>
                <span>${escapeHtml(LAB_INFO.accreditation)}</span>
                <span class="opacity-40">•</span>
                <span>★ 4.8 Patient Rating</span>
              </div>
              <h1 class="font-display text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight leading-[1.12]">
                Meridian PathLab Management System
                <span class="block mt-1 bg-clip-text text-transparent" style="background-image: var(--brand-grad);">Precision Diagnostics, Delivered in 6 Hours.</span>
              </h1>
              <p class="text-stone-600 text-sm leading-relaxed max-w-2xl">
                End-to-end pathology care connecting Patients, Doctors, Receptionist, Clinician, Biopsy Technician, and Pathologist teams—from 60-minute cold-chain home sample collection to NABL-certified testing and smart digital reports.
              </p>
            </div>

            <!-- Interactive Live Lab Tour Video Reel (Ken-Burns Motion + Live Biomarker Waveform Overlay) -->
            <div class="rounded-2xl overflow-hidden border border-orange-200/80 shadow-xl bg-slate-950 relative group">
              <div class="relative aspect-video w-full overflow-hidden bg-slate-900">
                <img src="${currentScene.img}" alt="${escapeHtml(currentScene.title)}" class="w-full h-full object-cover ken-burns ${isPlaying ? '' : 'ken-burns-paused'}" />
                <div class="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-slate-950/35"></div>

                <!-- Top Live Video HUD -->
                <div class="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/15 text-[10px] font-bold tracking-wider text-white">
                    <span class="w-2 h-2 rounded-full ${isPlaying ? 'bg-rose-500 pulse-live' : 'bg-amber-400'}"></span>
                    <span>${escapeHtml(currentScene.badge)}</span>
                  </span>
                  <div class="flex items-center gap-1.5">
                    <span class="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 backdrop-blur-md border border-emerald-400/30 text-[10px] font-bold text-emerald-200">
                      <i data-lucide="activity" class="w-3 h-3"></i> ${escapeHtml(currentScene.metric)}
                    </span>
                    <button type="button" data-action="reel-toggle-play" title="${isPlaying ? 'Pause lab tour reel' : 'Play lab tour reel'}" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-white text-[11px] font-semibold transition-colors">
                      <i data-lucide="${isPlaying ? 'pause' : 'play'}" class="w-3 h-3"></i>
                      <span>${isPlaying ? 'Pause' : 'Play'}</span>
                    </button>
                  </div>
                </div>

                <!-- Animated Live ECG / Biomarker Pulse SVG Overlay -->
                <svg viewBox="0 0 320 36" class="absolute bottom-16 right-4 w-36 h-7 opacity-75 pointer-events-none hidden sm:block" aria-hidden="true">
                  <path d="M0,18 L60,18 L74,18 L84,5 L96,31 L108,12 L118,18 L180,18 L194,18 L204,7 L216,29 L228,14 L238,18 L320,18" fill="none" stroke="#34D399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="ecg-wave" />
                </svg>

                <!-- Bottom Caption + Interactive Scene Selector -->
                <div class="absolute bottom-0 inset-x-0 p-4 space-y-2.5">
                  <div>
                    <div class="font-display text-base sm:text-lg font-bold text-white leading-snug">${escapeHtml(currentScene.title)}</div>
                    <p class="text-xs text-slate-200/90 mt-0.5 line-clamp-2">${escapeHtml(currentScene.subtitle)}</p>
                  </div>
                  <div class="flex items-center justify-between gap-3">
                    <div class="flex items-center gap-1.5 flex-1">
                      ${reelScenes.map((sc, idx) => `
                        <button type="button" data-action="reel-select-slide" data-slide="${idx}" class="h-1.5 flex-1 rounded-full overflow-hidden bg-white/25 hover:bg-white/40 transition-colors" aria-label="View scene ${idx + 1}: ${escapeHtml(sc.title)}">
                          ${idx === activeSlide ? `<span class="block h-full bg-orange-400 rounded-full ${isPlaying ? 'reel-progress-bar' : 'w-full'}"></span>` : idx < activeSlide ? `<span class="block h-full w-full bg-white/70 rounded-full"></span>` : ''}
                        </button>
                      `).join('')}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Book via Mobile Number — Call Now Strip -->
            <div class="dynamic-card p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-emerald-200/80">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                  <i data-lucide="phone-call" class="w-5 h-5"></i>
                </div>
                <div class="min-w-0">
                  <div class="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                    <span>Book Instantly via Mobile Number</span>
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 pulse-live"></span>
                  </div>
                  <div class="text-[11px] text-stone-500">Call our 24/7 Bengaluru booking desk or request a 2-min callback for home collection.</div>
                </div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <a href="tel:${escapeHtml((LAB_INFO.phone || (LAB_INFO.phone || LAB_INFO.helpline || '+91 80 4123 9800') || '+91 80 4123 9800').replace(/[^0-9+]/g, ''))}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors">
                  <i data-lucide="phone" class="w-3.5 h-3.5"></i> Call Now
                </a>
                <button type="button" data-action="open-call-booking-modal" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-emerald-200 hover:border-emerald-400 text-emerald-800 text-xs font-semibold transition-colors">
                  <span>Request Callback</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Right: Frosted Glass Sign In / Create Account Card -->
          <div id="portal-signin" class="lg:col-span-5">
            <div class="glass-surface rounded-2xl border border-orange-200/80 shadow-2xl overflow-hidden">
              <div class="grid grid-cols-2 bg-teal-50/70 border-b border-orange-100 p-1.5 gap-1.5">
                <button type="button" data-action="auth-mode" data-mode="login" class="py-2.5 rounded-xl text-sm font-bold transition-all ${mode === 'login' ? 'btn-dynamic' : 'text-stone-600 hover:text-stone-900'}">Sign In</button>
                <button type="button" data-action="auth-mode" data-mode="signup" class="py-2.5 rounded-xl text-sm font-bold transition-all ${mode === 'signup' ? 'btn-dynamic' : 'text-stone-600 hover:text-stone-900'}">Create Account</button>
              </div>

              <div class="p-6 space-y-4">
                <div id="auth-form-error" class="hidden p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium"></div>

                ${mode === 'login' ? `
                  <form id="auth-login-form" class="space-y-4">
                    <div>
                      <label class="block text-xs font-semibold text-stone-700 mb-1.5">Email Address</label>
                      <input id="login-email" name="email" type="email" required placeholder="you@meridianpathlab.in" class="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition-shadow" />
                    </div>
                    <div>
                      <label class="block text-xs font-semibold text-stone-700 mb-1.5">Password</label>
                      <div class="relative">
                        <input id="login-password" name="password" type="password" required placeholder="Enter your password" class="w-full rounded-xl border border-stone-300 pl-3.5 pr-16 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition-shadow" />
                        <button type="button" data-action="toggle-password-visibility" data-target="login-password" class="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded-lg text-[11px] font-semibold text-stone-500 hover:text-teal-700 hover:bg-teal-50 transition-colors">Show</button>
                      </div>
                    </div>
                    <button type="submit" class="w-full py-3 rounded-xl text-sm font-bold btn-dynamic flex items-center justify-center gap-2">
                      <span>Sign In to Workspace</span>
                      <i data-lucide="arrow-right" class="w-4 h-4"></i>
                    </button>
                  </form>

                  <!-- Collapsible Demo Credentials Helper -->
                  <div class="pt-3 border-t border-stone-200/70">
                    <button type="button" data-action="toggle-demo-creds" class="w-full flex items-center justify-between text-xs font-semibold text-stone-600 hover:text-teal-700 transition-colors">
                      <span>Quick-fill a demo role account ${infoTip('Click any demo account below to auto-fill its email and password.')}</span>
                      <span class="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[11px]">${showDemo ? 'Hide ▲' : 'Show Roles ▼'}</span>
                    </button>
                    ${showDemo ? `
                      <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1 fade-in">
                        ${demoList.map(acc => `
                          <button type="button" data-action="fill-demo-login" data-email="${escapeHtml(acc.email)}" data-password="${escapeHtml(acc.password)}" class="text-left px-3 py-2 rounded-xl bg-stone-50 hover:bg-teal-50 border border-stone-200 hover:border-teal-400 flex items-center justify-between gap-2 text-xs transition-all">
                            <div class="min-w-0">
                              <div class="font-bold text-stone-900 truncate">${escapeHtml(ROLES[acc.role]?.label || acc.role)}</div>
                              <div class="text-[11px] text-stone-500 truncate">${escapeHtml(acc.name)}</div>
                            </div>
                            <span class="text-teal-700 font-bold shrink-0">Fill →</span>
                          </button>
                        `).join('')}
                      </div>
                    ` : ''}
                  </div>
                ` : `
                  <form id="auth-signup-form" class="space-y-3.5">
                    <div>
                      <label class="block text-xs font-semibold text-stone-700 mb-1">Account Role ${infoTip('Choose your role so we open the right dashboard and tools for you.')}</label>
                      <select id="signup-role" name="role" required class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500">
                        ${Object.values(ROLES).map(r => `<option value="${r.id}">${escapeHtml(r.label)} — ${escapeHtml(r.department)}</option>`).join('')}
                      </select>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label class="block text-xs font-semibold text-stone-700 mb-1">Full Name</label>
                        <input id="signup-name" name="name" type="text" required placeholder="e.g., Ananya Rao" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                      </div>
                      <div>
                        <label class="block text-xs font-semibold text-stone-700 mb-1">Phone Number</label>
                        <input id="signup-phone" name="phone" type="tel" required placeholder="+91 98450 00000" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                      </div>
                    </div>
                    <div>
                      <label class="block text-xs font-semibold text-stone-700 mb-1">Email Address</label>
                      <input id="signup-email" name="email" type="email" required placeholder="name@example.com" class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                    </div>
                    <div>
                      <label class="block text-xs font-semibold text-stone-700 mb-1">Create Password (min. 6 characters)</label>
                      <div class="relative">
                        <input id="signup-password" name="password" type="password" minlength="6" required placeholder="At least 6 characters" class="w-full rounded-xl border border-stone-300 pl-3 pr-16 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                        <button type="button" data-action="toggle-password-visibility" data-target="signup-password" class="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded-lg text-[11px] font-semibold text-stone-500 hover:text-teal-700">Show</button>
                      </div>
                    </div>
                    <button type="submit" class="w-full py-3 rounded-xl text-sm font-bold btn-dynamic">
                      Create Account &amp; Sign In &rarr;
                    </button>
                  </form>
                `}
              </div>
            </div>
          </div>
        </section>

        <!-- Visual Section 1: Interactive 4-Stage Diagnostic Journey Visualizer -->
        <section id="how-pathlab-works" class="max-w-6xl w-full mx-auto py-6 space-y-4 relative z-10">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div class="text-[11px] font-bold uppercase tracking-wider text-teal-700">How Meridian PathLab Works</div>
              <h2 class="font-display text-xl sm:text-2xl font-extrabold text-stone-900">From Sample Collection to Verified Smart Report</h2>
            </div>
            <span class="text-xs text-stone-500">Click any stage to inspect the quality guarantee</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 stagger-grid">
            ${flowStages.map((st, idx) => `
              <button type="button" data-action="home-flow-stage" data-stage="${idx}" class="text-left dynamic-card p-4 transition-all ${idx === activeStage ? 'border-teal-500 ring-2 ring-teal-200/70 shadow-md' : ''}">
                <div class="flex items-center justify-between mb-3">
                  <span class="w-9 h-9 rounded-xl ${idx === activeStage ? 'btn-dynamic' : 'bg-teal-50 text-teal-700'} flex items-center justify-center">
                    <i data-lucide="${st.icon}" class="w-4 h-4"></i>
                  </span>
                  <span class="text-[11px] font-mono font-bold text-stone-400">STEP ${st.step}</span>
                </div>
                <div class="font-display text-sm font-bold text-stone-900">${escapeHtml(st.title)}</div>
                <div class="text-[11px] font-semibold text-teal-700 mt-0.5">${escapeHtml(st.time)}</div>
                <p class="text-xs text-stone-500 mt-2 leading-relaxed">${escapeHtml(st.desc)}</p>
              </button>
            `).join('')}
          </div>
        </section>

        <!-- Visual Section 2: Inside Our Lab — Real Editorial Photo Showcase -->
        <section id="lab-visual-showcase" class="max-w-6xl w-full mx-auto py-5 relative z-10">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 stagger-grid">
            ${reelScenes.map((sc, idx) => `
              <button type="button" data-action="reel-select-slide" data-slide="${idx}" class="text-left dynamic-card overflow-hidden group">
                <div class="aspect-[4/3] w-full overflow-hidden bg-slate-900 relative">
                  <img src="${sc.img}" alt="${escapeHtml(sc.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <span class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-slate-950/75 backdrop-blur-md text-[10px] font-bold text-white">${escapeHtml(sc.metric)}</span>
                </div>
                <div class="p-4">
                  <div class="font-display text-sm font-bold text-stone-900 group-hover:text-teal-700 transition-colors">${escapeHtml(sc.title)}</div>
                  <p class="text-xs text-stone-500 mt-1 leading-relaxed">${escapeHtml(sc.subtitle)}</p>
                </div>
              </button>
            `).join('')}
          </div>
        </section>

        <footer class="max-w-6xl w-full mx-auto pt-5 mt-4 border-t border-orange-100/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500 relative z-10">
          <span>${escapeHtml(LAB_INFO.name)} • ${escapeHtml(LAB_INFO.address)}</span>
          <span class="font-medium text-stone-600">24/7 Helpline: ${escapeHtml((LAB_INFO.phone || LAB_INFO.helpline || '+91 80 4123 9800'))}</span>
        </footer>
      </div>
    `;
  }
