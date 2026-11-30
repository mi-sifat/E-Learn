import React from 'react';
import { useLocation } from 'react-router-dom';

export const Legal: React.FC = () => {
  const location = useLocation();
  const path = location.pathname;

  let title = 'Terms of Service';
  if (path.includes('privacy')) title = 'Privacy Policy';
  if (path.includes('refund')) title = 'Refund Policy';

  return (
    <div className="flex-1 bg-slate-50 py-12 md:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        <h1 className="text-3xl font-black text-slate-900">{title}</h1>
        <p className="text-xs text-slate-400">Last updated: November 2026</p>

        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-6 text-sm text-slate-700 leading-relaxed">
          {path.includes('privacy') ? (
            <>
              <h3 className="font-bold text-slate-900 text-base">1. Information We Collect</h3>
              <p>We collect your name, email address, phone number, and authenticated Google account identity when you register on eLearn.</p>
              <h3 className="font-bold text-slate-900 text-base">2. How We Use Information</h3>
              <p>Your details are used strictly to grant course access, track your lesson progression, and generate your verifiable credentials.</p>
              <h3 className="font-bold text-slate-900 text-base">3. Data Security</h3>
              <p>We do not store plain-text passwords. All authentication credentials are encrypted using cryptographic PBKDF2 hashing with unique salts.</p>
            </>
          ) : path.includes('refund') ? (
            <>
              <h3 className="font-bold text-slate-900 text-base">1. 7-Day Money Back Guarantee</h3>
              <p>If you are not satisfied with your course purchase, you may request a refund within 7 days of enrollment, provided you have watched less than 20% of the lessons.</p>
              <h3 className="font-bold text-slate-900 text-base">2. Refund Processing</h3>
              <p>Refunds are returned via the original payment method (bKash or Nagad) within 3-5 business days upon administrative verification.</p>
            </>
          ) : (
            <>
              <h3 className="font-bold text-slate-900 text-base">1. Agreement to Terms</h3>
              <p>By accessing eLearn, you agree to comply with our academic honor code and course material terms.</p>
              <h3 className="font-bold text-slate-900 text-base">2. Intellectual Property</h3>
              <p>All video lessons, project families, CAD files, and materials are the intellectual property of eLearn and Al Masum Tamim. Redistribution or unauthorized resale is strictly prohibited.</p>
            </>
          )}
        </div>

      </div>
    </div>
  );
};
