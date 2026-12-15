const resources = require('../resources/test-users.json');

const MODULE_SPECS = [
  { key: 'AUTH', module: 'Authentication', count: 40, priority: 'P0', critical: true, action: 'authFlow' },
  { key: 'AUTHZ', module: 'Authorization', count: 30, priority: 'P0', critical: true, action: 'authzFlow' },
  { key: 'REG', module: 'Registration', count: 20, priority: 'P1', critical: true, action: 'registrationFlow' },
  { key: 'PROFILE', module: 'Profile Management', count: 20, priority: 'P1', critical: false, action: 'profileFlow' },
  { key: 'NAV', module: 'Navigation', count: 30, priority: 'P1', critical: false, action: 'navigationFlow' },
  { key: 'DASH', module: 'Dashboard', count: 20, priority: 'P1', critical: true, action: 'dashboardFlow' },
  { key: 'FORM', module: 'Forms', count: 40, priority: 'P1', critical: false, action: 'formsFlow' },
  { key: 'CRUD', module: 'CRUD Operations', count: 40, priority: 'P0', critical: true, action: 'crudFlow' },
  { key: 'SEARCH', module: 'Search', count: 20, priority: 'P1', critical: false, action: 'searchFlow' },
  { key: 'FILTER', module: 'Filters', count: 20, priority: 'P2', critical: false, action: 'filterFlow' },
  { key: 'VAL', module: 'Input Validation', count: 40, priority: 'P1', critical: false, action: 'validationFlow' },
  { key: 'ERR', module: 'Error Handling', count: 20, priority: 'P1', critical: false, action: 'errorFlow' },
  { key: 'SESS', module: 'Session Management', count: 20, priority: 'P0', critical: true, action: 'sessionFlow' },
  { key: 'NOTIF', module: 'Notifications', count: 20, priority: 'P2', critical: false, action: 'notificationFlow' },
  { key: 'UPLOAD', module: 'File Upload', count: 20, priority: 'P2', critical: false, action: 'uploadFlow' },
  { key: 'OFFLINE', module: 'Offline Handling', count: 10, priority: 'P1', critical: false, action: 'offlineFlow' },
  { key: 'A11Y', module: 'Accessibility', count: 20, priority: 'P2', critical: false, action: 'a11yFlow' },
  { key: 'RESP', module: 'Responsive UI', count: 10, priority: 'P2', critical: false, action: 'responsiveFlow' },
  { key: 'PERF', module: 'Performance Smoke Tests', count: 20, priority: 'P1', critical: false, action: 'perfFlow' },
  { key: 'REGN', module: 'Regression Suite', count: 50, priority: 'P0', critical: true, action: 'regressionFlow' }
];

