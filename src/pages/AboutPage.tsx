import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Lightbulb,
  Target,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import {
  ACADEMY_COMMITMENTS,
  ACADEMY_INFO,
  FACULTY_MEMBERS,
  TEACHING_PHILOSOPHY,
} from '../data/academy';
import { usePageMeta } from '../hooks/usePageMeta';
import { FacultyShowcaseFrame } from '../components/FacultyShowcaseFrame';
import { ClosingCta } from '../components/ClosingCta';

const PHILOSOPHY_ICONS = [Lightbulb, Compass, Target, TrendingUp];

export function AboutPage() {
  usePageMeta({
    title: 'About Us — Innovative Design Hub (IDH)',
    description:
      'Learn about Innovative Design Hub (IDH), established 29 July 2024. Meet our seven faculty mentors, mission, vision, and teaching philosophy.',
  });

  return (
    <div>
      {/* Section 1: About Hero */}
      <section className="bg-white pt-12 pb-16 sm:pt-16 sm:pb-24 border-b border-[#B8B8B5]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#414340]">
                About Innovative Design Hub
              </p>
              <h1 className="mt-4 font-display text-[clamp(1.9rem,4vw,3.5rem)] font-extrabold leading-[1.1] tracking-tight text-[#080808] text-balance">
                Empowering Minds. Shaping Futures.
              </h1>
              <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-[#414340]">
                Innovative Design Hub is committed to making quality skill-based
                education accessible, practical, and career-focused.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#B8B8B5]/60 pt-5 text-sm">
                <div>
                  <span className="text-[#414340]">Established: </span>
                  <span className="font-semibold text-[#080808] tabular-nums">
                    {ACADEMY_INFO.establishedDate}
                  </span>
                </div>
                <span aria-hidden="true" className="text-[#B8B8B5]">
                  |
                </span>
                <div>
                  <span className="text-[#414340]">Location: </span>
                  <span className="font-semibold text-[#080808]">
                    {ACADEMY_INFO.country} (100% Online)
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <FacultyShowcaseFrame variant="leadership" />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Our Story */}
      <section className="bg-[#F5F5F3] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-4">
              <p className="text-xs font-semibold tracking-wide text-[#414340]">
                Our Story
              </p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#080808] text-balance">
                The Vision Behind IDH
              </h2>
              <div className="mt-6 inline-flex flex-col border-t border-[#B8B8B5] pt-4">
                <span className="text-xs font-medium text-[#414340]">
                  Established
                </span>
                <span className="mt-1 font-display text-lg font-bold text-[#080808] tabular-nums">
                  {ACADEMY_INFO.establishedDate}
                </span>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-6 text-base sm:text-lg leading-relaxed text-[#080808]">
              <p>
                Innovative Design Hub (IDH) was established with a vision to
                empower individuals through creative education, digital skills,
                and modern technology.
              </p>
              <p className="text-[#414340]">
                Our goal is to bridge the gap between traditional education and
                practical industry requirements by providing accessible learning
                opportunities and expert guidance.
              </p>
              <p className="text-[#414340]">
                We believe every student deserves the opportunity to discover
                their potential, develop valuable skills, and build a successful
                future.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Mission & Vision (Split-Screen Composition) */}
      <section aria-label="Mission and Vision" className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-[#B8B8B5]/60 lg:grid-cols-2">
            {/* Mission */}
            <div className="bg-white p-6 sm:p-12 lg:p-14 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#414340]">
                  Our Mission
                </p>
                <h3 className="mt-4 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#080808]">
                  Accessible, Practical Skill Development
                </h3>
                <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#414340]">
                  “To provide accessible, high-quality, and practical skill
                  development opportunities that empower students to achieve
                  their professional goals.”
                </p>
              </div>
              <div className="mt-10 border-t border-[#B8B8B5]/60 pt-5 text-xs font-medium text-[#414340]">
                Student-Centered Training · Live Zoom Instruction
              </div>
            </div>

            {/* Vision */}
            <div className="bg-[#080808] p-6 sm:p-12 lg:p-14 text-white flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#B8B8B5]">
                  Our Vision
                </p>
                <h3 className="mt-4 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  A Trusted Hub for Tomorrow’s Talent
                </h3>
                <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#F5F5F3]">
                  “To become a trusted learning hub that inspires innovation,
                  develops talent, and prepares individuals for the
                  opportunities of tomorrow.”
                </p>
              </div>
              <div className="mt-10 border-t border-white/15 pt-5 text-xs font-medium text-[#B8B8B5]">
                Creativity · Technology · Future Readiness
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Meet Our Faculty */}
      <section
        id="faculty"
        aria-labelledby="faculty-directory-heading"
        className="border-t border-[#B8B8B5]/60 bg-[#F5F5F3] py-16 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
            {/* Visual Showcase (Image 2) */}
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-wide text-[#414340]">
                Meet Our Faculty
              </p>
              <h2
                id="faculty-directory-heading"
                className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#080808] text-balance"
              >
                Learn From Passionate Mentors
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#414340]">
                Our faculty mentors specialize across design, artificial
                intelligence, programming, marketing, language communication,
                and cyber security.
              </p>

              <div className="mt-8">
                <FacultyShowcaseFrame variant="philosophy" />
              </div>
            </div>

            {/* Faculty Directory (7 Exact Profiles — No Assigned Individual Faces) */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[#B8B8B5]/60 bg-white overflow-hidden">
                <div className="border-b border-[#B8B8B5]/60 px-5 sm:px-6 py-4 flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#080808]">
                    Official Faculty Directory
                  </span>
                  <span className="text-xs font-medium text-[#414340] tabular-nums shrink-0">
                    {FACULTY_MEMBERS.length} Mentors
                  </span>
                </div>

                <ul className="divide-y divide-[#B8B8B5]/45">
                  {FACULTY_MEMBERS.map((member, index) => (
                    <li
                      key={member.id}
                      className="flex flex-col gap-2 px-5 py-4 sm:px-6 sm:py-5 sm:flex-row sm:items-center sm:justify-between transition-colors hover:bg-[#F5F5F3]/75"
                    >
                      <div className="flex items-start gap-4">
                        <span className="mt-0.5 shrink-0 font-display text-xs font-bold text-[#414340] tabular-nums w-6">
                          0{index + 1}
                        </span>
                        <div>
                          <h3 className="font-display text-base sm:text-lg font-bold text-[#080808]">
                            {member.name}
                          </h3>
                          {member.additionalRole && (
                            <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#414340]">
                              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{member.additionalRole}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="pl-10 sm:pl-0 sm:text-right">
                        <p className="text-xs text-[#414340]">Specialization</p>
                        <p className="text-sm font-semibold text-[#080808]">
                          {member.specialization}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Our Teaching Philosophy */}
      <section
        aria-labelledby="philosophy-heading"
        className="bg-white py-16 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#414340]">
              Our Teaching Philosophy
            </p>
            <h2
              id="philosophy-heading"
              className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#080808] text-balance"
            >
              Four Principles That Guide Every Session
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 divide-y divide-[#B8B8B5]/60 border border-[#B8B8B5]/60 rounded-2xl overflow-hidden sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {TEACHING_PHILOSOPHY.map((item, idx) => {
              const Icon = PHILOSOPHY_ICONS[idx];
              return (
                <div
                  key={item.value}
                  className={`p-6 sm:p-8 bg-white ${
                    idx < 2 ? 'sm:border-b sm:border-[#B8B8B5]/60 lg:border-b-0' : ''
                  } ${idx % 2 === 0 ? 'sm:border-r sm:border-[#B8B8B5]/60 lg:border-r-0' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#B8B8B5]/60 bg-[#F5F5F3] text-[#080808]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-display text-xs font-bold tracking-widest text-[#414340]">
                      {item.value}
                    </span>
                  </div>
                  <h3 className="mt-6 font-display text-xl font-bold text-[#080808]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#414340]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 6: Our Commitment */}
      <section
        aria-labelledby="commitment-heading"
        className="border-t border-[#B8B8B5]/60 bg-[#F5F5F3] py-16 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-wide text-[#414340]">
                Our Commitment
              </p>
              <h2
                id="commitment-heading"
                className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#080808] text-balance"
              >
                Every Student Deserves the Opportunity to Grow.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#414340]">
                We uphold consistent academic standards while keeping practical
                skill development accessible across Pakistan.
              </p>
              <div className="mt-8">
                <Link
                  to="/courses"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#080808] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#414340]"
                >
                  <span>Explore Our Programs</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#B8B8B5]/60 border-y border-[#B8B8B5]/60">
              {ACADEMY_COMMITMENTS.map((item, idx) => (
                <div key={item.title} className="flex items-start gap-4 sm:gap-5 py-5 sm:py-6">
                  <span className="shrink-0 font-display text-sm font-bold text-[#080808] tabular-nums pt-0.5">
                    0{idx + 1}
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#080808]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm sm:text-base leading-relaxed text-[#414340]">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <ClosingCta />
    </div>
  );
}
