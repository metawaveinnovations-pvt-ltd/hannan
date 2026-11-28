import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Compass,
  Layers,
  MonitorPlay,
} from 'lucide-react';
import {
  FACULTY_MEDIA,
  SCHOLARSHIP_CONFIG,
  TEACHING_PHILOSOPHY,
} from '../data/academy';
import { usePageMeta } from '../hooks/usePageMeta';
import { HeroFullCarousel } from '../components/HeroFullCarousel';
import { HomeCourseBento } from '../components/HomeCourseBento';


const WHY_IDH_ITEMS = [
  {
    num: '01',
    title: 'EXPERT GUIDANCE',
    description: 'Learn from dedicated instructors.',
    icon: Award,
  },
  {
    num: '02',
    title: 'PRACTICAL KNOWLEDGE',
    description: 'Develop skills through meaningful learning.',
    icon: Layers,
  },
  {
    num: '03',
    title: 'FLEXIBLE LEARNING',
    description: 'Join 100% online Zoom classes and access class recordings.',
    icon: MonitorPlay,
  },
  {
    num: '04',
    title: 'CAREER OPPORTUNITIES',
    description: 'Explore certificates and internship opportunities.',
    icon: Briefcase,
  },
] as const;

const SCHOLARSHIP_HIGHLIGHTS = [
  '100+ Scholarship Seats Available',
  'Merit-Based Selection',
  'Online Zoom Classes',
  'Expert Instructors',
  'Certificate Opportunities',
  'Internship Opportunities',
] as const;

