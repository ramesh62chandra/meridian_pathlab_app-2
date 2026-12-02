// Module: Initial Seed Data (Patients, Multi-Appointment Visits, Historical Baselines, Audit Logs)
function createInitialState() {
    return {
      currentRole: null, // null = Login Screen (UI-001)
      currentView: 'dashboard', // dashboard | patients | detail | review | pdf | audit | book
      selectedAppointmentId: null,
      selectedOrderId: null,
      mobileMenuOpen: false,
      filters: {
        search: '',
        status: 'ALL',
        department: 'ALL'
      },
      currentDoctorId: 'DOC-104',
      adminDoctorFilter: 'ALL',
      seenNotifications: [],
      faqSearch: '',
      termsAcceptances: {},
      supportTickets: [
        {
          id: 'SUP-101',
          patientId: 'PT-1005',
          category: 'Report & Results',
          appointmentId: 'APT-2026-006',
          message: 'When will my doctor-verified report for APT-2026-006 be ready on WhatsApp?',
          status: 'Answered',
          reply: 'Your Pathologist has signed the report; Dr. S. Venkatesh is reviewing it and you will receive Email & WhatsApp alerts shortly.',
          createdAt: '2026-11-28 11:20'
        }
      ],
      billingFilters: { search: '', status: 'ALL' },
      rescheduleDraft: null,
      authMode: 'login',
      showDemoCreds: false,
      currentUserEmail: null,
      userAccounts: [
        { email: 'reception@meridianpathlab.in', password: 'password123', role: 'RECEPTIONIST', name: 'Priya Sharma' },
        { email: 'clinician@meridianpathlab.in', password: 'password123', role: 'CLINICIAN', name: 'Dr. Arjun Mehta' },
        { email: 'biopsy@meridianpathlab.in', password: 'password123', role: 'BIOPSY', name: 'Kavita Nair' },
        { email: 'pathologist@meridianpathlab.in', password: 'password123', role: 'PATHOLOGIST', name: 'Dr. Rajesh Kulkarni' },
        { email: 'dr.rohan.deshpande@clinic.in', password: 'password123', role: 'DOCTOR', name: 'Dr. Rohan Deshpande', doctorId: 'DOC-104' },
        { email: 'dr.s.venkatesh@meridianreferrals.in', password: 'password123', role: 'DOCTOR', name: 'Dr. S. Venkatesh', doctorId: 'DOC-101' },
        { email: 'admin@meridianpathlab.in', password: 'password123', role: 'ADMIN', name: 'Sandeep Verma' },
        { email: 'siddharth.m@example.in', password: 'password123', role: 'PATIENT', name: 'Siddharth Menon', patientId: 'PT-1005' }
      ],
      currentPatientId: 'PT-1005',
      patientTab: 'history',
      patientScheduler: {
        doctorId: 'DOC-101',
        date: '2026-11-30',
        timeSlot: '',
        selectedTests: ['CBC'],
        collectionMode: 'Walk-in Lab'
      },
      bookedSlots: [
        'DOC-101|2026-11-30|09:00 AM',
        'DOC-101|2026-11-30|10:30 AM',
        'DOC-101|2026-11-30|02:30 PM',
        'DOC-102|2026-11-30|09:30 AM',
        'DOC-102|2026-11-30|11:00 AM',
        'DOC-101|2026-12-01|08:30 AM',
        'DOC-101|2026-12-01|03:00 PM'
      ],
      doctors: [
        {
          id: 'DOC-101',
          fullName: 'Dr. S. Venkatesh',
          email: 'dr.s.venkatesh@meridianreferrals.in',
          phone: '+91 98451 11002',
          city: 'Bengaluru',
          registrationNumber: 'KMC-41208',
          qualification: 'MBBS, MD (Internal Medicine)',
          specialization: 'Internal Medicine',
          experienceYears: 14,
          clinicName: 'Indiranagar Heart & Medicine Clinic',
          clinicAddress: '100 Feet Road, Indiranagar, Bengaluru',
          preferredChannel: 'Email + WhatsApp',
          status: 'Approved',
          submittedAt: '2026-11-10 11:20',
          reviewedBy: 'Sandeep Verma',
          reviewedAt: '2026-11-10 14:05',
          reviewReason: 'KMC registration verified against state registry.',
          documents: [
            { id: 'DF-101', name: 'KMC_Registration_41208.pdf', sizeKB: 240, uploadedAt: '2026-11-10 11:18' }
          ]
        },
        {
          id: 'DOC-102',
          fullName: 'Dr. Nandini Murthy',
          email: 'dr.nandini.murthy@meridianreferrals.in',
          phone: '+91 98802 44210',
          city: 'Bengaluru',
          registrationNumber: 'KMC-50912',
          qualification: 'MBBS, MS, MCh (Surgical Oncology)',
          specialization: 'Surgical Oncology',
          experienceYears: 11,
          clinicName: 'Koramangala Oncology Centre',
          clinicAddress: '80 Feet Road, Koramangala 4th Block, Bengaluru',
          preferredChannel: 'Email + WhatsApp',
          status: 'Approved',
          submittedAt: '2026-11-12 09:40',
          reviewedBy: 'Sandeep Verma',
          reviewedAt: '2026-11-12 12:15',
          reviewReason: 'Verified oncology credentials and hospital affiliation.',
          documents: [
            { id: 'DF-102', name: 'NMC_Cert_KMC50912.pdf', sizeKB: 310, uploadedAt: '2026-11-12 09:38' }
          ]
        },
        {
          id: 'DOC-103',
          fullName: 'Dr. Anirudh Hegde',
          email: 'dr.anirudh.hegde@heartcare.in',
          phone: '+91 99001 88321',
          city: 'Bengaluru',
          registrationNumber: 'KMC-61844',
          qualification: 'MBBS, MD, DM (Cardiology)',
          specialization: 'Cardiology',
          experienceYears: 9,
          clinicName: 'Jayanagar Cardiac Care',
          clinicAddress: '4th Block, Jayanagar, Bengaluru',
          preferredChannel: 'Email + WhatsApp',
          status: 'Pending Review',
          submittedAt: '2026-11-28 16:30',
          reviewedBy: null,
          reviewedAt: null,
          reviewReason: '',
          documents: [
            { id: 'DF-103', name: 'KMC_Cardiology_Reg_61844.pdf', sizeKB: 285, uploadedAt: '2026-11-28 16:28' },
            { id: 'DF-104', name: 'DM_Cardiology_Degree.jpg', sizeKB: 420, uploadedAt: '2026-11-28 16:29' }
          ]
        },
        {
          id: 'DOC-104',
          fullName: 'Dr. Rohan Deshpande',
          email: 'dr.rohan.deshpande@clinic.in',
          phone: '+91 98450 22190',
          city: 'Bengaluru',
          registrationNumber: '',
          qualification: 'MBBS, MD (Internal Medicine)',
          specialization: 'Internal Medicine',
          experienceYears: 8,
          clinicName: '',
          clinicAddress: '',
          preferredChannel: 'Email + WhatsApp',
          status: 'Draft',
          submittedAt: null,
          reviewedBy: null,
          reviewedAt: null,
          reviewReason: '',
          documents: []
        }
      ],
      patients: [
        { id: 'PT-1001', name: 'Ramesh Iyer', age: 54, gender: 'Male', phone: '+91 98450 11234', email: 'ramesh.iyer@example.in', city: 'Bengaluru', bloodGroup: 'O+' },
        { id: 'PT-1002', name: 'Ananya Deshmukh', age: 38, gender: 'Female', phone: '+91 98801 44512', email: 'ananya.d@example.in', city: 'Bengaluru', bloodGroup: 'A+' },
        { id: 'PT-1003', name: 'Vikramaditya Rao', age: 62, gender: 'Male', phone: '+91 99002 77821', email: 'v.rao@example.in', city: 'Bengaluru', bloodGroup: 'B+' },
        { id: 'PT-1004', name: 'Meera Krishnan', age: 45, gender: 'Female', phone: '+91 97411 66309', email: 'meera.k@example.in', city: 'Bengaluru', bloodGroup: 'AB+' },
        { id: 'PT-1005', name: 'Siddharth Menon', age: 29, gender: 'Male', phone: '+91 96112 33980', email: 'siddharth.m@example.in', city: 'Bengaluru', bloodGroup: 'O-', familyMembers: [{ id: 'FAM-1', name: 'Kavya Menon', relation: 'Spouse', age: 27, gender: 'Female' }] },
        { id: 'PT-1006', name: 'Lakshmi Narayanan', age: 67, gender: 'Female', phone: '+91 98455 90123', email: 'lakshmi.n@example.in', city: 'Bengaluru', bloodGroup: 'A-' }
      ],
      appointments: [
        // APT-2026-001: Mixed Clinical + Biopsy, incomplete (NOT eligible for Pathologist yet)
        {
          id: 'APT-2026-001',
          patientId: 'PT-1001',
          assignedDoctorId: 'DOC-101',
          date: '2026-11-28',
          bookingSource: 'Walk-in Reception',
          referringDoctor: 'Dr. S. Venkatesh (Internal Medicine)',
          paymentStatus: 'Paid',
          totalAmount: 3420,
          reviewStarted: false,
          pathologistReview: { keyFindings: '', interpretation: '', recommendations: '', testComments: {} },
          signature: null,
          releasedAt: null,
          releasedBy: null,
          notifications: [],
          orders: [
            {
              id: 'ORD-001', testCode: 'CBC', department: 'Clinical', sampleId: 'SMP-26-001',
              collectionDate: '2026-11-28 08:40', receivedDate: '2026-11-28 08:55',
              status: 'Submitted',
              currentDraft: {
                values: { hb: '14.2', wbc: '7600', plt: '245', rbc: '4.9', smear: 'Normocytic Normochromic' },
                observations: 'All hematological indices within normal reference limits.'
              },
              versions: [
                { version: 1, submittedAt: '2026-11-28 10:15', submittedBy: 'Dr. Arjun Mehta', values: { hb: '14.2', wbc: '7600', plt: '245', rbc: '4.9', smear: 'Normocytic Normochromic' }, observations: 'All hematological indices within normal reference limits.' }
              ],
              correctionRequests: []
            },
            {
              id: 'ORD-002', testCode: 'LIPID', department: 'Clinical', sampleId: 'SMP-26-002',
              collectionDate: '2026-11-28 08:40', receivedDate: '2026-11-28 08:55',
              status: 'Submitted',
              currentDraft: {
                values: { tc: '218', hdl: '42', ldl: '138', tg: '186' },
                observations: 'Mildly elevated total cholesterol, LDL, and triglycerides.'
              },
              versions: [
                { version: 1, submittedAt: '2026-11-28 10:30', submittedBy: 'Dr. Arjun Mehta', values: { tc: '218', hdl: '42', ldl: '138', tg: '186' }, observations: 'Mildly elevated total cholesterol, LDL, and triglycerides.' }
              ],
              correctionRequests: []
            },
            {
              id: 'ORD-003', testCode: 'SUGAR', department: 'Clinical', sampleId: 'SMP-26-003',
              collectionDate: '2026-11-28 08:40', receivedDate: '2026-11-28 08:55',
              status: 'Draft',
              currentDraft: {
                values: { fbs: '116', ppbs: '158', hba1c: '' },
                observations: 'Fasting and PP glucose entered; awaiting HPLC HbA1c analyzer confirmation.'
              },
              versions: [],
              correctionRequests: []
            },
            {
              id: 'ORD-004', testCode: 'BIOPSY_SKIN', department: 'Biopsy', sampleId: 'ACC-BP-2026-101',
              collectionDate: '2026-11-28 09:05', receivedDate: '2026-11-28 09:20',
              clinicalHistory: '4mm punch biopsy from left forearm erythematous plaque present for 6 weeks. Rule out lichen planus vs psoriasis.',
              status: 'Pending',
              currentDraft: { gross: '', microscopic: '', stains: '', observations: '', attachments: [] },
              versions: [],
              correctionRequests: []
            }
          ]
        },

        // APT-2026-002: Repeat visit for SAME patient PT-1001 (Clinical-only, all submitted -> Eligible for Pathologist!)
        {
          id: 'APT-2026-002',
          patientId: 'PT-1001',
          date: '2026-11-25',
          bookingSource: 'Online Portal Sync',
          referringDoctor: 'Dr. S. Venkatesh (Internal Medicine)',
          paymentStatus: 'Paid',
          totalAmount: 1300,
          reviewStarted: false,
          pathologistReview: { keyFindings: '', interpretation: '', recommendations: '', testComments: {} },
          signature: null,
          releasedAt: null,
          releasedBy: null,
          notifications: [],
          orders: [
            {
              id: 'ORD-005', testCode: 'THYROID', department: 'Clinical', sampleId: 'SMP-26-005',
              collectionDate: '2026-11-25 09:10', receivedDate: '2026-11-25 09:25',
              status: 'Submitted',
              currentDraft: { values: { tsh: '5.85', ft3: '2.9', ft4: '1.05' }, observations: 'Mildly elevated TSH with normal Free T3/T4.' },
              versions: [{ version: 1, submittedAt: '2026-11-25 14:10', submittedBy: 'Dr. Arjun Mehta', values: { tsh: '5.85', ft3: '2.9', ft4: '1.05' }, observations: 'Mildly elevated TSH with normal Free T3/T4.' }],
              correctionRequests: []
            },
            {
              id: 'ORD-006', testCode: 'LFT', department: 'Clinical', sampleId: 'SMP-26-006',
              collectionDate: '2026-11-25 09:10', receivedDate: '2026-11-25 09:25',
              status: 'Submitted',
              currentDraft: { values: { bili: '0.8', sgot: '31', sgpt: '38', alb: '4.4' }, observations: 'Liver enzymes and bilirubin within normal range.' },
              versions: [{ version: 1, submittedAt: '2026-11-25 14:22', submittedBy: 'Dr. Arjun Mehta', values: { bili: '0.8', sgot: '31', sgpt: '38', alb: '4.4' }, observations: 'Liver enzymes and bilirubin within normal range.' }],
              correctionRequests: []
            }
          ]
        },

        // APT-2026-003: Mixed Clinical + Biopsy, ALL submitted -> Ready for Pathologist Review!
        {
          id: 'APT-2026-003',
          patientId: 'PT-1002',
          assignedDoctorId: 'DOC-102',
          date: '2026-11-27',
          bookingSource: 'Walk-in Reception',
          referringDoctor: 'Dr. Nandini Murthy (Surgical Oncology)',
          paymentStatus: 'Paid',
          totalAmount: 3550,
          reviewStarted: false,
          pathologistReview: { keyFindings: '', interpretation: '', recommendations: '', testComments: {} },
          signature: null,
          releasedAt: null,
          releasedBy: null,
          notifications: [],
          orders: [
            {
              id: 'ORD-007', testCode: 'CBC', department: 'Clinical', sampleId: 'SMP-26-007',
              collectionDate: '2026-11-27 10:00', receivedDate: '2026-11-27 10:15',
              status: 'Submitted',
              currentDraft: { values: { hb: '11.4', wbc: '11800', plt: '310', rbc: '4.3', smear: 'Microcytic Hypochromic' }, observations: 'Mild anemia with slight reactive leukocytosis.' },
              versions: [{ version: 1, submittedAt: '2026-11-27 12:30', submittedBy: 'Dr. Arjun Mehta', values: { hb: '11.4', wbc: '11800', plt: '310', rbc: '4.3', smear: 'Microcytic Hypochromic' }, observations: 'Mild anemia with slight reactive leukocytosis.' }],
              correctionRequests: []
            },
            {
              id: 'ORD-008', testCode: 'THYROID', department: 'Clinical', sampleId: 'SMP-26-008',
              collectionDate: '2026-11-27 10:00', receivedDate: '2026-11-27 10:15',
              status: 'Submitted',
              currentDraft: { values: { tsh: '2.10', ft3: '3.2', ft4: '1.22' }, observations: 'Euthyroid profile.' },
              versions: [{ version: 1, submittedAt: '2026-11-27 12:45', submittedBy: 'Dr. Arjun Mehta', values: { tsh: '2.10', ft3: '3.2', ft4: '1.22' }, observations: 'Euthyroid profile.' }],
              correctionRequests: []
            },
            {
              id: 'ORD-009', testCode: 'BIOPSY_LN', department: 'Biopsy', sampleId: 'ACC-BP-2026-102',
              collectionDate: '2026-11-27 10:20', receivedDate: '2026-11-27 10:40',
              clinicalHistory: 'Right cervical lymphadenopathy (1.8 cm), painless, 4 weeks duration. Rule out reactive hyperplasia vs granulomatous lymphadenitis.',
              status: 'Submitted',
              currentDraft: {
                gross: 'Received single grey-tan encapsulated lymph node measuring 1.8 × 1.3 × 0.9 cm. Cut surface is homogenous grey-white with no gross necrosis.',
                microscopic: 'Sections show preserved nodal architecture with prominent reactive lymphoid follicles containing active germinal centers and tingible body macrophages. Paracortical zones show mild expansion with polymorphous lymphoid population. No Reed-Sternberg cells or caseating granulomas identified.',
                stains: 'ZN stain for AFB: Negative. PAS stain: Negative for fungal elements.',
                observations: 'Features favor reactive follicular hyperplasia.',
                attachments: [
                  { id: 'ATT-001', name: 'LN_H&E_10x_follicles.jpg', type: 'image/jpeg', sizeKB: 412, uploadedAt: '2026-11-27 16:05', reportVersion: 1 },
                  { id: 'ATT-002', name: 'ZN_stain_summary.pdf', type: 'application/pdf', sizeKB: 185, uploadedAt: '2026-11-27 16:08', reportVersion: 1 }
                ]
              },
              versions: [{
                version: 1, submittedAt: '2026-11-27 16:20', submittedBy: 'Kavita Nair',
                gross: 'Received single grey-tan encapsulated lymph node measuring 1.8 × 1.3 × 0.9 cm. Cut surface is homogenous grey-white with no gross necrosis.',
                microscopic: 'Sections show preserved nodal architecture with prominent reactive lymphoid follicles containing active germinal centers and tingible body macrophages. Paracortical zones show mild expansion with polymorphous lymphoid population. No Reed-Sternberg cells or caseating granulomas identified.',
                stains: 'ZN stain for AFB: Negative. PAS stain: Negative for fungal elements.',
                observations: 'Features favor reactive follicular hyperplasia.',
                attachments: [
                  { id: 'ATT-001', name: 'LN_H&E_10x_follicles.jpg', type: 'image/jpeg', sizeKB: 412, uploadedAt: '2026-11-27 16:05', reportVersion: 1 },
                  { id: 'ATT-002', name: 'ZN_stain_summary.pdf', type: 'application/pdf', sizeKB: 185, uploadedAt: '2026-11-27 16:08', reportVersion: 1 }
                ]
              }],
              correctionRequests: []
            }
          ]
        },

        // APT-2026-004: Mixed with Correction Isolation active (Biopsy = Correction Required, Clinical = Preserved/Locked)
        {
          id: 'APT-2026-004',
          patientId: 'PT-1003',
          date: '2026-11-26',
          bookingSource: 'Walk-in Reception',
          referringDoctor: 'Dr. Harish Gowda (Gastroenterology)',
          paymentStatus: 'Paid',
          totalAmount: 3270,
          reviewStarted: true,
          pathologistReview: {
            keyFindings: 'Dyslipidemia and impaired fasting glucose noted. Gastric biopsy pending H. pylori grading clarification.',
            interpretation: '',
            recommendations: '',
            testComments: { 'ORD-012': 'Requires Giemsa density score per Updated Sydney System.' }
          },
          signature: null,
          releasedAt: null,
          releasedBy: null,
          notifications: [],
          orders: [
            {
              id: 'ORD-010', testCode: 'LIPID', department: 'Clinical', sampleId: 'SMP-26-010',
              collectionDate: '2026-11-26 08:15', receivedDate: '2026-11-26 08:30',
              status: 'Locked',
              currentDraft: { values: { tc: '234', hdl: '38', ldl: '152', tg: '215' }, observations: 'Elevated LDL and triglycerides; low HDL.' },
              versions: [{ version: 1, submittedAt: '2026-11-26 11:10', submittedBy: 'Dr. Arjun Mehta', values: { tc: '234', hdl: '38', ldl: '152', tg: '215' }, observations: 'Elevated LDL and triglycerides; low HDL.' }],
              correctionRequests: []
            },
            {
              id: 'ORD-011', testCode: 'SUGAR', department: 'Clinical', sampleId: 'SMP-26-011',
              collectionDate: '2026-11-26 08:15', receivedDate: '2026-11-26 08:30',
              status: 'Locked',
              currentDraft: { values: { fbs: '132', ppbs: '194', hba1c: '6.8' }, observations: 'Consistent with diabetes mellitus.' },
              versions: [{ version: 1, submittedAt: '2026-11-26 11:25', submittedBy: 'Dr. Arjun Mehta', values: { fbs: '132', ppbs: '194', hba1c: '6.8' }, observations: 'Consistent with diabetes mellitus.' }],
              correctionRequests: []
            },
            {
              id: 'ORD-012', testCode: 'BIOPSY_GASTRIC', department: 'Biopsy', sampleId: 'ACC-BP-2026-103',
              collectionDate: '2026-11-26 09:00', receivedDate: '2026-11-26 09:20',
              clinicalHistory: 'Chronic epigastric pain and dyspepsia. Endoscopy shows mild antral erythema.',
              status: 'Correction Required',
              currentDraft: {
                gross: 'Received three pinpoint grey-white mucosal bits measuring 0.2 to 0.3 cm each. Entirely embedded.',
                microscopic: 'Gastric antral mucosa shows moderate chronic lymphoplasmacytic infiltrate in the lamina propria with focal neutrophilic activity. No intestinal metaplasia or dysplasia.',
                stains: 'Giemsa stain performed.',
                observations: 'Chronic active antral gastritis.',
                attachments: [
                  { id: 'ATT-003', name: 'Antral_Biopsy_H&E.jpg', type: 'image/jpeg', sizeKB: 320, uploadedAt: '2026-11-26 15:10', reportVersion: 1 }
                ]
              },
              versions: [{
                version: 1, submittedAt: '2026-11-26 15:20', submittedBy: 'Kavita Nair',
                gross: 'Received three pinpoint grey-white mucosal bits measuring 0.2 to 0.3 cm each. Entirely embedded.',
                microscopic: 'Gastric antral mucosa shows moderate chronic lymphoplasmacytic infiltrate in the lamina propria with focal neutrophilic activity. No intestinal metaplasia or dysplasia.',
                stains: 'Giemsa stain performed.',
                observations: 'Chronic active antral gastritis.',
                attachments: [
                  { id: 'ATT-003', name: 'Antral_Biopsy_H&E.jpg', type: 'image/jpeg', sizeKB: 320, uploadedAt: '2026-11-26 15:10', reportVersion: 1 }
                ]
              }],
              correctionRequests: [
                {
                  id: 'CR-001',
                  requestedBy: 'Dr. Rajesh Kulkarni',
                  requestedAt: '2026-11-27 09:45',
                  reason: 'Please record explicit H. pylori density grading on Giemsa stain (mild/moderate/marked) and confirm absence of glandular atrophy.',
                  resolved: false
                }
              ]
            }
          ]
        },

        // APT-2026-005: Biopsy-only appointment (Eligible without any Clinical tests!)
        {
          id: 'APT-2026-005',
          patientId: 'PT-1004',
          date: '2026-11-27',
          bookingSource: 'Partner Clinic Referral',
          referringDoctor: 'Dr. Deepa Menon (Breast Surgery)',
          paymentStatus: 'Paid',
          totalAmount: 2800,
          reviewStarted: true,
          pathologistReview: {
            keyFindings: 'Benign fibroepithelial lesion (fibroadenoma) without atypia or malignancy.',
            interpretation: 'Histomorphology is classic for benign intracanalicular fibroadenoma. Concordant with BIRADS-3 imaging.',
            recommendations: 'Routine clinical and sonographic follow-up as advised by treating surgeon.',
            testComments: {}
          },
          signature: null,
          releasedAt: null,
          releasedBy: null,
          notifications: [],
          orders: [
            {
              id: 'ORD-013', testCode: 'BIOPSY_BREAST', department: 'Biopsy', sampleId: 'ACC-BP-2026-104',
              collectionDate: '2026-11-27 11:00', receivedDate: '2026-11-27 11:25',
              clinicalHistory: 'Well-circumscribed 1.6 cm mobile lump in upper outer quadrant of right breast (BIRADS 3).',
              status: 'Submitted',
              currentDraft: {
                gross: 'Received four linear grey-white tissue cores measuring 1.0 to 1.4 cm in length, 0.1 cm diameter. All submitted.',
                microscopic: 'Cores show biphasic fibroepithelial proliferation with compressed slit-like ductal spaces lined by bland bilayered epithelium and myoepithelial cells within a loose myxoid fibrous stroma. No nuclear atypia, mitotic figures, or stromal overgrowth.',
                stains: 'Routine H&E sections at 3 levels reviewed.',
                observations: 'Fibroadenoma, right breast. Negative for in-situ or invasive carcinoma.',
                attachments: [
                  { id: 'ATT-004', name: 'BreastCore_H&E_20x.png', type: 'image/png', sizeKB: 510, uploadedAt: '2026-11-27 17:10', reportVersion: 1 }
                ]
              },
              versions: [{
                version: 1, submittedAt: '2026-11-27 17:25', submittedBy: 'Kavita Nair',
                gross: 'Received four linear grey-white tissue cores measuring 1.0 to 1.4 cm in length, 0.1 cm diameter. All submitted.',
                microscopic: 'Cores show biphasic fibroepithelial proliferation with compressed slit-like ductal spaces lined by bland bilayered epithelium and myoepithelial cells within a loose myxoid fibrous stroma. No nuclear atypia, mitotic figures, or stromal overgrowth.',
                stains: 'Routine H&E sections at 3 levels reviewed.',
                observations: 'Fibroadenoma, right breast. Negative for in-situ or invasive carcinoma.',
                attachments: [
                  { id: 'ATT-004', name: 'BreastCore_H&E_20x.png', type: 'image/png', sizeKB: 510, uploadedAt: '2026-11-27 17:10', reportVersion: 1 }
                ]
              }],
              correctionRequests: []
            }
          ]
        },

        // APT-2026-006: Signed, awaiting Release & Notification
        {
          id: 'APT-2026-006',
          patientId: 'PT-1005',
          assignedDoctorId: 'DOC-101',
          doctorApproval: {
            status: 'Pending Doctor Approval',
            doctorId: 'DOC-101',
            doctorName: 'Dr. S. Venkatesh',
            notifiedAt: '2026-11-27 18:10',
            inspectionNotes: '',
            approvedAt: null,
            approvedBy: null
          },
          date: '2026-11-26',
          bookingSource: 'Walk-in Reception',
          referringDoctor: 'Dr. Karthik Subramanian (General Physician)',
          paymentStatus: 'Paid',
          totalAmount: 1100,
          reviewStarted: true,
          pathologistReview: {
            keyFindings: 'Normal complete blood count and optimal fasting lipid profile.',
            interpretation: 'Preventive health check parameters are entirely within physiological reference intervals.',
            recommendations: 'Maintain balanced diet and regular physical activity; routine annual screening recommended.',
            testComments: {}
          },
          signature: {
            signedBy: 'Dr. Rajesh Kulkarni',
            credentials: 'MD (Pathology), FRCPath • Reg. KMC-58214',
            signedAt: '2026-11-27 18:10',
            reportId: 'RPT-2026-006-V1',
            verificationCode: 'MP-VER-8841-92F0'
          },
          releasedAt: null,
          releasedBy: null,
          notifications: [],
          orders: [
            {
              id: 'ORD-014', testCode: 'CBC', department: 'Clinical', sampleId: 'SMP-26-014',
              collectionDate: '2026-11-26 08:30', receivedDate: '2026-11-26 08:45',
              status: 'Approved',
              currentDraft: { values: { hb: '15.4', wbc: '6400', plt: '260', rbc: '5.2', smear: 'Normocytic Normochromic' }, observations: 'Normal hematology.' },
              versions: [{ version: 1, submittedAt: '2026-11-26 11:00', submittedBy: 'Dr. Arjun Mehta', values: { hb: '15.4', wbc: '6400', plt: '260', rbc: '5.2', smear: 'Normocytic Normochromic' }, observations: 'Normal hematology.' }],
              correctionRequests: []
            },
            {
              id: 'ORD-015', testCode: 'LIPID', department: 'Clinical', sampleId: 'SMP-26-015',
              collectionDate: '2026-11-26 08:30', receivedDate: '2026-11-26 08:45',
              status: 'Approved',
              currentDraft: { values: { tc: '168', hdl: '54', ldl: '88', tg: '96' }, observations: 'Optimal lipid profile.' },
              versions: [{ version: 1, submittedAt: '2026-11-26 11:12', submittedBy: 'Dr. Arjun Mehta', values: { tc: '168', hdl: '54', ldl: '88', tg: '96' }, observations: 'Optimal lipid profile.' }],
              correctionRequests: []
            }
          ]
        },

        // APT-2026-007: Signed & Released with Notification Log and prior version history
        {
          id: 'APT-2026-007',
          patientId: 'PT-1006',
          date: '2026-11-24',
          bookingSource: 'Hospital Integration',
          referringDoctor: 'Dr. Harish Gowda (Gastroenterology)',
          paymentStatus: 'Paid',
          totalAmount: 2750,
          reviewStarted: true,
          pathologistReview: {
            keyFindings: 'Tubular adenoma with low-grade dysplasia; excision margins free. Mild normocytic anemia.',
            interpretation: 'Complete polypectomy of benign tubular adenoma (low-grade dysplasia) with negative stalk margin. No high-grade dysplasia or invasive adenocarcinoma.',
            recommendations: 'Correlate mild anemia clinically; surveillance colonoscopy per gastroenterology guidelines in 3–5 years.',
            testComments: {}
          },
          signature: {
            signedBy: 'Dr. Rajesh Kulkarni',
            credentials: 'MD (Pathology), FRCPath • Reg. KMC-58214',
            signedAt: '2026-11-25 16:40',
            reportId: 'RPT-2026-007-V1',
            verificationCode: 'MP-VER-7723-41A9'
          },
          releasedAt: '2026-11-25 16:52',
          releasedBy: 'Dr. Rajesh Kulkarni',
          notifications: [
            { id: 'NTF-001', channel: 'SMS', recipient: '+91 98455 90123', status: 'Delivered', sentAt: '2026-11-25 16:52', message: 'Meridian PathLab: Your consolidated lab report for Appointment APT-2026-007 is ready. Access securely via your patient portal link.' },
            { id: 'NTF-002', channel: 'Email', recipient: 'lakshmi.n@example.in', status: 'Delivered', sentAt: '2026-11-25 16:52', message: 'Your final signed report for Appointment APT-2026-007 has been released. No clinical results are included in this email for your privacy.' }
          ],
          orders: [
            {
              id: 'ORD-016', testCode: 'CBC', department: 'Clinical', sampleId: 'SMP-26-016',
              collectionDate: '2026-11-24 09:00', receivedDate: '2026-11-24 09:15',
              status: 'Approved',
              currentDraft: { values: { hb: '11.2', wbc: '6900', plt: '278', rbc: '4.1', smear: 'Normocytic Normochromic' }, observations: 'Mild anemia.' },
              versions: [{ version: 1, submittedAt: '2026-11-24 12:00', submittedBy: 'Dr. Arjun Mehta', values: { hb: '11.2', wbc: '6900', plt: '278', rbc: '4.1', smear: 'Normocytic Normochromic' }, observations: 'Mild anemia.' }],
              correctionRequests: []
            },
            {
              id: 'ORD-017', testCode: 'BIOPSY_COLON', department: 'Biopsy', sampleId: 'ACC-BP-2026-100',
              collectionDate: '2026-11-24 09:30', receivedDate: '2026-11-24 09:50',
              clinicalHistory: '0.8 cm pedunculated sigmoid colon polyp removed via snare polypectomy.',
              status: 'Approved',
              currentDraft: {
                gross: 'Received a pedunculated polypoid mass measuring 0.8 × 0.6 × 0.5 cm with a 0.3 cm cauterized stalk. Stalk margin inked black.',
                microscopic: 'Sections show adenomatous glands lined by pseudostratified columnar epithelium with elongated hyperchromatic nuclei (low-grade dysplasia). Submucosal stalk is uninvolved; cauterized resection margin is free of adenomatous epithelium.',
                stains: 'Routine H&E sections; margin evaluated on serial levels.',
                observations: 'Tubular adenoma with low-grade dysplasia; stalk resection margin clear.',
                attachments: [{ id: 'ATT-005', name: 'ColonPolyp_Margin_H&E.jpg', type: 'image/jpeg', sizeKB: 468, uploadedAt: '2026-11-25 14:20', reportVersion: 2 }]
              },
              versions: [
                { version: 1, submittedAt: '2026-11-25 10:15', submittedBy: 'Kavita Nair', gross: 'Polypoid mass 0.8 cm.', microscopic: 'Tubular adenoma with low-grade dysplasia.', stains: 'H&E', observations: 'Tubular adenoma.', attachments: [] },
                { version: 2, submittedAt: '2026-11-25 14:25', submittedBy: 'Kavita Nair', gross: 'Received a pedunculated polypoid mass measuring 0.8 × 0.6 × 0.5 cm with a 0.3 cm cauterized stalk. Stalk margin inked black.', microscopic: 'Sections show adenomatous glands lined by pseudostratified columnar epithelium with elongated hyperchromatic nuclei (low-grade dysplasia). Submucosal stalk is uninvolved; cauterized resection margin is free of adenomatous epithelium.', stains: 'Routine H&E sections; margin evaluated on serial levels.', observations: 'Tubular adenoma with low-grade dysplasia; stalk resection margin clear.', attachments: [{ id: 'ATT-005', name: 'ColonPolyp_Margin_H&E.jpg', type: 'image/jpeg', sizeKB: 468, uploadedAt: '2026-11-25 14:20', reportVersion: 2 }] }
              ],
              correctionRequests: [
                { id: 'CR-000', requestedBy: 'Dr. Rajesh Kulkarni', requestedAt: '2026-11-25 11:30', reason: 'Please document cauterized stalk margin status explicitly and attach margin photomicrograph.', resolved: true, resolvedAt: '2026-11-25 14:25' }
              ]
            }
          ]
        },

        // APT-2026-008: Patient-scheduled appointment for today (2026-12-01) awaiting Receptionist friendly reminder call
        {
          id: 'APT-2026-008',
          patientId: 'PT-1004',
          date: '2026-12-01',
          timeSlot: '03:00 PM',
          bookingSource: 'Patient Portal (Self-Scheduled)',
          collectionMode: 'Walk-in Lab',
          assignedDoctorId: 'DOC-101',
          referringDoctor: 'Dr. S. Venkatesh (Internal Medicine)',
          paymentStatus: 'Pending',
          amountPaid: 0,
          balanceDue: 1100,
          totalAmount: 1100,
          reviewStarted: false,
          reminder: {
            status: 'Pending Call',
            createdAt: '2026-12-01 08:15',
            callNotes: '',
            lastUpdatedAt: null,
            outcome: null
          },
          pathologistReview: { keyFindings: '', interpretation: '', recommendations: '', testComments: {} },
          signature: null,
          releasedAt: null,
          releasedBy: null,
          notifications: [],
          orders: [
            {
              id: 'ORD-018', testCode: 'CBC', department: 'Clinical', sampleId: 'SMP-26-018',
              collectionDate: '2026-12-01 03:00 PM', receivedDate: null,
              status: 'Pending',
              currentDraft: { values: {}, observations: '' },
              versions: [],
              correctionRequests: []
            },
            {
              id: 'ORD-019', testCode: 'LIPID', department: 'Clinical', sampleId: 'SMP-26-019',
              collectionDate: '2026-12-01 03:00 PM', receivedDate: null,
              status: 'Pending',
              currentDraft: { values: {}, observations: '' },
              versions: [],
              correctionRequests: []
            }
          ]
        },

        // APT-2026-000: Historical Released Baseline for PT-1005 (enables Smart Report longitudinal trend charts!)
        {
          id: 'APT-2026-000',
          patientId: 'PT-1005',
          date: '2026-05-14',
          bookingSource: 'Home Sample Collection (60-Min Slot)',
          collectionMode: 'Home Collection',
          phlebotomist: 'Raghavendra K. (Cold-Chain Verified)',
          referringDoctor: 'Dr. Karthik Subramanian (General Physician)',
          paymentStatus: 'Paid',
          totalAmount: 1100,
          reviewStarted: true,
          pathologistReview: {
            keyFindings: 'Baseline preventive health check: borderline LDL cholesterol (118 mg/dL); normal CBC.',
            interpretation: 'Mildly elevated LDL cholesterol compared to optimal target (<100 mg/dL).',
            recommendations: 'Lifestyle modification and repeat lipid screening in 6 months.',
            testComments: {}
          },
          signature: {
            signedBy: 'Dr. Rajesh Kulkarni',
            credentials: 'MD (Pathology), FRCPath • Reg. KMC-58214',
            signedAt: '2026-05-14 17:40',
            reportId: 'RPT-2026-000-V1',
            verificationCode: 'MP-VER-4410-19C2'
          },
          releasedAt: '2026-05-14 17:50',
          releasedBy: 'Dr. Rajesh Kulkarni',
          notifications: [
            { id: 'NTF-000', channel: 'SMS', recipient: '+91 96112 33980', status: 'Delivered', sentAt: '2026-05-14 17:50', message: 'Meridian PathLab: Your consolidated lab report for Appointment APT-2026-000 is ready.' }
          ],
          orders: [
            {
              id: 'ORD-000A', testCode: 'CBC', department: 'Clinical', sampleId: 'SMP-26-000A',
              collectionDate: '2026-05-14 07:45', receivedDate: '2026-05-14 08:20',
              barcodeScanned: true,
              status: 'Approved',
              currentDraft: { values: { hb: '14.8', wbc: '7100', plt: '248', rbc: '5.0', smear: 'Normocytic Normochromic' }, observations: 'Normal baseline CBC.' },
              versions: [{ version: 1, submittedAt: '2026-05-14 12:15', submittedBy: 'Dr. Arjun Mehta', values: { hb: '14.8', wbc: '7100', plt: '248', rbc: '5.0', smear: 'Normocytic Normochromic' }, observations: 'Normal baseline CBC.' }],
              correctionRequests: []
            },
            {
              id: 'ORD-000B', testCode: 'LIPID', department: 'Clinical', sampleId: 'SMP-26-000B',
              collectionDate: '2026-05-14 07:45', receivedDate: '2026-05-14 08:20',
              barcodeScanned: true,
              status: 'Approved',
              currentDraft: { values: { tc: '204', hdl: '46', ldl: '118', tg: '142' }, observations: 'Borderline total cholesterol and LDL.' },
              versions: [{ version: 1, submittedAt: '2026-05-14 12:25', submittedBy: 'Dr. Arjun Mehta', values: { tc: '204', hdl: '46', ldl: '118', tg: '142' }, observations: 'Borderline total cholesterol and LDL.' }],
              correctionRequests: []
            }
          ]
        }
      ],
      auditLogs: [
        { id: 'AUD-101', timestamp: '2026-11-25 16:52', actor: 'Dr. Rajesh Kulkarni', role: 'Pathologist', action: 'Report Released & Patient Notified', record: 'APT-2026-007 (PT-1006)', details: 'Final consolidated PDF RPT-2026-007-V1 released; SMS & Email notifications delivered.' },
        { id: 'AUD-102', timestamp: '2026-11-25 16:40', actor: 'Dr. Rajesh Kulkarni', role: 'Pathologist', action: 'Consolidated Sign-Off', record: 'APT-2026-007 (PT-1006)', details: 'Single consolidated sign-off applied to 2 test reports; reports locked as immutable.' },
        { id: 'AUD-103', timestamp: '2026-11-27 09:45', actor: 'Dr. Rajesh Kulkarni', role: 'Pathologist', action: 'Correction Requested', record: 'ORD-012 / APT-2026-004', details: 'Isolated correction requested for Gastric Endoscopic Biopsy. Clinical reports (ORD-010, ORD-011) preserved and locked.' },
        { id: 'AUD-104', timestamp: '2026-11-27 16:20', actor: 'Kavita Nair', role: 'Biopsy Technician', action: 'Biopsy Report Submitted', record: 'ORD-009 / APT-2026-003', details: 'Submitted v1 with 2 attachments. All ordered reports now complete — appointment entered Pathologist Review Queue.' },
        { id: 'AUD-105', timestamp: '2026-11-27 18:10', actor: 'Dr. Rajesh Kulkarni', role: 'Pathologist', action: 'Consolidated Sign-Off', record: 'APT-2026-006 (PT-1005)', details: 'Signed consolidated report RPT-2026-006-V1 (2 Clinical tests).' },
        { id: 'AUD-106', timestamp: '2026-11-28 10:30', actor: 'Dr. Arjun Mehta', role: 'Clinician', action: 'Clinical Report Submitted', record: 'ORD-002 / APT-2026-001', details: 'Lipid Profile v1 submitted. Appointment remains Awaiting Reports (2 tests pending/draft).' }
      ]
    };
  }

  let state = createInitialState();
