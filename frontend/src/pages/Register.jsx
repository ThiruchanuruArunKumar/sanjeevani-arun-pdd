import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { CheckCircle, AlertCircle, Users, Stethoscope, ArrowLeft } from 'lucide-react';
import TermsAndConditionsModal from '../components/TermsAndConditionsModal';

const Register = () => {
  const { registerPatient, registerDoctor } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // 'patient' or 'doctor'
  const [portal, setPortal] = useState('patient');
  const [departments, setDepartments] = useState([]);
  
  // Registration Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  
  // Patient specific fields
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');
  const [address, setAddress] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [bloodGroup, setBloodGroup] = useState('A+');

  // Doctor specific fields
  const [qualification, setQualification] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [experience, setExperience] = useState('');
  const [preferredDepartmentId, setPreferredDepartmentId] = useState('');

  // Status indicators
  const [isSuccess, setIsSuccess] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Terms and conditions states (default to true so registration proceeds smoothly)
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [showTermsModal, setShowTermsModal] = useState(false);

  useEffect(() => {
    // Read URL preselection
    const urlPortal = searchParams.get('portal');
    if (urlPortal && ['patient', 'doctor'].includes(urlPortal)) {
      setPortal(urlPortal);
    }

    // Fetch active departments for doctor preferred department dropdown
    const fetchDepartments = async () => {
      const fallbackDepts = [
        { id: 1, name: 'General Medicine' },
        { id: 2, name: 'Cardiology' },
        { id: 3, name: 'Neurology' },
        { id: 4, name: 'Orthopedics' },
        { id: 5, name: 'Dermatology' },
        { id: 6, name: 'Pediatrics' },
        { id: 7, name: 'Gynecology' },
        { id: 8, name: 'ENT' }
      ];

      try {
        const res = await api.get('/departments');
        const activeDepts = (res.data || []).filter(d => d.is_active !== false);
        if (activeDepts.length > 0) {
          setDepartments(activeDepts);
          setPreferredDepartmentId(activeDepts[0].id.toString());
        } else {
          setDepartments(fallbackDepts);
          setPreferredDepartmentId('1');
        }
      } catch (error) {
        console.error('Error fetching departments list:', error);
        setDepartments(fallbackDepts);
        setPreferredDepartmentId('1');
      }
    };
    fetchDepartments();
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    
    if (!agreeTerms) {
      setErrorMsg('You must read and agree to the Terms and Conditions to request registration.');
      return;
    }
    
    setLoading(true);

    try {
      if (portal === 'patient') {
        const res = await registerPatient({
          email,
          password,
          fullName,
          dob,
          gender,
          phone,
          address,
          emergencyContact,
          bloodGroup
        });
        setSuccessMsg(res.data.message);
      } else {
        const res = await registerDoctor({
          email,
          password,
          fullName,
          phone,
          qualification,
          specialization,
          experience: parseInt(experience) || 0,
          preferredDepartmentId: preferredDepartmentId ? (parseInt(preferredDepartmentId) || 1) : 1
        });
        setSuccessMsg(res.data.message);
      }
      setIsSuccess(true);
    } catch (err) {
      console.error('Registration failed:', err);
      setErrorMsg(err.response?.data?.message || 'Registration failed. Please check inputs.');
    } finally {
      setLoading(false);
    }
  };

  const getThemeColor = () => {
    if (portal === 'doctor') return { bg: 'bg-teal-600', hover: 'hover:bg-teal-700', text: 'text-teal-600', focus: 'focus:ring-teal-500' };
    return { bg: 'bg-emerald-600', hover: 'hover:bg-emerald-700', text: 'text-emerald-600', focus: 'focus:ring-emerald-500' };
  };

  const theme = getThemeColor();

  if (isSuccess) {
    return (
      <div className="min-h-[calc(100vh-80px)] flex items-center justify-center bg-slate-50 px-4 py-12">
        <div className="max-w-md w-full bg-white p-10 rounded-3xl shadow-premium border border-slate-100 text-center">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={36} className="animate-bounce" />
          </div>
          <h2 className="text-2xl font-extrabold text-brand-navy mb-4">Registration Pending</h2>
          <p className="text-slate-500 text-sm leading-relaxed mb-8">{successMsg}</p>
          <div className="bg-slate-50 p-4 rounded-2xl text-xs text-brand-gray text-left mb-8 border border-slate-100">
            <h4 className="font-bold text-brand-navy mb-1.5 flex items-center gap-1.5">
              <AlertCircle size={14} className="text-amber-500" />
              What happens next?
            </h4>
            <p>1. The Hospital Administrator will review your submitted profile details.</p>
            <p className="mt-1">2. Upon verification, your account will be marked as APPROVED.</p>
            <p className="mt-1">3. You will receive a notification and can then log in securely.</p>
          </div>
          <Link
            to="/login"
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm text-white shadow-md transition-all hover:scale-105 ${theme.bg} ${theme.hover}`}
          >
            <ArrowLeft size={16} />
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-xl w-full bg-white p-10 rounded-3xl shadow-premium border border-slate-100">
        
        {/* Toggle between Patient / Doctor */}
        <div className="flex justify-center mb-8 border-b border-slate-100 pb-4">
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl w-full max-w-xs">
            <button
              onClick={() => { setPortal('patient'); setErrorMsg(''); }}
              className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${portal === 'patient' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <Users size={14} />
              Patient
            </button>
            <button
              onClick={() => { setPortal('doctor'); setErrorMsg(''); }}
              className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${portal === 'doctor' ? 'bg-white text-teal-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <Stethoscope size={14} />
              Doctor
            </button>
          </div>
        </div>

        <div className="text-center mb-8">
          <h2 className="text-2xl font-extrabold text-brand-navy">
            Create {portal === 'doctor' ? 'Doctor Portal' : 'Patient'} Account
          </h2>
          <p className="text-slate-400 text-xs mt-1.5">Submit registration requests for Hospital Administrator review.</p>
        </div>

        {errorMsg && (
          <div className="p-4 mb-6 rounded-2xl bg-red-50 text-red-800 border border-red-200 flex items-start gap-3 text-xs leading-normal">
            <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Registration Failure</span>
              <p className="mt-0.5">{errorMsg}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Common Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm transition-all ${theme.focus}`}
                placeholder="e.g., Jane Doe"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm transition-all ${theme.focus}`}
                placeholder="e.g., 9876543210"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm transition-all ${theme.focus}`}
                placeholder="e.g., name@example.com"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm transition-all ${theme.focus}`}
                placeholder="Minimum 6 characters"
                minLength="6"
              />
            </div>
          </div>

          {/* Patient Specific Fields */}
          {portal === 'patient' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Date of Birth</label>
                  <input
                    type="date"
                    required
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm transition-all ${theme.focus}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm bg-white transition-all ${theme.focus}`}
                  >
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Blood Group</label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm bg-white transition-all ${theme.focus}`}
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
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Permanent Address</label>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm transition-all h-20 resize-none ${theme.focus}`}
                  placeholder="Street address, City, Pincode"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Emergency Contact Number</label>
                <input
                  type="tel"
                  required
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm transition-all ${theme.focus}`}
                  placeholder="e.g., Parent/Spouse number"
                />
              </div>
            </>
          )}

          {/* Doctor Specific Fields */}
          {portal === 'doctor' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Qualification</label>
                  <input
                    type="text"
                    required
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm transition-all ${theme.focus}`}
                    placeholder="e.g., MD, DM, MS"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Specialization</label>
                  <input
                    type="text"
                    required
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm transition-all ${theme.focus}`}
                    placeholder="e.g., Cardiologist"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">Experience (Years)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm transition-all ${theme.focus}`}
                    placeholder="e.g., 5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Preferred Primary Department</label>
                <select
                  value={preferredDepartmentId}
                  onChange={(e) => setPreferredDepartmentId(e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm bg-white transition-all ${theme.focus}`}
                >
                  {departments.length === 0 ? (
                    <option value="">No departments available</option>
                  ) : (
                    departments.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))
                  )}
                </select>
              </div>
            </>
          )}

          {/* Terms checkbox */}
          <div className="flex items-center gap-2 mt-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <input
              type="checkbox"
              id="agreeTerms"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              className={`h-4 w-4 border-slate-300 rounded ${portal === 'doctor' ? 'text-teal-600 focus:ring-teal-500' : 'text-emerald-600 focus:ring-emerald-500'}`}
            />
            <label htmlFor="agreeTerms" className="cursor-pointer">
              I have read and agree to the{' '}
              <button
                type="button"
                onClick={() => setShowTermsModal(true)}
                className={`underline font-bold ${theme.text}`}
              >
                Terms and Conditions
              </button>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 px-4 border border-transparent rounded-xl text-sm font-bold text-white transition-all shadow-md mt-6 flex items-center justify-center gap-2 ${theme.bg} ${theme.hover} hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100`}
          >
            {loading ? (
              <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              'Submit Registration Request'
            )}
          </button>
        </form>

        <TermsAndConditionsModal isOpen={showTermsModal} onClose={() => setShowTermsModal(false)} />

        <div className="text-center mt-6 pt-4 border-t border-slate-100">
          <span className="text-xs text-slate-400">
            Already have an account?{' '}
            <Link 
              to={`/login?portal=${portal}`} 
              className={`font-semibold hover:underline ${theme.text}`}
            >
              Log in here
            </Link>
          </span>
        </div>

      </div>
    </div>
  );
};

export default Register;
