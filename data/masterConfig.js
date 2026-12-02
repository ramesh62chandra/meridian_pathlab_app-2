// Module: Master Configuration (Lab Info, Roles, Approved TestMaster, Curated Packages)
const LAB_INFO = {
    name: 'Meridian Diagnostics & Pathology Laboratory',
    accreditation: 'NABL Accredited (MC-4108) • ISO 15189:2022',
    address: '42 Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038',
    phone: '+91 80 4123 8900',
    email: 'reports@meridianpathlab.in'
  };

  const ROLES = {
    RECEPTIONIST: {
      id: 'RECEPTIONIST',
      label: 'Receptionist',
      userName: 'Priya Sharma',
      credentials: 'Front Desk & Patient Intake',
      department: 'Reception',
      avatar: 'PS',
      accent: 'bg-sky-600',
      badge: 'bg-sky-50 text-sky-700 border-sky-200',
      description: 'Register patients, book multi-test appointments, record payment, and release signed reports.'
    },
    CLINICIAN: {
      id: 'CLINICIAN',
      label: 'Clinician',
      userName: 'Dr. Arjun Mehta',
      credentials: 'Clinical Pathology Specialist',
      department: 'Clinical',
      avatar: 'AM',
      accent: 'bg-teal-600',
      badge: 'bg-teal-50 text-teal-700 border-teal-200',
      description: 'Process Clinical worklist, enter configured test parameters, submit reports, and handle isolated corrections.'
    },
    BIOPSY: {
      id: 'BIOPSY',
      label: 'Biopsy Technician',
      userName: 'Kavita Nair',
      credentials: 'Senior Histopathology Technologist',
      department: 'Biopsy',
      avatar: 'KN',
      accent: 'bg-indigo-600',
      badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      description: 'Manage biopsy samples and accession IDs, enter gross/microscopic observations, and attach slide imagery.'
    },
    PATHOLOGIST: {
      id: 'PATHOLOGIST',
      label: 'Pathologist',
      userName: 'Dr. Rajesh Kulkarni',
      credentials: 'MD (Pathology), FRCPath • Reg. KMC-58214',
      department: 'Pathology Review',
      avatar: 'RK',
      accent: 'bg-emerald-700',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      description: 'Review complete eligible appointments, request test-specific corrections, and perform single consolidated sign-off.'
    },
    DOCTOR: {
      id: 'DOCTOR',
      label: 'Doctor',
      userName: 'Dr. Rohan Deshpande',
      credentials: 'Referring / Inspecting Physician',
      department: 'Doctor Onboarding',
      avatar: 'RD',
      accent: 'bg-cyan-700',
      badge: 'bg-cyan-50 text-cyan-800 border-cyan-200',
      description: 'Create and submit your medical profile, council registration, and verification documents for lab onboarding.'
    },
    ADMIN: {
      id: 'ADMIN',
      label: 'Admin',
      userName: 'Sandeep Verma',
      credentials: 'Lab Administrator & Credentialing Lead',
      department: 'Administration',
      avatar: 'SV',
      accent: 'bg-violet-700',
      badge: 'bg-violet-50 text-violet-800 border-violet-200',
      description: 'Review doctor onboarding submissions, verify medical registration credentials, and approve or reject doctors.'
    },
    PATIENT: {
      id: 'PATIENT',
      label: 'Patient',
      userName: 'Siddharth Menon',
      credentials: 'Patient Self-Service Portal',
      department: 'Patient Portal',
      avatar: 'SM',
      accent: 'bg-amber-600',
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      description: 'View your test history, view & download approved Smart Reports, check doctor 30-min slot availability, and book appointments.'
    }
  };

  const DOCTOR_SLOTS_30MIN = [
    '08:00 AM', '08:30 AM', '09:00 AM', '09:30 AM',
    '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
    '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM',
    '04:00 PM', '04:30 PM'
  ];

  // Approved TestMaster Catalogue (no hardcoded UI examples; all forms derive from here)
  const TEST_MASTER = {
    CBC: {
      code: 'CBC',
      recommendedSpecialization: 'Internal Medicine',
      vialType: 'EDTA Purple-Top Tube (3 mL)',
      vialColor: 'bg-purple-600',
      name: 'Complete Blood Count (CBC)',
      department: 'Clinical',
      price: 450,
      fastingHours: 0,
      tatHours: 6,
      analyzer: 'Sysmex XN-1000 Automated Hematology',
      sampleType: 'EDTA Whole Blood',
      parameters: [
        { key: 'hb', label: 'Hemoglobin (Hb)', type: 'number', unit: 'g/dL', min: 13.0, max: 17.0, panicLow: 7.0, panicHigh: 20.0, validMin: 2, validMax: 25, required: true, refText: '13.0 – 17.0 (M) / 12.0 – 15.5 (F)' },
        { key: 'wbc', label: 'Total WBC Count', type: 'number', unit: 'cells/µL', min: 4000, max: 11000, panicLow: 1500, panicHigh: 30000, validMin: 100, validMax: 200000, required: true, refText: '4,000 – 11,000' },
        { key: 'plt', label: 'Platelet Count', type: 'number', unit: '×10³/µL', min: 150, max: 450, panicLow: 40, panicHigh: 1000, validMin: 5, validMax: 2000, required: true, refText: '150 – 450' },
        { key: 'rbc', label: 'RBC Count', type: 'number', unit: 'million/µL', min: 4.5, max: 5.9, validMin: 1, validMax: 10, required: true, refText: '4.5 – 5.9' },
        { key: 'smear', label: 'Peripheral Smear Morphology', type: 'select', unit: '', options: ['Normocytic Normochromic', 'Microcytic Hypochromic', 'Macrocytic', 'Dimorphic Picture'], required: true, refText: 'Normocytic Normochromic' }
      ]
    },
    LIPID: {
      code: 'LIPID',
      recommendedSpecialization: 'Cardiology',
      vialType: 'SST Yellow-Top Gel Tube (5 mL)',
      vialColor: 'bg-amber-400',
      fastingHours: 12,
      tatHours: 10,
      analyzer: 'Beckman Coulter AU5800 Chemistry',
      name: 'Lipid Profile',
      department: 'Clinical',
      price: 650,
      sampleType: 'Fasting Serum',
      parameters: [
        { key: 'tc', label: 'Total Cholesterol', type: 'number', unit: 'mg/dL', min: 0, max: 200, validMin: 50, validMax: 600, required: true, refText: '< 200 (Desirable)' },
        { key: 'hdl', label: 'HDL Cholesterol', type: 'number', unit: 'mg/dL', min: 40, max: 100, validMin: 5, validMax: 150, required: true, refText: '> 40' },
        { key: 'ldl', label: 'LDL Cholesterol', type: 'number', unit: 'mg/dL', min: 0, max: 100, validMin: 10, validMax: 400, required: true, refText: '< 100 (Optimal)' },
        { key: 'tg', label: 'Triglycerides', type: 'number', unit: 'mg/dL', min: 0, max: 150, validMin: 20, validMax: 2000, required: true, refText: '< 150' }
      ]
    },
    SUGAR: {
      code: 'SUGAR',
      recommendedSpecialization: 'Internal Medicine',
      vialType: 'Fluoride Grey-Top + EDTA Tubes',
      vialColor: 'bg-slate-500',
      fastingHours: 10,
      tatHours: 8,
      analyzer: 'Bio-Rad D-10 HPLC & AU5800',
      name: 'Blood Sugar & HbA1c',
      department: 'Clinical',
      price: 520,
      sampleType: 'Fluoride Plasma & EDTA',
      parameters: [
        { key: 'fbs', label: 'Fasting Blood Glucose', type: 'number', unit: 'mg/dL', min: 70, max: 99, panicLow: 50, panicHigh: 400, validMin: 20, validMax: 800, required: true, refText: '70 – 99' },
        { key: 'ppbs', label: 'Post-Prandial Glucose (2 hr)', type: 'number', unit: 'mg/dL', min: 70, max: 139, validMin: 30, validMax: 900, required: false, refText: '< 140' },
        { key: 'hba1c', label: 'HbA1c (HPLC)', type: 'number', unit: '%', min: 4.0, max: 5.6, validMin: 2.5, validMax: 20.0, required: true, refText: '< 5.7% (Normal)' }
      ]
    },
    THYROID: {
      code: 'THYROID',
      recommendedSpecialization: 'Internal Medicine',
      vialType: 'SST Yellow-Top Gel Tube (3 mL)',
      vialColor: 'bg-amber-400',
      fastingHours: 0,
      tatHours: 12,
      analyzer: 'Roche Cobas e601 CLIA',
      name: 'Thyroid Function Panel (T3/T4/TSH)',
      department: 'Clinical',
      price: 700,
      sampleType: 'Serum (CLIA)',
      parameters: [
        { key: 'tsh', label: 'TSH (Ultrasensitive)', type: 'number', unit: 'µIU/mL', min: 0.4, max: 4.2, validMin: 0.005, validMax: 150, required: true, refText: '0.40 – 4.20' },
        { key: 'ft3', label: 'Free T3', type: 'number', unit: 'pg/mL', min: 2.3, max: 4.2, validMin: 0.5, validMax: 30, required: true, refText: '2.3 – 4.2' },
        { key: 'ft4', label: 'Free T4', type: 'number', unit: 'ng/dL', min: 0.89, max: 1.76, validMin: 0.1, validMax: 12, required: true, refText: '0.89 – 1.76' }
      ]
    },
    LFT: {
      code: 'LFT',
      recommendedSpecialization: 'Internal Medicine',
      vialType: 'SST Yellow-Top Gel Tube (5 mL)',
      vialColor: 'bg-amber-400',
      fastingHours: 8,
      tatHours: 10,
      analyzer: 'Beckman Coulter AU5800 Chemistry',
      name: 'Liver Function Test (LFT)',
      department: 'Clinical',
      price: 600,
      sampleType: 'Serum',
      parameters: [
        { key: 'bili', label: 'Total Bilirubin', type: 'number', unit: 'mg/dL', min: 0.2, max: 1.2, panicLow: 0, panicHigh: 15.0, validMin: 0.05, validMax: 40, required: true, refText: '0.2 – 1.2' },
        { key: 'sgot', label: 'AST (SGOT)', type: 'number', unit: 'U/L', min: 10, max: 40, validMin: 1, validMax: 5000, required: true, refText: '10 – 40' },
        { key: 'sgpt', label: 'ALT (SGPT)', type: 'number', unit: 'U/L', min: 7, max: 56, validMin: 1, validMax: 5000, required: true, refText: '7 – 56' },
        { key: 'alb', label: 'Serum Albumin', type: 'number', unit: 'g/dL', min: 3.5, max: 5.2, validMin: 1.0, validMax: 8.0, required: true, refText: '3.5 – 5.2' }
      ]
    },
    BIOPSY_SKIN: {
      code: 'BIOPSY_SKIN',
      recommendedSpecialization: 'Dermatology',
      vialType: '10% NBF Formalin Specimen Jar',
      vialColor: 'bg-indigo-600',
      fastingHours: 0,
      tatHours: 36,
      analyzer: 'Leica ASP300S / Histopathology',
      name: 'Skin Punch Biopsy (Histopathology)',
      department: 'Biopsy',
      price: 1800,
      sampleType: '10% Neutral Buffered Formalin Tissue',
      biopsyTemplate: 'Dermatopathology Standard Template'
    },
    BIOPSY_LN: {
      code: 'BIOPSY_LN',
      recommendedSpecialization: 'Surgical Oncology',
      vialType: '10% NBF Formalin Specimen Jar',
      vialColor: 'bg-indigo-600',
      fastingHours: 0,
      tatHours: 48,
      analyzer: 'Leica Bond-MAX IHC / Histopathology',
      name: 'Excisional Lymph Node Biopsy',
      department: 'Biopsy',
      price: 2400,
      sampleType: 'Formalin-Fixed Excised Node',
      biopsyTemplate: 'Lymphoreticular Histopathology Template'
    },
    BIOPSY_GASTRIC: {
      code: 'BIOPSY_GASTRIC',
      recommendedSpecialization: 'Gastroenterology',
      vialType: '10% NBF Formalin Biopsy Vial',
      vialColor: 'bg-indigo-600',
      fastingHours: 0,
      tatHours: 36,
      analyzer: 'Leica ASP300S / Giemsa Special Stain',
      name: 'Gastric Endoscopic Biopsy',
      department: 'Biopsy',
      price: 2100,
      sampleType: 'Antral & Body Mucosal Fragments',
      biopsyTemplate: 'GI Mucosal Biopsy Template (Updated Sydney System)'
    },
    BIOPSY_BREAST: {
      code: 'BIOPSY_BREAST',
      recommendedSpecialization: 'Surgical Oncology',
      vialType: '10% NBF Formalin Core Jar',
      vialColor: 'bg-indigo-600',
      fastingHours: 0,
      tatHours: 48,
      analyzer: 'Leica Bond-MAX / Core Histopathology',
      name: 'Core Needle Breast Biopsy',
      department: 'Biopsy',
      price: 2800,
      sampleType: 'Formalin-Fixed Tissue Cores',
      biopsyTemplate: 'Breast Core Biopsy & Receptor Template'
    },
    BIOPSY_COLON: {
      code: 'BIOPSY_COLON',
      recommendedSpecialization: 'Gastroenterology',
      vialType: '10% NBF Formalin Polyp Container',
      vialColor: 'bg-indigo-600',
      fastingHours: 0,
      tatHours: 48,
      analyzer: 'Leica ASP300S / Margin Histopathology',
      name: 'Colon Polypectomy Biopsy',
      department: 'Biopsy',
      price: 2300,
      sampleType: 'Formalin-Fixed Polyp Specimen',
      biopsyTemplate: 'Colorectal Polyp Pathology Template'
    }
  };

  // Curated Diagnostic Packages (Healthians-inspired bundled ordering with fasting & TAT metadata)
  const DIAGNOSTIC_PACKAGES = [
    {
      id: 'PKG_FULL_BODY',
      name: 'Meridian Full Body Preventive Panel',
      tagline: '5 Core Clinical Profiles • 19 Parameters',
      tests: ['CBC', 'LIPID', 'SUGAR', 'THYROID', 'LFT'],
      discountPct: 20,
      fastingText: '12 hrs Fasting Required',
      tatText: 'Reports within 10 Hours'
    },
    {
      id: 'PKG_METABOLIC',
      name: 'Prime Diabetic & Cardiac Risk Panel',
      tagline: '3 Clinical Profiles • 12 Parameters',
      tests: ['CBC', 'LIPID', 'SUGAR'],
      discountPct: 18,
      fastingText: '12 hrs Fasting Required',
      tatText: 'Reports within 10 Hours'
    },
    {
      id: 'PKG_HISTO_WORKUP',
      name: 'Complete Hematology & Biopsy Workup',
      tagline: '2 Clinical + 1 Excisional Biopsy',
      tests: ['CBC', 'THYROID', 'BIOPSY_LN'],
      discountPct: 15,
      fastingText: 'No Fasting Required',
      tatText: 'Reports within 48 Hours'
    }
  ];
