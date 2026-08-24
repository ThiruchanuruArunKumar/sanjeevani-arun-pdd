import React from 'react';
import { X, ShieldAlert, Heart, Clipboard } from 'lucide-react';

const TermsAndConditionsModal = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-slate-100 dark:border-slate-700 max-h-[85vh] overflow-y-auto text-left transition-colors duration-300">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6 border-b border-slate-100 dark:border-slate-700 pb-4">
          <div>
            <h3 className="text-lg font-extrabold text-brand-navy dark:text-white">Terms and Conditions</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">Last Updated: August 2026</p>
          </div>
          <button 
            onClick={onClose} 
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-6 text-xs text-slate-600 dark:text-slate-300 leading-relaxed pr-2">
          
          <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 text-amber-800 dark:text-amber-300 rounded-2xl flex gap-3 items-start">
            <ShieldAlert size={20} className="flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">CRITICAL NOTICE: NOT FOR EMERGENCIES</span>
              <p className="mt-0.5">Sanjeevani AI is NOT an emergency response system. If you are experiencing a life-threatening medical emergency (e.g., severe chest pain, shortness of breath, heavy bleeding), please immediately contact your local emergency services (102 or 108) or report to the nearest hospital emergency room.</p>
            </div>
          </div>

          <div>
            <h4 className="font-bold text-slate-800 dark:text-white mb-2 flex items-center gap-1.5">
              <Heart size={14} className="text-emerald-500" />
              1. AI Decision-Support Safety Rules
            </h4>
            <p>
              Sanjeevani AI uses machine learning models to assist administrative routing (department suggestion) and summaries. All AI outputs are classified strictly as <strong>"Decision-Support Information"</strong> for licensed clinical practitioners. 
              Diagnostic assertions and treatment plans are the sole clinical responsibility of the assigned doctor. The platform does not replace professional medical judgment.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-slate-800 dark:text-white mb-2 flex items-center gap-1.5">
              <Clipboard size={14} className="text-emerald-500" />
              2. Medical Record Privacy and Sharing Controls
            </h4>
            <p>
              Your clinical summaries and medical history are encrypted and strictly protected. By linking family members, you explicitly agree that:
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Connections do not automatically unlock access to files.</li>
              <li>You retain granular toggle authority to grant or revoke visit history or prescription views.</li>
              <li>Connected members can only inspect shared logs while the consent toggles remain active in the system.</li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-slate-800 dark:text-white mb-2">3. Prescription Verification</h4>
            <p>
              Prescriptions drafted by doctors must undergo verification review by the Hospital Administrator. Medications will not be released to patient records until they are explicitly set to the <strong>APPROVED</strong> status in the database.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-slate-800 dark:text-white mb-2">4. User Accountability</h4>
            <p>
              You agree to provide accurate and truthful information upon registration. Providing false biographical data or attempting to bypass role permissions is a violation of these terms and will result in immediate account suspension by the Hospital Administrator.
            </p>
          </div>

        </div>

        {/* Footer */}
        <div className="mt-8 border-t border-slate-100 dark:border-slate-700 pt-5 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-brand-navy hover:bg-slate-800 text-white rounded-xl font-bold text-xs shadow-md transition-all hover:scale-105"
          >
            I Understand
          </button>
        </div>

      </div>
    </div>
  );
};

export default TermsAndConditionsModal;
