const db = require('../config/db');
const { createAuditLog, createNotification } = require('../utils/helpers');

// Search for a patient to connect
const searchPatient = async (req, res) => {
  const { query } = req.query;

  if (!query || !query.trim()) {
    return res.json([]);
  }

  try {
    const q = query.trim();
    // Exclude the logged-in user themselves, search fuzzy matches across name, email, phone, or patient ID
    // Also include existing connection status with current patient
    const searchRes = await db.query(
      `SELECT p.id, p.patient_id, p.full_name, p.gender, u.email, p.phone,
              fc.status as connection_status, fc.requester_id as conn_requester_id
       FROM patients p
       JOIN users u ON p.user_id = u.id
       LEFT JOIN patients current_p ON current_p.user_id = $2
       LEFT JOIN family_connections fc ON (
         (fc.requester_id = current_p.id AND fc.target_id = p.id) OR
         (fc.target_id = current_p.id AND fc.requester_id = p.id)
       )
       WHERE (p.patient_id ILIKE $1 OR u.email ILIKE $1 OR p.phone ILIKE $1 OR p.full_name ILIKE $1)
         AND p.user_id != $2
       LIMIT 10`,
      [`%${q}%`, req.user.id]
    );

    res.json(searchRes.rows);
  } catch (error) {
    console.error('Error searching patient:', error);
    res.status(500).json({ message: 'Server error searching for patient' });
  }
};

// Send Family Connection Request
const sendConnectionRequest = async (req, res) => {
  const { targetPatientId } = req.body;

  try {
    const targetIdInt = parseInt(targetPatientId);
    if (isNaN(targetIdInt)) {
      return res.status(400).json({ message: 'Invalid target patient ID' });
    }

    // 1. Get requester patient details
    const reqPatientRes = await db.query('SELECT id, full_name, patient_id FROM patients WHERE user_id = $1', [req.user.id]);
    if (reqPatientRes.rows.length === 0) {
      return res.status(404).json({ message: 'Requester patient profile not found' });
    }
    const requester = reqPatientRes.rows[0];

    // 2. Validate target patient
    if (requester.id === targetIdInt) {
      return res.status(400).json({ message: 'You cannot connect with yourself' });
    }

    const targetPatientRes = await db.query('SELECT id, user_id, full_name FROM patients WHERE id = $1', [targetIdInt]);
    if (targetPatientRes.rows.length === 0) {
      return res.status(404).json({ message: 'Target patient profile not found' });
    }
    const target = targetPatientRes.rows[0];

    // 3. Check if connection already exists
    const connCheck = await db.query(
      `SELECT * FROM family_connections 
       WHERE (requester_id = $1 AND target_id = $2) 
          OR (requester_id = $2 AND target_id = $1)`,
      [requester.id, target.id]
    );

    if (connCheck.rows.length > 0) {
      const existing = connCheck.rows[0];
      if (existing.status === 'PENDING') {
        return res.status(400).json({ message: 'A connection request between these accounts is already pending.' });
      } else if (existing.status === 'ACCEPTED') {
        return res.status(400).json({ message: 'You are already connected with this family member.' });
      } else if (existing.status === 'REJECTED') {
        // Re-send request if previously rejected
        await db.query(
          `UPDATE family_connections SET requester_id = $1, target_id = $2, status = 'PENDING', updated_at = NOW() WHERE id = $3`,
          [requester.id, target.id, existing.id]
        );

        await createNotification(
          target.user_id,
          `Family Connection Request received from ${requester.full_name} (${requester.patient_id}).`,
          'FAMILY_REQUEST',
          existing.id
        );

        return res.status(200).json({ message: 'Family connection request re-sent successfully!' });
      }
    }

    // 4. Create request
    const newConn = await db.query(
      'INSERT INTO family_connections (requester_id, target_id, status) VALUES ($1, $2, $3) RETURNING id',
      [requester.id, target.id, 'PENDING']
    );

    // Notify target user
    await createNotification(
      target.user_id,
      `Family Connection Request received from ${requester.full_name} (${requester.patient_id}).`,
      'FAMILY_REQUEST',
      newConn.rows[0].id
    );

    // Audit log
    await createAuditLog(
      req.user.id,
      'PATIENT',
      'SEND_FAMILY_REQUEST',
      'family_connections',
      newConn.rows[0].id,
      `Sent family request to patient ID ${targetIdInt}`
    );

    res.status(201).json({ message: 'Family connection request sent successfully!' });

  } catch (error) {
    console.error('Error sending family request:', error);
    res.status(500).json({ message: 'Server error sending request' });
  }
};

