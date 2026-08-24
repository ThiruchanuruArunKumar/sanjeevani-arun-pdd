import React from 'react';
import { Link } from 'react-router-dom';
import { Stethoscope, Shield, Users, ArrowRight, Activity, Calendar, Lock } from 'lucide-react';

const Home = () => {
  return (
    <div className="bg-slate-50 min-h-[calc(100vh-80px)] flex flex-col justify-between overflow-x-hidden">
      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12 flex-grow flex flex-col items-center justify-center text-center">
        {/* Unified AI-Powered Healthcare Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-teal-200 bg-teal-50/50 text-teal-700 text-xs font-semibold tracking-wide mb-8 animate-bounce">
          <Activity size={14} className="text-teal-500 animate-pulse" />
          <span>Unified AI-Powered Healthcare Management Platform</span>
        </div>

        {/* Hero Slogan */}
        <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 tracking-tight leading-none max-w-4xl mb-6">
          One Patient. <span className="text-teal-500 text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-500">One Record.</span> <br />
          Everywhere.
        </h1>

        {/* Hero Subheading */}
        <p className="max-w-2xl text-base md:text-lg text-slate-500 font-medium leading-relaxed mb-12">
          Sanjeevani AI bridges hospitals, doctors, and patients under a single unified medical record system. 
          Seamless care continuity across physical walk-ins, digital consultations, and admin review workflows.
        </p>

        {/* Portals Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-5xl mt-4">
          
          {/* Card 1: Hospital Admin Portal */}
          <div className="bg-white rounded-3xl p-8 shadow-premium border border-slate-100 hover:border-teal-100 hover:-translate-y-2 hover:shadow-2xl transition-all duration-300 group flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50/50 rounded-bl-[100px] -z-10 group-hover:scale-125 transition-transform duration-300"></div>
            <div>
              <div className="h-14 w-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-6 group-hover:bg-blue-600 group-hover:text-white transition-colors duration-300 shadow-sm">
                <Shield size={26} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-3 text-left">Hospital Administrator</h3>
              <p className="text-slate-400 text-sm text-left leading-relaxed mb-6">
                Manage doctor registration approval, patient onboarding reviews, triage cases, allocate departments, and inspect secure system audit trails.
              </p>
            </div>
            <Link 
              to="/login?portal=admin" 
              className="inline-flex items-center text-sm font-semibold text-blue-600 hover:text-blue-700 gap-1.5 mt-auto group-hover:underline text-left"
            >
              Access Admin Board
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* Card 2: Doctor Portal */}
          <div className="bg-white rounded-3xl p-8 shadow-premium border border-slate-100 hover:border-teal-100 hover:-translate-y-2 hover:shadow-2xl transition-all duration-300 group flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-teal-50/50 rounded-bl-[100px] -z-10 group-hover:scale-125 transition-transform duration-300"></div>
            <div>
              <div className="h-14 w-14 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-6 group-hover:bg-teal-600 group-hover:text-white transition-colors duration-300 shadow-sm">
                <Stethoscope size={26} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-3 text-left">Doctor Portal</h3>
              <p className="text-slate-400 text-sm text-left leading-relaxed mb-6">
                Consult assigned patients, view authorized medical histories, submit digital prescriptions for approval, and review overall patient ratings.
              </p>
            </div>
            <Link 
              to="/login?portal=doctor" 
              className="inline-flex items-center text-sm font-semibold text-teal-600 hover:text-teal-700 gap-1.5 mt-auto group-hover:underline text-left"
            >
              Access Doctor Portal
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* Card 3: Patient Portal */}
          <div className="bg-white rounded-3xl p-8 shadow-premium border border-slate-100 hover:border-teal-100 hover:-translate-y-2 hover:shadow-2xl transition-all duration-300 group flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50/50 rounded-bl-[100px] -z-10 group-hover:scale-125 transition-transform duration-300"></div>
            <div>
              <div className="h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-6 group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-300 shadow-sm">
                <Users size={26} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-3 text-left">Patient Portal</h3>
              <p className="text-slate-400 text-sm text-left leading-relaxed mb-6">
                Register a new profile, link family members, configure privacy control levels, submit triage requests, and review clinical summary history.
              </p>
            </div>
            <Link 
              to="/login" 
              className="inline-flex items-center text-sm font-semibold text-emerald-600 hover:text-emerald-700 gap-1.5 mt-auto group-hover:underline text-left"
            >
              Access Patient Portal
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

        </div>
      </div>

      {/* Footer Section */}
      <footer className="bg-white border-t border-slate-100 py-6 text-center text-xs text-brand-gray">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Sanjeevani AI. All Rights Reserved. Built as a secure, cross-client clinical platform.</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
