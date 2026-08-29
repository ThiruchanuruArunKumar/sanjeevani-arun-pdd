const db = require('../config/db');
const bcrypt = require('bcryptjs');

const createTablesSql = `
  -- Users Table
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('ADMIN', 'DOCTOR', 'PATIENT')),
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  -- Departments Table
  CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  -- Patients Table
  CREATE TABLE IF NOT EXISTS patients (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    patient_id VARCHAR(50) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    dob DATE NOT NULL,
    gender VARCHAR(50) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    address TEXT,
    emergency_contact VARCHAR(255),
    blood_group VARCHAR(10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  -- Doctors Table
  CREATE TABLE IF NOT EXISTS doctors (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    qualification VARCHAR(255) NOT NULL,
    specialization VARCHAR(255) NOT NULL,
    experience INT NOT NULL,
    department_id INT REFERENCES departments(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  -- Appointments Table
  CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES patients(id) ON DELETE CASCADE,
    symptoms TEXT,
    condition VARCHAR(255),
    severity VARCHAR(50) NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    description TEXT,
    preferred_date DATE NOT NULL,
    preferred_time VARCHAR(50) NOT NULL,
    department_id INT REFERENCES departments(id) ON DELETE SET NULL,
    doctor_id INT REFERENCES doctors(id) ON DELETE SET NULL,
    status VARCHAR(50) DEFAULT 'SUBMITTED_TO_ADMIN',
    scheduled_date DATE,
    scheduled_time VARCHAR(50),
    meeting_instructions TEXT,
    cancel_reason TEXT,
    suffering_days VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  -- Appointment Status History Table
  CREATE TABLE IF NOT EXISTS appointment_status_history (
    id SERIAL PRIMARY KEY,
    appointment_id INT REFERENCES appointments(id) ON DELETE CASCADE,
    previous_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    changed_by INT REFERENCES users(id) ON DELETE SET NULL,
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  -- Medical Records Table
  CREATE TABLE IF NOT EXISTS medical_records (
    id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id INT REFERENCES doctors(id) ON DELETE CASCADE,
    department_id INT REFERENCES departments(id) ON DELETE CASCADE,
    appointment_id INT UNIQUE REFERENCES appointments(id) ON DELETE CASCADE,
    diagnosis TEXT NOT NULL,
    symptoms TEXT NOT NULL,
    clinical_notes TEXT,
    tests TEXT,
    follow_up_instructions TEXT,
    follow_up_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  -- Prescriptions Table
  CREATE TABLE IF NOT EXISTS prescriptions (
    id SERIAL PRIMARY KEY,
    medical_record_id INT UNIQUE REFERENCES medical_records(id) ON DELETE CASCADE,
    patient_id INT REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id INT REFERENCES doctors(id) ON DELETE CASCADE,
    appointment_id INT REFERENCES appointments(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'PENDING_ADMIN_APPROVAL' CHECK (status IN ('PENDING_ADMIN_APPROVAL', 'APPROVED', 'REJECTED', 'CORRECTION_REQUESTED')),
    admin_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  -- Prescription Items Table
  CREATE TABLE IF NOT EXISTS prescription_items (
    id SERIAL PRIMARY KEY,
    prescription_id INT REFERENCES prescriptions(id) ON DELETE CASCADE,
    medicine_name VARCHAR(255) NOT NULL,
    dosage VARCHAR(255) NOT NULL,
    frequency VARCHAR(255) NOT NULL,
    duration VARCHAR(255) NOT NULL,
    before_food BOOLEAN DEFAULT false,
    instructions TEXT
  );

  -- Family Connections Table
  CREATE TABLE IF NOT EXISTS family_connections (
    id SERIAL PRIMARY KEY,
    requester_id INT REFERENCES patients(id) ON DELETE CASCADE,
    target_id INT REFERENCES patients(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_family_pair UNIQUE (requester_id, target_id)
  );

  -- Family Permissions Table
  CREATE TABLE IF NOT EXISTS family_permissions (
    id SERIAL PRIMARY KEY,
    connection_id INT REFERENCES family_connections(id) ON DELETE CASCADE,
    sharer_id INT REFERENCES patients(id) ON DELETE CASCADE,
    share_prescriptions BOOLEAN DEFAULT false,
    share_history BOOLEAN DEFAULT false,
    share_sensitive BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_permission_per_sharer UNIQUE (connection_id, sharer_id)
  );

  -- Feedback Table
  CREATE TABLE IF NOT EXISTS feedback (
    id SERIAL PRIMARY KEY,
    appointment_id INT UNIQUE REFERENCES appointments(id) ON DELETE CASCADE,
    patient_id INT REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id INT REFERENCES doctors(id) ON DELETE CASCADE,
    department_id INT REFERENCES departments(id) ON DELETE CASCADE,
    doctor_rating INT NOT NULL CHECK (doctor_rating >= 1 AND doctor_rating <= 5),
    department_rating INT NOT NULL CHECK (department_rating >= 1 AND department_rating <= 5),
    comments TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  -- Notifications Table
  CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL,
    is_read BOOLEAN DEFAULT false,
    reference_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  -- Audit Logs Table
  CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    role VARCHAR(50) NOT NULL,
    action VARCHAR(255) NOT NULL,
    resource_type VARCHAR(100),
    resource_id INT,
    description TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
`;