export function HomePage() {
  usePageMeta({
    title: 'Innovative Design Hub (IDH) — The Creative Designing Hub',
    description:
      'The future belongs to the creators. Innovative Design Hub (IDH) is a creative technology and skill development academy in Pakistan.',
  });

  const [facultyImgFailed, setFacultyImgFailed] = useState(false);

  const facultyMedia = FACULTY_MEDIA.facultyPhilosophy;

  const hasFacultyPhoto = Boolean(facultyMedia.src) && !facultyImgFailed;

  return (
    <div className="overflow-x-clip">
      {/* =====================================================================
          SECTION 1: FULL-WIDTH SYNCHRONIZED COURSE CAROUSEL HERO
         ===================================================================== */}
      <HeroFullCarousel />

      {/* =====================================================================
          SECTION 2: INTRODUCTION — A DIFFERENT APPROACH
         ===================================================================== */}
      <section className="bg-white py-16 sm:py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold tracking-[0.18em] text-[#414340]">
                WHO WE ARE
              </p>

              <h2 className="mt-4 font-display text-[1.75rem] sm:text-5xl font-extrabold leading-[1.08] tracking-tight text-[#080808] text-balance">
                WE DON&apos;T JUST{' '}
                <span className="text-[#414340]">TEACH SKILLS.</span>
                <br />
                WE BUILD{' '}
                <span className="text-[#414340]">POSSIBILITIES.</span>
              </h2>

              <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-[#414340]">
                Innovative Design Hub is a learning community focused on
                developing creative minds, digital expertise, and practical
                abilities for a rapidly changing world.
              </p>

              <div className="mt-9">
                <Link
                  to="/about"
                  className="group inline-flex items-center gap-2.5 text-sm font-bold tracking-wider text-[#080808] transition-colors hover:text-[#414340]"
                >
                  <span>DISCOVER OUR STORY</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            {/* Asymmetric Typographic Highlights */}
            <div className="lg:col-span-5 space-y-6">
              {[
                { num: '01', word: 'CREATIVITY', offset: 'lg:ml-0' },
                { num: '02', word: 'TECHNOLOGY', offset: 'lg:ml-10' },
                { num: '03', word: 'GROWTH', offset: 'lg:ml-20' },
              ].map((item, idx) => (
                <div
                  key={item.word}
                  className={`flex items-baseline justify-between border-b border-[#B8B8B5]/60 pb-4 ${item.offset}`}
                >
                  <span className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[#080808]">
                    {item.word}
                  </span>
                  <span
                    className={`font-display text-sm font-bold tabular-nums ${
                      idx === 1 ? 'text-[#080808]' : 'text-[#414340]'
                    }`}
                  >
                    {item.num}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: COURSE DISCOVERY — CREATIVE INTERACTIVE BENTO GRID
         ===================================================================== */}
      <section className="border-y border-[#B8B8B5]/60 bg-[#F5F5F3] py-16 sm:py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 pb-12 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.18em] text-[#414340]">
                EXPLORE YOUR POTENTIAL
              </p>
              <h2 className="mt-3 font-display text-[1.75rem] sm:text-5xl font-extrabold tracking-tight text-[#080808]">
                FIND YOUR NEXT SKILL.
              </h2>
              <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#414340]">
                Explore the disciplines shaping the future of work.
              </p>
            </div>

            <Link
              to="/courses"
              className="group inline-flex items-center gap-2 text-xs sm:text-sm font-bold tracking-wider text-[#080808] transition-colors hover:text-[#414340] whitespace-nowrap shrink-0"
            >
              <span>EXPLORE ALL PROGRAMS</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>

          <HomeCourseBento />

          <div className="mt-12 flex justify-start sm:justify-end">
            <Link
              to="/courses"
              className="group inline-flex min-h-[48px] items-center gap-2.5 rounded-lg bg-[#080808] px-6 py-3 text-xs sm:text-sm font-bold tracking-wider text-white transition-colors hover:bg-[#414340]"
            >
              <span>EXPLORE ALL PROGRAMS</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: WHY IDH — TYPOGRAPHY-LED SECTION
         ===================================================================== */}
      <section className="bg-[#080808] py-16 sm:py-24 lg:py-28 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.18em] text-[#B8B8B5]">
              THE IDH DIFFERENCE
            </p>
            <h2 className="mt-4 font-display text-[1.75rem] sm:text-5xl font-extrabold leading-[1.08] tracking-tight text-white text-balance">
              LEARNING THAT
              <br />
              <span className="text-[#B8B8B5]">MOVES YOU FORWARD.</span>
            </h2>
          </div>

          <div className="mt-12 sm:mt-16 grid grid-cols-1 divide-y divide-white/15 border-y border-white/15 md:grid-cols-2 md:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {WHY_IDH_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.num}
                  className={`py-6 sm:py-8 md:px-6 lg:first:pl-0 lg:last:pr-0 ${
                    idx < 2 ? 'md:border-b md:border-white/15 lg:border-b-0' : ''
                  } ${idx % 2 === 0 ? 'md:border-r md:border-white/15 lg:border-r-0' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold tracking-wider text-[#B8B8B5] tabular-nums">
                      {item.num}
                    </span>
                    <Icon className="h-5 w-5 text-white" aria-hidden="true" />
                  </div>
                  <h3 className="mt-8 font-display text-base font-bold tracking-wide text-white">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#B8B8B5]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 5: FACULTY — VISUAL STORYTELLING (IMAGE 2)
         ===================================================================== */}
      <section className="bg-white py-16 sm:py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
            {/* Left Storytelling Card */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#080808] via-[#1C1D1C] to-[#414340] p-7 sm:p-10 text-white shadow-[0_24px_56px_-24px_rgba(8,8,8,0.45)] lg:col-span-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-white/10 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#B8B8B5] via-white to-[#414340]"
              />

              <div className="relative">
                <p className="text-xs font-semibold tracking-[0.18em] text-[#B8B8B5]">
                  MENTORS. LEADERS. INSPIRERS.
                </p>

                <h2 className="mt-4 font-display text-2xl sm:text-4xl font-extrabold leading-[1.08] tracking-tight text-white text-balance">
                  THE PEOPLE BEHIND THE POSSIBILITIES.
                </h2>

                <p className="mt-5 text-sm sm:text-base leading-relaxed text-[#B8B8B5]">
                  Meet the passionate educators who inspire curiosity,
                  encourage creativity, and help students move forward.
                </p>
              </div>

              <div className="relative mt-8 space-y-6 border-t border-white/15 pt-6">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#B8B8B5]">
                  <span className="font-semibold text-white">7 Specialized Mentors</span>
                  <span aria-hidden="true" className="text-white/30">·</span>
                  <span>Live Zoom Mentorship</span>
                </div>

                <Link
                  to="/about#faculty"
                  className="group inline-flex min-h-[46px] items-center gap-2.5 rounded-xl bg-white px-6 py-3 text-xs sm:text-sm font-bold tracking-wider text-[#080808] transition-colors duration-150 hover:bg-[#F5F5F3] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>MEET OUR FACULTY</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            {/* Right Visual & Teaching Philosophy Grid */}
            <div className="lg:col-span-7 flex">
              <div className="flex w-full flex-col justify-between overflow-hidden rounded-2xl border border-[#B8B8B5]/60 bg-[#F5F5F3] shadow-[0_18px_46px_-26px_rgba(8,8,8,0.16)]">
                {hasFacultyPhoto && facultyMedia.src ? (
                  <img
                    src={facultyMedia.src}
                    alt={facultyMedia.alt}
                    referrerPolicy="no-referrer"
                    onError={() => setFacultyImgFailed(true)}
                    className="block h-full w-full max-h-[560px] object-contain bg-[#080808]"
                  />
                ) : (
                  <div className="relative flex flex-1 flex-col justify-between p-6 sm:p-9">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#B8B8B5]/60 pb-5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#080808] text-white">
                          <Compass className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <span className="font-display text-xs font-bold tracking-[0.12em] text-[#080808]">
                          IDH FACULTY &amp; TEACHING PHILOSOPHY
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#414340] tabular-nums">
                        7 Specialized Mentors
                      </span>
                    </div>

                    <div className="my-6 sm:my-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {TEACHING_PHILOSOPHY.map((item, idx) => (
                        <div
                          key={item.value}
                          className="group relative overflow-hidden rounded-xl border border-[#B8B8B5]/60 bg-white p-5 sm:p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#080808] hover:shadow-[0_16px_34px_-20px_rgba(8,8,8,0.18)]"
                        >
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#080808] via-[#414340] to-[#B8B8B5] opacity-65 transition-opacity duration-200 group-hover:opacity-100"
                          />
                          <p className="font-display text-xs font-bold tracking-[0.14em] text-[#414340] tabular-nums">
                            0{idx + 1} — {item.value}
                          </p>
                          <h3 className="mt-3 font-display text-lg font-bold text-[#080808]">
                            {item.title}
                          </h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-[#414340]">
                            {item.description}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#B8B8B5]/60 pt-4 text-xs text-[#414340]">
                      <span>
                        Design · AI · Python · Web · Marketing · English · Cyber Security
                      </span>
                      <Link
                        to="/about#faculty"
                        className="inline-flex items-center gap-1.5 font-semibold text-[#080808] transition-colors hover:text-[#414340] whitespace-nowrap"
                      >
                        <span>View Directory</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 6: SCHOLARSHIP — SIGNATURE FEATURE
         ===================================================================== */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#080808] via-[#1C1D1C] to-[#414340] py-16 sm:py-24 lg:py-28 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px)',
            backgroundSize: '120px 100%',
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:gap-12 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold tracking-[0.18em] text-[#B8B8B5]">
                IDH SCHOLARSHIP PROGRAM
              </p>

              <h2 className="mt-5 font-display text-[1.85rem] sm:text-5xl lg:text-6xl font-extrabold leading-[1.02] tracking-tight text-white">
                YOUR TALENT
                <br />
                DESERVES AN
                <br />
                <span className="text-[#080808] bg-white px-2.5 sm:px-3 py-0.5 inline-block mt-2 rounded-md">
                  OPPORTUNITY.
                </span>
              </h2>

              <div className="mt-9 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-[#B8B8B5]/40 pt-5 max-w-xl">
                <p className="font-display text-xl sm:text-2xl font-extrabold tracking-wide text-white">
                  100% TUITION FEE SCHOLARSHIP
                </p>
                <p className="text-sm font-medium text-[#F5F5F3]">
                  For selected students.
                </p>
              </div>

              {/* Configurable Honest Cycle Notice */}
              <div className="mt-8 flex items-start gap-3 rounded-xl border border-white/20 bg-[#080808]/60 p-4 backdrop-blur-sm max-w-xl">
                <CalendarClock
                  className="h-5 w-5 shrink-0 text-[#B8B8B5] mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-xs sm:text-sm">
                  <p className="font-semibold text-white">
                    {SCHOLARSHIP_CONFIG.statusHeading}
                  </p>
                  <p className="mt-1 leading-relaxed text-[#B8B8B5]">
                    {SCHOLARSHIP_CONFIG.statusMessage}
                  </p>
                </div>
              </div>

              <div className="mt-9">
                <Link
                  to="/contact?course=Scholarship%20Inquiry"
                  className="group inline-flex min-h-[50px] max-w-full items-center gap-2.5 rounded-lg bg-white px-5 sm:px-7 py-3.5 text-xs sm:text-sm font-bold tracking-wider text-[#080808] transition-colors hover:bg-[#F5F5F3] whitespace-nowrap shrink-0"
                >
                  <span>ENQUIRE ABOUT SCHOLARSHIPS</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/20 bg-[#080808]/75 p-6 sm:p-8 backdrop-blur-md">
                <p className="text-xs font-semibold tracking-wider text-[#B8B8B5]">
                  PROGRAM HIGHLIGHTS
                </p>
                <ul className="mt-6 space-y-4">
                  {SCHOLARSHIP_HIGHLIGHTS.map((point) => (
                    <li
                      key={point}
                      className="flex items-center gap-3 border-b border-white/10 pb-3.5 last:border-b-0 last:pb-0 text-sm font-medium text-[#F5F5F3]"
                    >
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-white"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 7: FINAL CALL TO ACTION
         ===================================================================== */}
      <section className="relative overflow-hidden bg-[#080808] py-20 sm:py-28 lg:py-36 text-white border-t border-white/10">
        {/* Subtle Oversized IDH Typographic Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
        >
          <span className="font-display text-[10rem] sm:text-[22rem] lg:text-[28rem] font-extrabold leading-none tracking-tighter text-white/[0.025]">
            IDH
          </span>
        </div>

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.04] tracking-tight text-white text-balance">
            YOUR NEXT CHAPTER
            <br />
            <span className="text-[#B8B8B5]">STARTS HERE.</span>
          </h2>

          <p className="mx-auto mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-[#B8B8B5]">
            Learn something new. Build something meaningful. Become the creator
            of your future.
          </p>

          <div className="mt-10 flex justify-center">
            <Link
              to="/contact"
              className="group inline-flex min-h-[52px] items-center gap-2.5 rounded-lg bg-white px-8 py-4 text-xs sm:text-sm font-bold tracking-wider text-[#080808] shadow-[0_12px_36px_rgba(255,255,255,0.14)] transition-colors hover:bg-[#F5F5F3]"
            >
              <span>START YOUR JOURNEY</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>

          <p className="mt-12 text-xs font-semibold tracking-[0.2em] text-[#B8B8B5]">
            INNOVATIVE DESIGN HUB — THE CREATIVE DESIGNING HUB.
          </p>
        </div>
      </section>
    </div>
  );
}
