import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';

export const FAQ: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const faqs = [
    {
      q: 'What courses does eLearn offer?',
      a: 'eLearn specializes in professional Creative & AI training: Adobe Photoshop, CapCut Video Editing, Adobe Premiere Pro, After Effects Motion Graphics & VFX, AI Prompt Engineering, and Building AI Software & Autonomous Agents.',
    },
    {
      q: 'Are the courses suitable for beginners?',
      a: 'Yes. Every course starts from the interface fundamentals and gradually advances to high-end photo retouching, cinematic color grading, VFX compositing, and deploying AI applications.',
    },
    {
      q: 'How does payment work?',
      a: 'We accept bKash and Nagad mobile payments. Simply send payment to our merchant number and submit your transaction ID for verification.',
    },
    {
      q: 'Do I receive a certificate upon completion?',
      a: 'Yes. After completing all video lessons in your curriculum, an authentic digital certificate with an online verifiable ID will be generated on your dashboard.',
    },
    {
      q: 'Are the video lessons pre-recorded or live?',
      a: 'All courses are self-paced pre-recorded high-definition sessions that you can access 24/7 with lifetime validity. We also hold live weekly mentor Q&A webinars.',
    },
    {
      q: 'What if I need help while doing a project?',
      a: 'You can submit questions in the lesson Q&A tab or contact our dedicated instructor support team over WhatsApp and email.',
    },
  ];

  return (
    <div className="flex-1 bg-slate-50 py-12 md:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        <div className="text-center space-y-2">
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Frequently Asked Questions
          </h1>
          <p className="text-slate-600 text-sm">
            Everything you need to know about our Creative &amp; AI curriculums and learning platform.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="bg-white rounded-xl border border-slate-200 overflow-hidden transition-all shadow-sm"
            >
              <button
                type="button"
                onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                className="w-full flex items-center justify-between p-5 text-left text-sm font-bold text-slate-900 hover:text-brand-600"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                    openIdx === idx ? 'rotate-180 text-brand-600' : ''
                  }`}
                />
              </button>
              {openIdx === idx && (
                <div className="px-5 pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>

      </div>
    </div>
  );
};
