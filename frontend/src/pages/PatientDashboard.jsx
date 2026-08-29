import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { 
  Calendar, FileText, Users, Bell, Star, Shield, Search, Plus, 
  Trash2, Eye, Clipboard, CheckCircle, Clock, AlertTriangle, AlertCircle, ArrowRight, UserPlus, Heart, Settings, RefreshCw
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const PatientDashboard = () => {
  const { user, checkAuth } = useAuth();
  const { theme: appTheme, toggleTheme } = useTheme();
  
  // Tab states: 'overview', 'appointments', 'history', 'family', 'notifications'
  const [activeTab, setActiveTab] = useState('overview');
  
  // API Data states
  const [appointments, setAppointments] = useState([]);
  const [records, setRecords] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [familyData, setFamilyData] = useState({ incomingRequests: [], outgoingRequests: [], activeConnections: [] });
  const [notifications, setNotifications] = useState([]);
  const [departments, setDepartments] = useState([]);
  
  // Selection states
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [apptHistory, setApptHistory] = useState([]);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [recordDetails, setRecordDetails] = useState(null);
  const [selectedFamilyMember, setSelectedFamilyMember] = useState(null);
  const [familyRecords, setFamilyRecords] = useState([]);
  const [familyPrescriptions, setFamilyPrescriptions] = useState([]);

  // Modals / Form toggles
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  
  // Form submission states
  const [apptForm, setApptForm] = useState({
    symptoms: '', condition: '', sufferingDays: '', severity: 'LOW', description: '', preferredDate: '', preferredTime: ''
  });
  
  const [feedbackForm, setFeedbackForm] = useState({
    appointmentId: '', doctorRating: 1, departmentRating: 1, comments: ''
  });

  const [familySearchQuery, setFamilySearchQuery] = useState('');
  const [familySearchResult, setFamilySearchResult] = useState([]);
  const [familySearchError, setFamilySearchError] = useState('');
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  const [showSosModal, setShowSosModal] = useState(false);
  const [sosForm, setSosForm] = useState({ symptoms: '', departmentId: '', doctorId: '' });
  const [sosDoctors, setSosDoctors] = useState([]);

  // Status Indicators
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Profile Form State
  const [profileForm, setProfileForm] = useState({
    fullName: '', phone: '', dob: '', gender: 'Male', address: '', emergencyContact: '', bloodGroup: 'A+'
  });

  useEffect(() => {
    if (user && user.profile) {
      setProfileForm({
        fullName: user.profile.full_name || '',
        phone: user.profile.phone || '',
        dob: user.profile.dob ? user.profile.dob.split('T')[0] : '',
        gender: user.profile.gender || 'Male',
        address: user.profile.address || '',
        emergencyContact: user.profile.emergency_contact || '',
        bloodGroup: user.profile.blood_group || 'A+'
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

  // Fetch initial dashboard data
  const fetchData = async () => {
    // We only set top-level loading on first fetch to prevent UI flickers during background polling
    if (appointments.length === 0) setLoading(true);
    try {
      const [apptRes, recRes, prescRes, famRes, notifRes, deptRes] = await Promise.all([
        api.get('/appointments'),
        api.get('/records/medical-records'),
        api.get('/records/prescriptions'),
        api.get('/family/connections'),
        api.get('/notifications'),
        api.get('/departments')
      ]);
      setAppointments(apptRes.data);
      if (selectedAppt) {
        const updated = apptRes.data.find(a => a.id === selectedAppt.id);
        if (updated) {
          setSelectedAppt(updated);
        }
      }
      setRecords(recRes.data);
      setPrescriptions(prescRes.data);
      setFamilyData(famRes.data);
      setNotifications(notifRes.data);
      setDepartments(deptRes.data.filter(d => d.is_active));
    } catch (error) {
      console.error('Error fetching patient dashboard data:', error);
      setErrorMsg('Failed to load clinical details from database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Debounced auto-search as patient types a name
  useEffect(() => {
    const triggerSearch = async () => {
      if (!familySearchQuery.trim()) {
        setFamilySearchResult([]);
        setFamilySearchError('');
        return;
      }
      try {
        const res = await api.get(`/family/search?query=${encodeURIComponent(familySearchQuery)}`);
        setFamilySearchResult(res.data);
        setFamilySearchError('');
      } catch (error) {
        setFamilySearchResult([]);
        if (familySearchQuery.trim().length > 2) {
          setFamilySearchError(error.response?.data?.message || 'No patient found.');
        }
      }
    };

    const delayDebounce = setTimeout(() => {
      triggerSearch();
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [familySearchQuery]);

  // Global search filtering helpers
  const filteredAppointments = appointments.filter(a => {
    if (!globalSearchQuery.trim()) return true;
    const q = globalSearchQuery.toLowerCase();
    return (
      (a.symptoms && a.symptoms.toLowerCase().includes(q)) ||
      (a.condition && a.condition.toLowerCase().includes(q)) ||
      (a.doctor_name && a.doctor_name.toLowerCase().includes(q)) ||
      (a.department_name && a.department_name.toLowerCase().includes(q)) ||
      (a.status && a.status.toLowerCase().includes(q)) ||
      (a.severity && a.severity.toLowerCase().includes(q))
    );
  });

  const filteredRecords = records.filter(r => {
    if (!globalSearchQuery.trim()) return true;
    const q = globalSearchQuery.toLowerCase();
    return (
      (r.diagnosis && r.diagnosis.toLowerCase().includes(q)) ||
      (r.doctor_name && r.doctor_name.toLowerCase().includes(q)) ||
      (r.department_name && r.department_name.toLowerCase().includes(q)) ||
      (r.symptoms && r.symptoms.toLowerCase().includes(q))
    );
  });

  // Handle appointment details view (triggers history fetch)
  const viewAppointmentDetails = async (appt) => {
    setSelectedAppt(appt);
    try {
      const res = await api.get(`/appointments/${appt.id}`);
      setApptHistory(res.data.history);
    } catch (error) {
      console.error('Error fetching appointment details:', error);
    }
  };

  // Handle medical record details view (triggers items fetch)
  const viewRecordDetails = async (recordId) => {
    try {
      const res = await api.get(`/records/medical-records/${recordId}`);
      setRecordDetails(res.data);
      setSelectedRecord(recordId);
    } catch (error) {
      console.error('Error loading clinical details:', error);
    }
  };

  // Submit appointment request
  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMsg('');
    try {
      await api.post('/appointments', apptForm);
      setSuccessMsg('Appointment request submitted successfully!');
      setShowRequestModal(false);
      setApptForm({ symptoms: '', condition: '', sufferingDays: '', severity: 'LOW', description: '', preferredDate: '', preferredTime: '' });
      fetchData();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || 'Failed to submit appointment request.');
    } finally {
      setActionLoading(false);
    }
  };

  // Cancel appointment
  const handleCancelAppt = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this appointment request?')) return;
    setActionLoading(true);
    try {
      await api.patch(`/appointments/${id}/cancel`, { reason: 'Cancelled by patient' });
      setSuccessMsg('Appointment cancelled successfully.');
      setSelectedAppt(null);
      fetchData();
    } catch (error) {
      setErrorMsg('Failed to cancel appointment.');
    } finally {
      setActionLoading(false);
    }
  };

  // Submit patient feedback
  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.post('/feedback', feedbackForm);
      setSuccessMsg('Feedback submitted successfully. Thank you!');
      setShowFeedbackModal(false);
      setFeedbackForm({ appointmentId: '', doctorRating: 5, departmentRating: 5, comments: '' });
      fetchData();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || 'Failed to submit feedback.');
    } finally {
      setActionLoading(false);
    }
  };

  // Fetch doctors for SOS department selection
  const fetchSosDoctors = async (deptId) => {
    setSosDoctors([]);
    setSosForm(s => ({ ...s, doctorId: '', departmentId: deptId }));
    if (!deptId) return;
    try {
      const res = await api.get(`/departments/${deptId}/doctors`);
      setSosDoctors(res.data);
      if (res.data.length > 0) {
        setSosForm(s => ({ ...s, doctorId: res.data[0].id.toString() }));
      }
    } catch (error) {
      console.error('Error fetching SOS doctors:', error);
    }
  };

  // Submit emergency SOS request
  const handleSosSubmit = async (e) => {
    e.preventDefault();
    if (!sosForm.departmentId || !sosForm.doctorId) {
      setErrorMsg('Please select a department and a doctor for emergency routing.');
      return;
    }
    setActionLoading(true);
    setErrorMsg('');
    try {
      await api.post('/appointments/sos', {
        symptoms: sosForm.symptoms,
        departmentId: parseInt(sosForm.departmentId),
        doctorId: parseInt(sosForm.doctorId)
      });
      setSuccessMsg('🚨 EMERGENCY SOS DISPATCHED: Dr. ' + (sosDoctors.find(d => d.id.toString() === sosForm.doctorId)?.full_name || '') + ' has been notified immediately!');
      setShowSosModal(false);
      setSosForm({ symptoms: '', departmentId: '', doctorId: '' });
      setSosDoctors([]);
      fetchData();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || 'Failed to dispatch emergency SOS.');
    } finally {
      setActionLoading(false);
    }
  };

  // Family search is handled by the debounced useEffect above (lines 134–158).
  // No manual submit handler needed — results populate automatically as the user types.

  // Send family connection request
  const sendFamilyRequest = async (targetId) => {
    setActionLoading(true);
    try {
      await api.post('/family/requests', { targetPatientId: targetId });
      setSuccessMsg('Family connection request sent!');
      setFamilySearchResult([]);
      setFamilySearchQuery('');
      fetchData();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || 'Failed to send family request.');
    } finally {
      setActionLoading(false);
    }
  };

  // Accept/Reject family request
  const respondFamilyRequest = async (id, action) => {
    setActionLoading(true);
    try {
      await api.patch(`/family/requests/${id}`, { action });
      setSuccessMsg(`Connection request ${action.toLowerCase()}ed.`);
      fetchData();
    } catch (error) {
      setErrorMsg('Failed to respond to request.');
    } finally {
      setActionLoading(false);
    }
  };

  // Toggle family record sharing toggles
  const handlePermissionToggle = async (connId, flagName, value) => {
    const conn = familyData.activeConnections.find(c => c.id === connId);
    if (!conn) return;

    const body = {
      sharePrescriptions: flagName === 'share_prescriptions' ? value : Boolean(conn.share_prescriptions),
      shareHistory: flagName === 'share_history' ? value : Boolean(conn.share_history),
      shareSensitive: flagName === 'share_sensitive' ? value : Boolean(conn.share_sensitive)
    };

    try {
      await api.patch(`/family/permissions/${connId}`, body);
      fetchData();
    } catch (error) {
      console.error('Error changing sharing permissions:', error);
    }
  };

  // View family member shared records
  const viewFamilySharedData = async (member) => {
    setSelectedFamilyMember(member);
    setFamilyRecords([]);
    setFamilyPrescriptions([]);
    try {
      if (member.can_view_history) {
        const recordsRes = await api.get(`/records/medical-records?patientId=${member.family_patient_id}`);
        setFamilyRecords(recordsRes.data);
      }
      if (member.can_view_prescriptions) {
        const prescriptionsRes = await api.get(`/records/prescriptions?patientId=${member.family_patient_id}`);
        setFamilyPrescriptions(prescriptionsRes.data);
      }
    } catch (error) {
      console.error('Error loading family shared records:', error);
    }
  };

  const severityBadge = (level) => {
    if (level === 'CRITICAL') return 'bg-red-100 text-red-800';
    if (level === 'HIGH') return 'bg-orange-100 text-orange-800';
    if (level === 'MEDIUM') return 'bg-amber-100 text-amber-800';
    return 'bg-emerald-100 text-emerald-800';
  };

  const statusBadge = (status) => {
    switch (status) {
      case 'SUBMITTED_TO_ADMIN': return 'bg-slate-100 text-slate-800';
      case 'UNDER_ADMIN_REVIEW': return 'bg-blue-100 text-blue-800';
      case 'DEPARTMENT_ASSIGNED': return 'bg-purple-100 text-purple-800';
      case 'DOCTOR_ASSIGNED': return 'bg-cyan-100 text-cyan-800';
      case 'APPOINTMENT_SCHEDULED': return 'bg-indigo-100 text-indigo-800';
      case 'COMPLETED': return 'bg-emerald-100 text-emerald-800';
      case 'PRESCRIPTION_PENDING': return 'bg-yellow-100 text-yellow-800';
      case 'CANCELLED': return 'bg-red-100 text-red-800';
      default: return 'bg-slate-100 text-slate-800';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-screen">
      
      {/* Success/Error Alerts */}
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

      {/* Profile Card Header */}
      <div className="bg-white rounded-3xl p-8 shadow-premium border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div className="flex items-center gap-5">
          <div className="h-16 w-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-extrabold text-2xl shadow-inner border border-emerald-100">
            {user.profile?.full_name?.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-extrabold text-brand-navy">{user.profile?.full_name}</h1>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-100">
                {user.profile?.patient_id}
              </span>
            </div>
            <p className="text-slate-400 text-xs mt-1">
              Gender: <span className="font-semibold text-slate-600">{user.profile?.gender}</span> | DOB: <span className="font-semibold text-slate-600">{new Date(user.profile?.dob).toLocaleDateString()}</span> | Blood Group: <span className="font-semibold text-slate-600">{user.profile?.blood_group}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={fetchData}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 font-bold text-sm transition-all"
            title="Refresh records"
          >
            <RefreshCw size={16} className="text-slate-500" />
            Sync Records
          </button>
          <button
            onClick={() => setShowRequestModal(true)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-white bg-emerald-600 hover:bg-emerald-700 font-bold text-sm shadow-md transition-all hover:scale-105"
          >
            <Plus size={16} />
            Request New Appointment
          </button>
          <button
            onClick={() => setShowSosModal(true)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-white bg-rose-600 hover:bg-rose-700 font-bold text-sm shadow-md transition-all hover:scale-105 animate-pulse"
          >
            <AlertCircle size={16} />
            EMERGENCY SOS
          </button>
        </div>
      </div>

      {/* Global Search Bar */}
      <div className="mb-8 relative">
        <div className="relative flex items-center">
          <Search size={18} className="absolute left-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={globalSearchQuery}
            onChange={(e) => setGlobalSearchQuery(e.target.value)}
            className="w-full pl-11 pr-10 py-3.5 rounded-2xl bg-white border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-slate-800 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm transition-all"
            placeholder="Search appointments, diagnoses, doctors, prescriptions, or family members..."
          />
          {globalSearchQuery && (
            <button
              onClick={() => setGlobalSearchQuery('')}
              className="absolute right-4 text-slate-400 hover:text-slate-600 font-bold text-sm"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Tabs Layout */}
      <div className="flex flex-col lg:flex-row gap-8">
        
        {/* Left Tab Buttons */}
        <div className="lg:w-1/4 flex flex-row lg:flex-col overflow-x-auto lg:overflow-x-visible gap-2 bg-slate-100 p-2 rounded-2xl h-fit">
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold w-full justify-start transition-all whitespace-nowrap ${activeTab === 'overview' ? 'bg-white text-emerald-600 shadow-premium' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <Clipboard size={18} />
            Dashboard Overview
          </button>
          <button
            onClick={() => setActiveTab('appointments')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold w-full justify-start transition-all whitespace-nowrap ${activeTab === 'appointments' ? 'bg-white text-emerald-600 shadow-premium' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <Calendar size={18} />
            Appointments ({appointments.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold w-full justify-start transition-all whitespace-nowrap ${activeTab === 'history' ? 'bg-white text-emerald-600 shadow-premium' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <FileText size={18} />
            Medical History
          </button>
          <button
            onClick={() => setActiveTab('family')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold w-full justify-start transition-all whitespace-nowrap ${activeTab === 'family' ? 'bg-white text-emerald-600 shadow-premium' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <Users size={18} />
            Family Connections
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold w-full justify-start transition-all whitespace-nowrap ${activeTab === 'settings' ? 'bg-white text-emerald-600 shadow-premium' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <Settings size={18} />
            Portal Settings
          </button>
        </div>

        {/* Right Active Tab Content */}
        <div className="lg:w-3/4 flex-grow">
          {loading ? (
            <div className="flex items-center justify-center p-20 bg-white rounded-3xl shadow-premium border border-slate-100">
              <span className="h-10 w-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></span>
            </div>
          ) : (
            <>
              {/* Tab 1: Overview */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  
                  {/* Summary Metric Row */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white p-6 rounded-3xl shadow-premium border border-slate-100 flex items-center gap-4">
                      <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><Calendar size={22} /></div>
                      <div>
                        <h4 className="text-slate-400 text-xs font-semibold uppercase">Total Visits</h4>
                        <p className="text-2xl font-extrabold text-brand-navy">{appointments.filter(a => a.status === 'COMPLETED').length}</p>
                      </div>
                    </div>
                    <div className="bg-white p-6 rounded-3xl shadow-premium border border-slate-100 flex items-center gap-4">
                      <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><FileText size={22} /></div>
                      <div>
                        <h4 className="text-slate-400 text-xs font-semibold uppercase">Medical Records</h4>
                        <p className="text-2xl font-extrabold text-brand-navy">{records.length}</p>
                      </div>
                    </div>
                    <div className="bg-white p-6 rounded-3xl shadow-premium border border-slate-100 flex items-center gap-4">
                      <div className="h-12 w-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center"><Heart size={22} /></div>
                      <div>
                        <h4 className="text-slate-400 text-xs font-semibold uppercase">Family Links</h4>
                        <p className="text-2xl font-extrabold text-brand-navy">{familyData.activeConnections.length}</p>
                      </div>
                    </div>
                  </div>

                  {/* Upcoming / Active Appointment Triage */}
                  <div className="bg-white p-8 rounded-3xl shadow-premium border border-slate-100">
                    <h3 className="font-extrabold text-lg text-brand-navy mb-5 flex items-center gap-2">
                      <Clock size={20} className="text-emerald-600" />
                      Active Consultations & Triages
                    </h3>
                    {appointments.filter(a => a.status !== 'COMPLETED' && a.status !== 'CANCELLED').length === 0 ? (
                      <div className="p-8 text-center border-2 border-dashed border-slate-100 rounded-2xl text-slate-400 text-xs">
                        No active or upcoming consultation appointments. Click the request button to request a triage.
                      </div>
                    ) : (
                       <div className="divide-y divide-slate-100">
                        {appointments.filter(a => a.status !== 'COMPLETED' && a.status !== 'CANCELLED').slice(0, 3).map(appt => (
                          <div key={appt.id} className="py-4 first:pt-0 last:pb-0 flex justify-between items-start gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${severityBadge(appt.severity)}`}>
                                  {appt.severity}
                                </span>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusBadge(appt.status)}`}>
                                  {appt.status.replace(/_/g, ' ')}
                                </span>
                              </div>
                              <h4 className="font-bold text-sm text-brand-navy mt-1.5">{appt.condition || appt.symptoms}</h4>
                              {appt.scheduled_date ? (
                                <div className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-1 bg-indigo-50 border border-indigo-100 rounded-lg">
                                  <span className="text-[10px] font-bold text-indigo-600">✅ Confirmed: {new Date(appt.scheduled_date).toLocaleDateString()} at {appt.scheduled_time}</span>
                                </div>
                              ) : (
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  Preferred: {new Date(appt.preferred_date).toLocaleDateString()} | Doctor: {appt.doctor_name ? `Dr. ${appt.doctor_name}` : 'Awaiting Assignment'}
                                </p>
                              )}
                            </div>
                            <button
                              onClick={() => { setActiveTab('appointments'); viewAppointmentDetails(appt); }}
                              className="px-4 py-2 rounded-xl text-xs font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 transition-colors whitespace-nowrap flex-shrink-0"
                            >
                              Track Progress
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: Appointments */}
              {activeTab === 'appointments' && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                  
                  {/* Appointments list */}
                  <div className="bg-white p-8 rounded-3xl shadow-premium border border-slate-100 h-fit">
                    <h3 className="font-extrabold text-lg text-brand-navy mb-5">Your Appointment Cases</h3>
                    {filteredAppointments.length === 0 ? (
                      <div className="p-8 text-center border-2 border-dashed border-slate-100 rounded-2xl text-slate-400 text-xs">
                        {globalSearchQuery ? `No appointments matching "${globalSearchQuery}"` : 'No appointments requested yet.'}
                      </div>
                    ) : (
                      <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                        {filteredAppointments.map(appt => (
                          <div 
                            key={appt.id} 
                            onClick={() => viewAppointmentDetails(appt)}
                            className={`p-4 rounded-2xl border transition-all cursor-pointer text-left ${selectedAppt?.id === appt.id ? 'border-emerald-500 bg-emerald-50/20 shadow-md' : 'border-slate-100 hover:border-slate-200'}`}
                          >
                            <div className="flex justify-between items-start gap-2">
                              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${severityBadge(appt.severity)}`}>
                                {appt.severity}
                              </span>
                              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${statusBadge(appt.status)}`}>
                                {appt.status.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <h4 className="font-bold text-slate-900 text-sm mt-2">{appt.condition || appt.symptoms}</h4>
                            <p className="text-[11px] text-slate-400 mt-1">
                              Preferred: {new Date(appt.preferred_date).toLocaleDateString()} at {appt.preferred_time}
                            </p>
                            {appt.scheduled_date ? (
                              <div className="mt-2 px-3 py-2 bg-indigo-50 border border-indigo-100 rounded-xl">
                                <span className="text-[9px] font-bold text-indigo-500 uppercase tracking-wider block mb-0.5">✅ Doctor Confirmed</span>
                                <span className="text-[11px] font-bold text-indigo-700">
                                  {new Date(appt.scheduled_date).toLocaleDateString('en-IN', {weekday:'short', day:'numeric', month:'short', year:'numeric'})} at {appt.scheduled_time}
                                </span>
                              </div>
                            ) : appt.doctor_name ? (
                              <p className="text-[11px] text-teal-600 font-semibold mt-1">
                                Dr. {appt.doctor_name} assigned
                              </p>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Appointment Details & Timeline Progress Tracker */}
                  <div className="bg-white p-8 rounded-3xl shadow-premium border border-slate-100 h-fit">
                    {selectedAppt ? (
                      <div>
                        <div className="flex justify-between items-start gap-4 mb-6 border-b border-slate-100 pb-4">
                          <div>
                            <h3 className="font-extrabold text-base text-brand-navy">{selectedAppt.condition || selectedAppt.symptoms}</h3>
                            <span className="text-xs text-brand-gray block mt-0.5">Case ID: SAN-APP-{selectedAppt.id}</span>
                          </div>
                          {['SUBMITTED_TO_ADMIN', 'UNDER_ADMIN_REVIEW', 'DEPARTMENT_ASSIGNED', 'DOCTOR_ASSIGNED', 'APPOINTMENT_SCHEDULED'].includes(selectedAppt.status) && (
                            <button
                              onClick={() => handleCancelAppt(selectedAppt.id)}
                              className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-all"
                              title="Cancel Request"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>

                        {/* Tracker Details */}
                        <div className="space-y-4 text-xs mb-6">
                          {/* Confirmed schedule banner */}
                          {selectedAppt.scheduled_date && (
                            <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl">
                              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider block mb-1">✅ Appointment Confirmed by Doctor</span>
                              <p className="text-base font-extrabold text-indigo-700">
                                {new Date(selectedAppt.scheduled_date).toLocaleDateString('en-IN', {weekday:'long', day:'numeric', month:'long', year:'numeric'})}
                              </p>
                              <p className="text-sm font-bold text-indigo-600 mt-0.5">⏰ {selectedAppt.scheduled_time}</p>
                              {selectedAppt.meeting_instructions && (
                                <p className="text-xs text-indigo-500 mt-2 border-t border-indigo-100 pt-2">
                                  📍 {selectedAppt.meeting_instructions}
                                </p>
                              )}
                            </div>
                          )}
                          <div className="bg-gradient-to-r from-emerald-50 to-teal-50 p-5 rounded-2xl border border-emerald-100 shadow-sm space-y-3">
                             <div className="flex justify-between items-center border-b border-emerald-200/50 pb-2.5">
                               <div>
                                 <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">Assigned Clinical Department</span>
                                 <span className="text-sm font-extrabold text-brand-navy flex items-center gap-1.5 mt-0.5">
                                   🏥 {selectedAppt.department_name || 'Awaiting Triage Routing'}
                                 </span>
                               </div>
                               <span className="px-3 py-1 bg-white border border-emerald-200 rounded-full text-xs font-bold text-emerald-700 shadow-2xs">
                                 {selectedAppt.department_name ? 'Department Assigned' : 'Triage Queue'}
                               </span>
                             </div>

                             <div className="flex items-center gap-3 pt-1">
                               <div className="h-10 w-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-base shadow-sm flex-shrink-0">
                                 {selectedAppt.doctor_name ? selectedAppt.doctor_name.charAt(0) : '👨‍⚕️'}
                               </div>
                               <div>
                                 <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Assigned Consulting Doctor</span>
                                 <span className="text-sm font-extrabold text-slate-900">
                                   {selectedAppt.doctor_name ? `Dr. ${selectedAppt.doctor_name}` : 'Awaiting Doctor Assignment'}
                                 </span>
                                 {selectedAppt.doctor_qual && (
                                   <span className="text-[11px] font-medium text-slate-500 block">{selectedAppt.doctor_qual}</span>
                                 )}
                               </div>
                             </div>

                             <div className="border-t border-emerald-200/50 pt-2 flex justify-between text-xs text-slate-600">
                               <span>Requested Window: <strong className="text-slate-800">{new Date(selectedAppt.preferred_date).toLocaleDateString()} ({selectedAppt.preferred_time})</strong></span>
                             </div>
                           </div>
                         </div>

                        {/* Interactive Status Timeline Progress Tracker */}
                        <h4 className="font-bold text-xs text-brand-navy uppercase tracking-wider mb-4">Case Progress Tracker</h4>
                        {apptHistory.length === 0 ? (
                          <p className="text-xs text-slate-400 text-center py-4 border border-dashed border-slate-100 rounded-xl">No status updates recorded yet.</p>
                        ) : (
                          <div className="relative border-l-2 border-slate-200 pl-5 ml-2.5 space-y-5">
                            {apptHistory.map((h, idx) => {
                              const isLatest = idx === apptHistory.length - 1;
                              return (
                                <div key={h.id} className="relative">
                                  <span className={`absolute -left-[27px] top-0.5 rounded-full p-0.5 border-2 ${
                                    isLatest ? 'border-emerald-500 bg-emerald-50 text-emerald-500 animate-pulse' : 'border-slate-300 bg-white text-slate-400'
                                  }`}>
                                    <CheckCircle size={10} />
                                  </span>
                                  <div className="text-xs">
                                    <span className={`font-bold block ${isLatest ? 'text-emerald-700' : 'text-slate-700'}`}>
                                      {h.new_status.replace(/_/g, ' ')}
                                    </span>
                                    <p className="text-slate-400 text-[10px] mt-0.5">{h.comment || 'Transition processed.'}</p>
                                    <span className="text-[9px] text-brand-gray block mt-0.5">
                                      {h.changer_title} &middot; {new Date(h.created_at).toLocaleString()}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Leave Feedback Option */}
                        {selectedAppt.status === 'COMPLETED' && (
                          <div className="mt-8 border-t border-slate-100 pt-6">
                            <button
                              onClick={() => {
                                setFeedbackForm(f => ({ ...f, appointmentId: selectedAppt.id }));
                                setShowFeedbackModal(true);
                              }}
                              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-2xl font-bold text-xs shadow-sm transition-all hover:scale-105"
                            >
                              <Star size={14} />
                              Submit Patient Feedback Survey
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-12 text-center text-xs text-slate-400">
                        Select an appointment from the list to track its real-time clinical review history.
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* Tab 3: Medical History */}
              {activeTab === 'history' && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                  
                  {/* Records List */}
                  <div className="bg-white p-8 rounded-3xl shadow-premium border border-slate-100 h-fit">
                    <h3 className="font-extrabold text-lg text-brand-navy mb-5">Your Medical History Summary</h3>
                    {filteredRecords.length === 0 ? (
                      <div className="p-8 text-center border-2 border-dashed border-slate-100 rounded-2xl text-slate-400 text-xs">
                        {globalSearchQuery ? `No medical records matching "${globalSearchQuery}"` : 'No medical records archived.'}
                      </div>
                    ) : (
                      <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                        {filteredRecords.map(rec => (
                          <div 
                            key={rec.id}
                            onClick={() => viewRecordDetails(rec.id)}
                            className={`p-4 rounded-2xl border transition-all cursor-pointer text-left ${selectedRecord === rec.id ? 'border-emerald-500 bg-emerald-50/20' : 'border-slate-100 hover:border-slate-200'}`}
                          >
                            <h4 className="font-bold text-slate-900 text-sm">{rec.diagnosis}</h4>
                            <p className="text-[11px] text-slate-400 mt-1">
                              Department: {rec.department_name} | Doctor: {rec.doctor_name}
                            </p>
                            <span className="text-[10px] text-brand-gray block mt-2">
                              Archived: {new Date(rec.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Record Details */}
                  <div className="bg-white p-8 rounded-3xl shadow-premium border border-slate-100 h-fit text-left">
                    {selectedRecord && recordDetails ? (
                      <div>
                        <h3 className="font-extrabold text-base text-brand-navy mb-2">{recordDetails.record.diagnosis}</h3>
                        <p className="text-xs text-brand-gray mb-6">Diagnosed on {new Date(recordDetails.record.created_at).toLocaleDateString()} by {recordDetails.record.doctor_name} ({recordDetails.record.doctor_qual})</p>

                        <div className="space-y-5 text-xs">
                          <div>
                            <span className="font-bold text-slate-400 block mb-1">Symptoms Reported:</span>
                            <p className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">{recordDetails.record.symptoms}</p>
                          </div>
                          {recordDetails.record.clinical_notes && (
                            <div>
                              <span className="font-bold text-slate-400 block mb-1">Clinical Notes:</span>
                              <p className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 whitespace-pre-line">{recordDetails.record.clinical_notes}</p>
                            </div>
                          )}
                          {recordDetails.record.tests && (
                            <div>
                              <span className="font-bold text-slate-400 block mb-1">Recommended Labs/Tests:</span>
                              <p className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">{recordDetails.record.tests}</p>
                            </div>
                          )}
                          {recordDetails.record.follow_up_instructions && (
                            <div>
                              <span className="font-bold text-slate-400 block mb-1">Follow-up Instructions:</span>
                              <p className="text-slate-700 bg-indigo-50/35 p-3 rounded-xl border border-indigo-100/50">
                                {recordDetails.record.follow_up_instructions}
                                {recordDetails.record.follow_up_date && (
                                  <span className="block font-bold text-indigo-600 mt-1">Recommended Return Date: {new Date(recordDetails.record.follow_up_date).toLocaleDateString()}</span>
                                )}
                              </p>
                            </div>
                          )}

                          {/* Prescription details — show all states */}
                          {recordDetails.prescription && (
                            <div className="border-t border-slate-100 pt-5 mt-5">
                              <h4 className="font-extrabold text-sm text-brand-navy mb-3 flex items-center justify-between">
                                <span className="flex items-center gap-2">
                                  <FileText size={16} className="text-emerald-600" />
                                  Prescribed Medication Plan
                                </span>
                                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                                  recordDetails.prescription.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-700'
                                  : recordDetails.prescription.status === 'REJECTED' ? 'bg-red-100 text-red-700'
                                  : 'bg-amber-100 text-amber-700 animate-pulse'
                                }`}>
                                  {recordDetails.prescription.status === 'APPROVED' ? '✅ Approved by Hospital Admin'
                                    : recordDetails.prescription.status === 'REJECTED' ? '❌ Rejected by Admin'
                                    : '⏳ Pending Admin Approval'}
                                </span>
                              </h4>

                              {recordDetails.prescription.status === 'REJECTED' && recordDetails.prescription.admin_notes && (
                                <div className="mb-3 p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-700">
                                  <span className="font-bold block mb-0.5">Admin Review Note:</span>
                                  {recordDetails.prescription.admin_notes}
                                </div>
                              )}

                              {recordDetails.prescription.status === 'PENDING_ADMIN_APPROVAL' && (
                                <div className="mb-3 p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-800 font-medium">
                                  ℹ️ Your doctor has prescribed the medicines below. They are currently being reviewed by the Hospital Administrator before final dispensing.
                                </div>
                              )}

                              {/* Show medication items regardless of status so patient can see what was prescribed */}
                              {recordDetails.prescriptionItems?.length > 0 ? (
                                <div className="space-y-3">
                                  {recordDetails.prescriptionItems.map((item, idx) => (
                                    <div key={item.id || idx} className={`p-4 border rounded-2xl shadow-2xs space-y-2 transition-all ${
                                      recordDetails.prescription.status === 'APPROVED' 
                                        ? 'bg-emerald-50/30 border-emerald-200'
                                        : recordDetails.prescription.status === 'REJECTED'
                                        ? 'bg-red-50/20 border-red-200 opacity-60'
                                        : 'bg-amber-50/30 border-amber-200'
                                    }`}>
                                      <div className="flex justify-between items-start gap-2">
                                        <div>
                                          <span className="font-extrabold text-slate-900 text-sm block">💊 {item.medicine_name}</span>
                                          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded-md inline-block mt-1">
                                            Quantity/Dosage: {item.dosage}
                                          </span>
                                        </div>
                                        <span className={`px-2.5 py-1 rounded-full border text-[10px] font-bold shadow-2xs ${
                                          item.before_food ? 'bg-amber-100/80 border-amber-200 text-amber-800' : 'bg-blue-100/80 border-blue-200 text-blue-800'
                                        }`}>
                                          {item.before_food ? '🍽️ Before Food' : '🍲 After Food'}
                                        </span>
                                      </div>

                                      <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-200/50">
                                        <div>
                                          <span className="text-slate-400 font-semibold block text-[10px]">Frequency:</span>
                                          <span className="font-bold text-slate-800">⏰ {item.frequency}</span>
                                        </div>
                                        <div>
                                          <span className="text-slate-400 font-semibold block text-[10px]">Number of Days:</span>
                                          <span className="font-bold text-slate-800">📅 {item.duration}</span>
                                        </div>
                                      </div>

                                      {item.instructions && (
                                        <div className="bg-white/80 p-2.5 rounded-xl border border-slate-200/60 text-[11px] text-slate-600">
                                          <strong className="text-slate-700">Doctor Instructions:</strong> {item.instructions}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-xs text-slate-400 p-3 bg-slate-50 rounded-xl">No prescription items linked.</p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="p-12 text-center text-xs text-slate-400">
                        Select a past visit record from the list to view its complete clinical diagnosis details.
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* Tab 4: Family Connections */}
              {activeTab === 'family' && (
                <div className="space-y-8 text-left">
                  
                  {/* Search and Request Connections */}
                  <div className="bg-white p-8 rounded-3xl shadow-premium border border-slate-100">
                    <h3 className="font-extrabold text-lg text-brand-navy mb-2 flex items-center gap-2">
                      <UserPlus size={20} className="text-emerald-600" />
                      Add Family Member
                    </h3>
                    <p className="text-slate-400 text-xs mb-5">Type a name, email, phone, or Patient ID — results appear instantly.</p>

                    {/* Live search input — no form/button needed */}
                    <div className="relative">
                      <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      <input
                        type="text"
                        value={familySearchQuery}
                        onChange={(e) => setFamilySearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm transition-all"
                        placeholder="Start typing a name, email or patient ID..."
                        autoComplete="off"
                      />
                      {familySearchQuery && (
                        <button
                          type="button"
                          onClick={() => { setFamilySearchQuery(''); setFamilySearchResult([]); setFamilySearchError(''); }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-lg leading-none"
                        >×</button>
                      )}
                    </div>

                    {/* Live Results */}
                    {Array.isArray(familySearchResult) && familySearchResult.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {familySearchResult.map(result => (
                          <div key={result.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4 hover:border-emerald-200 hover:bg-emerald-50/20 transition-all">
                            <div className="flex items-center gap-3">
                              <div className="h-9 w-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm">
                                {result.full_name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <span className="font-bold text-sm text-brand-navy block">{result.full_name}</span>
                                <p className="text-xs text-slate-400">ID: {result.patient_id} · {result.email}</p>
                              </div>
                            </div>
                            {(() => {
                              const isConnected = result.connection_status === 'ACCEPTED' || familyData.activeConnections.some(c => c.family_patient_id === result.id);
                              const isPending = result.connection_status === 'PENDING' || familyData.outgoingRequests.some(r => r.target_patient_id === result.id) || familyData.incomingRequests.some(r => r.requester_patient_id === result.id);

                              if (isConnected) {
                                return (
                                  <span className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-100 border border-emerald-200 flex items-center gap-1.5">
                                    <CheckCircle size={14} /> Connected
                                  </span>
                                );
                              }
                              if (isPending) {
                                return (
                                  <span className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-amber-700 bg-amber-100 border border-amber-200 flex items-center gap-1.5">
                                    <Clock size={14} /> Request Pending
                                  </span>
                                );
                              }
                              return (
                                <button
                                  onClick={() => sendFamilyRequest(result.id)}
                                  disabled={actionLoading}
                                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-all whitespace-nowrap disabled:opacity-60"
                                >
                                  + Add Family Member
                                </button>
                              );
                            })()}
                          </div>
                        ))}
                      </div>
                    )}
                    {Array.isArray(familySearchResult) && familySearchResult.length === 0 && familySearchQuery.length > 2 && (
                      <p className="text-xs text-slate-400 mt-3 text-center py-4 border border-dashed border-slate-200 rounded-xl">No patients found matching "{familySearchQuery}"</p>
                    )}
                    {familySearchError && (
                      <p className="text-xs font-semibold text-red-600 mt-3">{familySearchError}</p>
                    )}
                  </div>

                  {/* Requests Lists */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    
                    {/* Incoming requests */}
                    <div className="bg-white p-8 rounded-3xl shadow-premium border border-slate-100">
                      <h3 className="font-extrabold text-base text-brand-navy mb-4">Incoming Requests</h3>
                      {familyData.incomingRequests.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-4 border border-dashed border-slate-100 rounded-xl">No pending family invitations.</p>
                      ) : (
                        <div className="space-y-4">
                          {familyData.incomingRequests.map(req => (
                            <div key={req.id} className="p-3 border border-slate-100 rounded-xl flex items-center justify-between gap-4">
                              <div>
                                <span className="font-bold text-xs text-brand-navy">{req.full_name}</span>
                                <p className="text-[10px] text-slate-400">{req.patient_id}</p>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => respondFamilyRequest(req.id, 'ACCEPT')}
                                  className="px-3 py-1.5 rounded bg-emerald-600 text-white text-[10px] font-bold"
                                >
                                  Accept
                                </button>
                                <button
                                  onClick={() => respondFamilyRequest(req.id, 'REJECT')}
                                  className="px-3 py-1.5 rounded bg-red-50 text-red-600 text-[10px] font-bold"
                                >
                                  Decline
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Outgoing requests */}
                    <div className="bg-white p-8 rounded-3xl shadow-premium border border-slate-100">
                      <h3 className="font-extrabold text-base text-brand-navy mb-4">Sent Invites</h3>
                      {familyData.outgoingRequests.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-4 border border-dashed border-slate-100 rounded-xl">No sent connection requests pending.</p>
                      ) : (
                        <div className="space-y-3">
                          {familyData.outgoingRequests.map(req => (
                            <div key={req.id} className="p-3 border border-slate-100 rounded-xl flex justify-between items-center text-xs">
                              <div>
                                <span className="font-bold text-brand-navy">{req.full_name}</span>
                                <p className="text-[10px] text-slate-400">{req.patient_id}</p>
                              </div>
                              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] border border-amber-200">Pending</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>

                  {/* Active Connections with Privacy Toggles & Shared File Viewers */}
                  <div className="bg-white p-8 rounded-3xl shadow-premium border border-slate-100">
                    <h3 className="font-extrabold text-lg text-brand-navy mb-2 flex items-center gap-2">
                      <Shield size={20} className="text-emerald-600" />
                      Granular Record Sharing Permissions
                    </h3>
                    <p className="text-slate-400 text-xs mb-6">Manage exactly what medical documents your family members are allowed to view, and access files they shared with you.</p>
                    
                    {familyData.activeConnections.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-8 border border-dashed border-slate-100 rounded-2xl">No family connections accepted yet.</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {familyData.activeConnections.map(conn => (
                          <div key={conn.id} className="py-6 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                            <div>
                              <span className="font-bold text-slate-900 text-sm">{conn.full_name}</span>
                              <p className="text-[10px] text-slate-400 mt-0.5">ID: {conn.patient_id} | Email: {conn.email}</p>
                            </div>
                            
                            {/* Privacy Toggles */}
                            <div className="flex flex-wrap gap-4 text-xs">
                              <label className="flex items-center gap-2 font-semibold text-slate-600 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={conn.share_prescriptions}
                                  onChange={(e) => handlePermissionToggle(conn.id, 'share_prescriptions', e.target.checked)}
                                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                />
                                Share Prescriptions
                              </label>
                              <label className="flex items-center gap-2 font-semibold text-slate-600 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={conn.share_history}
                                  onChange={(e) => handlePermissionToggle(conn.id, 'share_history', e.target.checked)}
                                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                />
                                Share Visit History
                              </label>
                            </div>

                            {/* View Shared Files Button */}
                            <div className="flex gap-2">
                              {(conn.can_view_history || conn.can_view_prescriptions) ? (
                                <button
                                  onClick={() => viewFamilySharedData(conn)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-xl font-bold text-xs"
                                >
                                  <Eye size={12} />
                                  View Shared Records
                                </button>
                              ) : (
                                <span className="text-[10px] font-semibold text-slate-400 bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl">No access granted</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Family Shared Files Viewer Modal Panel */}
                  {selectedFamilyMember && (
                    <div className="bg-white p-8 rounded-3xl shadow-premium border border-emerald-100 text-left">
                      <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-6">
                        <div>
                          <h3 className="font-extrabold text-base text-brand-navy">Shared Files: {selectedFamilyMember.full_name}</h3>
                          <p className="text-[10px] text-slate-400 mt-0.5">Showing records authorized for sharing.</p>
                        </div>
                        <button onClick={() => setSelectedFamilyMember(null)} className="text-xs font-bold text-slate-400 hover:text-slate-600">Close Panel</button>
                      </div>

                      {/* Display Shared records */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <h4 className="font-bold text-xs text-brand-navy uppercase tracking-wider mb-3">Visit History</h4>
                          {!selectedFamilyMember.can_view_history ? (
                            <p className="text-[10px] text-slate-400 bg-slate-50 p-4 rounded-xl border border-slate-100">History view not shared by family member.</p>
                          ) : familyRecords.length === 0 ? (
                            <p className="text-[10px] text-slate-400">No medical records archived.</p>
                          ) : (
                            <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                              {familyRecords.map(r => (
                                <div key={r.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                                  <span className="font-bold text-slate-800 block">{r.diagnosis}</span>
                                  <p className="text-[10px] text-slate-400 mt-0.5">Dr. {r.doctor_name} | {r.department_name}</p>
                                  <span className="text-[9px] text-brand-gray block mt-2">Visit Date: {new Date(r.created_at).toLocaleDateString()}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div>
                          <h4 className="font-bold text-xs text-brand-navy uppercase tracking-wider mb-3">Prescriptions</h4>
                          {!selectedFamilyMember.can_view_prescriptions ? (
                            <p className="text-[10px] text-slate-400 bg-slate-50 p-4 rounded-xl border border-slate-100">Prescription view not shared by family member.</p>
                          ) : familyPrescriptions.length === 0 ? (
                            <p className="text-[10px] text-slate-400">No approved prescriptions shared.</p>
                          ) : (
                            <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                              {familyPrescriptions.map(p => (
                                <div key={p.id} className={`p-3 border rounded-xl text-xs ${
                                  p.status === 'APPROVED' ? 'bg-emerald-50 border-emerald-100'
                                  : p.status === 'REJECTED' ? 'bg-red-50 border-red-100'
                                  : 'bg-amber-50 border-amber-100'
                                }`}>
                                  <span className={`font-bold block ${
                                    p.status === 'APPROVED' ? 'text-emerald-700'
                                    : p.status === 'REJECTED' ? 'text-red-700'
                                    : 'text-amber-700'
                                  }`}>
                                    {p.status === 'APPROVED' ? '✅ Prescription Approved'
                                      : p.status === 'REJECTED' ? '❌ Prescription Rejected'
                                      : '⏳ Awaiting Admin Approval'}
                                  </span>
                                  <p className="text-[10px] text-slate-400 mt-0.5">Doctor: {p.doctor_name} | Date: {new Date(p.created_at).toLocaleDateString()}</p>
                                  {p.status === 'REJECTED' && p.admin_notes && (
                                    <p className="text-[10px] text-red-500 mt-1">Admin Note: {p.admin_notes}</p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                </div>
              )}

              {activeTab === 'settings' && (
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-premium border border-slate-100 dark:border-slate-700 space-y-8 transition-colors duration-300">
                  <div>
                    <h3 className="text-lg font-extrabold text-brand-navy dark:text-white mb-1">Portal Settings</h3>
                    <p className="text-slate-400 text-xs">Configure your display preference and edit your biographical details.</p>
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
                    <h4 className="font-extrabold text-sm text-brand-navy dark:text-white border-b border-slate-100 dark:border-slate-700 pb-2">Edit Biography</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Full Name</label>
                        <input
                          type="text"
                          required
                          value={profileForm.fullName}
                          onChange={(e) => setProfileForm(p => ({ ...p, fullName: e.target.value }))}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Phone Number</label>
                        <input
                          type="tel"
                          required
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm(p => ({ ...p, phone: e.target.value }))}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-colors"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Date of Birth</label>
                        <input
                          type="date"
                          required
                          value={profileForm.dob}
                          onChange={(e) => setProfileForm(p => ({ ...p, dob: e.target.value }))}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Gender</label>
                        <select
                          value={profileForm.gender}
                          onChange={(e) => setProfileForm(p => ({ ...p, gender: e.target.value }))}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white text-xs bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-colors"
                        >
                          <option>Male</option>
                          <option>Female</option>
                          <option>Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Blood Group</label>
                        <select
                          value={profileForm.bloodGroup}
                          onChange={(e) => setProfileForm(p => ({ ...p, bloodGroup: e.target.value }))}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white text-xs bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-colors"
                        >
                          <option>A+</option>
                          <option>A-</option>
                          <option>B+</option>
                          <option>B-</option>
                          <option>O+</option>
                          <option>O-</option>
                          <option>AB+</option>
                          <option>AB-</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Emergency Contact</label>
                      <input
                        type="tel"
                        required
                        value={profileForm.emergencyContact}
                        onChange={(e) => setProfileForm(p => ({ ...p, emergencyContact: e.target.value }))}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Permanent Address</label>
                      <textarea
                        value={profileForm.address}
                        onChange={(e) => setProfileForm(p => ({ ...p, address: e.target.value }))}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white text-xs h-20 resize-none focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-colors"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md transition-all disabled:opacity-50 hover:scale-105"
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

      {/* Appointment Request Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-xl w-full p-8 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto text-left">
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
              <h3 className="text-lg font-extrabold text-brand-navy">Request Triage Appointment</h3>
              <button onClick={() => setShowRequestModal(false)} className="text-slate-400 hover:text-slate-600 font-bold text-xs">Cancel</button>
            </div>
            
            <form onSubmit={handleRequestSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Health Reason / Problem</label>
                  <input
                    type="text"
                    required
                    value={apptForm.condition}
                    onChange={(e) => setApptForm(a => ({ ...a, condition: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm transition-all"
                    placeholder="e.g., High Fever & Body Ache"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Symptoms</label>
                  <input
                    type="text"
                    required
                    value={apptForm.symptoms}
                    onChange={(e) => setApptForm(a => ({ ...a, symptoms: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm transition-all"
                    placeholder="e.g., Chills, Headache, Fatigue"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">How many days suffering?</label>
                  <input
                    type="text"
                    required
                    value={apptForm.sufferingDays}
                    onChange={(e) => setApptForm(a => ({ ...a, sufferingDays: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm transition-all"
                    placeholder="e.g., 3 days, 1 week"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Severity Level</label>
                  <select
                    value={apptForm.severity}
                    onChange={(e) => setApptForm(a => ({ ...a, severity: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm bg-white transition-all"
                  >
                    <option>LOW</option>
                    <option>MEDIUM</option>
                    <option>HIGH</option>
                    <option>CRITICAL</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Preferred Date</label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={apptForm.preferredDate}
                    onChange={(e) => setApptForm(a => ({ ...a, preferredDate: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Preferred Time Window</label>
                  <select
                    required
                    value={apptForm.preferredTime}
                    onChange={(e) => setApptForm(a => ({ ...a, preferredTime: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm bg-white transition-all font-medium"
                  >
                    <option value="">Select Time Window...</option>
                    <option value="09:00 AM - 10:00 AM">09:00 AM - 10:00 AM (Morning)</option>
                    <option value="10:00 AM - 11:00 AM">10:00 AM - 11:00 AM (Morning)</option>
                    <option value="11:00 AM - 12:00 PM">11:00 AM - 12:00 PM (Morning)</option>
                    <option value="12:00 PM - 01:00 PM">12:00 PM - 01:00 PM (Noon)</option>
                    <option value="02:00 PM - 03:00 PM">02:00 PM - 03:00 PM (Afternoon)</option>
                    <option value="03:00 PM - 04:00 PM">03:00 PM - 04:00 PM (Afternoon)</option>
                    <option value="04:00 PM - 05:00 PM">04:00 PM - 05:00 PM (Evening)</option>
                    <option value="05:00 PM - 06:00 PM">05:00 PM - 06:00 PM (Evening)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Additional Details</label>
                <textarea
                  value={apptForm.description}
                  onChange={(e) => setApptForm(a => ({ ...a, description: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm transition-all h-24 resize-none"
                  placeholder="Provide history, duration of symptoms, or current medications."
                />
              </div>

              <button
                type="submit"
                disabled={actionLoading}
                className="w-full py-3.5 px-4 border border-transparent rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-md mt-4 flex items-center justify-center gap-2"
              >
                {actionLoading ? 'Submitting Request...' : 'Submit to Hospital Administrator'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SOS Modal */}
      {showSosModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-rose-100 text-left">
            <div className="flex justify-between items-center mb-6 border-b border-rose-100 pb-4">
              <h3 className="text-lg font-extrabold text-rose-600 flex items-center gap-2">
                <AlertCircle size={20} className="animate-pulse" />
                EMERGENCY SOS DISPATCH
              </h3>
              <button onClick={() => setShowSosModal(false)} className="text-slate-400 hover:text-slate-600 font-bold text-xs">Cancel</button>
            </div>

            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              <strong>WARNING:</strong> Triggering an SOS will bypass administrative triage queues. Your request will be marked <strong>CRITICAL</strong> and routed directly to an available doctor in the selected department.
            </p>

            <form onSubmit={handleSosSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Select Medical Department</label>
                <select
                  required
                  value={sosForm.departmentId}
                  onChange={(e) => fetchSosDoctors(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent text-sm bg-white transition-all"
                >
                  <option value="">Choose Department...</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              {/* Doctor picker — appears after dept selected */}
              {sosForm.departmentId && (
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    Select Doctor to Notify
                    {sosDoctors.length === 0 && <span className="ml-2 text-amber-500 animate-pulse">Loading doctors...</span>}
                  </label>
                  {sosDoctors.length > 0 ? (
                    <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-1">
                      {sosDoctors.map(doc => (
                        <label
                          key={doc.id}
                          className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                            sosForm.doctorId === doc.id.toString()
                              ? 'border-rose-500 bg-rose-50 shadow-sm'
                              : 'border-slate-200 hover:border-rose-300 hover:bg-rose-50/50'
                          }`}
                        >
                          <input
                            type="radio"
                            name="sosDoctor"
                            value={doc.id}
                            checked={sosForm.doctorId === doc.id.toString()}
                            onChange={(e) => setSosForm(s => ({ ...s, doctorId: e.target.value }))}
                            className="accent-rose-600"
                          />
                          <div className="h-8 w-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-sm flex-shrink-0">
                            {doc.full_name?.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-sm text-slate-800">{doc.full_name}</p>
                            <p className="text-xs text-slate-400">{doc.specialization || 'Specialist'}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-sm text-slate-400">No doctors available in this department.</div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Describe Emergency symptoms / issue</label>
                <textarea
                  required
                  value={sosForm.symptoms}
                  onChange={(e) => setSosForm(s => ({ ...s, symptoms: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent text-sm transition-all h-24 resize-none"
                  placeholder="Describe the urgent condition (e.g. Sudden severe chest pain, shortness of breath...)"
                />
              </div>

              <button
                type="submit"
                disabled={actionLoading || !sosForm.doctorId}
                className="w-full py-3.5 px-4 border border-transparent rounded-xl text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md mt-4 flex items-center justify-center gap-2"
              >
                {actionLoading ? 'Dispatching Emergency SOS...' : '🚨 Trigger SOS Dispatch'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-slate-100 text-left">
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
              <h3 className="text-lg font-extrabold text-brand-navy">Feedback Survey</h3>
              <button onClick={() => setShowFeedbackModal(false)} className="text-slate-400 hover:text-slate-600 font-bold text-xs">Cancel</button>
            </div>

            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Doctor Rating (1-5 Stars)</label>
                <select
                  value={feedbackForm.doctorRating}
                  onChange={(e) => setFeedbackForm(f => ({ ...f, doctorRating: parseInt(e.target.value) }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm bg-white transition-all"
                >
                  <option value="5">5 Stars (Excellent)</option>
                  <option value="4">4 Stars (Good)</option>
                  <option value="3">3 Stars (Average)</option>
                  <option value="2">2 Stars (Poor)</option>
                  <option value="1">1 Star (Very Bad)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Department Experience (1-5 Stars)</label>
                <select
                  value={feedbackForm.departmentRating}
                  onChange={(e) => setFeedbackForm(f => ({ ...f, departmentRating: parseInt(e.target.value) }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm bg-white transition-all"
                >
                  <option value="5">5 Stars (Excellent)</option>
                  <option value="4">4 Stars (Good)</option>
                  <option value="3">3 Stars (Average)</option>
                  <option value="2">2 Stars (Poor)</option>
                  <option value="1">1 Star (Very Bad)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Comments</label>
                <textarea
                  value={feedbackForm.comments}
                  onChange={(e) => setFeedbackForm(f => ({ ...f, comments: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm transition-all h-24 resize-none"
                  placeholder="Share details about your hospital visit experience..."
                />
              </div>

              <button
                type="submit"
                disabled={actionLoading}
                className="w-full py-3.5 px-4 border border-transparent rounded-xl text-sm font-bold text-white bg-amber-500 hover:bg-amber-600 transition-all shadow-md mt-4"
              >
                {actionLoading ? 'Submitting...' : 'Submit Feedback'}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default PatientDashboard;
