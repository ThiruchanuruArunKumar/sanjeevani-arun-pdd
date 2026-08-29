import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { 
  Calendar, FileText, Star, Clock, AlertCircle, CheckCircle, XCircle, 
  Plus, Trash2, User, ChevronRight, Activity, MessageSquare, Settings, RefreshCw 
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const DoctorDashboard = () => {
  const { user, checkAuth } = useAuth();
  const { theme: appTheme, toggleTheme } = useTheme();
  
  // Tab states: 'schedule', 'pending', 'patients', 'reviews'
  const [activeTab, setActiveTab] = useState('schedule');
  
  // API Data
  const [appointments, setAppointments] = useState([]);
  const [reviews, setReviews] = useState([]);
  
  // Selections
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [showConsultModal, setShowConsultModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [assignmentToSchedule, setAssignmentToSchedule] = useState(null);

  // Patient history panel
  const [selectedPatientForHistory, setSelectedPatientForHistory] = useState(null);
  const [patientHistoryRecords, setPatientHistoryRecords] = useState([]);
  const [patientHistoryLoading, setPatientHistoryLoading] = useState(false);
  const [expandedRecord, setExpandedRecord] = useState(null);

  // Forms
  const [scheduleForm, setScheduleForm] = useState({
    scheduledDate: '', scheduledTime: '', meetingInstructions: '', comment: ''
  });

  const [consultForm, setConsultForm] = useState({
    diagnosis: '',
    symptoms: '',
    clinicalNotes: '',
    tests: '',
    followUpInstructions: '',
    followUpDate: ''
  });

  const [prescItems, setPrescItems] = useState([]);
  const [newMed, setNewMed] = useState({
    medicineName: '', dosage: '1 Tablet (500mg)', frequency: '1-0-1 (Twice Daily - Morning & Night)', duration: '5 Days', beforeFood: false, instructions: ''
  });

  // Global indicators
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Profile update form state
  const [profileForm, setProfileForm] = useState({
    fullName: '', phone: '', qualification: '', specialization: '', experience: ''
  });

  useEffect(() => {
    if (user && user.profile) {
      setProfileForm({
        fullName: user.profile.full_name || '',
        phone: user.profile.phone || '',
        qualification: user.profile.qualification || '',
        specialization: user.profile.specialization || '',
        experience: user.profile.experience || '0'
      });
    }
  }, [user]);

  const handleProfileUpdateSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.put('/auth/profile', profileForm);
      setSuccessMsg(res.data.message);
      await checkAuth();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || 'Failed to update profile.');
    } finally {
      setActionLoading(false);
    }
  };

  const fetchData = async () => {
    if (appointments.length === 0) setLoading(true);
    try {
      const [apptRes, reviewRes] = await Promise.all([
        api.get('/appointments'),
        api.get('/feedback')
      ]);
      setAppointments(apptRes.data);
      setReviews(reviewRes.data);
    } catch (error) {
      console.error('Error fetching doctor data:', error);
      setErrorMsg('Failed to sync details with clinical database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Handle Accept Assignment (opens modal to set date/time)
  // Pre-populate with patient's preferred date/time so doctor can accept or override
  const handleAcceptClick = (appt) => {
    setAssignmentToSchedule(appt);
    // Pre-fill with patient's preferred date & time
    const prefDate = appt.preferred_date
      ? new Date(appt.preferred_date).toISOString().split('T')[0]
      : '';
    const prefTime = appt.preferred_time || '';
    setScheduleForm({
      scheduledDate: prefDate,
      scheduledTime: prefTime,
      meetingInstructions: '',
      comment: `Scheduling as per patient's preferred slot: ${prefDate} at ${prefTime}`
    });
    setShowScheduleModal(true);
  };

  // Submit Doctor response to accept and schedule
  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.post(`/appointments/${assignmentToSchedule.id}/respond`, {
        action: 'ACCEPT',
        ...scheduleForm
      });
      setSuccessMsg('Appointment successfully scheduled and patient notified.');
      setShowScheduleModal(false);
      setScheduleForm({ scheduledDate: '', scheduledTime: '', meetingInstructions: '', comment: '' });
      setAssignmentToSchedule(null);
      fetchData();
    } catch (error) {
      setErrorMsg('Failed to schedule appointment.');
    } finally {
      setActionLoading(false);
    }
  };

  // Submit Doctor response to reject assignment
  const handleRejectAssignment = async (apptId) => {
    const comment = window.prompt('Please enter the reason for rejecting this assignment:');
    if (comment === null) return; // cancelled prompt
    
    setActionLoading(true);
    try {
      await api.post(`/appointments/${apptId}/respond`, {
        action: 'REJECT',
        comment: comment || 'Doctor unavailable/out of specialty range.'
      });
      setSuccessMsg('Assignment rejected. Re-routed back to Hospital Administrator.');
      fetchData();
    } catch (error) {
      setErrorMsg('Failed to reject assignment.');
    } finally {
      setActionLoading(false);
    }
  };

  // Add prescription item to local list
  const addPrescItem = () => {
    if (!newMed.medicineName || !newMed.dosage) {
      alert('Medicine name and dosage are required.');
      return;
    }
    setPrescItems([...prescItems, newMed]);
    setNewMed({
      medicineName: '', dosage: '1 Tablet (500mg)', frequency: '1-0-1 (Twice Daily - Morning & Night)', duration: '5 Days', beforeFood: false, instructions: ''
    });
  };

  // Remove prescription item
  const removePrescItem = (idx) => {
    setPrescItems(prescItems.filter((_, i) => i !== idx));
  };

  // Fetch patient history for the doctor's history panel
  const fetchPatientHistory = async (appt) => {
    setSelectedPatientForHistory(appt);
    setPatientHistoryRecords([]);
    setExpandedRecord(null);
    setPatientHistoryLoading(true);
    try {
      // patientId here is the internal patients table id
      const res = await api.get(`/records/medical-records?patientId=${appt.patient_id}`);
      setPatientHistoryRecords(res.data);
    } catch (error) {
      console.error('Error fetching patient history:', error);
    } finally {
      setPatientHistoryLoading(false);
    }
  };

  // Toggle expanded record details
  const toggleExpandRecord = async (record) => {
    if (expandedRecord?.id === record.id) {
      setExpandedRecord(null);
      return;
    }
    try {
      const res = await api.get(`/records/medical-records/${record.id}`);
      setExpandedRecord(res.data);
    } catch (error) {
      console.error('Error fetching record details:', error);
    }
  };

  // Submit Consultation & Prescription EHR
  const handleConsultSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const body = {
        appointmentId: selectedAppt.id,
        ...consultForm,
        prescriptionItems: prescItems
      };

      await api.post('/records/consultations', body);
      setSuccessMsg('Consultation successfully recorded! Prescription sent for administrator review.');
      setShowConsultModal(false);
      // Reset form
      setConsultForm({ diagnosis: '', symptoms: '', clinicalNotes: '', tests: '', followUpInstructions: '', followUpDate: '' });
      setPrescItems([]);
      setSelectedAppt(null);
      fetchData();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || 'Failed to submit consultation EHR.');
    } finally {
      setActionLoading(false);
    }
  };

  // Filter lists based on tab
  const scheduledAppts = appointments.filter(a => a.status === 'APPOINTMENT_SCHEDULED' || a.status === 'PRESCRIPTION_PENDING');
  const pendingAssignments = appointments.filter(a => a.status === 'DOCTOR_ASSIGNED');
  const pastConsultations = appointments.filter(a => a.status === 'COMPLETED');

  // Compute stats
  const totalCompleted = pastConsultations.length;
  const avgRating = reviews.length > 0 ? (reviews.reduce((acc, r) => acc + r.doctor_rating, 0) / reviews.length).toFixed(1) : 'N/A';

  const severityBadge = (level) => {
    if (level === 'CRITICAL') return 'bg-red-100 text-red-800';
    if (level === 'HIGH') return 'bg-orange-100 text-orange-800';
    if (level === 'MEDIUM') return 'bg-amber-100 text-amber-800';
    return 'bg-emerald-100 text-emerald-800';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-screen">
      
      {/* Alert Banners */}
      {successMsg && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-50 text-emerald-800 border border-emerald-100 flex items-center justify-between text-sm">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg('')} className="font-bold hover:underline">Dismiss</button>
        </div>
      )}
      {errorMsg && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 text-red-800 border border-red-100 flex items-center justify-between text-sm">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg('')} className="font-bold hover:underline">Dismiss</button>
        </div>
      )}

      {/* Doctor Header Profile */}
      <div className="bg-white rounded-3xl p-8 shadow-premium border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 text-left">
        <div className="flex items-center gap-5">
          <div className="h-16 w-16 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center font-extrabold text-2xl shadow-inner border border-teal-100">
            {user?.profile?.full_name?.charAt(0) || user?.email?.charAt(0)?.toUpperCase() || 'D'}
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-extrabold text-brand-navy">{user?.profile?.full_name || 'Dr. Medical Specialist'}</h1>
              <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-bold border border-teal-100">
                {user?.profile?.qualification || 'MD Specialist'}
              </span>
            </div>
            <p className="text-slate-400 text-xs mt-1">
              Specialization: <span className="font-semibold text-slate-600">{user?.profile?.specialization || 'Clinical Medicine'}</span> | Department: <span className="font-semibold text-slate-600">{user?.profile?.department_name || 'Awaiting Placement'}</span> | Experience: <span className="font-semibold text-slate-600">{user?.profile?.experience || '0'} Years</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={fetchData}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 font-bold text-sm transition-all"
            title="Refresh database records"
          >
            <RefreshCw size={16} className="text-slate-500" />
            Sync Schedule
          </button>
        </div>

        {/* Stats column */}
        <div className="flex items-center gap-8 border-t md:border-t-0 border-slate-100 pt-4 md:pt-0">
          <div className="text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Completed Cases</span>
            <span className="text-2xl font-extrabold text-brand-navy">{totalCompleted}</span>
          </div>
          <div className="text-center border-l border-slate-100 pl-8">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Satisfaction rating</span>
            <span className="text-2xl font-extrabold text-brand-navy flex items-center justify-center gap-1">
              <Star size={18} className="text-amber-400 fill-amber-400 inline-block mb-1" />
              {avgRating}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-col lg:flex-row gap-8">
        
        {/* Left tabs list */}
        <div className="lg:w-1/4 flex flex-row lg:flex-col overflow-x-auto lg:overflow-x-visible gap-2 bg-slate-100 p-2 rounded-2xl h-fit">
          <button
            onClick={() => setActiveTab('schedule')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold w-full justify-start transition-all whitespace-nowrap ${activeTab === 'schedule' ? 'bg-white text-teal-600 shadow-premium' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <Calendar size={18} />
            Consultation Schedule ({scheduledAppts.length})
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold w-full justify-start transition-all whitespace-nowrap ${activeTab === 'pending' ? 'bg-white text-teal-600 shadow-premium' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <Clock size={18} />
            Pending Assignments ({pendingAssignments.length})
          </button>
          <button
            onClick={() => setActiveTab('patients')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold w-full justify-start transition-all whitespace-nowrap ${activeTab === 'patients' ? 'bg-white text-teal-600 shadow-premium' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <User size={18} />
            Consulted Patients ({pastConsultations.length})
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold w-full justify-start transition-all whitespace-nowrap ${activeTab === 'reviews' ? 'bg-white text-teal-600 shadow-premium' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <MessageSquare size={18} />
            Reviews & Ratings ({reviews.length})
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold w-full justify-start transition-all whitespace-nowrap ${activeTab === 'settings' ? 'bg-white text-teal-600 shadow-premium' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <Settings size={18} />
            Portal Settings
          </button>
        </div>

        {/* Right Active Tab Content */}
        <div className="lg:w-3/4 flex-grow">
          {loading ? (
            <div className="flex items-center justify-center p-20 bg-white rounded-3xl shadow-premium border border-slate-100">
              <span className="h-10 w-10 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></span>
            </div>
          ) : (
            <>
              {/* Tab 1: Consultation Schedule */}
              {activeTab === 'schedule' && (
                <div className="bg-white p-8 rounded-3xl shadow-premium border border-slate-100 text-left">
                  <h3 className="font-extrabold text-lg text-brand-navy mb-6">Today's Consultation Schedule</h3>
                  
                  {scheduledAppts.length === 0 ? (
                    <div className="p-12 text-center text-xs text-slate-400 border border-dashed border-slate-100 rounded-2xl">
                      No active consultation appointments scheduled. Check for pending assignments to grow your schedule.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {scheduledAppts.map(appt => (
                        <div key={appt.id} className="py-5 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${severityBadge(appt.severity)}`}>
                                {appt.severity}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 border border-indigo-100 text-indigo-700">
                                {appt.scheduled_date ? `${new Date(appt.scheduled_date).toLocaleDateString()} at ${appt.scheduled_time}` : 'Date pending'}
                              </span>
                              {appt.status === 'PRESCRIPTION_PENDING' && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-yellow-50 text-yellow-700 border border-yellow-200 animate-pulse">
                                  Prescription Pending Admin Approval
                                </span>
                              )}
                            </div>
                            <h4 className="font-bold text-base text-brand-navy mt-2">{appt.patient_name}</h4>
                            <p className="text-xs text-slate-400 mt-0.5">
                              DOB: {new Date(appt.dob).toLocaleDateString()} | Gender: {appt.gender} | Symptoms: {appt.symptoms}
                            </p>
                          </div>
                          
                          {appt.status !== 'PRESCRIPTION_PENDING' && (
                            <button
                              onClick={() => { setSelectedAppt(appt); setShowConsultModal(true); }}
                              className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all hover:scale-105"
                            >
                              Start Consultation
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Pending Assignments */}
              {activeTab === 'pending' && (
                <div className="bg-white p-8 rounded-3xl shadow-premium border border-slate-100 text-left">
                  <h3 className="font-extrabold text-lg text-brand-navy mb-6">New Administrative Case Assignments</h3>
                  
                  {pendingAssignments.length === 0 ? (
                    <div className="p-12 text-center text-xs text-slate-400 border border-dashed border-slate-100 rounded-2xl">
                      No pending triage case referrals at this time.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {pendingAssignments.map(appt => (
                        <div key={appt.id} className="py-5 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${severityBadge(appt.severity)}`}>
                                {appt.severity}
                              </span>
                              <span className="text-[10px] font-bold text-slate-400">Ref: SAN-APP-{appt.id}</span>
                            </div>
                            <h4 className="font-bold text-base text-brand-navy mt-2">{appt.patient_name}</h4>
                            <p className="text-xs text-slate-500 mt-1">Diagnosis/Symptoms: {appt.symptoms}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">Preferred slot: {new Date(appt.preferred_date).toLocaleDateString()} ({appt.preferred_time})</p>
                          </div>

                          <div className="flex gap-2.5">
                            <button
                              onClick={() => handleAcceptClick(appt)}
                              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-sm"
                            >
                              Accept & Schedule
                            </button>
                            <button
                              onClick={() => handleRejectAssignment(appt.id)}
                              className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs rounded-xl"
                            >
                              Decline / Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Consulted Patients - with history panel */}
              {activeTab === 'patients' && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  {/* Left: Patient list */}
                  <div className="bg-white p-8 rounded-3xl shadow-premium border border-slate-100 text-left">
                    <h3 className="font-extrabold text-lg text-brand-navy mb-6">Patient Consultation History</h3>
                    
                    {pastConsultations.length === 0 ? (
                      <div className="p-12 text-center text-xs text-slate-400 border border-dashed border-slate-100 rounded-2xl">
                        No consulted patients archived.
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-[520px] overflow-y-auto pr-2">
                        {pastConsultations.map(appt => (
                          <div
                            key={appt.id}
                            onClick={() => fetchPatientHistory(appt)}
                            className={`p-4 rounded-2xl border transition-all cursor-pointer flex justify-between items-center gap-3 ${
                              selectedPatientForHistory?.id === appt.id
                                ? 'border-teal-500 bg-teal-50/20 shadow-sm'
                                : 'border-slate-100 hover:border-slate-200'
                            }`}
                          >
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${severityBadge(appt.severity)}`}>
                                  {appt.severity}
                                </span>
                                <span className="text-[10px] text-slate-400 font-semibold">ID: {appt.patient_id_str}</span>
                              </div>
                              <h4 className="font-bold text-sm text-brand-navy">{appt.patient_name}</h4>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                {appt.gender} · DOB: {new Date(appt.dob).toLocaleDateString()}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Consulted: {new Date(appt.scheduled_date || appt.created_at).toLocaleDateString()}
                              </p>
                            </div>
                            <ChevronRight size={16} className="text-slate-300 flex-shrink-0" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right: Patient history panel */}
                  <div className="bg-white p-8 rounded-3xl shadow-premium border border-slate-100 text-left">
                    {selectedPatientForHistory ? (
                      <div>
                        <div className="mb-6 pb-4 border-b border-slate-100">
                          <h3 className="font-extrabold text-base text-brand-navy">{selectedPatientForHistory.patient_name}</h3>
                          <p className="text-xs text-slate-400 mt-1">
                            Patient ID: <span className="font-semibold text-slate-600">{selectedPatientForHistory.patient_id_str}</span> &nbsp;·&nbsp;
                            DOB: <span className="font-semibold text-slate-600">{new Date(selectedPatientForHistory.dob).toLocaleDateString()}</span> &nbsp;·&nbsp;
                            Gender: <span className="font-semibold text-slate-600">{selectedPatientForHistory.gender}</span>
                          </p>
                        </div>

                        {patientHistoryLoading ? (
                          <div className="flex items-center justify-center py-10">
                            <span className="h-8 w-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
                          </div>
                        ) : patientHistoryRecords.length === 0 ? (
                          <div className="text-center text-xs text-slate-400 py-10 border border-dashed border-slate-100 rounded-2xl">
                            No medical records found for this patient yet.
                          </div>
                        ) : (
                          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                            {patientHistoryRecords.map(record => (
                              <div key={record.id} className="border border-slate-100 rounded-2xl overflow-hidden">
                                <div
                                  onClick={() => toggleExpandRecord(record)}
                                  className="p-4 flex justify-between items-start cursor-pointer hover:bg-slate-50 transition-colors"
                                >
                                  <div>
                                    <span className="font-bold text-sm text-brand-navy block">{record.diagnosis || 'Consultation Record'}</span>
                                    <span className="text-[11px] text-slate-400 mt-0.5 block">
                                      By Dr. {record.doctor_name} · {record.department_name}
                                    </span>
                                    <span className="text-[10px] text-slate-300 block mt-1">
                                      {new Date(record.created_at).toLocaleDateString()}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    {record.prescription_id && (
                                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                        record.prescription_status === 'APPROVED' ? 'bg-emerald-100 text-emerald-700'
                                        : record.prescription_status === 'REJECTED' ? 'bg-red-100 text-red-700'
                                        : 'bg-amber-100 text-amber-700'
                                      }`}>
                                        Rx: {record.prescription_status === 'APPROVED' ? 'Approved' 
                                          : record.prescription_status === 'REJECTED' ? 'Rejected' 
                                          : 'Pending'}
                                      </span>
                                    )}
                                    <ChevronRight
                                      size={14}
                                      className={`text-slate-300 transition-transform ${expandedRecord?.record?.id === record.id ? 'rotate-90' : ''}`}
                                    />
                                  </div>
                                </div>

                                {/* Expanded Details */}
                                {expandedRecord && expandedRecord.record?.id === record.id && (
                                  <div className="px-4 pb-4 bg-slate-50 border-t border-slate-100 text-xs space-y-3">
                                    {expandedRecord.record.symptoms && (
                                      <div className="pt-3">
                                        <span className="font-semibold text-slate-500 block mb-0.5">Symptoms:</span>
                                        <p className="text-slate-700">{expandedRecord.record.symptoms}</p>
                                      </div>
                                    )}
                                    {expandedRecord.record.clinical_notes && (
                                      <div>
                                        <span className="font-semibold text-slate-500 block mb-0.5">Clinical Notes:</span>
                                        <p className="text-slate-700">{expandedRecord.record.clinical_notes}</p>
                                      </div>
                                    )}
                                    {expandedRecord.record.tests && (
                                      <div>
                                        <span className="font-semibold text-slate-500 block mb-0.5">Tests Ordered:</span>
                                        <p className="text-slate-700">{expandedRecord.record.tests}</p>
                                      </div>
                                    )}
                                    {expandedRecord.record.follow_up_instructions && (
                                      <div>
                                        <span className="font-semibold text-slate-500 block mb-0.5">Follow-up:</span>
                                        <p className="text-slate-700">{expandedRecord.record.follow_up_instructions}</p>
                                        {expandedRecord.record.follow_up_date && (
                                          <p className="text-slate-400 mt-0.5">Return by: {new Date(expandedRecord.record.follow_up_date).toLocaleDateString()}</p>
                                        )}
                                      </div>
                                    )}
                                    {/* Prescription items */}
                                    {expandedRecord.prescriptionItems?.length > 0 && (
                                      <div>
                                        <span className="font-semibold text-slate-500 block mb-2">Prescription Medications:</span>
                                        <div className="space-y-2">
                                          {expandedRecord.prescriptionItems.map(item => (
                                            <div key={item.id} className="p-2.5 bg-white border border-slate-100 rounded-xl flex justify-between items-center">
                                              <div>
                                                <span className="font-bold text-slate-700">{item.medicine_name}</span>
                                                <p className="text-[10px] text-slate-400 mt-0.5">
                                                  {item.dosage} · {item.frequency} · {item.duration}
                                                </p>
                                              </div>
                                              <span className="text-[9px] font-semibold text-slate-400">
                                                {item.before_food ? 'Before Food' : 'After Food'}
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full py-16 text-center text-slate-400">
                        <Activity size={40} className="text-slate-200 mb-4" />
                        <p className="text-sm font-semibold">Select a patient</p>
                        <p className="text-xs mt-1">Click a patient from the list to view their full medical history and records.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 4: Reviews */}
              {activeTab === 'reviews' && (
                <div className="bg-white p-8 rounded-3xl shadow-premium border border-slate-100 text-left">
                  <h3 className="font-extrabold text-lg text-brand-navy mb-6">Patient Satisfaction Surveys</h3>
                  
                  {reviews.length === 0 ? (
                    <div className="p-12 text-center text-xs text-slate-400 border border-dashed border-slate-100 rounded-2xl">
                      No reviews logged yet.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {reviews.map(rev => (
                        <div key={rev.id} className="p-5 border border-slate-100 rounded-2xl text-xs">
                          <div className="flex justify-between items-center gap-2 mb-2">
                            <span className="font-bold text-slate-800 text-sm">Reviewed by {rev.patient_name}</span>
                            <div className="flex items-center text-amber-400 font-bold">
                              {[...Array(5)].map((_, i) => (
                                <Star 
                                  key={i} 
                                  size={14} 
                                  className={i < rev.doctor_rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'} 
                                />
                              ))}
                              <span className="text-slate-700 ml-1.5">{rev.doctor_rating}/5</span>
                            </div>
                          </div>
                          <p className="text-slate-600 leading-normal">{rev.comments || 'No comment text provided.'}</p>
                          <span className="text-[9px] text-brand-gray block mt-2">
                            Submitted on {new Date(rev.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-premium border border-slate-100 dark:border-slate-700 space-y-8 transition-colors duration-300">
                  <div>
                    <h3 className="text-lg font-extrabold text-brand-navy dark:text-white mb-1">Portal Settings</h3>
                    <p className="text-slate-400 text-xs">Configure your display preference and edit your professional details.</p>
                  </div>

                  {/* Dark Mode Card */}
                  <div className="p-6 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl flex items-center justify-between transition-colors duration-300">
                    <div>
                      <span className="font-bold text-sm text-brand-navy dark:text-white block">Theme Appearance</span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500">Toggle between light and dark backgrounds.</span>
                    </div>
                    <button
                      onClick={toggleTheme}
                      className="px-5 py-2.5 bg-brand-navy dark:bg-slate-700 text-white rounded-xl text-xs font-bold shadow-md hover:scale-105 transition-all"
                    >
                      Switch to {appTheme === 'light' ? 'Dark' : 'Light'} Mode
                    </button>
                  </div>

                  {/* Edit Profile Form */}
                  <form onSubmit={handleProfileUpdateSubmit} className="space-y-4">
                    <h4 className="font-extrabold text-sm text-brand-navy dark:text-white border-b border-slate-100 dark:border-slate-700 pb-2">Edit Professional Bio</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Full Name</label>
                        <input
                          type="text"
                          required
                          value={profileForm.fullName}
                          onChange={(e) => setProfileForm(p => ({ ...p, fullName: e.target.value }))}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Phone Number</label>
                        <input
                          type="tel"
                          required
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm(p => ({ ...p, phone: e.target.value }))}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none transition-colors"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Qualification</label>
                        <input
                          type="text"
                          required
                          value={profileForm.qualification}
                          onChange={(e) => setProfileForm(p => ({ ...p, qualification: e.target.value }))}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Specialization</label>
                        <input
                          type="text"
                          required
                          value={profileForm.specialization}
                          onChange={(e) => setProfileForm(p => ({ ...p, specialization: e.target.value }))}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Experience (Years)</label>
                        <input
                          type="number"
                          required
                          min="0"
                          value={profileForm.experience}
                          onChange={(e) => setProfileForm(p => ({ ...p, experience: e.target.value }))}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none transition-colors"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold text-xs shadow-md transition-all disabled:opacity-50 hover:scale-105"
                    >
                      {actionLoading ? 'Saving...' : 'Update Details'}
                    </button>
                  </form>
                </div>
              )}

            </>
          )}
        </div>

      </div>

      {/* Schedule Modal */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-slate-100 text-left">
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
              <h3 className="text-lg font-extrabold text-brand-navy">Accept & Schedule Consultation</h3>
              <button onClick={() => setShowScheduleModal(false)} className="text-slate-400 hover:text-slate-600 font-bold text-xs">Cancel</button>
            </div>

            {assignmentToSchedule && (
              <div className="p-4 bg-teal-50 border border-teal-100 rounded-2xl text-xs space-y-2 mb-5">
                <p className="font-bold text-teal-800 text-sm mb-2">Patient's Preferred Appointment Details</p>
                <p className="text-teal-700"><span className="font-bold">Patient Name:</span> {assignmentToSchedule.patient_name}</p>
                <p className="text-teal-700"><span className="font-bold">Reported Symptoms:</span> {assignmentToSchedule.symptoms}</p>
                <div className="flex gap-4 mt-1">
                  <p className="text-teal-700"><span className="font-bold">📅 Preferred Date:</span> {new Date(assignmentToSchedule.preferred_date).toLocaleDateString()}</p>
                  <p className="text-teal-700"><span className="font-bold">🕐 Preferred Time:</span> {assignmentToSchedule.preferred_time}</p>
                </div>
                <p className="text-teal-600 text-[10px] mt-1">⬇ The form below is pre-filled with the patient's preferences. You may adjust if needed.</p>
              </div>
            )}

            <form onSubmit={handleScheduleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Scheduled Date</label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={scheduleForm.scheduledDate}
                    onChange={(e) => setScheduleForm(s => ({ ...s, scheduledDate: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Scheduled Time</label>
                  <input
                    type="time"
                    required
                    value={scheduleForm.scheduledTime}
                    onChange={(e) => setScheduleForm(s => ({ ...s, scheduledTime: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Meeting / Triage Instructions</label>
                <textarea
                  value={scheduleForm.meetingInstructions}
                  onChange={(e) => setScheduleForm(s => ({ ...s, meetingInstructions: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm transition-all h-20 resize-none"
                  placeholder="e.g., Please report to OPD Cardiology Block B, Room 204."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Administrative Comment</label>
                <input
                  type="text"
                  value={scheduleForm.comment}
                  onChange={(e) => setScheduleForm(s => ({ ...s, comment: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm transition-all"
                  placeholder="Comment log for timeline tracker..."
                />
              </div>

              <button
                type="submit"
                disabled={actionLoading}
                className="w-full py-3.5 px-4 border border-transparent rounded-xl text-sm font-bold text-white bg-teal-600 hover:bg-teal-700 transition-all shadow-md mt-4"
              >
                {actionLoading ? 'Scheduling...' : 'Accept Assignment & Schedule'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Consultation EHR Modal */}
      {showConsultModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-8 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto text-left">
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
              <h3 className="text-lg font-extrabold text-brand-navy">Clinical Consultation Electronic Health Record</h3>
              <button onClick={() => setShowConsultModal(false)} className="text-slate-400 hover:text-slate-600 font-bold text-xs">Close EHR</button>
            </div>

            {selectedAppt && (
              <div className="p-4 bg-slate-50 border border-slate-200/60 rounded-2xl text-xs mb-6 grid grid-cols-1 md:grid-cols-3 gap-y-2">
                <div><span className="font-semibold text-slate-400 block">Patient Name:</span> <span className="font-bold text-slate-800">{selectedAppt.patient_name} ({selectedAppt.patient_id_str})</span></div>
                <div><span className="font-semibold text-slate-400 block">Gender / DOB:</span> <span className="font-bold text-slate-800">{selectedAppt.gender} / {new Date(selectedAppt.dob).toLocaleDateString()}</span></div>
                <div><span className="font-semibold text-slate-400 block">Initial Symptoms:</span> <span className="font-bold text-slate-800">{selectedAppt.symptoms}</span></div>
              </div>
            )}

            <form onSubmit={handleConsultSubmit} className="space-y-6">
              
              {/* EHR Diagnoses Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Confirmed Diagnosis</label>
                  <input
                    type="text"
                    required
                    value={consultForm.diagnosis}
                    onChange={(e) => setConsultForm(c => ({ ...c, diagnosis: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm transition-all"
                    placeholder="e.g., Acute Bronchitis"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Observed Symptoms</label>
                  <input
                    type="text"
                    required
                    value={consultForm.symptoms}
                    onChange={(e) => setConsultForm(c => ({ ...c, symptoms: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm transition-all"
                    placeholder="e.g., Persistent dry cough, congestion"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Clinical Examination Notes</label>
                  <textarea
                    value={consultForm.clinicalNotes}
                    onChange={(e) => setConsultForm(c => ({ ...c, clinicalNotes: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm transition-all h-24 resize-none"
                    placeholder="Describe vitals, lungs status, etc."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Recommended Lab Tests / Radiography</label>
                  <textarea
                    value={consultForm.tests}
                    onChange={(e) => setConsultForm(c => ({ ...c, tests: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm transition-all h-24 resize-none"
                    placeholder="e.g., Chest X-Ray PA view, CBC test"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-b border-slate-100 pb-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Follow-up Instructions</label>
                  <input
                    type="text"
                    value={consultForm.followUpInstructions}
                    onChange={(e) => setConsultForm(c => ({ ...c, followUpInstructions: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm transition-all"
                    placeholder="e.g., Return if breathing difficulty persists"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Follow-up Return Date (Optional)</label>
                  <input
                    type="date"
                    value={consultForm.followUpDate}
                    onChange={(e) => setConsultForm(c => ({ ...c, followUpDate: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm transition-all"
                  />
                </div>
              </div>

              {/* Prescription builder */}
              <div>
                <h4 className="font-extrabold text-sm text-brand-navy mb-4 flex items-center gap-2">
                  <FileText size={18} className="text-teal-600" />
                  Prescribe Medications
                </h4>
                
                {/* Medicines List table */}
                {prescItems.length > 0 && (
                  <div className="mb-4 overflow-x-auto border border-slate-100 rounded-2xl">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                        <tr>
                          <th className="p-3 text-left">Medicine Name</th>
                          <th className="p-3 text-left">Dosage</th>
                          <th className="p-3 text-left">Frequency</th>
                          <th className="p-3 text-left">Duration</th>
                          <th className="p-3 text-left">Food Timing</th>
                          <th className="p-3 text-left">Instructions</th>
                          <th className="p-3 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {prescItems.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="p-3 font-bold text-slate-700">{item.medicineName}</td>
                            <td className="p-3 text-slate-600">{item.dosage}</td>
                            <td className="p-3 text-slate-600">{item.frequency}</td>
                            <td className="p-3 text-slate-600">{item.duration}</td>
                            <td className="p-3 text-slate-500">{item.beforeFood ? 'Before Food' : 'After Food'}</td>
                            <td className="p-3 text-slate-400 truncate max-w-[120px]">{item.instructions || 'N/A'}</td>
                            <td className="p-3 text-center">
                              <button type="button" onClick={() => removePrescItem(idx)} className="text-red-500 hover:text-red-700"><Trash2 size={14} /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Add new medicine row inputs */}
                <div className="grid grid-cols-2 md:grid-cols-6 gap-3 items-end bg-slate-50 p-4 rounded-2xl border border-slate-200/50">
                  <div className="col-span-2 md:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">Medicine / Tablet Name</label>
                    <input
                      type="text"
                      value={newMed.medicineName}
                      onChange={(e) => setNewMed(m => ({ ...m, medicineName: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white"
                      placeholder="e.g., Paracetamol"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">Quantity / Dosage</label>
                    <input
                      type="text"
                      value={newMed.dosage}
                      onChange={(e) => setNewMed(m => ({ ...m, dosage: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white"
                      placeholder="e.g., 1 Tablet (500mg)"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">Tablet Frequency</label>
                    <select
                      value={newMed.frequency}
                      onChange={(e) => setNewMed(m => ({ ...m, frequency: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white font-medium"
                    >
                      <option value="1-0-1 (Twice Daily - Morning & Night)">1-0-1 (Morning & Night - Twice Daily)</option>
                      <option value="1-1-1 (Thrice Daily - Morning, Noon & Night)">1-1-1 (Morning, Afternoon & Night - Thrice Daily)</option>
                      <option value="1-0-0 (Once Daily - Morning Only)">1-0-0 (Morning Only - Once Daily)</option>
                      <option value="0-0-1 (Once Daily - Night Only)">0-0-1 (Night Only - Once Daily)</option>
                      <option value="0-1-0 (Once Daily - Afternoon Only)">0-1-0 (Afternoon Only - Once Daily)</option>
                      <option value="1-0-1-1 (Four Times Daily)">1-0-1-1 (Four Times Daily)</option>
                      <option value="SOS (As Needed for Symptoms)">SOS (As Needed for Symptoms)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">Number of Days (Duration)</label>
                    <select
                      value={newMed.duration}
                      onChange={(e) => setNewMed(m => ({ ...m, duration: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white font-medium"
                    >
                      <option value="1 Day">1 Day</option>
                      <option value="3 Days">3 Days</option>
                      <option value="5 Days">5 Days</option>
                      <option value="7 Days (1 Week)">7 Days (1 Week)</option>
                      <option value="10 Days">10 Days</option>
                      <option value="14 Days (2 Weeks)">14 Days (2 Weeks)</option>
                      <option value="30 Days (1 Month)">30 Days (1 Month)</option>
                      <option value="60 Days (2 Months)">60 Days (2 Months)</option>
                      <option value="90 Days (3 Months)">90 Days (3 Months)</option>
                    </select>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={addPrescItem}
                      className="w-full py-2 bg-teal-700 text-white font-bold text-xs rounded-lg hover:bg-teal-800 transition-all flex items-center justify-center gap-1 shadow-sm"
                    >
                      <Plus size={14} /> Add Medicine
                    </button>
                  </div>
                  
                  {/* Food and extra instructions */}
                  <div className="col-span-2 flex items-center gap-2 mt-2">
                    <input
                      type="checkbox"
                      id="beforeFoodCheck"
                      checked={newMed.beforeFood}
                      onChange={(e) => setNewMed(m => ({ ...m, beforeFood: e.target.checked }))}
                      className="h-4 w-4 text-teal-600 border-slate-300 rounded focus:ring-teal-500"
                    />
                    <label htmlFor="beforeFoodCheck" className="text-xs font-semibold text-slate-600 cursor-pointer">Take before food</label>
                  </div>
                  <div className="col-span-4 mt-2">
                    <input
                      type="text"
                      value={newMed.instructions}
                      onChange={(e) => setNewMed(m => ({ ...m, instructions: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white"
                      placeholder="Special instructions (e.g., take with warm water after food)"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={actionLoading}
                className="w-full py-3.5 px-4 border border-transparent rounded-xl text-sm font-bold text-white bg-teal-600 hover:bg-teal-700 transition-all shadow-md mt-6 flex items-center justify-center gap-2"
              >
                {actionLoading ? 'Saving EHR Record...' : 'Complete Consultation & Submit Prescription'}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default DoctorDashboard;