const SCENARIO_TEMPLATES = {
  AUTH: [
    'Valid Patient login with approved credentials',
    'Valid Doctor login routes to DoctorMainScreen',
    'Valid Admin login routes to AdminMainScreen',
    'Invalid password shows error snackbar',
    'Unregistered email rejected on login',
    'Pending Doctor login blocked with review message',
    'Rejected Doctor login blocked with status error',
    'Password obscure toggle shows/hides characters',
    'Empty email validation message shown',
    'Empty password validation message shown'
  ],
  AUTHZ: [
    'Patient cannot access Admin Triage screen',
    'Patient cannot access Doctor Consultation screen',
    'Doctor cannot access Admin User Approval screen',
    'Doctor restricted to assigned department cases',
    'Admin role sees Triage, Users, Prescriptions, Departments',
    'Unauthenticated user redirected to LoginScreen',
    'Expired JWT returns to LoginScreen safely',
    'Patient cannot view unshared family prescriptions',
    'Family connection acceptance enforces explicit consent',
    'Doctor prescription requires Admin approval'
  ],
  REG: [
    'Open Patient Registration screen from Login',
    'Open Doctor Registration screen from Login',
    'Patient registration validates full name & phone',
    'Patient registration validates DOB & blood group',
    'Doctor registration loads 14 active departments',
    'Doctor registration validates qualification & experience',
    'Duplicate email registration returns error snackbar',
    'Successful registration marks account PENDING',
    'Navigate back from Patient Registration to Login',
    'Navigate back from Doctor Registration to Login'
  ],
  PROFILE: [
    'Patient Profile renders Patient ID (SAN-PAT-XXXXXX)',
    'Patient Profile renders blood group and emergency contact',
    'Doctor Profile renders qualification and specialization',
    'Doctor Profile renders department assignment',
    'Update patient phone persists across refresh',
    'Update patient address persists across refresh',
    'Profile screen displays account status badge',
    'Empty phone update blocked by validation',
    'Pull-to-refresh reloads profile details',
    'Logout button visible on Profile tab'
  ],
  NAV: [
    'Bottom navigation switches Patient Home tab',
    'Bottom navigation switches Patient Book tab',
    'Bottom navigation switches Patient History tab',
    'Bottom navigation switches Patient Prescriptions tab',
    'Bottom navigation switches Patient Family tab',
    'Bottom navigation switches Patient Profile tab',
    'Doctor tabs switch Dashboard/Appointments/Prescriptions/Profile',
    'Admin tabs switch Dashboard/Triage/Users/Prescriptions/Departments',
    'Back button from Appointment Detail returns to History',
    'Back button from Prescription Detail returns to Prescriptions'
  ],
  DASH: [
    'Patient Home displays greeting and quick actions',
    'Patient Home SOS quick access button opens SOS screen',
    'Doctor Dashboard displays assigned case metrics',
    'Doctor Dashboard shows upcoming appointments list',
    'Admin Dashboard displays total patients/doctors metrics',
    'Admin Dashboard displays pending approvals count',
    'Admin Dashboard displays department satisfaction ratings',
    'Dashboard cards render cleanly without truncation',
    'Dashboard pull-to-refresh fetches latest API data',
    'Empty state widget renders when no items exist'
  ],
  FORM: [
    'Book Appointment form validates symptoms field',
    'Book Appointment form selects severity level',
    'Book Appointment form picks preferred date & time',
    'Book Appointment submits triage request to Admin',
    'SOS Emergency screen submits critical triage alert',
    'Doctor Consultation form validates diagnosis field',
    'Doctor Consultation form adds prescription medicine item',
    'Doctor Consultation form sets dosage, frequency, duration',
    'Admin Department form creates new department',
    'Admin Prescription modal adds review notes'
  ],
  CRUD: [
    'Create appointment and verify in Patient History',
    'Read appointment details from History list',
    'Cancel pending appointment updates status',
    'Admin assigns submitted appointment to Doctor',
    'Doctor accepts/responds to assigned appointment',
    'Doctor creates medical record & draft prescription',
    'Admin approves prescription -> visible to Patient',
    'Patient creates family connection request',
    'Target patient accepts family connection request',
    'Patient toggles family sharing permissions'
  ],
  SEARCH: [
    'Patient searches family member by Patient ID',
    'Patient searches family member by email',
    'Search returns empty state for unknown ID',
    'Admin searches users list by name/email',
    'Admin searches departments by name',
    'Doctor searches assigned appointments list',
    'Case-insensitive search returns expected matches',
    'Special characters in search query handled safely',
    'Clear search restores full result list',
    'Leading/trailing whitespace trimmed in search'
  ],
  FILTER: [
    'Filter appointments by SUBMITTED_TO_ADMIN status',
    'Filter appointments by ASSIGNED status',
    'Filter appointments by COMPLETED status',
    'Filter appointments by CANCELLED status',
    'Filter prescriptions by PENDING_ADMIN_APPROVAL',
    'Filter prescriptions by APPROVED status',
    'Filter Admin users by PENDING / APPROVED / REJECTED',
    'Filter Admin users by role (Patient vs Doctor)',
    'Filter doctors by medical department',
    'Reset filter displays all records'
  ],
  VAL: [
    'Email input rejects missing @ symbol',
    'Email input rejects whitespace characters',
    'Password input enforces non-empty constraint',
    'Phone input rejects non-numeric text',
    'Experience input rejects negative numbers',
    'SQL injection payload in login handled safely',
    'XSS payload in symptoms field sanitized',
    'Very long text (>255 chars) handled without crash',
    'Unicode/Emoji input handled cleanly',
    'Required form fields highlight when blank'
  ],
  ERR: [
    '401 Unauthorized shows clear snackbar message',
    '403 Pending account displays review notice',
    '404 resource returns friendly fallback UI',
    '500 server error shows retryable error message',
    'Timeout error recovers gracefully on retry',
    'Duplicate family request shows meaningful message',
    'Invalid JSON response handled without app crash',
    'Missing asset fallback icon renders cleanly',
    'Cancelled action keeps previous screen state',
    'Error snackbar dismisses without blocking UI'
  ],
  SESS: [
    'JWT saved in SharedPreferences after login',
    'App relaunch restores authenticated session',
    'Logout clears stored JWT and user role',
    'Logout navigates back to LoginScreen',
    'Switching accounts replaces previous JWT cleanly',
    'AuthWrapper shows loading indicator during init',
    'Corrupted local storage token falls back to Login',
    'Background -> foreground preserves session state',
    'Session remains valid across tab switches',
    'Concurrent API calls include Bearer token header'
  ],
  NOTIF: [
    'New registration triggers notification for Admin',
    'Appointment assignment triggers notification for Doctor',
    'Prescription approval notifies Patient',
    'Family request triggers target Patient alert',
    'Unread badge reflects unread notification count',
    'Mark single notification as read updates count',
    'Mark all notifications read clears unread badge',
    'Notification list displays relative timestamps',
    'Empty notifications state renders cleanly',
    'Notification refresh loads newly arrived alerts'
  ],
  UPLOAD: [
    'Medical attachment selector opens document picker intent',
    'Valid PDF/PNG attachment metadata validated',
    'Oversized file (>10MB) blocked with validation warning',
    'Unsupported executable extension (.exe) rejected',
    'Zero-byte empty file rejected gracefully',
    'Special characters in filename sanitized',
    'Upload cancellation leaves form state intact',
    'Upload retry recovers from transient error',
    'Attachment preview renders filename and size',
    'Remove selected attachment clears state'
  ],
  OFFLINE: [
    'Login attempt while offline shows network error snackbar',
    'Offline dashboard fetch avoids unhandled exception',
    'Offline appointment submission warns user cleanly',
    'Offline banner/message informs user of connectivity loss',
    'Reconnect triggers successful manual refresh',
    'Cached session survives brief airplane mode toggle',
    'Offline profile view keeps non-null safe defaults',
    'Offline search handles socket exception cleanly',
    'Timeout duration respected when offline',
    'Recovery after network restore succeeds'
  ],
  A11Y: [
    'All input fields expose accessible labels/hints',
    'Primary action buttons meet minimum tap target size',
    'Password toggle icon has clear accessible semantics',
    'Status chips use legible text + color contrast',
    'Screen reader traversal order logical on Login',
    'Error snackbars readable with sufficient contrast',
    'Font scaling 1.3x does not clip button labels',
    'Navigation bar icons include descriptive labels',
    'Form labels remain visible while typing',
    'Dialog/Modal close buttons reachable via focus'
  ],
  RESP: [
    'Portrait layout renders Login without RenderFlex overflow',
    'Landscape orientation preserves scrollable Login form',
    'Small screen (360dp) renders Patient Home cleanly',
    'Large screen (tablet) renders Admin Triage cleanly',
    'On-screen keyboard opens without obscuring Submit button'
  ],
  PERF: [
    'Cold app launch reaches LoginScreen under 5s',
    'Login API + dashboard transition completes under 3s',
    'Patient History list scrolls smoothly without frame drops',
    'Admin Users tab renders 30+ users quickly',
    'Department dropdown renders 14 departments instantaneously',
    'Switching bottom navigation tabs stays under 200ms',
    'Repeated screen navigation does not leak memory',
    'Logout -> Login transition completes under 1s',
    'Pull-to-refresh completes under 3s',
    'Image/logo asset loads without UI jank'
  ],
  REGN: [
    'E2E Smoke: Patient login -> Book -> View History -> Logout',
    'E2E Smoke: Doctor login -> View Case -> Consultation -> Logout',
    'E2E Smoke: Admin login -> Triage Assign -> Prescription Approve -> Logout',
    'E2E Smoke: Family connection send -> accept -> toggle permissions',
    'E2E Smoke: Patient & Doctor registration pending workflow',
    'E2E Smoke: Cross-role route isolation across all 3 roles',
    'E2E Smoke: Department listing consistency web vs mobile',
    'E2E Smoke: Status chips match backend workflow states',
    'E2E Smoke: Profile persistence across app restart',
    'E2E Smoke: Error recovery & retry stability across modules'
  ]
};

function buildTestCatalog() {
  const cases = [];
  for (const spec of MODULE_SPECS) {
    const templates = SCENARIO_TEMPLATES[spec.key];
    for (let i = 1; i <= spec.count; i++) {
      const tpl = templates[(i - 1) % templates.length];
      const variantNum = Math.floor((i - 1) / templates.length) + 1;
      const suffix = variantNum > 1 ? ` (Case Variant ${variantNum})` : '';
      const id = `TC_${spec.key}_${String(i).padStart(3, '0')}`;

      cases.push({
        id,
        module: spec.module,
        name: `${tpl}${suffix}`,
        priority: spec.priority,
        critical: spec.critical,
        action: spec.action,
        variantIndex: i,
        preconditions: `Sanjeevani AI APK installed; backend reachable at ${resources.backendApiUrl}`,
        steps: `1. Launch Sanjeevani AI app\n2. Execute ${spec.module} scenario: ${tpl}\n3. Verify UI state and backend response`,
        testData: spec.key === 'AUTH' ? resources.accounts.patient.email : `${spec.module} dataset #${i}`,
        expected: `${tpl} completes with valid UI state and zero unhandled errors`
      });
    }
  }
  return cases;
}

module.exports = { MODULE_SPECS, buildTestCatalog };
