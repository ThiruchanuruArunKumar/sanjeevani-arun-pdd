import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  Users, Stethoscope, Calendar, FileText, Shield, BarChart3, 
  Check, X, Search, CheckCircle, AlertCircle, RefreshCw, UserCheck, ShieldCheck, Settings 
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const AdminDashboard = () => {
  const { theme: appTheme, toggleTheme } = useTheme();
  // Tabs: 'analytics', 'patients', 'doctors', 'triage', 'prescriptions', 'audit', 'settings'
  const [activeTab, setActiveTab] = useState('analytics');
  
  // Data lists
  const [analytics, setAnalytics] = useState(null);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [doctorsInSelectedDept, setDoctorsInSelectedDept] = useState([]);

  // Selections & Triage Form
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [selectedPresc, setSelectedPresc] = useState(null);
  const [selectedPrescItems, setSelectedPrescItems] = useState([]);

  // On-approval doctor department selection
  const [approvalDeptId, setApprovalDeptId] = useState('');

  // Triage form inputs
  const [triageForm, setTriageForm] = useState({
    departmentId: '', doctorId: '', comment: ''
  });

  // Global indicators
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Search/Filters query
  const [searchQuery, setSearchQuery] = useState('');
  const [patientSearchQuery, setPatientSearchQuery] = useState('');
  const [doctorSearchQuery, setDoctorSearchQuery] = useState('');

  const fetchDashboardData = async () => {
    setErrorMsg('');
    if (!analytics) setLoading(true);
    try {
      const [analyticsRes, deptRes] = await Promise.all([
        api.get('/analytics'),
        api.get('/departments')
      ]);
      setAnalytics(analyticsRes.data);
      setDepartments(deptRes.data);
      
      // Load lists depending on active tab
      await loadTabSpecificData(activeTab);
    } catch (error) {
      console.error('Error loading admin dashboards:', error);
      setErrorMsg('Failed to reload analytics metrics.');
    } finally {
      setLoading(false);
    }
  };

  const loadTabSpecificData = async (tab, patQuery = '', docQuery = '') => {
    try {
      if (tab === 'patients') {
        const res = await api.get(`/admin/patients${patQuery ? `?query=${encodeURIComponent(patQuery)}` : ''}`);
        setPatients(res.data);
      } else if (tab === 'doctors') {
        const res = await api.get(`/admin/doctors${docQuery ? `?query=${encodeURIComponent(docQuery)}` : ''}`);
        setDoctors(res.data);
        if (departments.length > 0) {
          setApprovalDeptId(departments[0].id.toString());
        }
      } else if (tab === 'triage') {
        const res = await api.get('/appointments');
        setAppointments(res.data);
        if (departments.length > 0) {
          setTriageForm(f => ({ ...f, departmentId: departments[0].id.toString() }));
          fetchDoctorsForTriage(departments[0].id);
        }
      } else if (tab === 'prescriptions') {
        const res = await api.get('/records/prescriptions');
        setPrescriptions(res.data);
      } else if (tab === 'audit') {
        const res = await api.get('/audit');
        setAuditLogs(res.data);
      }
    } catch (error) {
      console.error(`Error loading data for tab ${tab}:`, error);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [activeTab]);

  // Debounced patient search
  useEffect(() => {
    const t = setTimeout(() => {
      if (activeTab === 'patients') {
        loadTabSpecificData('patients', patientSearchQuery);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [patientSearchQuery]);

  // Debounced doctor search
  useEffect(() => {
    const t = setTimeout(() => {
      if (activeTab === 'doctors') {
        loadTabSpecificData('doctors', '', doctorSearchQuery);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [doctorSearchQuery]);

  // Fetch doctors for triage department selection (with real-time conflict checking)
  const fetchDoctorsForTriage = async (deptId, prefDate = null, prefTime = null) => {
    try {
      const targetDate = prefDate || selectedAppt?.preferred_date;
      const targetTime = prefTime || selectedAppt?.preferred_time;
      let url = `/departments/${deptId}/doctors`;
      if (targetDate && targetTime) {
        url += `?date=${encodeURIComponent(targetDate)}&time=${encodeURIComponent(targetTime)}`;
      } else if (targetDate) {
        url += `?date=${encodeURIComponent(targetDate)}`;
      }
      const res = await api.get(url);
      setDoctorsInSelectedDept(res.data);
      if (res.data.length > 0) {
        // Auto-select first available doctor if possible
        const availableDoc = res.data.find(d => d.busy_slot_count === 0) || res.data[0];
        setTriageForm(f => ({ ...f, doctorId: availableDoc.id.toString() }));
      } else {
        setTriageForm(f => ({ ...f, doctorId: '' }));
      }
    } catch (error) {
      console.error('Error fetching doctors for department:', error);
    }
  };

  const handleTriageDeptChange = (e) => {
    const deptId = e.target.value;
    setTriageForm(f => ({ ...f, departmentId: deptId }));
    fetchDoctorsForTriage(deptId, selectedAppt?.preferred_date, selectedAppt?.preferred_time);
  };

  // Submit triage assignment
  const handleTriageSubmit = async (e) => {
    e.preventDefault();
    if (!triageForm.departmentId || !triageForm.doctorId) {
      setErrorMsg('Please select both a department and a doctor.');
      return;
    }

    setActionLoading(true);
    try {
      await api.post(`/appointments/${selectedAppt.id}/assign`, {
        departmentId: parseInt(triageForm.departmentId),
        doctorId: parseInt(triageForm.doctorId),
        comment: triageForm.comment
      });
      setSuccessMsg('Triage case assigned successfully to doctor.');
      setSelectedAppt(null);
      setTriageForm({ departmentId: departments[0]?.id.toString() || '', doctorId: '', comment: '' });
      fetchDashboardData();
    } catch (error) {
      setErrorMsg('Failed to assign triage case.');
    } finally {
      setActionLoading(false);
    }
  };

  // Onboarding Approvals (Patient)
  const handleApprovePatient = async (id, status) => {
    setActionLoading(true);
    try {
      await api.patch(`/admin/patients/${id}/approve`, { status, note: `Account ${status.toLowerCase()} by admin.` });
      setSuccessMsg(`Patient account has been successfully ${status.toLowerCase()}.`);
      setSelectedPatient(null);
      fetchDashboardData();
    } catch (error) {
      setErrorMsg('Failed to process patient approval.');
    } finally {
      setActionLoading(false);
    }
  };

  // Onboarding Approvals (Doctor)
  const handleApproveDoctor = async (id, status) => {
    setActionLoading(true);
    try {
      const body = { status, note: `Account ${status.toLowerCase()} by admin.` };
      if (status === 'APPROVED') {
        body.departmentId = parseInt(approvalDeptId);
      }
      await api.patch(`/admin/doctors/${id}/approve`, body);
      setSuccessMsg(`Doctor account has been successfully ${status.toLowerCase()}.`);
      setSelectedDoctor(null);
      fetchDashboardData();
    } catch (error) {
      setErrorMsg('Failed to process doctor approval.');
    } finally {
      setActionLoading(false);
    }
  };

  // Fetch prescription details
  const viewPrescriptionDetails = async (presc) => {
    setSelectedPresc(presc);
    try {
      const res = await api.get(`/records/medical-records/${presc.medical_record_id}`);
      setSelectedPrescItems(res.data.prescriptionItems);
    } catch (error) {
      console.error('Error fetching prescription details:', error);
    }
  };

  // Approve/Reject prescription
  const handlePrescResponse = async (id, action) => {
    setActionLoading(true);
    try {
      await api.patch(`/records/prescriptions/${id}/approve`, { action, adminNotes: `Prescription ${action.toLowerCase()} by administrator.` });
      setSuccessMsg(`Prescription has been successfully ${action.toLowerCase()}.`);
      setSelectedPresc(null);
      setSelectedPrescItems([]);
      fetchDashboardData();
    } catch (error) {
      setErrorMsg('Failed to respond to prescription.');
    } finally {
      setActionLoading(false);
    }
  };

  const severityBadge = (level) => {
    if (level === 'CRITICAL') return 'bg-red-100 text-red-800 animate-pulse';
    if (level === 'HIGH') return 'bg-orange-100 text-orange-800';
    if (level === 'MEDIUM') return 'bg-amber-100 text-amber-800';
    return 'bg-emerald-100 text-emerald-800';
  };

  const statusBadge = (status) => {
    switch (status) {
      case 'PENDING': return 'bg-amber-100 text-amber-800';
      case 'APPROVED': return 'bg-emerald-100 text-emerald-800';
      case 'REJECTED': return 'bg-red-100 text-red-800';
      case 'SUSPENDED': return 'bg-slate-100 text-slate-800';
      default: return 'bg-slate-100 text-slate-800';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-screen text-left">
      
      {/* Alert panels */}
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

      {/* Admin Title Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-navy">Hospital Administrator Control Center</h1>
          <p className="text-slate-400 text-sm mt-1">Manage triages, registrations, and inspect patient diagnostic audit reports.</p>
        </div>
        <button
          onClick={fetchDashboardData}
          className="inline-flex items-center gap-2 px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold shadow-sm"
        >
          <RefreshCw size={14} /> Refresh Data
        </button>
      </div>

      {/* Tabs list */}
      <div className="flex flex-wrap gap-2 mb-8 bg-slate-100 p-1.5 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${activeTab === 'analytics' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <BarChart3 size={14} /> System Analytics
        </button>
        <button
          onClick={() => setActiveTab('patients')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${activeTab === 'patients' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <Users size={14} /> Patient Approvals ({patients.filter(p => p.status === 'PENDING').length})
        </button>
        <button
          onClick={() => setActiveTab('doctors')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${activeTab === 'doctors' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <Stethoscope size={14} /> Doctor Approvals ({doctors.filter(d => d.status === 'PENDING').length})
        </button>
        <button
          onClick={() => setActiveTab('triage')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${activeTab === 'triage' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <Calendar size={14} /> Triage Assignment ({appointments.filter(a => a.status === 'SUBMITTED_TO_ADMIN').length})
        </button>
        <button
          onClick={() => setActiveTab('prescriptions')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${activeTab === 'prescriptions' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <FileText size={14} /> Prescription Audits ({prescriptions.filter(p => p.status === 'PENDING_ADMIN_APPROVAL').length})
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${activeTab === 'audit' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <Shield size={14} /> System Audit Logs
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${activeTab === 'settings' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <Settings size={14} /> Portal Settings
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-20 bg-white rounded-3xl shadow-premium border border-slate-100">
          <span className="h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></span>
        </div>
      ) : (
        <>
          {/* Tab 1: System Analytics */}
          {activeTab === 'analytics' && analytics && (
            <div className="space-y-8">
              
              {/* KPI Row 1 */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-premium cursor-pointer hover:shadow-lg transition-all" onClick={() => setActiveTab('patients')}>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Patients</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-3xl font-extrabold text-brand-navy">{analytics.patients.total}</span>
                    <span className="text-xs text-amber-600 font-semibold">{analytics.patients.pending} pending</span>
                  </div>
                  <div className="mt-2 text-[10px] text-slate-400">{analytics.patients.approved} approved · {analytics.patients.suspended} suspended</div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-premium cursor-pointer hover:shadow-lg transition-all" onClick={() => setActiveTab('doctors')}>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Doctors</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-3xl font-extrabold text-brand-navy">{analytics.doctors.total}</span>
                    <span className="text-xs text-amber-600 font-semibold">{analytics.doctors.pending} pending</span>
                  </div>
                  <div className="mt-2 text-[10px] text-slate-400">{analytics.doctors.approved} approved</div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-premium cursor-pointer hover:shadow-lg transition-all" onClick={() => setActiveTab('triage')}>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Pending Triages</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-3xl font-extrabold text-amber-600">{analytics.appointments.pending}</span>
                    <span className="text-xs text-slate-400 font-medium">queued</span>
                  </div>
                  <div className="mt-2 text-[10px] text-slate-400">{analytics.appointments.today} today · {analytics.appointments.total} total</div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-premium">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Completed Cases</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-3xl font-extrabold text-emerald-600">{analytics.appointments.completed}</span>
                    <span className="text-xs text-slate-400 font-medium">all time</span>
                  </div>
                  <div className="mt-2 text-[10px] text-slate-400">{analytics.appointments.cancelled} cancelled</div>
                </div>
              </div>

              {/* KPI Row 2 */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-rose-50 border border-rose-100 p-5 rounded-2xl shadow-premium">
                  <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wider block">🚨 SOS Dispatched</span>
                  <span className="text-3xl font-extrabold text-rose-600 mt-1 block">{analytics.sos?.total ?? 0}</span>
                  <div className="mt-2 text-[10px] text-rose-400">Emergency cases all time</div>
                </div>
                <div className="bg-purple-50 border border-purple-100 p-5 rounded-2xl shadow-premium cursor-pointer hover:shadow-lg transition-all" onClick={() => setActiveTab('prescriptions')}>
                  <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider block">Prescriptions</span>
                  <span className="text-3xl font-extrabold text-purple-600 mt-1 block">{analytics.prescriptions?.total ?? 0}</span>
                  <div className="mt-2 text-[10px] text-purple-400">{analytics.prescriptions?.pendingApproval ?? 0} awaiting admin approval</div>
                </div>
                <div className="bg-blue-50 border border-blue-100 p-5 rounded-2xl shadow-premium">
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">Avg Wait Time</span>
                  <span className="text-3xl font-extrabold text-blue-600 mt-1 block">{analytics.avgWaitHours ?? 0}h</span>
                  <div className="mt-2 text-[10px] text-blue-400">Submission → scheduled date</div>
                </div>
                <div className="bg-amber-50 border border-amber-100 p-5 rounded-2xl shadow-premium">
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">Patient Satisfaction</span>
                  <span className="text-3xl font-extrabold text-amber-600 mt-1 block">{analytics.satisfaction?.avg_doc ?? '—'} ⭐</span>
                  <div className="mt-2 text-[10px] text-amber-400">Dept avg: {analytics.satisfaction?.avg_dept ?? '—'} ⭐</div>
                </div>
              </div>

              {/* Department Performance Table */}
              <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-premium overflow-x-auto">
                <h3 className="font-extrabold text-base text-brand-navy mb-4">📋 Department Performance</h3>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                      <th className="text-left py-3 px-4 rounded-l-xl">Department</th>
                      <th className="text-center py-3 px-3">Doctors</th>
                      <th className="text-center py-3 px-3">Total Cases</th>
                      <th className="text-center py-3 px-3">Completed</th>
                      <th className="text-center py-3 px-3">Today</th>
                      <th className="text-center py-3 px-3">Cancelled</th>
                      <th className="text-center py-3 px-3">SOS</th>
                      <th className="text-center py-3 px-3">Reviews</th>
                      <th className="text-center py-3 px-4 rounded-r-xl">Avg Rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analytics.departments.map((dept, i) => {
                      const completion = dept.total_cases > 0 ? Math.round((dept.completed_cases / dept.total_cases) * 100) : 0;
                      return (
                        <tr key={dept.id} className="hover:bg-slate-50 transition-all">
                          <td className="py-3 px-4 font-bold text-slate-800">{dept.name}</td>
                          <td className="py-3 px-3 text-center">
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 font-bold">{dept.active_doctors}</span>
                          </td>
                          <td className="py-3 px-3 text-center font-bold text-slate-700">{dept.total_cases}</td>
                          <td className="py-3 px-3 text-center">
                            <span className="font-bold text-emerald-600">{dept.completed_cases}</span>
                            <span className="ml-1 text-[10px] text-slate-400">({completion}%)</span>
                          </td>
                          <td className="py-3 px-3 text-center font-bold text-blue-600">{dept.today_cases}</td>
                          <td className="py-3 px-3 text-center font-bold text-red-400">{dept.cancelled_cases}</td>
                          <td className="py-3 px-3 text-center">
                            {dept.sos_cases > 0 
                              ? <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-600 font-bold">🚨 {dept.sos_cases}</span>
                              : <span className="text-slate-300">—</span>
                            }
                          </td>
                          <td className="py-3 px-3 text-center text-slate-500">{dept.review_count}</td>
                          <td className="py-3 px-4 text-center">
                            <span className={`font-extrabold ${parseFloat(dept.avg_rating) >= 4 ? 'text-amber-500' : parseFloat(dept.avg_rating) >= 3 ? 'text-yellow-500' : 'text-red-400'}`}>
                              {dept.avg_rating} ⭐
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Doctor Performance Table */}
              <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-premium overflow-x-auto">
                <h3 className="font-extrabold text-base text-brand-navy mb-4">👨‍⚕️ Doctor Performance (All Doctors)</h3>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                      <th className="text-left py-3 px-4 rounded-l-xl">Doctor</th>
                      <th className="text-left py-3 px-3">Department</th>
                      <th className="text-center py-3 px-3">Total Cases</th>
                      <th className="text-center py-3 px-3">Completed</th>
                      <th className="text-center py-3 px-3">Today</th>
                      <th className="text-center py-3 px-3">SOS</th>
                      <th className="text-center py-3 px-3">Prescriptions</th>
                      <th className="text-center py-3 px-3">Reviews</th>
                      <th className="text-center py-3 px-4 rounded-r-xl">Avg Rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(analytics.allDoctors || []).map(doc => {
                      const completion = doc.total_cases > 0 ? Math.round((doc.completed_cases / doc.total_cases) * 100) : 0;
                      return (
                        <tr key={doc.id} className="hover:bg-slate-50 transition-all">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <div className="h-7 w-7 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-[11px] flex-shrink-0">
                                {doc.full_name?.charAt(0)}
                              </div>
                              <span className="font-bold text-slate-800">{doc.full_name}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-500">{doc.department_name}</td>
                          <td className="py-3 px-3 text-center font-bold text-slate-700">{doc.total_cases}</td>
                          <td className="py-3 px-3 text-center">
                            <span className="font-bold text-emerald-600">{doc.completed_cases}</span>
                            {doc.total_cases > 0 && <span className="ml-1 text-[10px] text-slate-400">({completion}%)</span>}
                          </td>
                          <td className="py-3 px-3 text-center font-bold text-blue-600">{doc.today_cases}</td>
                          <td className="py-3 px-3 text-center">
                            {doc.sos_cases > 0 
                              ? <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-600 font-bold">🚨 {doc.sos_cases}</span>
                              : <span className="text-slate-300">—</span>
                            }
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-600 font-bold">{doc.prescriptions_issued}</span>
                          </td>
                          <td className="py-3 px-3 text-center text-slate-500">{doc.review_count}</td>
                          <td className="py-3 px-4 text-center">
                            <span className={`font-extrabold ${parseFloat(doc.avg_rating) >= 4 ? 'text-amber-500' : parseFloat(doc.avg_rating) >= 3 ? 'text-yellow-500' : 'text-slate-400'}`}>
                              {doc.review_count > 0 ? `${doc.avg_rating} ⭐` : 'No reviews'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Demographics + Monthly Trend */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-premium">
                  <h3 className="font-extrabold text-sm text-brand-navy mb-4">Age Distribution</h3>
                  <div className="space-y-3">
                    {analytics.demographics.ageGroups.map(a => {
                      const maxCount = Math.max(...analytics.demographics.ageGroups.map(x => parseInt(x.count)));
                      const pct = maxCount > 0 ? Math.round((parseInt(a.count) / maxCount) * 100) : 0;
                      return (
                        <div key={a.age_group}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-500 font-semibold">{a.age_group}</span>
                            <span className="font-bold text-slate-700">{a.count}</span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-premium">
                  <h3 className="font-extrabold text-sm text-brand-navy mb-4">Gender Split</h3>
                  <div className="space-y-3">
                    {analytics.demographics.gender.map(g => {
                      const totalGender = analytics.demographics.gender.reduce((s, x) => s + parseInt(x.count), 0);
                      const pct = totalGender > 0 ? Math.round((parseInt(g.count) / totalGender) * 100) : 0;
                      return (
                        <div key={g.gender}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-500 font-semibold">{g.gender}</span>
                            <span className="font-bold text-slate-700">{g.count} ({pct}%)</span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-pink-400 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-premium">
                  <h3 className="font-extrabold text-sm text-brand-navy mb-4">Blood Groups</h3>
                  <div className="space-y-3">
                    {analytics.demographics.bloodGroups.map(b => {
                      const maxBlood = Math.max(...analytics.demographics.bloodGroups.map(x => parseInt(x.count)));
                      const pct = maxBlood > 0 ? Math.round((parseInt(b.count) / maxBlood) * 100) : 0;
                      return (
                        <div key={b.blood_group}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-500 font-semibold">{b.blood_group}</span>
                            <span className="font-bold text-slate-700">{b.count}</span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-rose-400 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Monthly Appointment Trend */}
              {analytics.trends?.appointments?.length > 0 && (
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-premium">
                  <h3 className="font-extrabold text-sm text-brand-navy mb-5">📈 Monthly Appointment Trend (Last 6 Months)</h3>
                  <div className="flex items-end gap-3 h-36">
                    {analytics.trends.appointments.map(m => {
                      const maxVal = Math.max(...analytics.trends.appointments.map(x => parseInt(x.count)));
                      const barH = maxVal > 0 ? Math.round((parseInt(m.count) / maxVal) * 100) : 0;
                      return (
                        <div key={m.month} className="flex flex-col items-center gap-1 flex-1">
                          <span className="text-[10px] font-bold text-slate-700">{m.count}</span>
                          <div className="w-full rounded-t-lg bg-indigo-500 transition-all" style={{ height: `${barH}%` }} />
                          <span className="text-[9px] text-slate-400 font-semibold text-center leading-tight">{m.month}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            </div>
          )}


          {/* Tab 2: Patient Onboarding Approvals */}
          {activeTab === 'patients' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              
              {/* Patient List */}
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-premium">
                <h3 className="font-extrabold text-lg text-brand-navy mb-4">Patient Accounts</h3>
                {/* Search bar */}
                <div className="relative mb-4">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by name, ID, phone, or email..."
                    value={patientSearchQuery}
                    onChange={(e) => setPatientSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs bg-slate-50"
                  />
                </div>
                <div className="space-y-3 max-h-[460px] overflow-y-auto pr-2">
                  {patients.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">
                      {patientSearchQuery ? `No patients found matching "${patientSearchQuery}"` : 'No patient profiles registered.'}
                    </p>
                  ) : (
                    patients.map(pat => (
                      <div 
                        key={pat.id}
                        onClick={() => setSelectedPatient(pat)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex justify-between items-center gap-4 ${selectedPatient?.id === pat.id ? 'border-blue-500 bg-blue-50/10' : 'border-slate-100 hover:border-slate-200'}`}
                      >
                        <div>
                          <span className="font-bold text-slate-900 text-sm">{pat.full_name}</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">ID: {pat.patient_id} | Email: {pat.email}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusBadge(pat.status)}`}>
                          {pat.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Review Panel */}
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-premium">
                {selectedPatient ? (
                  <div>
                    <h3 className="font-extrabold text-base text-brand-navy mb-1">{selectedPatient.full_name}</h3>
                    <span className="text-xs text-slate-400 block mb-5">Profile Review Checklist</span>
                    
                    <div className="space-y-4 text-xs bg-slate-50 p-5 rounded-2xl border border-slate-100">
                      <div className="grid grid-cols-2 gap-y-2">
                        <span className="text-slate-400 font-semibold">Unique ID:</span>
                        <span className="text-slate-800 font-bold">{selectedPatient.patient_id}</span>
                        
                        <span className="text-slate-400 font-semibold">DOB:</span>
                        <span className="text-slate-800 font-bold">{new Date(selectedPatient.dob).toLocaleDateString()}</span>
                        
                        <span className="text-slate-400 font-semibold">Gender:</span>
                        <span className="text-slate-800 font-bold">{selectedPatient.gender}</span>
                        
                        <span className="text-slate-400 font-semibold">Phone:</span>
                        <span className="text-slate-800 font-bold">{selectedPatient.phone}</span>
                        
                        <span className="text-slate-400 font-semibold">Emergency Contact:</span>
                        <span className="text-slate-800 font-bold">{selectedPatient.emergency_contact || 'N/A'}</span>
                        
                        <span className="text-slate-400 font-semibold">Blood Group:</span>
                        <span className="text-slate-800 font-bold">{selectedPatient.blood_group}</span>
                      </div>
                      <div className="border-t border-slate-200/60 pt-3 mt-3">
                        <span className="text-slate-400 font-semibold block mb-1">Permanent Address:</span>
                        <p className="text-slate-700 leading-normal">{selectedPatient.address || 'No address logged.'}</p>
                      </div>
                    </div>

                    {selectedPatient.status === 'PENDING' ? (
                      <div className="flex gap-3 mt-6">
                        <button
                          onClick={() => handleApprovePatient(selectedPatient.id, 'APPROVED')}
                          disabled={actionLoading}
                          className="flex-grow py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm flex items-center justify-center gap-1.5"
                        >
                          <UserCheck size={14} /> Approve Patient Account
                        </button>
                        <button
                          onClick={() => handleApprovePatient(selectedPatient.id, 'REJECTED')}
                          disabled={actionLoading}
                          className="px-4 py-3 bg-red-50 hover:bg-red-100 text-red-600 font-bold rounded-xl text-xs"
                        >
                          Decline Request
                        </button>
                      </div>
                    ) : (
                      <div className="mt-6 flex justify-end">
                        {selectedPatient.status !== 'SUSPENDED' ? (
                          <button
                            onClick={() => handleApprovePatient(selectedPatient.id, 'SUSPENDED')}
                            className="px-4 py-2.5 rounded-xl border border-red-200 bg-red-50/20 text-red-600 hover:bg-red-50 font-bold text-xs"
                          >
                            Suspend Patient Account
                          </button>
                        ) : (
                          <button
                            onClick={() => handleApprovePatient(selectedPatient.id, 'APPROVED')}
                            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-bold text-xs"
                          >
                            Reinstate / Approve Account
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-12 text-center text-xs text-slate-400">
                    Select a patient profile record to review onboarding details.
                  </div>
                )}
              </div>

            </div>
          )}

          {/* Tab 3: Doctor Placement & Approvals */}
          {activeTab === 'doctors' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              
              {/* Doctor List */}
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-premium">
                <h3 className="font-extrabold text-lg text-brand-navy mb-4">Doctor Registry</h3>
                {/* Search bar */}
                <div className="relative mb-4">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by name, phone, or email..."
                    value={doctorSearchQuery}
                    onChange={(e) => setDoctorSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs bg-slate-50"
                  />
                </div>
                <div className="space-y-3 max-h-[460px] overflow-y-auto pr-2">
                  {doctors.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">
                      {doctorSearchQuery ? `No doctors found matching "${doctorSearchQuery}"` : 'No doctors registered.'}
                    </p>
                  ) : (
                    doctors.map(doc => (
                      <div 
                        key={doc.id}
                        onClick={() => setSelectedDoctor(doc)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex justify-between items-center gap-4 ${selectedDoctor?.id === doc.id ? 'border-blue-500 bg-blue-50/10' : 'border-slate-100 hover:border-slate-200'}`}
                      >
                        <div>
                          <span className="font-bold text-slate-900 text-sm">{doc.full_name}</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">{doc.qualification} | Dept: {doc.department_name || 'Unassigned'}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusBadge(doc.status)}`}>
                          {doc.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Doctor Review Panel */}
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-premium">
                {selectedDoctor ? (
                  <div>
                    <h3 className="font-extrabold text-base text-brand-navy mb-1">{selectedDoctor.full_name}</h3>
                    <span className="text-xs text-slate-400 block mb-5">Professional Profile Review</span>

                    <div className="space-y-4 text-xs bg-slate-50 p-5 rounded-2xl border border-slate-100">
                      <div className="grid grid-cols-2 gap-y-2">
                        <span className="text-slate-400 font-semibold">Qualification:</span>
                        <span className="text-slate-800 font-bold">{selectedDoctor.qualification}</span>

                        <span className="text-slate-400 font-semibold">Specialization:</span>
                        <span className="text-slate-800 font-bold">{selectedDoctor.specialization}</span>

                        <span className="text-slate-400 font-semibold">Experience:</span>
                        <span className="text-slate-800 font-bold">{selectedDoctor.experience} Years</span>

                        <span className="text-slate-400 font-semibold">Phone:</span>
                        <span className="text-slate-800 font-bold">{selectedDoctor.phone}</span>

                        <span className="text-slate-400 font-semibold">Email:</span>
                        <span className="text-slate-800 font-bold">{selectedDoctor.email}</span>
                      </div>
                    </div>

                    {selectedDoctor.status === 'PENDING' ? (
                      <div className="mt-6 space-y-4">
                        {/* Placement Selector */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-500 mb-1.5">Assign Clinical Department Placement</label>
                          <select
                            value={approvalDeptId}
                            onChange={(e) => setApprovalDeptId(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white"
                          >
                            {departments.map(d => (
                              <option key={d.id} value={d.id}>{d.name}</option>
                            ))}
                          </select>
                        </div>
                        
                        <div className="flex gap-3">
                          <button
                            onClick={() => handleApproveDoctor(selectedDoctor.id, 'APPROVED')}
                            disabled={actionLoading}
                            className="flex-grow py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm flex items-center justify-center gap-1.5"
                          >
                            <ShieldCheck size={14} /> Approve Doctor & Place
                          </button>
                          <button
                            onClick={() => handleApproveDoctor(selectedDoctor.id, 'REJECTED')}
                            disabled={actionLoading}
                            className="px-4 py-3 bg-red-50 hover:bg-red-100 text-red-600 font-bold rounded-xl text-xs"
                          >
                            Decline Request
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-6 flex justify-end">
                        {selectedDoctor.status !== 'SUSPENDED' ? (
                          <button
                            onClick={() => handleApproveDoctor(selectedDoctor.id, 'SUSPENDED')}
                            className="px-4 py-2.5 rounded-xl border border-red-200 bg-red-50/20 text-red-600 hover:bg-red-50 font-bold text-xs"
                          >
                            Suspend Doctor Account
                          </button>
                        ) : (
                          <button
                            onClick={() => handleApproveDoctor(selectedDoctor.id, 'APPROVED')}
                            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-bold text-xs"
                          >
                            Approve Account
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-12 text-center text-xs text-slate-400">
                    Select a doctor profile registry to review qualifications and placement department.
                  </div>
                )}
              </div>

            </div>
          )}

          {/* Tab 4: Triage Case Assignment (Appointments) */}
          {activeTab === 'triage' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              
              {/* Triage Cases list */}
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-premium">
                <h3 className="font-extrabold text-lg text-brand-navy mb-4">Pending Case Triages</h3>
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                  {appointments.filter(a => a.status === 'SUBMITTED_TO_ADMIN').length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No pending triage appointments submitted.</p>
                  ) : (
                    appointments.filter(a => a.status === 'SUBMITTED_TO_ADMIN').map(appt => (
                      <div 
                        key={appt.id}
                        onClick={() => {
                          setSelectedAppt(appt);
                          const firstDeptId = departments[0]?.id || 1;
                          setTriageForm(f => ({ ...f, departmentId: firstDeptId.toString() }));
                          fetchDoctorsForTriage(firstDeptId, appt.preferred_date, appt.preferred_time);
                        }}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex justify-between items-center gap-4 ${selectedAppt?.id === appt.id ? 'border-blue-500 bg-blue-50/10' : 'border-slate-100 hover:border-slate-200'}`}
                      >
                        <div>
                          <span className="font-bold text-slate-950 text-sm">{appt.patient_name}</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">Reason: {appt.condition || appt.symptoms}</span>
                          <span className="text-[10px] text-amber-700 font-medium block">Suffering: {appt.suffering_days || appt.sufferingDays || 'N/A'}</span>
                          <span className="text-[10px] text-brand-navy font-semibold block mt-0.5">📅 {new Date(appt.preferred_date).toLocaleDateString()} at {appt.preferred_time}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${severityBadge(appt.severity)}`}>
                          {appt.severity}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Routing Form */}
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-premium">
                {selectedAppt ? (
                  <div>
                    <h3 className="font-extrabold text-base text-brand-navy mb-3">Triage Case Review & Doctor Assignment</h3>
                    
                    {/* Detailed Patient Review Card */}
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl mb-5 space-y-3">
                      <div className="flex justify-between items-start border-b border-slate-200 pb-3">
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-sm">{selectedAppt.patient_name}</h4>
                          <p className="text-[11px] text-slate-500 font-medium">
                            Patient ID: <span className="font-bold text-slate-700">{selectedAppt.patient_id_str || `#${selectedAppt.patient_id}`}</span> 
                            {selectedAppt.gender && ` • ${selectedAppt.gender}`}
                            {selectedAppt.dob && ` • Age ${new Date().getFullYear() - new Date(selectedAppt.dob).getFullYear()}`}
                            {selectedAppt.blood_group && ` • Blood: ${selectedAppt.blood_group}`}
                            {selectedAppt.phone && ` • 📞 ${selectedAppt.phone}`}
                          </p>
                        </div>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${severityBadge(selectedAppt.severity)}`}>
                          {selectedAppt.severity} Severity
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div className="p-2.5 bg-white rounded-xl border border-slate-100">
                          <span className="font-bold text-slate-400 block text-[10px] uppercase tracking-wider mb-0.5">Health Reason / Condition</span>
                          <span className="font-bold text-brand-navy">{selectedAppt.condition || selectedAppt.symptoms || 'General Consultation'}</span>
                        </div>
                        <div className="p-2.5 bg-white rounded-xl border border-slate-100">
                          <span className="font-bold text-slate-400 block text-[10px] uppercase tracking-wider mb-0.5">Duration of Suffering</span>
                          <span className="font-bold text-amber-700">⏱️ {selectedAppt.suffering_days || selectedAppt.sufferingDays || 'Not specified'}</span>
                        </div>
                        <div className="p-2.5 bg-white rounded-xl border border-slate-100">
                          <span className="font-bold text-slate-400 block text-[10px] uppercase tracking-wider mb-0.5">Reported Symptoms</span>
                          <span className="font-semibold text-slate-700">{selectedAppt.symptoms || 'None listed'}</span>
                        </div>
                        <div className="p-2.5 bg-white rounded-xl border border-slate-100">
                          <span className="font-bold text-slate-400 block text-[10px] uppercase tracking-wider mb-0.5">Requested Slot</span>
                          <span className="font-semibold text-blue-700">📅 {new Date(selectedAppt.preferred_date).toLocaleDateString()} at 🕐 {selectedAppt.preferred_time}</span>
                        </div>
                      </div>

                      {selectedAppt.description && (
                        <div className="p-2.5 bg-amber-50/60 border border-amber-100 rounded-xl text-xs">
                          <span className="font-bold text-amber-900 block text-[10px] uppercase tracking-wider mb-0.5">Patient Notes / Details</span>
                          <p className="text-amber-900 font-medium leading-relaxed">"{selectedAppt.description}"</p>
                        </div>
                      )}
                    </div>

                    <form onSubmit={handleTriageSubmit} className="space-y-5 text-xs">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-semibold text-slate-500 mb-1.5">Assign Clinical Department</label>
                          <select
                            value={triageForm.departmentId}
                            onChange={handleTriageDeptChange}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                          >
                            {departments.map(d => (
                              <option key={d.id} value={d.id}>{d.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-500 mb-1.5">Select Doctor (Availability Check)</label>
                          <select
                            value={triageForm.doctorId}
                            onChange={(e) => setTriageForm(f => ({ ...f, doctorId: e.target.value }))}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white font-medium text-xs"
                          >
                            {doctorsInSelectedDept.length === 0 ? (
                              <option value="">No doctors available in this department</option>
                            ) : (
                              doctorsInSelectedDept.map(d => {
                                const isSlotBusy = d.busy_slot_count > 0;
                                const isDateBusy = d.busy_date_count > 0;
                                let statusLabel = '🟢 Available';
                                if (isSlotBusy) {
                                  statusLabel = `🔴 BUSY at ${selectedAppt.preferred_time} (${d.busy_slot_count} booking)`;
                                } else if (isDateBusy) {
                                  statusLabel = `⚠️ (${d.busy_date_count} appointments on this date)`;
                                }
                                return (
                                  <option key={d.id} value={d.id}>
                                    {d.full_name} ({d.qualification}) — {statusLabel}
                                  </option>
                                );
                              })
                            )}
                          </select>
                          {doctorsInSelectedDept.find(d => d.id.toString() === triageForm.doctorId)?.busy_slot_count > 0 && (
                            <p className="text-[11px] font-bold text-red-600 mt-1.5 flex items-center gap-1">
                              ⚠️ Warning: Selected doctor has another appointment assigned during this slot! You can re-assign a different available doctor above.
                            </p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-500 mb-1.5">Routing Triage Comments</label>
                        <textarea
                          value={triageForm.comment}
                          onChange={(e) => setTriageForm(f => ({ ...f, comment: e.target.value }))}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent h-20 resize-none"
                          placeholder="e.g., Referred to Cardiology for diagnostic review."
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={actionLoading || !triageForm.doctorId}
                        className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md transition-all hover:scale-105 flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:hover:scale-100"
                      >
                        <Check size={16} /> Route Triage & Forward to Doctor
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="p-12 text-center text-xs text-slate-400">
                    Select a pending triage case from the list to route it to a department and doctor.
                  </div>
                )}
              </div>

            </div>
          )}

          {/* Tab 5: Prescription Audits */}
          {activeTab === 'prescriptions' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              
              {/* Prescriptions list */}
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-premium">
                <h3 className="font-extrabold text-lg text-brand-navy mb-4">Medication Approvals Awaiting Verification</h3>
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                  {prescriptions.filter(p => p.status === 'PENDING_ADMIN_APPROVAL').length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No prescriptions currently pending validation.</p>
                  ) : (
                    prescriptions.filter(p => p.status === 'PENDING_ADMIN_APPROVAL').map(p => (
                      <div 
                        key={p.id}
                        onClick={() => viewPrescriptionDetails(p)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex justify-between items-center gap-4 ${selectedPresc?.id === p.id ? 'border-blue-500 bg-blue-50/10' : 'border-slate-100 hover:border-slate-200'}`}
                      >
                        <div>
                          <span className="font-bold text-slate-900 text-sm">Patient: {p.patient_name}</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">Written by Dr. {p.doctor_name}</span>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-yellow-50 text-yellow-700 border border-yellow-100 animate-pulse">
                          Pending Approval
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Prescription Items Review Panel */}
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-premium">
                {selectedPresc ? (
                  <div>
                    <h3 className="font-extrabold text-base text-brand-navy mb-1">Medication Review</h3>
                    <p className="text-xs text-slate-400 mb-5">Written by Dr. {selectedPresc.doctor_name}</p>

                    <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
                      {selectedPrescItems.length === 0 ? (
                        <div className="h-20 flex items-center justify-center text-xs text-slate-400">Loading prescription lines...</div>
                      ) : (
                        selectedPrescItems.map(item => (
                          <div key={item.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex justify-between items-center text-xs text-left">
                            <div>
                              <span className="font-bold text-slate-800 text-sm">{item.medicine_name}</span>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                Dosage: {item.dosage} | Frequency: {item.frequency} | Duration: {item.duration}
                              </p>
                              {item.instructions && <p className="text-[9px] text-brand-gray mt-1">Note: {item.instructions}</p>}
                            </div>
                            <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[9px] font-bold text-slate-500">
                              {item.before_food ? 'Before Food' : 'After Food'}
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="flex gap-3 mt-6 pt-4 border-t border-slate-100">
                      <button
                        onClick={() => handlePrescResponse(selectedPresc.id, 'APPROVED')}
                        disabled={actionLoading}
                        className="flex-grow py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle size={14} /> Authorize & Release
                      </button>
                      <button
                        onClick={() => handlePrescResponse(selectedPresc.id, 'REJECTED')}
                        disabled={actionLoading}
                        className="px-4 py-3 bg-red-50 hover:bg-red-100 text-red-600 font-bold rounded-xl text-xs"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-12 text-center text-xs text-slate-400">
                    Select a prescription request from the list to audit medical doses.
                  </div>
                )}
              </div>

            </div>
          )}

          {/* Tab 6: System Audit Logs */}
          {activeTab === 'audit' && (
            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-premium">
              <h3 className="font-extrabold text-lg text-brand-navy mb-6">Database Modification Audits</h3>
              
              {auditLogs.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">No audit transactions logged.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-100">
                        <th className="py-3 font-semibold">Timestamp</th>
                        <th className="py-3 font-semibold">User (Email)</th>
                        <th className="py-3 font-semibold">Role</th>
                        <th className="py-3 font-semibold">Transaction Action</th>
                        <th className="py-3 font-semibold">Details / Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {auditLogs.map(log => (
                        <tr key={log.id} className="hover:bg-slate-50/50">
                          <td className="py-3 text-slate-400 whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                          <td className="py-3 font-bold text-slate-700">{log.user_email || 'System'}</td>
                          <td className="py-3 text-slate-400 uppercase font-semibold text-[10px]">{log.role}</td>
                          <td className="py-3 font-bold text-blue-600 text-[11px]">{log.action}</td>
                          <td className="py-3 text-slate-600 max-w-xs truncate" title={log.description}>{log.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-premium border border-slate-100 dark:border-slate-700 space-y-8 transition-colors duration-300">
              <div>
                <h3 className="text-lg font-extrabold text-brand-navy dark:text-white mb-1">Portal Settings</h3>
                <p className="text-slate-400 text-xs">Configure your display preference as the Hospital Administrator.</p>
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
            </div>
          )}

        </>
      )}

    </div>
  );
};

export default AdminDashboard;
