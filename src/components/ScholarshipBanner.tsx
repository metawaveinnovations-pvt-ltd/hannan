import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, CheckCircle2 } from 'lucide-react';
import { SCHOLARSHIP_CONFIG } from '../data/academy';

const SCHOLARSHIP_FEATURES = [
  '100+ Scholarship Seats Available',
  'Expert Instructors',
  'Online Zoom Classes',
  'Class Recordings',
  'Certificate Opportunities',
  'Internship Opportunities',
] as const;

interface ScholarshipBannerProps {
  variant?: 'home' | 'courses';
}

export function ScholarshipBanner({ variant = 'home' }: ScholarshipBannerProps) {
  const isHome = variant === 'home';

  return (
    <section
      id="scholarship"
      aria-labelledby="scholarship-heading"
      className="py-16 sm:py-24 bg-[#F5F5F3] border-y border-[#B8B8B5]/60"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-[#B8B8B5]/80 bg-white">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Editorial Narrative */}
            <div className="lg:col-span-7 p-6 sm:p-12 lg:p-14 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#414340]">
                  {SCHOLARSHIP_CONFIG.programTitle}
                </p>

                <h2
                  id="scholarship-heading"
                  className="mt-4 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#080808] text-balance"
                >
                  {isHome
                    ? 'Your Future Deserves an Opportunity.'
                    : 'Learn More. Pay Less. Achieve More.'}
                </h2>

                <p className="mt-4 font-display text-lg sm:text-xl font-semibold text-[#414340]">
                  {isHome
                    ? SCHOLARSHIP_CONFIG.highlight
                    : '100% Tuition Fee Scholarship for Selected Students'}
                </p>

                <p className="mt-4 max-w-xl text-base leading-relaxed text-[#414340]">
                  IDH is offering merit-based scholarship opportunities for motivated
                  students who want to develop valuable professional skills.
                </p>
              </div>

              {/* Cycle Status & Action */}
              <div className="mt-8 space-y-5 border-t border-[#B8B8B5]/50 pt-7">
                <div className="flex items-start gap-3 rounded-xl border border-[#B8B8B5]/60 bg-[#F5F5F3] p-4">
                  <CalendarClock
                    className="h-5 w-5 shrink-0 text-[#080808] mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="text-sm">
                    <p className="font-semibold text-[#080808]">
                      {SCHOLARSHIP_CONFIG.statusHeading}
                    </p>
                    <p className="mt-1 leading-relaxed text-[#414340]">
                      {SCHOLARSHIP_CONFIG.statusMessage}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <Link
                    to={
                      isHome
                        ? '/courses#scholarship'
                        : '/contact?course=Scholarship%20Inquiry'
                    }
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#080808] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#414340] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#080808]"
                  >
                    <span>
                      {isHome
                        ? SCHOLARSHIP_CONFIG.ctaLabelHome
                        : SCHOLARSHIP_CONFIG.ctaLabelCourses}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/contact?course=Scholarship%20Inquiry"
                    className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#414340] transition-colors hover:text-[#080808] sm:whitespace-nowrap"
                  >
                    Confirm Next Cycle With Admissions
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Charcoal-Black Specification Column */}
            <div className="lg:col-span-5 bg-[#080808] p-6 sm:p-12 lg:p-14 text-white flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#B8B8B5]">
                  Program Inclusions
                </p>
                <h3 className="mt-3 font-display text-xl font-semibold text-white">
                  What Selected Scholars Receive
                </h3>

                <ul className="mt-7 space-y-4">
                  {SCHOLARSHIP_FEATURES.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-3 border-b border-white/15 pb-3.5 last:border-b-0 last:pb-0"
                    >
                      <CheckCircle2
                        className="h-5 w-5 shrink-0 text-[#B8B8B5] mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium text-[#F5F5F3]">
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-10 border-t border-white/15 pt-5 text-xs text-[#B8B8B5]">
                Merit-based selection · Previous cycle closed{' '}
                <span className="tabular-nums font-semibold text-white">
                  {SCHOLARSHIP_CONFIG.lastSuppliedDeadline}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
