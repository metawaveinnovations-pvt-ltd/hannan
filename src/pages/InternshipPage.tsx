import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Globe2,
  GraduationCap,
  Layers,
  Laptop,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { IdhBrandMark } from '../components/IdhBrandMark';
import { usePageMeta } from '../hooks/usePageMeta';
import internshipHeroArt from '../assets/images/studio3d_internship_career_1795023687831.jpg';

const ELIGIBILITY_CRITERIA = [
  {
    title: 'Complete Your Selected IDH Course',
    description:
      'Successfully finish your enrolled skill development program at Innovative Design Hub.',
  },
  {
    title: 'Score at Least 40% in the Internship Entrance Test',
    description:
      'Appear in the post-course Internship Entrance Test and meet the minimum 40% passing score.',
  },
  {
    title: 'Qualify for Advanced Training & Remote Internship',
    description:
      'Students who meet both criteria qualify for advanced training and a remote internship opportunity provided by Metawave Innovations LTD.',
  },
] as const;

const PROCESS_STEPS = [
  {
    step: 'STEP 01',
    num: '01',
    title: 'Complete Your Course',
    description:
      'Learn and develop practical skills through your selected course at Innovative Design Hub.',
    icon: GraduationCap,
  },
  {
    step: 'STEP 02',
    num: '02',
    title: 'Qualify for the Entrance Test',
    description:
      'Appear in the Internship Entrance Test and achieve at least 40% marks to meet the qualification requirement.',
    icon: ClipboardCheck,
  },
  {
    step: 'STEP 03',
    num: '03',
    title: 'Advanced Training & Remote Internship',
    description:
      'Students who qualify will become eligible for advanced training and a remote internship opportunity through Metawave Innovations LTD.',
    icon: Laptop,
  },
] as const;

const INTERNSHIP_BENEFITS = [
  {
    num: '01',
    title: 'Advanced Professional Training',
    description:
      'Deepen your technical and creative capabilities beyond foundational coursework through structured advanced training.',
    icon: Sparkles,
  },
  {
    num: '02',
    title: 'Remote Internship Opportunity',
    description:
      'Participate in a remote internship pathway provided by Metawave Innovations LTD upon meeting qualification standards.',
    icon: Globe2,
  },
  {
    num: '03',
    title: 'Practical Workplace Exposure',
    description:
      'Gain hands-on exposure to a professional working environment, workflows, and collaborative expectations.',
    icon: Briefcase,
  },
  {
    num: '04',
    title: 'Industry-Relevant Skill Strength',
    description:
      'Reinforce what you learned at IDH by applying your abilities to structured, real-world skill challenges.',
    icon: Layers,
  },
  {
    num: '05',
    title: 'Career Development & Growth',
    description:
      'Build momentum, professional confidence, and practical readiness as you progress toward future career opportunities.',
    icon: TrendingUp,
  },
] as const;

