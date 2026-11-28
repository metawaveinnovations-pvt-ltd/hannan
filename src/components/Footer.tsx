import { Link } from 'react-router-dom';
import { Phone, MessageCircle, ArrowUpRight } from 'lucide-react';
import { ACADEMY_INFO, CONTACT_PHONES, COURSES } from '../data/academy';
import { IdhBrandMark } from './IdhBrandMark';

const FOOTER_PROGRAMS = [
  { label: 'Graphic Design', slug: 'graphic-design' },
  { label: 'Artificial Intelligence', slug: 'foundation-of-ai' },
  { label: 'Python Programming', slug: 'python-programming' },
  { label: 'Web Development', slug: 'web-design-with-ai' },
  { label: 'Digital Marketing', slug: 'digital-marketing' },
  { label: 'English Language', slug: 'english-language-program' },
  { label: 'Cyber Security', slug: 'cyber-security' },
] as const;

export function Footer() {
  return (
    <footer className="bg-[#080808] text-white border-t border-white/15">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-10 sm:pt-20 sm:pb-12">
        <div className="grid grid-cols-1 gap-10 sm:gap-12 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <Link
              to="/"
              className="inline-flex max-w-full items-center gap-3.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8B8B5]"
            >
              <IdhBrandMark variant="light" className="h-11 w-12 shrink-0" />
              <div>
                <p className="font-display text-lg font-bold tracking-tight text-white">
                  {ACADEMY_INFO.name}
                </p>
                <p className="text-xs font-medium tracking-wide text-[#B8B8B5]">
                  {ACADEMY_INFO.tagline}
                </p>
              </div>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-[#B8B8B5]">
              {ACADEMY_INFO.description}
            </p>

            <p className="text-xs font-medium tracking-wide text-[#B8B8B5]/80">
              Established {ACADEMY_INFO.establishedDate} · {ACADEMY_INFO.country}
            </p>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-widest text-[#B8B8B5]">
              Quick Links
            </h3>
            <ul className="mt-5 space-y-3 text-sm">
              {[
                { label: 'Home', to: '/' },
                { label: 'About', to: '/about' },
                { label: 'Courses', to: '/courses' },
                { label: 'Internship', to: '/internship' },
                { label: 'Contact', to: '/contact' },
                { label: 'Academy Portal', to: '/portal' },
              ].map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-[#F5F5F3] transition-colors hover:text-[#B8B8B5] focus-visible:outline-2 focus-visible:outline-[#B8B8B5]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Our Programs */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-widest text-[#B8B8B5]">
              Our Programs
            </h3>
            <ul className="mt-5 space-y-2.5 text-sm">
              {FOOTER_PROGRAMS.map((program) => {
                const matched = COURSES.find((c) => c.slug === program.slug);
                return (
                  <li key={program.slug}>
                    <Link
                      to={`/courses?course=${matched ? matched.slug : program.slug}`}
                      className="text-[#F5F5F3] transition-colors hover:text-[#B8B8B5] focus-visible:outline-2 focus-visible:outline-[#B8B8B5]"
                    >
                      {program.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-widest text-[#B8B8B5]">
              Contact
            </h3>
            <div className="mt-5 space-y-3.5">
              {CONTACT_PHONES.map((phone) => (
                <div
                  key={phone.id}
                  className="rounded-xl border border-[#414340] bg-[#414340]/25 p-4 transition-colors hover:border-[#B8B8B5]/60"
                >
                  <a
                    href={phone.telHref}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-white tabular-nums transition-colors hover:text-[#B8B8B5]"
                  >
                    <Phone className="h-4 w-4 text-[#B8B8B5]" aria-hidden="true" />
                    <span>{phone.display}</span>
                  </a>
                  <div className="mt-2">
                    <a
                      href={phone.whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B8B8B5] transition-colors hover:text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                      <span>Chat on WhatsApp</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 sm:mt-16 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-8 text-xs text-[#B8B8B5] sm:flex-row sm:items-center">
          <p>© 2026 Innovative Design Hub. All Rights Reserved.</p>
          <p className="text-[#B8B8B5]">
            100% Online Live Sessions · Practical Skill Development
          </p>
        </div>
      </div>
    </footer>
  );
}
