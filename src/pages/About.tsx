import React, { useEffect, useState } from 'react';
import { BookOpen, ShieldCheck, Users } from 'lucide-react';
import { api, PublicStats } from '../services/api';

export const About: React.FC = () => {
  const [stats, setStats] = useState<PublicStats | null>(null);

  useEffect(() => {
    api.getStats().then((res) => {
      if (res.success && res.stats) setStats(res.stats);
    }).catch(() => {});
  }, []);

  return (
    <div className="flex-1 bg-slate-50 py-12 md:py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#D62828] bg-red-50 border border-red-100 px-3.5 py-1.5 rounded-full">
            Our Mission
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
            Creative &amp; AI Education for Modern Digital Careers
          </h1>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            eLearn is dedicated to providing graphic designers, video editors, and aspiring AI developers in Bangladesh with hands-on, production-grade training.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-sm space-y-6 text-slate-700 text-sm sm:text-base leading-relaxed">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Empowering Future Creative &amp; AI Specialists
          </h2>
          <p>
            Established in 2024, eLearn was created by seasoned creative directors and AI engineers who noticed a significant gap between basic theoretical tutorials and the real-world workflows required by global agencies and freelance clients.
          </p>
          <p>
            Rather than generic theory, our courses center on real YouTube &amp; commercial video editing, brand retouching, motion graphics VFX, prompt engineering, and building production-ready AI software and agents.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-slate-200">
            <div className="text-center p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <Users className="w-6 h-6 text-[#D62828] mx-auto" />
              <p className="text-2xl font-extrabold text-slate-900">
                {stats ? stats.totalStudents.toLocaleString('en-US') : '—'}
              </p>
              <p className="text-xs font-medium text-slate-500">Registered Students</p>
            </div>
            <div className="text-center p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <BookOpen className="w-6 h-6 text-[#D62828] mx-auto" />
              <p className="text-2xl font-extrabold text-slate-900">
                {stats ? `${stats.totalLessons} Lessons` : '—'}
              </p>
              <p className="text-xs font-medium text-slate-500">
                Across {stats ? stats.publishedCourses : '—'} Courses
              </p>
            </div>
            <div className="text-center p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <ShieldCheck className="w-6 h-6 text-[#D62828] mx-auto" />
              <p className="text-2xl font-extrabold text-slate-900">100%</p>
              <p className="text-xs font-medium text-slate-500">Lifetime Classroom Access</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
