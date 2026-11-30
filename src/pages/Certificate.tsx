import React, { useState } from 'react';
import { Award, CheckCircle, Search, ShieldCheck, XCircle } from 'lucide-react';
import { api } from '../services/api';
import { Button } from '../components/common/Button';

export const Certificate: React.FC = () => {
  const [certId, setCertId] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    valid: boolean;
    name?: string;
    course?: string;
    issuedDate?: string;
    certificateId?: string;
    message?: string;
  } | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certId.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await api.verifyCertificate(certId.trim());
      setResult(res);
    } catch (err: any) {
      setResult({ valid: false, message: err.message || 'Verification service error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-slate-50 py-12 md:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex p-3 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200">
            <Award className="w-8 h-8" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Certificate Authenticity Verification
          </h1>
          <p className="text-slate-600 text-sm max-w-xl mx-auto">
            Verify credentials and digital certificates issued by the eLearn Creative &amp; AI training platform.
          </p>
        </div>

        {/* Verification Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-6">
          <form onSubmit={handleVerify} className="space-y-4">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Enter Certificate Identification Number
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={certId}
                onChange={(e) => setCertId(e.target.value)}
                placeholder="e.g. EL-2025-001234 or course code"
                required
                className="flex-1 px-4 py-3 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-brand-500 uppercase font-mono tracking-wider"
              />
              <Button type="submit" variant="primary" size="lg" isLoading={loading} leftIcon={<Search className="w-4 h-4" />}>
                Verify Certificate
              </Button>
            </div>
            <p className="text-xs text-slate-400">
              Unique certificate IDs can be located at the bottom-left corner of the issued PDF credential.
            </p>
          </form>

          {/* Verification Results */}
          {result && (
            <div className="pt-6 border-t border-slate-100">
              {result.valid ? (
                <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-base">
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                    <span>Certificate Verified as Authentic</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-emerald-900 pt-2 border-t border-emerald-200/60 font-medium">
                    <p><span className="text-emerald-700">Recipient Name:</span> <strong>{result.name}</strong></p>
                    <p><span className="text-emerald-700">Course Title:</span> <strong>{result.course}</strong></p>
                    <p><span className="text-emerald-700">Issued Date:</span> <strong>{result.issuedDate}</strong></p>
                    <p><span className="text-emerald-700">Certificate ID:</span> <strong className="font-mono">{result.certificateId}</strong></p>
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-xl bg-red-50 border border-red-200 flex items-center gap-3 text-red-800 text-sm">
                  <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                  <div>
                    <h4 className="font-bold">Certificate Record Not Found</h4>
                    <p className="text-xs text-red-700 mt-0.5">
                      {result.message || 'No active completion record was found matching this certificate identifier.'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
          <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-2">
            <ShieldCheck className="w-6 h-6 text-brand-600 mx-auto" />
            <h4 className="font-bold text-slate-900 text-sm">Tamper-Proof</h4>
            <p className="text-xs text-slate-500">Every certificate is tied to verifiable lesson completion records.</p>
          </div>
          <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-2">
            <Award className="w-6 h-6 text-amber-500 mx-auto" />
            <h4 className="font-bold text-slate-900 text-sm">Lifetime Validity</h4>
            <p className="text-xs text-slate-500">Share with global employers, LinkedIn profiles, and resumes.</p>
          </div>
          <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-2">
            <CheckCircle className="w-6 h-6 text-emerald-600 mx-auto" />
            <h4 className="font-bold text-slate-900 text-sm">Industry Verified</h4>
            <p className="text-xs text-slate-500">Demonstrates mastery of creative, video &amp; AI engineering standards.</p>
          </div>
        </div>

      </div>
    </div>
  );
};