const seedData = async () => {
  const adminEmail = 'admin@sanjeevani.com';
  const patientEmail1 = 'p1@sanjeevani.com';
  const patientEmail2 = 'p2@sanjeevani.com';
  const patientEmail3 = 'p3@sanjeevani.com';
  const doctorEmail1 = 'd1@sanjeevani.com';
  const doctorEmail2 = 'd2@sanjeevani.com';
  const doctorEmail3 = 'd3@sanjeevani.com';
  const doctorEmail4 = 'd4@sanjeevani.com';

  const defaultPasswordHash = await bcrypt.hash('password123', 10);

  // 1. Seed Admin
  const adminCheck = await db.query('SELECT * FROM users WHERE email = $1', [adminEmail]);
  if (adminCheck.rows.length === 0) {
    const adminUser = await db.query(
      'INSERT INTO users (email, password_hash, role, status) VALUES ($1, $2, $3, $4) RETURNING id',
      [adminEmail, defaultPasswordHash, 'ADMIN', 'APPROVED']
    );
    console.log(`Seeded Hospital Administrator: ${adminEmail}`);
  }

  // 2. Seed Departments
  const departments = [
    { name: 'General Medicine', description: 'Primary care and internal medicine.' },
    { name: 'Cardiology', description: 'Heart and cardiovascular disease.' },
    { name: 'Neurology', description: 'Brain, spinal cord and nervous system.' },
    { name: 'Orthopedics', description: 'Musculoskeletal system, joints and bones.' },
    { name: 'Dermatology', description: 'Skin, hair, and nail health.' },
    { name: 'Pediatrics', description: 'Healthcare for infants, children, and adolescents.' },
    { name: 'Gynecology', description: 'Female reproductive health and pregnancy.' },
    { name: 'ENT', description: 'Ear, Nose, and Throat specialists.' },
    { name: 'Ophthalmology', description: 'Eye and vision care.' },
    { name: 'Psychiatry', description: 'Mental health and behavioral disorders.' },
    { name: 'Pulmonology', description: 'Lungs and respiratory tract disorders.' },
    { name: 'Gastroenterology', description: 'Digestive system diseases.' },
    { name: 'Urology', description: 'Urinary tract and male reproductive system.' },
    { name: 'Dentistry', description: 'Oral healthcare and dental surgery.' }
  ];

  for (const dep of departments) {
    const depCheck = await db.query('SELECT * FROM departments WHERE name = $1', [dep.name]);
    if (depCheck.rows.length === 0) {
      await db.query('INSERT INTO departments (name, description) VALUES ($1, $2)', [dep.name, dep.description]);
      console.log(`Seeded Department: ${dep.name}`);
    }
  }

  // Get department IDs
  const deptIds = {};
  const deptQuery = await db.query('SELECT id, name FROM departments');
  deptQuery.rows.forEach(row => {
    deptIds[row.name] = row.id;
  });

  // 3. Seed Doctors
  const doctors = [
    { email: 'd1@sanjeevani.com', name: 'Dr. Arjun Kumar', phone: '9876543210', qual: 'MD - General Medicine', spec: 'Primary Health & Diagnostics', exp: 12, dept: 'General Medicine' },
    { email: 'dr.rajesh@sanjeevani.com', name: 'Dr. Rajesh Patel', phone: '9876543214', qual: 'MD - Internal Medicine', spec: 'Chronic Illness Care', exp: 10, dept: 'General Medicine' },
    
    { email: 'd2@sanjeevani.com', name: 'Dr. Ananya Rao', phone: '9876543211', qual: 'MD, DM - Cardiology', spec: 'Cardiovascular Interventions', exp: 15, dept: 'Cardiology' },
    { email: 'dr.sandeep@sanjeevani.com', name: 'Dr. Sandeep Mehta', phone: '9876543215', qual: 'MD, DM - Cardiology', spec: 'Electro-physiology', exp: 11, dept: 'Cardiology' },
    
    { email: 'd3@sanjeevani.com', name: 'Dr. Rahul Sharma', phone: '9876543212', qual: 'MD, DM - Neurology', spec: 'Neurology & Sleep Medicine', exp: 8, dept: 'Neurology' },
    { email: 'dr.kirti@sanjeevani.com', name: 'Dr. Kirti Joshi', phone: '9876543216', qual: 'MD, DM - Neurology', spec: 'Pediatric Neurology', exp: 9, dept: 'Neurology' },
    
    { email: 'd4@sanjeevani.com', name: 'Dr. Priya Menon', phone: '9876543213', qual: 'MS - Orthopedics', spec: 'Joint Replacement & Trauma', exp: 10, dept: 'Orthopedics' },
    { email: 'dr.alok@sanjeevani.com', name: 'Dr. Alok Pandey', phone: '9876543217', qual: 'MS, MCh - Orthopedics', spec: 'Spine Surgery', exp: 13, dept: 'Orthopedics' },
    
    { email: 'dr.rohan@sanjeevani.com', name: 'Dr. Rohan Das', phone: '9876543218', qual: 'MD - Dermatology', spec: 'Clinical & Cosmetic Dermatology', exp: 6, dept: 'Dermatology' },
    { email: 'dr.shalini@sanjeevani.com', name: 'Dr. Shalini Sen', phone: '9876543219', qual: 'MD - Dermatology', spec: 'Laser & Trichology', exp: 8, dept: 'Dermatology' },
    
    { email: 'dr.vikas@sanjeevani.com', name: 'Dr. Vikas Gupta', phone: '9876543220', qual: 'MD - Pediatrics', spec: 'Neonatology', exp: 14, dept: 'Pediatrics' },
    { email: 'dr.neha@sanjeevani.com', name: 'Dr. Neha Sharma', phone: '9876543221', qual: 'MD - Pediatrics', spec: 'Child Nutrition & Development', exp: 7, dept: 'Pediatrics' },
    
    { email: 'dr.pooja@sanjeevani.com', name: 'Dr. Pooja Hegde', phone: '9876543222', qual: 'MS - Gynecology', spec: 'Laparoscopic Surgery', exp: 12, dept: 'Gynecology' },
    { email: 'dr.aarti@sanjeevani.com', name: 'Dr. Aarti Rao', phone: '9876543223', qual: 'MS - Gynecology', spec: 'High-risk Obstetrics', exp: 9, dept: 'Gynecology' },
    
    { email: 'dr.manish@sanjeevani.com', name: 'Dr. Manish Malhotra', phone: '9876543224', qual: 'MS - ENT', spec: 'Otology & Skull Base', exp: 15, dept: 'ENT' },
    { email: 'dr.sunil@sanjeevani.com', name: 'Dr. Sunil Dutt', phone: '9876543225', qual: 'MS - ENT', spec: 'Rhinoplasty & Sinusitis', exp: 10, dept: 'ENT' },
    
    { email: 'dr.ritu@sanjeevani.com', name: 'Dr. Ritu Kumar', phone: '9876543226', qual: 'MS - Ophthalmology', spec: 'Cataract & Refractive', exp: 11, dept: 'Ophthalmology' },
    { email: 'dr.vivek@sanjeevani.com', name: 'Dr. Vivek Bindra', phone: '9876543227', qual: 'MS - Ophthalmology', spec: 'Retinal Diseases', exp: 13, dept: 'Ophthalmology' },
    
    { email: 'dr.harish@sanjeevani.com', name: 'Dr. Harish Shetty', phone: '9876543228', qual: 'MD - Psychiatry', spec: 'Addiction Psychiatry', exp: 16, dept: 'Psychiatry' },
    { email: 'dr.tanvi@sanjeevani.com', name: 'Dr. Tanvi Shah', phone: '9876543229', qual: 'MD - Psychiatry', spec: 'Child & Adolescent', exp: 8, dept: 'Psychiatry' },
    
    { email: 'dr.zarir@sanjeevani.com', name: 'Dr. Zarir Udwadia', phone: '9876543230', qual: 'MD - Pulmonology', spec: 'Tuberculosis & Asthma', exp: 20, dept: 'Pulmonology' },
    { email: 'dr.sheetla@sanjeevani.com', name: 'Dr. Sheetla Prasad', phone: '9876543231', qual: 'MD - Pulmonology', spec: 'Interventional Pulmonology', exp: 9, dept: 'Pulmonology' },
    
    { email: 'dr.nageshwar@sanjeevani.com', name: 'Dr. D. Nageshwar Reddi', phone: '9876543232', qual: 'MD, DM - Gastroenterology', spec: 'Therapeutic Endoscopy', exp: 22, dept: 'Gastroenterology' },
    { email: 'dr.amit@sanjeevani.com', name: 'Dr. Amit Pal', phone: '9876543233', qual: 'MD, DM - Gastroenterology', spec: 'Hepatology', exp: 10, dept: 'Gastroenterology' },
    
    { email: 'dr.rupin@sanjeevani.com', name: 'Dr. Rupin Shah', phone: '9876543234', qual: 'MS, MCh - Urology', spec: 'Andrology & Male Infertility', exp: 18, dept: 'Urology' },
    { email: 'dr.tushar@sanjeevani.com', name: 'Dr. Tushar Patel', phone: '9876543235', qual: 'MS, MCh - Urology', spec: 'Renal Transplant', exp: 12, dept: 'Urology' },
    
    { email: 'dr.sandesh@sanjeevani.com', name: 'Dr. Sandesh Mayekar', phone: '9876543236', qual: 'MDS - Dentistry', spec: 'Cosmetic Dentistry', exp: 20, dept: 'Dentistry' },
    { email: 'dr.kavita@sanjeevani.com', name: 'Dr. Kavita Dass', phone: '9876543237', qual: 'MDS - Dentistry', spec: 'Oral Maxillofacial Surgery', exp: 11, dept: 'Dentistry' }
  ];

  for (const doc of doctors) {
    const docUserCheck = await db.query('SELECT * FROM users WHERE email = $1', [doc.email]);
    let userId;
    if (docUserCheck.rows.length === 0) {
      const user = await db.query(
        'INSERT INTO users (email, password_hash, role, status) VALUES ($1, $2, $3, $4) RETURNING id',
        [doc.email, defaultPasswordHash, 'DOCTOR', 'APPROVED']
      );
      userId = user.rows[0].id;
      const deptId = deptIds[doc.dept];
      await db.query(
        'INSERT INTO doctors (user_id, full_name, phone, qualification, specialization, experience, department_id) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [userId, doc.name, doc.phone, doc.qual, doc.spec, doc.exp, deptId]
      );
      console.log(`Seeded Doctor: ${doc.name} (${doc.email})`);
    }
  }

  // 4. Seed Patients
  const patients = [
    { email: 'p1@sanjeevani.com', patId: 'SAN-PAT-000001', name: 'Rohan Gupta', dob: '1990-05-15', gender: 'Male', phone: '8888888881', addr: '123 Park Avenue, Delhi', emg: '9999999991', bg: 'A+' },
    { email: 'p2@sanjeevani.com', patId: 'SAN-PAT-000002', name: 'Sneha Patel', dob: '1995-10-22', gender: 'Female', phone: '8888888882', addr: '456 MG Road, Mumbai', emg: '9999999992', bg: 'O+' },
    { email: 'p3@sanjeevani.com', patId: 'SAN-PAT-000003', name: 'Amit Verma', dob: '1982-08-08', gender: 'Male', phone: '8888888883', addr: '789 Link Road, Bangalore', emg: '9999999993', bg: 'B+' },
    { email: 'p5@sanjeevani.com', patId: 'SAN-PAT-000005', name: 'Priya Sharma', dob: '1993-04-12', gender: 'Female', phone: '8888888885', addr: '101 Lotus St, Hyderabad', emg: '9999999995', bg: 'AB+' },
    { email: 'p6@sanjeevani.com', patId: 'SAN-PAT-000006', name: 'Vikram Aditya', dob: '1988-12-30', gender: 'Male', phone: '8888888886', addr: '202 Emerald Ave, Chennai', emg: '9999999996', bg: 'O-' }
  ];

  for (const pat of patients) {
    const patUserCheck = await db.query('SELECT * FROM users WHERE email = $1', [pat.email]);
    let userId;
    if (patUserCheck.rows.length === 0) {
      const user = await db.query(
        'INSERT INTO users (email, password_hash, role, status) VALUES ($1, $2, $3, $4) RETURNING id',
        [pat.email, defaultPasswordHash, 'PATIENT', 'APPROVED']
      );
      userId = user.rows[0].id;
      await db.query(
        'INSERT INTO patients (user_id, patient_id, full_name, dob, gender, phone, address, emergency_contact, blood_group) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
        [userId, pat.patId, pat.name, pat.dob, pat.gender, pat.phone, pat.addr, pat.emg, pat.bg]
      );
      console.log(`Seeded Patient: ${pat.name} (${pat.email})`);
    }
  }
};

const initDatabase = async () => {
  try {
    console.log('Initializing database schema on Supabase...');
    await db.query(createTablesSql);
    await db.query('ALTER TABLE appointments ADD COLUMN IF NOT EXISTS suffering_days VARCHAR(255);');
    console.log('Database tables verified/created successfully.');
    
    await seedData();
    console.log('Database seeding verified/completed successfully.');
    console.log('\n======================================================');
    console.log('DEVELOPMENT CREDENTIALS FOR TESTING (Password: password123):');
    console.log('- Hospital Admin: admin@sanjeevani.com');
    console.log('- Doctors: d1@sanjeevani.com, d2@sanjeevani.com, d3@sanjeevani.com, d4@sanjeevani.com');
    console.log('- Patients: p1@sanjeevani.com, p2@sanjeevani.com, p3@sanjeevani.com');
    console.log('======================================================\n');
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  }
};

module.exports = {
  initDatabase
};