// Get Family Connections and Requests
const getConnections = async (req, res) => {
  try {
    const patientRes = await db.query('SELECT id FROM patients WHERE user_id = $1', [req.user.id]);
    if (patientRes.rows.length === 0) {
      return res.status(404).json({ message: 'Patient profile not found' });
    }
    const patientId = patientRes.rows[0].id;

    // Incoming requests (where this patient is the target)
    const incomingRes = await db.query(
      `SELECT fc.id, fc.status, fc.created_at, 
              p.id as requester_patient_id, p.patient_id, p.full_name, p.gender, u.email
       FROM family_connections fc
       JOIN patients p ON fc.requester_id = p.id
       JOIN users u ON p.user_id = u.id
       WHERE fc.target_id = $1 AND fc.status = 'PENDING'`,
      [patientId]
    );

    // Outgoing requests (where this patient is the requester)
    const outgoingRes = await db.query(
      `SELECT fc.id, fc.status, fc.created_at, 
              p.id as target_patient_id, p.patient_id, p.full_name, p.gender, u.email
       FROM family_connections fc
       JOIN patients p ON fc.target_id = p.id
       JOIN users u ON p.user_id = u.id
       WHERE fc.requester_id = $1 AND fc.status = 'PENDING'`,
      [patientId]
    );

    // Active accepted connections
    const activeRes = await db.query(
      `SELECT fc.id, fc.created_at,
              p.id as family_patient_id, p.patient_id, p.full_name, p.gender, p.phone, u.email,
              -- Check permissions where family member is the owner (sharer) and we are the recipient
              COALESCE(fp_incoming.share_prescriptions, false) as can_view_prescriptions,
              COALESCE(fp_incoming.share_history, false) as can_view_history,
              COALESCE(fp_incoming.share_sensitive, false) as can_view_sensitive,
              -- Check permissions where we are the owner (sharer) and family member is the recipient
              COALESCE(fp_outgoing.share_prescriptions, false) as share_prescriptions,
              COALESCE(fp_outgoing.share_history, false) as share_history,
              COALESCE(fp_outgoing.share_sensitive, false) as share_sensitive
       FROM family_connections fc
       JOIN patients p ON (fc.requester_id = p.id AND fc.target_id = $1) OR (fc.target_id = p.id AND fc.requester_id = $1)
       JOIN users u ON p.user_id = u.id
       -- Permissions shared BY family member TO us
       LEFT JOIN family_permissions fp_incoming ON fp_incoming.connection_id = fc.id AND fp_incoming.sharer_id = p.id
       -- Permissions shared BY us TO family member
       LEFT JOIN family_permissions fp_outgoing ON fp_outgoing.connection_id = fc.id AND fp_outgoing.sharer_id = $1
       WHERE fc.status = 'ACCEPTED' AND p.id != $1`,
      [patientId]
    );

    res.json({
      incomingRequests: incomingRes.rows,
      outgoingRequests: outgoingRes.rows,
      activeConnections: activeRes.rows
    });

  } catch (error) {
    console.error('Error fetching connections:', error);
    res.status(500).json({ message: 'Server error fetching family connections' });
  }
};

