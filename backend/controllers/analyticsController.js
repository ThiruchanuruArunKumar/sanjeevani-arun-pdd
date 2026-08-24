const db = require('../config/db');

// Get administrative dashboard metrics
const getAdminAnalytics = async (req, res) => {
  try {
    // Run all queries in parallel for speed
    const [
      patientStatsRes,
      doctorStatsRes,
      appointmentStatsRes,
      todayRes,
      deptStatsRes,
      docStatsRes,
      bloodRes,
      genderRes,
      ageRes,
      monthlyRes,
      satRes,
      sosCountRes,
      prescriptionCountRes,
      pendingPrescRes,
      avgWaitRes
    ] = await Promise.all([
      // 1. Patients by status
      db.query(`SELECT u.status, COUNT(*) as count FROM users u WHERE u.role = 'PATIENT' GROUP BY u.status`),

      // 2. Doctors by status
      db.query(`SELECT u.status, COUNT(*) as count FROM users u WHERE u.role = 'DOCTOR' GROUP BY u.status`),

      // 3. Appointments by status
      db.query(`SELECT status, COUNT(*) as count FROM appointments GROUP BY status`),

      // 4. Today's appointments
      db.query(`SELECT COUNT(*) as count FROM appointments WHERE scheduled_date = CURRENT_DATE`),

      // 5. Per-department stats
      db.query(`
        SELECT
          dept.id,
          dept.name,
          COUNT(DISTINCT a.id)                                                           AS total_cases,
          COUNT(DISTINCT a.id) FILTER (WHERE a.status = 'COMPLETED')                    AS completed_cases,
          COUNT(DISTINCT a.id) FILTER (WHERE a.status = 'CANCELLED')                    AS cancelled_cases,
          COUNT(DISTINCT a.id) FILTER (WHERE a.status = 'SOS_DISPATCHED')               AS sos_cases,
          COUNT(DISTINCT a.id) FILTER (WHERE a.scheduled_date = CURRENT_DATE)            AS today_cases,
          COUNT(DISTINCT d.id)                                                           AS active_doctors,
          COALESCE(ROUND(AVG(f.department_rating), 1), 0.0)                             AS avg_rating,
          COUNT(DISTINCT f.id)                                                           AS review_count
        FROM departments dept
        LEFT JOIN appointments a ON a.department_id = dept.id
        LEFT JOIN doctors d ON d.department_id = dept.id
        LEFT JOIN feedback f ON f.department_id = dept.id
        GROUP BY dept.id, dept.name
        ORDER BY total_cases DESC
      `),

      // 6. Per-doctor: ALL doctors with full case stats
      db.query(`
        SELECT
          d.id,
          d.full_name,
          dept.name                                                                      AS department_name,
          COUNT(DISTINCT a.id)                                                           AS total_cases,
          COUNT(DISTINCT a.id) FILTER (WHERE a.status = 'COMPLETED')                    AS completed_cases,
          COUNT(DISTINCT a.id) FILTER (WHERE a.status = 'CANCELLED')                    AS cancelled_cases,
          COUNT(DISTINCT a.id) FILTER (WHERE a.status = 'SOS_DISPATCHED')               AS sos_cases,
          COUNT(DISTINCT a.id) FILTER (WHERE a.scheduled_date = CURRENT_DATE)            AS today_cases,
          COALESCE(ROUND(AVG(f.doctor_rating), 1), 0.0)                                AS avg_rating,
          COUNT(DISTINCT f.id)                                                           AS review_count,
          COUNT(DISTINCT pr.id)                                                          AS prescriptions_issued
        FROM doctors d
        JOIN departments dept ON d.department_id = dept.id
        LEFT JOIN appointments a ON a.doctor_id = d.id
        LEFT JOIN feedback f ON f.doctor_id = d.id
        LEFT JOIN prescriptions pr ON pr.doctor_id = d.id
        GROUP BY d.id, d.full_name, dept.name
        ORDER BY total_cases DESC, avg_rating DESC
      `),

      // 7. Demographics: Blood Groups
      db.query(`SELECT blood_group, COUNT(*) as count FROM patients WHERE blood_group IS NOT NULL AND blood_group != '' GROUP BY blood_group`),

      // 8. Demographics: Gender
      db.query(`SELECT gender, COUNT(*) as count FROM patients GROUP BY gender`),

      // 9. Demographics: Age
      db.query(`
        SELECT
          CASE
            WHEN EXTRACT(YEAR FROM AGE(dob)) < 18 THEN 'Under 18'
            WHEN EXTRACT(YEAR FROM AGE(dob)) BETWEEN 18 AND 35 THEN '18-35'
            WHEN EXTRACT(YEAR FROM AGE(dob)) BETWEEN 36 AND 50 THEN '36-50'
            WHEN EXTRACT(YEAR FROM AGE(dob)) BETWEEN 51 AND 65 THEN '51-65'
            ELSE '65+'
          END as age_group,
          COUNT(*) as count
        FROM patients
        GROUP BY age_group
      `),

      // 10. Monthly appointments trend (last 6 months)
      db.query(`
        SELECT TO_CHAR(created_at, 'Mon YYYY') as month, COUNT(*) as count
        FROM appointments
        WHERE created_at > CURRENT_DATE - INTERVAL '6 months'
        GROUP BY TO_CHAR(created_at, 'Mon YYYY'), DATE_TRUNC('month', created_at)
        ORDER BY DATE_TRUNC('month', created_at) ASC
      `),

      // 11. Overall satisfaction
      db.query(`
        SELECT
          COALESCE(ROUND(AVG(doctor_rating), 1), 0.0) as avg_doc,
          COALESCE(ROUND(AVG(department_rating), 1), 0.0) as avg_dept
        FROM feedback
      `),

      // 12. Total SOS count
      db.query(`SELECT COUNT(*) as count FROM appointments WHERE status = 'SOS_DISPATCHED'`),

      // 13. Total prescriptions issued
      db.query(`SELECT COUNT(*) as count FROM prescriptions`),

      // 14. Pending admin-approval prescriptions
      db.query(`SELECT COUNT(*) as count FROM prescriptions WHERE status = 'PENDING_ADMIN_APPROVAL'`),

      // 15. Avg wait time in hours (submitted → scheduled)
      db.query(`
        SELECT ROUND(AVG(EXTRACT(EPOCH FROM (scheduled_date::timestamp - created_at)) / 3600), 1) as avg_wait_hours
        FROM appointments
        WHERE status = 'COMPLETED' AND scheduled_date IS NOT NULL
      `)
    ]);

    // Build patients summary
    const patients = { total: 0, pending: 0, approved: 0, rejected: 0, suspended: 0 };
    patientStatsRes.rows.forEach(r => {
      const cnt = parseInt(r.count);
      patients.total += cnt;
      if (r.status === 'PENDING') patients.pending = cnt;
      if (r.status === 'APPROVED') patients.approved = cnt;
      if (r.status === 'REJECTED') patients.rejected = cnt;
      if (r.status === 'SUSPENDED') patients.suspended = cnt;
    });

    // Build doctors summary
    const doctors = { total: 0, pending: 0, approved: 0, rejected: 0, suspended: 0 };
    doctorStatsRes.rows.forEach(r => {
      const cnt = parseInt(r.count);
      doctors.total += cnt;
      if (r.status === 'PENDING') doctors.pending = cnt;
      if (r.status === 'APPROVED') doctors.approved = cnt;
      if (r.status === 'REJECTED') doctors.rejected = cnt;
      if (r.status === 'SUSPENDED') doctors.suspended = cnt;
    });

    // Build appointments summary
    const appointments = { total: 0, pending: 0, today: 0, completed: 0, cancelled: 0 };
    appointmentStatsRes.rows.forEach(r => {
      const cnt = parseInt(r.count);
      appointments.total += cnt;
      if (['SUBMITTED_TO_ADMIN', 'UNDER_ADMIN_REVIEW'].includes(r.status)) appointments.pending += cnt;
      if (r.status === 'COMPLETED') appointments.completed = cnt;
      if (r.status === 'CANCELLED') appointments.cancelled = cnt;
    });
    appointments.today = parseInt(todayRes.rows[0].count);

    res.json({
      patients,
      doctors,
      appointments,
      departments: deptStatsRes.rows,
      allDoctors: docStatsRes.rows,
      demographics: {
        bloodGroups: bloodRes.rows,
        gender: genderRes.rows,
        ageGroups: ageRes.rows
      },
      trends: {
        appointments: monthlyRes.rows
      },
      satisfaction: satRes.rows[0],
      sos: { total: parseInt(sosCountRes.rows[0].count) },
      prescriptions: {
        total: parseInt(prescriptionCountRes.rows[0].count),
        pendingApproval: parseInt(pendingPrescRes.rows[0].count)
      },
      avgWaitHours: parseFloat(avgWaitRes.rows[0]?.avg_wait_hours || 0)
    });

  } catch (error) {
    console.error('Error compiling analytics:', error);
    res.status(500).json({ message: 'Server error compiling healthcare analytics.' });
  }
};

module.exports = {
  getAdminAnalytics
};

