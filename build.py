#!/usr/bin/env python3
"""Compiles modular Meridian PathLab components into a single self-contained HTML bundle."""
import os, sys

BASE = os.path.dirname(os.path.abspath(__file__))
OUT_HTML = sys.argv[1] if len(sys.argv) > 1 else os.path.join(BASE, 'dist_pathology_lab_management.html')

MODULE_ORDER = [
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
]

css = open(os.path.join(BASE, 'styles/app.css'), encoding='utf-8').read()
js_parts = []
for mod in MODULE_ORDER:
    code = open(os.path.join(BASE, mod), encoding='utf-8').read()
    js_parts.append(f'  // --- BEGIN {mod} ---\n{code}\n  // --- END {mod} ---')

bundle = f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Meridian PathLab — Pathology Laboratory Management System</title>
  <script src="https://cdn.tailwindcss.com/3.4.17"></script>
  <script src="https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.47.10/dist/umd/supabase.min.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
{css}  </style>
</head>
<body class="bg-[#FFFBF7] text-stone-900 antialiased selection:bg-orange-100 selection:text-orange-900">
  <div id="app" class="min-h-screen flex flex-col"></div>
  <div id="modal-root"></div>
  <div id="toast-root" class="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"></div>

<script>
(() => {{
  'use strict';
{chr(10).join(js_parts)}
}})();
</script>
</body>
</html>
'''

open(OUT_HTML, 'w', encoding='utf-8').write(bundle)
print(f'Built {OUT_HTML} from {len(MODULE_ORDER)} modular components ({len(bundle):,} bytes).')