// Accept/Reject request
const respondToRequest = async (req, res) => {
  const { id } = req.params; // Connection ID
  const { action } = req.body; // 'ACCEPT' or 'REJECT'

  if (!['ACCEPT', 'REJECT'].includes(action)) {
    return res.status(400).json({ message: 'Invalid action. Must be ACCEPT or REJECT.' });
  }

  try {
    const patientRes = await db.query('SELECT id, full_name, user_id FROM patients WHERE user_id = $1', [req.user.id]);
    if (patientRes.rows.length === 0) {
      return res.status(404).json({ message: 'Patient profile not found' });
    }
    const targetPatient = patientRes.rows[0];

    // Check request exists and is pending for this user
    const connRes = await db.query(
      `SELECT fc.*, p.user_id as requester_user_id, p.full_name as requester_name
       FROM family_connections fc
       JOIN patients p ON fc.requester_id = p.id
       WHERE fc.id = $1 AND fc.target_id = $2 AND fc.status = 'PENDING'`,
      [id, targetPatient.id]
    );

    if (connRes.rows.length === 0) {
      return res.status(404).json({ message: 'Pending connection request not found' });
    }

    const connection = connRes.rows[0];

    if (action === 'REJECT') {
      await db.query('UPDATE family_connections SET status = $1, updated_at = NOW() WHERE id = $2', ['REJECTED', id]);
      
      // Notify requester
      await createNotification(
        connection.requester_user_id,
        `${targetPatient.full_name} declined your family connection request.`,
        'FAMILY_REJECTED',
        id
      );

      await createAuditLog(
        req.user.id,
        'PATIENT',
        'REJECT_FAMILY_REQUEST',
        'family_connections',
        id,
        `Declined family connection request from ${connection.requester_name}`
      );

      return res.json({ message: 'Connection request declined.' });
    }

    // If ACCEPT:
    await db.query('BEGIN');

    // 1. Update Connection
    await db.query("UPDATE family_connections SET status = 'ACCEPTED', updated_at = NOW() WHERE id = $1", [id]);

    // 2. Initialize sharing permissions (by default false, patient must opt-in)
    await db.query(
      'INSERT INTO family_permissions (connection_id, sharer_id, share_prescriptions, share_history, share_sensitive) VALUES ($1, $2, false, false, false)',
      [id, connection.requester_id]
    );
    await db.query(
      'INSERT INTO family_permissions (connection_id, sharer_id, share_prescriptions, share_history, share_sensitive) VALUES ($1, $2, false, false, false)',
      [id, targetPatient.id]
    );

    await db.query('COMMIT');

    // Notify requester
    await createNotification(
      connection.requester_user_id,
      `${targetPatient.full_name} accepted your family connection request.`,
      'FAMILY_ACCEPTED',
      id
    );

    await createAuditLog(
      req.user.id,
      'PATIENT',
      'ACCEPT_FAMILY_REQUEST',
      'family_connections',
      id,
      `Accepted family connection request from ${connection.requester_name}`
    );

    res.json({ message: 'Family connection request accepted!' });

  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Error responding to family request:', error);
    res.status(500).json({ message: 'Server error responding to request' });
  }
};

// Update record sharing permissions
const updatePermissions = async (req, res) => {
  const { id } = req.params; // Connection ID
  const { sharePrescriptions, shareHistory, shareSensitive } = req.body;

  try {
    const patientRes = await db.query('SELECT id FROM patients WHERE user_id = $1', [req.user.id]);
    if (patientRes.rows.length === 0) {
      return res.status(404).json({ message: 'Patient profile not found' });
    }
    const patientId = patientRes.rows[0].id;

    // Check that connection is accepted and contains this patient
    const connCheck = await db.query(
      `SELECT * FROM family_connections 
       WHERE id = $1 AND status = 'ACCEPTED' AND (requester_id = $2 OR target_id = $2)`,
      [id, patientId]
    );

    if (connCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Active family connection not found' });
    }

    const sPresc = Boolean(sharePrescriptions);
    const sHist = Boolean(shareHistory);
    const sSens = Boolean(shareSensitive);

    // Upsert permission row for this connection and user (sharer)
    await db.query(
      `INSERT INTO family_permissions (connection_id, sharer_id, share_prescriptions, share_history, share_sensitive, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (connection_id, sharer_id) 
       DO UPDATE SET share_prescriptions = $3, share_history = $4, share_sensitive = $5, updated_at = NOW()`,
      [id, patientId, sPresc, sHist, sSens]
    );

    await createAuditLog(
      req.user.id,
      'PATIENT',
      'UPDATE_FAMILY_PERMISSIONS',
      'family_permissions',
      id,
      `Updated sharing rights: Prescriptions=${sPresc}, History=${sHist}, Sensitive=${sSens}`
    );

    res.json({ message: 'Medical sharing permissions updated successfully!' });

  } catch (error) {
    console.error('Error updating family permissions:', error);
    res.status(500).json({ message: 'Server error updating permissions' });
  }
};

module.exports = {
  searchPatient,
  sendConnectionRequest,
  getConnections,
  respondToRequest,
  updatePermissions
};