export function InternshipPage() {
  usePageMeta({
    title: 'Internship Opportunities — Innovative Design Hub (IDH)',
    description:
      'Eligible IDH graduates who achieve at least 40% marks in the Internship Entrance Test qualify for advanced training and a remote internship provided by Metawave Innovations LTD.',
  });

  const prefersReducedMotion = Boolean(useReducedMotion());

  const handleScrollToOpportunity = () => {
    const target = document.getElementById('internship-opportunity');
    if (target) {
      target.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <div className="overflow-x-clip">
      {/* =====================================================================
          SECTION 1: INTERNSHIP HERO
         ===================================================================== */}
      <section className="relative overflow-hidden border-b border-[#B8B8B5]/60 bg-[#F5F5F3] text-[#080808]">
        {/* Soft Studio Ambient Glows */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div
            style={{
              background:
                'radial-gradient(circle, rgba(65, 67, 64, 0.14) 0%, rgba(245, 245, 243, 0) 70%)',
            }}
            className="absolute -top-24 right-[8%] h-[420px] w-[420px] rounded-full blur-3xl"
          />
          <div
            style={{
              background:
                'radial-gradient(circle, rgba(8, 8, 8, 0.08) 0%, rgba(245, 245, 243, 0) 72%)',
            }}
            className="absolute -bottom-24 -left-16 h-[360px] w-[360px] rounded-full blur-3xl"
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Side: Copy & CTA */}
            <motion.div
              initial={prefersReducedMotion ? undefined : { opacity: 0, y: 16 }}
              animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <p className="text-xs sm:text-sm font-bold tracking-[0.08em] text-[#414340]">
                Post-Course Pathway · Metawave Innovations LTD
              </p>

              <h1 className="mt-4 font-display text-[clamp(1.9rem,4vw,3.45rem)] font-extrabold leading-[1.08] tracking-tight text-[#080808] text-balance">
                Learn Skills. Prove Your Potential.{' '}
                <span className="text-[#414340]">Build Your Career.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-[#414340]">
                Your journey doesn&apos;t end after completing a course at
                Innovative Design Hub. Eligible students get the opportunity to
                qualify for advanced training and a remote internship provided
                by{' '}
                <span className="font-semibold text-[#080808]">
                  Metawave Innovations LTD
                </span>
                .
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={handleScrollToOpportunity}
                  className="inline-flex min-h-[48px] max-w-full items-center gap-2 rounded-xl bg-[#080808] px-5 sm:px-6 py-3.5 text-sm font-semibold text-white shadow-[0_12px_28px_-12px_rgba(8,8,8,0.45)] transition-colors duration-150 hover:bg-[#414340] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#080808]"
                >
                  <span>Explore Internship Opportunity</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <Link
                  to="/courses"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#B8B8B5] bg-white px-6 py-3.5 text-sm font-semibold text-[#080808] transition-colors duration-150 hover:border-[#080808] hover:text-[#414340] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#080808]"
                >
                  <span>Explore IDH Courses</span>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#B8B8B5]/60 pt-5 text-xs sm:text-sm text-[#414340]">
                <span className="font-semibold text-[#080808]">
                  Merit-Based Qualification
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Min. 40% Entrance Test Score</span>
                <span aria-hidden="true">·</span>
                <span>Remote Opportunity</span>
              </div>
            </motion.div>

            {/* Right Side: Freeform 3D Career & Remote Tech Illustration */}
            <motion.div
              initial={
                prefersReducedMotion ? undefined : { opacity: 0, scale: 0.94 }
              }
              animate={
                prefersReducedMotion ? undefined : { opacity: 1, scale: 1 }
              }
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex items-center justify-center lg:justify-end"
            >
              <div className="relative flex w-full max-w-[470px] flex-col items-center justify-center py-2">
                {/* Perspective Orbital Accent */}
                <div
                  aria-hidden="true"
                  style={{ transform: 'rotateX(68deg) rotateZ(-16deg)' }}
                  className="pointer-events-none absolute h-[240px] w-[240px] sm:h-[395px] sm:w-[395px] rounded-full border border-[#414340]/25"
                />

                <motion.div
                  animate={
                    prefersReducedMotion ? undefined : { y: [0, -8, 0] }
                  }
                  transition={
                    prefersReducedMotion
                      ? undefined
                      : { duration: 5.8, repeat: Infinity, ease: 'easeInOut' }
                  }
                  className="relative aspect-square w-[min(290px,78vw)] sm:w-[390px] lg:w-[450px] flex items-center justify-center"
                >
                  <img
                    src={internshipHeroArt}
                    alt="3D studio illustration of a remote technology workspace with laptop, floating frosted project interfaces, ascending career trajectory arc, and collaborative network nodes"
                    referrerPolicy="no-referrer"
                    style={{
                      WebkitMaskImage:
                        'radial-gradient(closest-side, rgba(0,0,0,1) 75%, rgba(0,0,0,0.92) 86%, rgba(0,0,0,0) 99%)',
                      maskImage:
                        'radial-gradient(closest-side, rgba(0,0,0,1) 75%, rgba(0,0,0,0.92) 86%, rgba(0,0,0,0) 99%)',
                    }}
                    className="h-full w-full object-contain mix-blend-multiply select-none pointer-events-none"
                  />
                </motion.div>

                {/* Soft Contact Shadow */}
                <motion.div
                  aria-hidden="true"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { scaleX: [1, 0.92, 1], opacity: [0.4, 0.25, 0.4] }
                  }
                  transition={
                    prefersReducedMotion
                      ? undefined
                      : { duration: 5.8, repeat: Infinity, ease: 'easeInOut' }
                  }
                  className="-mt-4 h-3.5 w-48 sm:w-60 rounded-full bg-[#080808]/15 blur-md"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: OUR COLLABORATION
         ===================================================================== */}
      <section
        aria-label="Our Collaboration"
        className="border-b border-[#B8B8B5]/60 bg-white py-16 sm:py-20"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0, y: 16 }}
            whileInView={
              prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
            }
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="text-center"
          >
            <p className="text-xs font-bold tracking-[0.16em] text-[#414340]">
              OUR COLLABORATION
            </p>
            <h2 className="mx-auto mt-3 max-w-2xl font-display text-2xl sm:text-4xl font-extrabold leading-[1.15] tracking-tight text-[#080808] text-balance">
              Together, Creating Opportunities for the Next Generation
            </h2>
          </motion.div>

          {/* Horizontal Collaboration Logo Lockup */}
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0, y: 14 }}
            whileInView={
              prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
            }
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="mt-10 sm:mt-12 flex items-start justify-center gap-2.5 sm:gap-10 lg:gap-14"
          >
            {/* LEFT SIDE: Official IDH Logo + Bottom Name */}
            <div className="flex min-w-0 flex-1 flex-col items-center text-center">
              <div className="flex h-[72px] w-[72px] sm:h-32 sm:w-32 lg:h-36 lg:w-36 shrink-0 items-center justify-center">
                <IdhBrandMark
                  variant="dark"
                  className="h-16 w-16 sm:h-28 sm:w-28 lg:h-32 lg:w-32"
                />
              </div>
              <div className="mt-3 sm:mt-4">
                <p className="font-display text-xs sm:text-lg font-bold tracking-tight text-[#080808]">
                  Innovative Design Hub
                </p>
                <p className="mt-0.5 text-[11px] sm:text-sm font-medium text-[#414340]">
                  The Creative Designing Hub
                </p>
              </div>
            </div>

            {/* CENTER: Realistic Dimensional Handshake Emblem & Connector */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-3.5 pt-3 sm:pt-6 lg:pt-8">
              <div
                aria-hidden="true"
                className="hidden items-center md:flex"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#B8B8B5]" />
                <span className="h-[1.5px] w-8 bg-gradient-to-r from-[#B8B8B5] to-[#414340] lg:w-14" />
              </div>

              <motion.div
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { scale: [1, 1.035, 1] }
                }
                transition={
                  prefersReducedMotion
                    ? undefined
                    : { duration: 4.8, repeat: Infinity, ease: 'easeInOut' }
                }
                aria-label="Partnership collaboration handshake"
                className="relative flex h-12 w-12 sm:h-20 sm:w-20 items-center justify-center rounded-full border border-[#B8B8B5] bg-gradient-to-b from-white via-[#F5F5F3] to-[#EAEAE6] shadow-[0_14px_30px_-14px_rgba(8,8,8,0.28),inset_0_2px_4px_rgba(255,255,255,0.9)]"
              >
                {/* Inner Precision Ring */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-1 sm:inset-1.5 rounded-full border border-dashed border-[#414340]/35"
                />

                <svg
                  viewBox="0 0 96 72"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="relative h-8 w-10 sm:h-14 sm:w-16 drop-shadow-[0_4px_8px_rgba(8,8,8,0.14)]"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="idhBlackSleeve" x1="4" y1="16" x2="26" y2="38" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#1C1D1C" />
                      <stop offset="100%" stopColor="#080808" />
                    </linearGradient>
                    <linearGradient id="mwCharcoalSleeve" x1="70" y1="16" x2="92" y2="38" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#414340" />
                      <stop offset="100%" stopColor="#1C1D1C" />
                    </linearGradient>
                    <linearGradient id="handLightSkin" x1="24" y1="24" x2="60" y2="54" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#F8DEC8" />
                      <stop offset="55%" stopColor="#E9BE9D" />
                      <stop offset="100%" stopColor="#D7A17B" />
                    </linearGradient>
                    <linearGradient id="handClaspSkin" x1="34" y1="22" x2="72" y2="52" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#F3D1B6" />
                      <stop offset="60%" stopColor="#DFAD89" />
                      <stop offset="100%" stopColor="#C88D68" />
                    </linearGradient>
                  </defs>

                  {/* Soft Ground Ambient Shadow */}
                  <ellipse cx="48" cy="60.5" rx="22" ry="3.2" fill="#080808" fillOpacity="0.1" />

                  {/* Back Left Hand Palm & Wrist */}
                  <path
                    d="M22 33.5L32.5 23.5C35.2 21 39.2 20.5 42.5 22L54.5 27.5L47.5 48.5L30.5 41.5L22 33.5Z"
                    fill="url(#handLightSkin)"
                    stroke="#B87E5B"
                    strokeWidth="0.9"
                    strokeLinejoin="round"
                  />

                  {/* Right Hand Clasping Across Front & Thumb */}
                  <path
                    d="M74 33L62 23.5C58.8 21 54.4 20.6 50.8 22.4L42.8 26.2C40.5 27.3 39.4 29.8 40.2 32.1C41 34.4 43.4 35.6 45.7 34.8L51.2 32.8L56.5 36.2L47.2 49.5L65.2 41.8L74 33Z"
                    fill="url(#handClaspSkin)"
                    stroke="#A66B49"
                    strokeWidth="0.95"
                    strokeLinejoin="round"
                  />

                  {/* Lower Interlocked Fingers (Left Hand Wrapping Under) */}
                  <rect
                    x="33.5"
                    y="38.2"
                    width="8.2"
                    height="4.4"
                    rx="2.2"
                    transform="rotate(-34 33.5 38.2)"
                    fill="url(#handLightSkin)"
                    stroke="#B37956"
                    strokeWidth="0.85"
                  />
                  <rect
                    x="37.2"
                    y="41.8"
                    width="8.8"
                    height="4.5"
                    rx="2.25"
                    transform="rotate(-34 37.2 41.8)"
                    fill="url(#handLightSkin)"
                    stroke="#B37956"
                    strokeWidth="0.85"
                  />
                  <rect
                    x="41.2"
                    y="45.2"
                    width="8.6"
                    height="4.4"
                    rx="2.2"
                    transform="rotate(-34 41.2 45.2)"
                    fill="url(#handLightSkin)"
                    stroke="#B37956"
                    strokeWidth="0.85"
                  />
                  <rect
                    x="45.6"
                    y="48.1"
                    width="7.6"
                    height="4.1"
                    rx="2.05"
                    transform="rotate(-34 45.6 48.1)"
                    fill="url(#handLightSkin)"
                    stroke="#B37956"
                    strokeWidth="0.85"
                  />

                  {/* Right Hand Curled Fingertips Closing Under Clasp */}
                  <path
                    d="M52 36.5L61.2 42.6C62.4 43.4 62.7 45 61.9 46.2C61.1 47.4 59.5 47.7 58.3 46.9L50.8 41.8"
                    fill="url(#handClaspSkin)"
                    stroke="#A66B49"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M49.5 41.2L57.8 46.8C58.9 47.6 59.2 49.1 58.4 50.2C57.6 51.3 56.1 51.6 55 50.8L48.2 46"
                    fill="url(#handClaspSkin)"
                    stroke="#A66B49"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M47 45.5L53.8 50.2C54.8 50.9 55 52.3 54.3 53.3C53.6 54.3 52.2 54.5 51.2 53.8L45.6 49.8"
                    fill="url(#handClaspSkin)"
                    stroke="#A66B49"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Subtle Specular Palm Highlight */}
                  <path
                    d="M45 26.5C49 25.2 54 25.8 58 28.2"
                    stroke="#FFF4EA"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeOpacity="0.65"
                  />

                  {/* Left Tailored Crisp White Shirt Cuff */}
                  <path
                    d="M16.5 29.5L25.5 18.8L31.2 23.8L22.2 34.5L16.5 29.5Z"
                    fill="#FFFFFF"
                    stroke="#B8B8B5"
                    strokeWidth="0.9"
                    strokeLinejoin="round"
                  />

                  {/* Left Tailored Black Suit Sleeve */}
                  <path
                    d="M3 20.5L15.8 11.5L24.8 19.3L14.5 31.6L3 20.5Z"
                    fill="url(#idhBlackSleeve)"
                  />
                  <circle cx="15.5" cy="24.8" r="1.4" fill="#B8B8B5" />

                  {/* Right Tailored Crisp White Shirt Cuff */}
                  <path
                    d="M79.5 29.5L70.5 18.8L64.8 23.8L73.8 34.5L79.5 29.5Z"
                    fill="#FFFFFF"
                    stroke="#B8B8B5"
                    strokeWidth="0.9"
                    strokeLinejoin="round"
                  />

                  {/* Right Tailored Charcoal Suit Sleeve */}
                  <path
                    d="M93 20.5L80.2 11.5L71.2 19.3L81.5 31.6L93 20.5Z"
                    fill="url(#mwCharcoalSleeve)"
                  />
                  <circle cx="80.5" cy="24.8" r="1.4" fill="#F5F5F3" />
                </svg>
              </motion.div>

              <div
                aria-hidden="true"
                className="hidden items-center md:flex"
              >
                <span className="h-[1.5px] w-8 bg-gradient-to-l from-[#B8B8B5] to-[#414340] lg:w-14" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#B8B8B5]" />
              </div>
            </div>

            {/* RIGHT SIDE: Exact Uploaded Metawave Innovations LTD Logo + Bottom Name */}
            <div className="flex min-w-0 flex-1 flex-col items-center text-center">
              <div className="flex h-[72px] w-[72px] sm:h-32 sm:w-32 lg:h-36 lg:w-36 shrink-0 items-center justify-center">
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-11-18_at_10.50.10_PM_b3b30172.jpeg"
                  alt="Metawave Innovations LTD official logo"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain select-none"
                />
              </div>
              <div className="mt-3 sm:mt-4">
                <p className="font-display text-xs sm:text-lg font-bold tracking-tight text-[#080808]">
                  Metawave Innovations LTD
                </p>
                <p className="mt-0.5 text-[11px] sm:text-sm font-medium text-[#414340]">
                  Training &amp; Internship Partner
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: INTERNSHIP OPPORTUNITY & 40% QUALIFICATION BENCHMARK
         ===================================================================== */}
      <section
        id="internship-opportunity"
        className="bg-white py-16 sm:py-24 lg:py-28 scroll-mt-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Left: Program Overview & Eligibility Criteria */}
            <motion.div
              initial={prefersReducedMotion ? undefined : { opacity: 0, y: 18 }}
              whileInView={
                prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
              }
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7"
            >
              <p className="text-xs font-bold tracking-[0.08em] text-[#414340]">
                Internship Opportunity &amp; Eligibility
              </p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold leading-[1.12] tracking-tight text-[#080808] text-balance">
                Your Next Step Towards a Professional Career
              </h2>
              <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#414340]">
                After successfully completing a course at Innovative Design Hub,
                students will have the opportunity to apply for an internship
                program offered by{' '}
                <span className="font-semibold text-[#080808]">
                  Metawave Innovations LTD
                </span>
                .
              </p>

              <div className="mt-8 divide-y divide-[#B8B8B5]/60 border-y border-[#B8B8B5]/60">
                {ELIGIBILITY_CRITERIA.map((item, idx) => (
                  <div
                    key={item.title}
                    className="flex items-start gap-4 py-5 sm:py-6"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F3] font-display text-xs font-bold text-[#080808] tabular-nums">
                      0{idx + 1}
                    </span>
                    <div>
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#080808]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm sm:text-base leading-relaxed text-[#414340]">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Right: Visual Highlight of 40% Minimum Passing Requirement */}
            <motion.div
              initial={prefersReducedMotion ? undefined : { opacity: 0, y: 20 }}
              whileInView={
                prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
              }
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.55,
                delay: 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="lg:col-span-5"
            >
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#080808] via-[#1C1D1C] to-[#414340] p-6 sm:p-10 text-white shadow-[0_24px_60px_-24px_rgba(8,8,8,0.45)]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-14 -right-14 h-44 w-44 rounded-full bg-white/10 blur-3xl"
                />

                <div className="relative">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold tracking-wide text-[#B8B8B5]">
                      Qualification Benchmark
                    </span>
                    <Award
                      className="h-5 w-5 text-[#B8B8B5]"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-white tabular-nums">
                      40%
                    </span>
                    <span className="text-sm sm:text-base font-semibold text-[#B8B8B5]">
                      Minimum Passing Marks
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#B8B8B5]">
                    Students must complete their IDH course and score at least{' '}
                    <strong className="font-semibold text-white">
                      40% marks
                    </strong>{' '}
                    in the Internship Entrance Test to qualify.
                  </p>

                  {/* Visual Score Threshold Bar */}
                  <div className="mt-7">
                    <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#B8B8B5] tabular-nums">
                      <span>0%</span>
                      <span className="text-center font-bold text-white">
                        40% Qualifying Threshold
                      </span>
                      <span>100%</span>
                    </div>
                    <div className="relative mt-2 h-3 w-full overflow-hidden rounded-full bg-white/15">
                      <div
                        style={{ width: '40%' }}
                        className="h-full rounded-l-full bg-gradient-to-r from-[#B8B8B5] to-white"
                      />
                      <div
                        style={{ left: '40%' }}
                        aria-hidden="true"
                        className="absolute inset-y-0 w-0.5 bg-white"
                      />
                    </div>
                  </div>

                  <div className="mt-8 space-y-3 border-t border-white/15 pt-6 text-xs sm:text-sm text-[#F5F5F3]">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-white"
                        aria-hidden="true"
                      />
                      <span>
                        Eligible qualifiers advance to advanced training and a
                        remote internship with Metawave Innovations LTD.
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <BookOpenCheck
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#B8B8B5]"
                        aria-hidden="true"
                      />
                      <span className="text-[#B8B8B5]">
                        Selection is merit-based and requires meeting both
                        course completion and test score criteria.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: HOW IT WORKS — 3-STEP PROCESS
         ===================================================================== */}
      <section className="border-y border-[#B8B8B5]/60 bg-[#F5F5F3] py-16 sm:py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.08em] text-[#414340]">
              How It Works
            </p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#080808] text-balance">
              Three Clear Steps From Learning to Remote Internship Eligibility
            </h2>
          </div>

          <div className="relative mt-14">
            {/* Desktop Horizontal Connector Line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-11 left-[16%] right-[16%] hidden h-[2px] bg-gradient-to-r from-[#B8B8B5] via-[#414340] to-[#080808] lg:block"
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
              {PROCESS_STEPS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.article
                    key={item.step}
                    initial={
                      prefersReducedMotion ? undefined : { opacity: 0, y: 18 }
                    }
                    whileInView={
                      prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
                    }
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      duration: 0.45,
                      delay: idx * 0.08,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#B8B8B5]/60 bg-white p-6 sm:p-8 shadow-[0_12px_36px_-24px_rgba(8,8,8,0.14)] transition-all duration-300 hover:-translate-y-1 hover:border-[#080808] hover:shadow-[0_22px_48px_-22px_rgba(8,8,8,0.2)]"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#080808] via-[#414340] to-[#B8B8B5]"
                    />

                    <div>
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#B8B8B5]/60 bg-[#F5F5F3] text-[#080808] transition-colors duration-200 group-hover:border-transparent group-hover:bg-[#080808] group-hover:text-white">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <span className="font-display text-xs font-bold tracking-[0.12em] text-[#414340] tabular-nums">
                          {item.step}
                        </span>
                      </div>

                      <h3 className="mt-7 font-display text-xl font-bold tracking-tight text-[#080808]">
                        {item.title}
                      </h3>
                      <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#414340]">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-7 border-t border-[#B8B8B5]/50 pt-4 text-xs font-semibold text-[#414340] tabular-nums">
                      Stage {item.num} of 03
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: INTERNSHIP BENEFITS
         ===================================================================== */}
      <section className="bg-white py-16 sm:py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.08em] text-[#414340]">
              Internship Benefits
            </p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#080808] text-balance">
              Turn Your Skills Into Real-World Experience
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#414340]">
              Qualifying students gain structured opportunities focused on
              practical growth and industry readiness.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-6">
            {INTERNSHIP_BENEFITS.map((benefit, idx) => {
              const Icon = benefit.icon;
              const spanClass =
                idx === 4
                  ? 'md:col-span-2 lg:col-span-3'
                  : idx < 3
                    ? 'lg:col-span-2'
                    : 'lg:col-span-3';
              return (
                <div
                  key={benefit.title}
                  className={`group relative overflow-hidden rounded-2xl border border-[#B8B8B5]/60 bg-[#F5F5F3] p-6 sm:p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#080808] hover:bg-white hover:shadow-[0_18px_40px_-22px_rgba(8,8,8,0.16)] ${spanClass}`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#B8B8B5]/60 bg-white text-[#080808] transition-colors duration-200 group-hover:border-transparent group-hover:bg-[#080808] group-hover:text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-display text-xs font-bold text-[#B8B8B5] tabular-nums group-hover:text-[#080808]">
                      {benefit.num}
                    </span>
                  </div>

                  <h3 className="mt-6 font-display text-lg sm:text-xl font-bold text-[#080808]">
                    {benefit.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#414340]">
                    {benefit.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 5: PARTNER ORGANIZATION — METAWAVE INNOVATIONS LTD
         ===================================================================== */}
      <section className="border-t border-[#B8B8B5]/60 bg-[#F5F5F3] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#080808] via-[#1C1D1C] to-[#414340] p-6 sm:p-12 lg:p-14 text-white shadow-[0_28px_64px_-24px_rgba(8,8,8,0.45)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 right-10 h-64 w-64 rounded-full bg-white/10 blur-3xl"
            />

            <div className="relative grid grid-cols-1 items-center gap-8 sm:gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold tracking-[0.12em] text-[#B8B8B5]">
                  Partner Organization
                </p>

                <div className="mt-4 flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-white">
                    <Building2 className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
                    Metawave Innovations LTD
                  </h2>
                </div>

                <p className="mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-[#F5F5F3]">
                  Providing advanced training and remote internship
                  opportunities to eligible IDH students.
                </p>
              </div>

              <div className="lg:col-span-5">
                <div className="divide-y divide-white/15 border-y border-white/15 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-4">
                    <span className="text-[#B8B8B5]">Internship Format</span>
                    <span className="font-semibold text-white">
                      Remote Opportunity
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-4">
                    <span className="text-[#B8B8B5]">Program Scope</span>
                    <span className="font-semibold text-white">
                      Advanced Training &amp; Internship
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-4">
                    <span className="text-[#B8B8B5]">Test Requirement</span>
                    <span className="font-semibold text-white tabular-nums">
                      Min. 40% Passing Score
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 6: FINAL CALL TO ACTION
         ===================================================================== */}
      <section className="relative overflow-hidden bg-[#080808] py-16 sm:py-24 lg:py-28 text-white border-t border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(255, 255, 255, 0.08) 0%, rgba(8, 8, 8, 0) 65%)',
          }}
        />

        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.12em] text-[#B8B8B5]">
            Begin Your Pathway
          </p>

          <h2 className="mt-4 font-display text-3xl sm:text-5xl font-extrabold leading-[1.08] tracking-tight text-white text-balance">
            Your Learning Journey Can Lead to Something Bigger.
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-[#B8B8B5]">
            Complete your course, demonstrate your skills, and take the next
            step towards advanced training and remote internship opportunities.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/courses"
              className="group inline-flex min-h-[50px] items-center gap-2.5 rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-[#080808] shadow-[0_12px_36px_rgba(255,255,255,0.14)] transition-colors hover:bg-[#F5F5F3] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>Start Learning at IDH</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>

            <Link
              to="/contact?topic=admissions"
              className="inline-flex min-h-[50px] items-center gap-2 rounded-xl border border-white/20 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/10 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>Contact Admissions</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
