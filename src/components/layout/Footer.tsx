import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Globe, PlayCircle, Share2 } from 'lucide-react';
import { api } from '../../services/api';
import { Category, CMSContent } from '../../types';

export const Footer: React.FC = () => {
  const [cms, setCms] = useState<CMSContent | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    Promise.all([
      api.getCmsContent().catch(() => ({ success: false, content: null })),
      api.getCategories().catch(() => ({ success: false, categories: [] })),
    ]).then(([cmsRes, catRes]) => {
      if (cmsRes.success && cmsRes.content) setCms(cmsRes.content);
      if (catRes.success && Array.isArray(catRes.categories)) {
        setCategories(catRes.categories.slice(0, 6));
      }
    });
  }, []);

  const branding = cms?.branding;
  const footer = cms?.footer;
  const siteName = branding?.site_name || 'E_Learn';
  const logoUrl = branding?.logo_url || '/assets/images/elearn-logo.png';
  const description =
    footer?.description ||
    'Empowering creative designers, video editors, BIM specialists, and future AI engineers with practical, project-based online education.';
  const copyrightText =
    footer?.copyright_text || `© ${new Date().getFullYear()} ${siteName}. All Rights Reserved.`;

  return (
    <footer className="bg-[#171717] text-neutral-300 border-t border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link to="/" className="inline-block bg-white px-3 py-1.5 rounded-lg">
              <img
                src={logoUrl}
                alt={`${siteName} Logo`}
                className="h-9 w-auto object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/assets/images/elearn-logo.png';
                }}
              />
            </Link>
            <p className="text-sm text-neutral-400 leading-relaxed">{description}</p>
            <div className="flex items-center gap-2.5 pt-1">
              {branding?.facebook_url && (
                <a
                  href={branding.facebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="w-9 h-9 rounded-lg bg-neutral-800 hover:bg-[#D62828] text-neutral-300 hover:text-white flex items-center justify-center transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                </a>
              )}
              {branding?.youtube_url && (
                <a
                  href={branding.youtube_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="w-9 h-9 rounded-lg bg-neutral-800 hover:bg-[#D62828] text-neutral-300 hover:text-white flex items-center justify-center transition-colors"
                >
                  <PlayCircle className="w-4 h-4" />
                </a>
              )}
              {branding?.linkedin_url && (
                <a
                  href={branding.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="w-9 h-9 rounded-lg bg-neutral-800 hover:bg-[#D62828] text-neutral-300 hover:text-white flex items-center justify-center transition-colors"
                >
                  <Globe className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Quick Navigation */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Quick Navigation
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/courses" className="hover:text-white transition-colors">Browse All Courses</Link></li>
              <li><Link to="/memberships" className="hover:text-white transition-colors">Membership Plans</Link></li>
              <li><Link to="/certificate" className="hover:text-white transition-colors">Verify Certificate</Link></li>
              <li><Link to="/about" className="hover:text-white transition-colors">About {siteName}</Link></li>
              <li><Link to="/faq" className="hover:text-white transition-colors">Help &amp; FAQs</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact Support</Link></li>
            </ul>
          </div>

          {/* Course Categories (DB-Driven) */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Course Categories
            </h4>
            <ul className="space-y-2.5 text-sm">
              {categories.length > 0 ? (
                categories.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      to={`/courses?category=${encodeURIComponent(cat.name)}`}
                      className="hover:text-white transition-colors"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))
              ) : (
                <>
                  <li><Link to="/courses" className="hover:text-white transition-colors">Graphic Design</Link></li>
                  <li><Link to="/courses" className="hover:text-white transition-colors">Video Editing</Link></li>
                  <li><Link to="/courses" className="hover:text-white transition-colors">AI Engineering</Link></li>
                </>
              )}
            </ul>
          </div>

          {/* Policies & Contact */}
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
                Contact &amp; Support
              </h4>
              <ul className="space-y-2.5 text-sm text-neutral-400">
                <li className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#D62828] shrink-0" />
                  <span>{branding?.primary_phone || '+880 1700-000000'}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#D62828] shrink-0" />
                  <span>{branding?.support_email || 'support@elearnbd.com'}</span>
                </li>
                {footer?.address && (
                  <li className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-[#D62828] shrink-0" />
                    <span>{footer.address}</span>
                  </li>
                )}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2.5">
                Legal &amp; Policies
              </h4>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
                <Link to="/privacy" className="hover:text-white transition-colors">Privacy</Link>
                <Link to="/refund" className="hover:text-white transition-colors">Refund Policy</Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-500">
          <p>{copyrightText}</p>
          <p>{branding?.tagline || 'Professional Online Learning Platform'}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
