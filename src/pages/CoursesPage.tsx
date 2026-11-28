import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  User,
  X,
} from 'lucide-react';
import {
  COURSES,
  LEARNING_BENEFITS,
  type CourseCategory,
  type CourseItem,
} from '../data/academy';
import { usePageMeta } from '../hooks/usePageMeta';
import { BenefitIcon, CourseIcon } from '../components/CourseIcon';
import { ScholarshipBanner } from '../components/ScholarshipBanner';

const CATEGORIES: Array<'All' | CourseCategory> = [
  'All',
  'Design & Media',
  'AI & Software',
  'Growth & Communication',
  'Security',
];

const COURSE_PAGE_BENEFITS = [
  {
    title: '100% Online Zoom Classes',
    description: LEARNING_BENEFITS[1].description,
    iconName: LEARNING_BENEFITS[1].iconName,
  },
  {
    title: 'Expert Instructors',
    description: LEARNING_BENEFITS[0].description,
    iconName: LEARNING_BENEFITS[0].iconName,
  },
  {
    title: 'Class Recordings Provided',
    description: LEARNING_BENEFITS[2].description,
    iconName: LEARNING_BENEFITS[2].iconName,
  },
  {
    title: 'Practical Learning',
    description: LEARNING_BENEFITS[3].description,
    iconName: LEARNING_BENEFITS[3].iconName,
  },
  {
    title: 'Certificate Opportunities',
    description: LEARNING_BENEFITS[4].description,
    iconName: LEARNING_BENEFITS[4].iconName,
  },
  {
    title: 'Internship Opportunities',
    description: LEARNING_BENEFITS[5].description,
    iconName: LEARNING_BENEFITS[5].iconName,
  },
] as const;

export function CoursesPage() {
  usePageMeta({
    title: 'Courses & Programs — Innovative Design Hub (IDH)',
    description:
      'Discover all seven practical skill programs at IDH: Graphic Design, Foundation of AI, Python Programming, Web Design with AI, Digital Marketing, English Language Program, and Cyber Security.',
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState<'All' | CourseCategory>('All');
  const [activeCourse, setActiveCourse] = useState<CourseItem | null>(null);

  // Sync ?course=<slug> query param to detail drawer
  useEffect(() => {
    const slug = searchParams.get('course');
    if (slug) {
      const found = COURSES.find((c) => c.slug === slug);
      if (found) {
        setActiveCourse(found);
      }
    }
  }, [searchParams]);

  const handleOpenDetails = (course: CourseItem) => {
    setActiveCourse(course);
    setSearchParams({ course: course.slug }, { replace: true });
  };

  const handleCloseDetails = () => {
    setActiveCourse(null);
    if (searchParams.has('course')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('course');
      setSearchParams(nextParams, { replace: true });
    }
  };

  // Close drawer on Escape key and lock background scroll while open
  useEffect(() => {
    if (!activeCourse) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveCourse(null);
        if (searchParams.has('course')) {
          const nextParams = new URLSearchParams(searchParams);
          nextParams.delete('course');
          setSearchParams(nextParams, { replace: true });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeCourse, searchParams, setSearchParams]);

  const filteredCourses = useMemo(() => {
    if (selectedCategory === 'All') return COURSES;
    return COURSES.filter((course) => course.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <div>
      {/* Hero */}
      <section className="bg-white pt-12 pb-14 sm:pt-16 sm:pb-16 border-b border-[#B8B8B5]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#414340]">
                IDH Curriculum · 7 Specialized Programs
              </p>
              <h1 className="mt-4 font-display text-[clamp(1.9rem,4vw,3.5rem)] font-extrabold leading-[1.08] tracking-tight text-[#080808] text-balance">
                Discover Your Next Skill.
              </h1>
              <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#414340]">
                Explore practical learning programs designed for the digital
                world.
              </p>
            </div>

            <div className="text-sm text-[#414340]">
              <span className="font-semibold text-[#080808]">100% Online</span>{' '}
              <span aria-hidden="true">·</span> Live Zoom Sessions{' '}
              <span aria-hidden="true">·</span> Recordings Included
            </div>
          </div>

          {/* Interactive Filter Controls */}
          <div
            role="tablist"
            aria-label="Filter programs by category"
            className="mt-10 flex flex-wrap items-center gap-2 border-t border-[#B8B8B5]/60 pt-6"
          >
            {CATEGORIES.map((category) => {
              const isSelected = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#080808] ${
                    isSelected
                      ? 'bg-[#080808] text-white'
                      : 'border border-[#B8B8B5] bg-white text-[#414340] hover:border-[#080808] hover:text-[#080808]'
                  }`}
                >
                  {category === 'All' ? 'All Programs (7)' : category}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Complete 7-Program Directory */}
      <section aria-label="Course Directory" className="bg-[#F5F5F3] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 sm:gap-7 md:grid-cols-2">
            {filteredCourses.map((course, index) => {
              const isSpanFull =
                selectedCategory === 'All' &&
                filteredCourses.length % 2 === 1 &&
                index === filteredCourses.length - 1;

              return (
                <article
                  key={course.slug}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#B8B8B5]/60 bg-white p-5 sm:p-8 shadow-[0_12px_36px_-24px_rgba(8,8,8,0.16)] transition-all duration-300 hover:-translate-y-1 hover:border-[#080808] hover:shadow-[0_24px_54px_-22px_rgba(8,8,8,0.22)] ${
                    isSpanFull ? 'md:col-span-2' : ''
                  }`}
                >
                  {/* Top Signature Gradient Hairline */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#080808] via-[#414340] to-[#B8B8B5] opacity-80 transition-opacity duration-300 group-hover:opacity-100"
                  />

                  {/* Subtle Corner Studio Glow */}
                  <div
                    aria-hidden="true"
                    style={{
                      background:
                        'radial-gradient(circle at top right, rgba(65, 67, 64, 0.08) 0%, rgba(255, 255, 255, 0) 68%)',
                    }}
                    className="pointer-events-none absolute inset-0 opacity-70 transition-opacity duration-300 group-hover:opacity-100"
                  />

                  <div
                    className={`relative ${
                      isSpanFull
                        ? 'grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start'
                        : ''
                    }`}
                  >
                    <div className={isSpanFull ? 'md:col-span-7' : ''}>
                      <div className="flex items-start justify-between gap-3 sm:gap-4">
                        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#B8B8B5]/60 bg-gradient-to-br from-[#F5F5F3] to-[#EAEAE6] text-[#080808] transition-all duration-300 group-hover:border-transparent group-hover:from-[#080808] group-hover:to-[#414340] group-hover:text-white group-hover:shadow-[0_10px_20px_-8px_rgba(8,8,8,0.45)]">
                            <CourseIcon
                              name={course.iconName}
                              className="h-5 w-5"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[#414340]">
                              <span>{course.category}</span>
                              <span
                                aria-hidden="true"
                                className="text-[#B8B8B5]"
                              >
                                ·
                              </span>
                              <span className="font-medium text-[#414340]">
                                Live Zoom
                              </span>
                            </div>
                            <h2 className="mt-1 font-display text-lg sm:text-2xl font-extrabold tracking-tight text-[#080808] transition-colors duration-200 group-hover:text-[#414340]">
                              {course.title}
                            </h2>
                          </div>
                        </div>
                        <span className="shrink-0 font-display text-xs font-bold tracking-wider text-[#B8B8B5] transition-colors duration-200 group-hover:text-[#080808] tabular-nums">
                          0{index + 1}
                        </span>
                      </div>

                      <p className="mt-5 text-sm sm:text-[15px] leading-relaxed text-[#414340]">
                        {course.shortDescription}
                      </p>
                    </div>

                    {/* Key Learning Focus Highlights */}
                    <div
                      className={`mt-6 border-t border-[#B8B8B5]/50 pt-4 ${
                        isSpanFull
                          ? 'md:col-span-5 md:mt-0 md:border-t-0 md:border-l md:pl-8 md:pt-0'
                          : ''
                      }`}
                    >
                      <p className="text-xs font-bold tracking-wide text-[#080808]">
                        Key Focus Areas
                      </p>
                      <ul className="mt-3 space-y-2">
                        {course.focusAreas.slice(0, 3).map((area) => (
                          <li
                            key={area}
                            className="flex items-start gap-2.5 text-xs sm:text-[13px] leading-snug text-[#080808]"
                          >
                            <Check
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#414340]"
                              aria-hidden="true"
                            />
                            <span>{area}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Card Footer: Instructor Attribution & Actions */}
                  <div className="relative mt-7 flex flex-col gap-4 border-t border-[#B8B8B5]/50 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2.5 text-sm">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F3] text-[#414340]">
                        <User className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <div>
                        <span className="block text-[11px] font-medium leading-none text-[#414340]">
                          Instructor
                        </span>
                        <span className="mt-1 block text-sm font-bold leading-none text-[#080808]">
                          {course.instructor}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
                      <Link
                        to={`/contact?course=${encodeURIComponent(
                          course.title
                        )}`}
                        className="text-xs font-semibold text-[#414340] transition-colors hover:text-[#080808] whitespace-nowrap shrink-0"
                      >
                        Apply Now
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(course)}
                        className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-[#B8B8B5] bg-[#F5F5F3] px-4 py-2 text-xs sm:text-sm font-semibold text-[#080808] transition-all duration-200 hover:border-[#080808] hover:bg-[#080808] hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#080808]"
                      >
                        <span>Explore Details</span>
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Learning Benefits Section */}
      <section
        aria-labelledby="learning-benefits-heading"
        className="bg-white py-16 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#414340]">
              Learning Experience
            </p>
            <h2
              id="learning-benefits-heading"
              className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#080808] text-balance"
            >
              Built for Accessibility and Practical Mastery
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 divide-y divide-[#B8B8B5]/60 border border-[#B8B8B5]/60 rounded-2xl overflow-hidden md:grid-cols-2 lg:grid-cols-3 md:divide-y-0">
            {COURSE_PAGE_BENEFITS.map((benefit, index) => (
              <div
                key={benefit.title}
                className={`p-6 sm:p-8 ${
                  index < 4 ? 'md:border-b md:border-[#B8B8B5]/60 lg:border-b-0' : ''
                } ${
                  index % 2 === 0
                    ? 'md:border-r md:border-[#B8B8B5]/60 lg:border-r-0'
                    : ''
                } ${index < 3 ? 'lg:border-b lg:border-[#B8B8B5]/60' : ''} ${
                  index % 3 !== 2 ? 'lg:border-r lg:border-[#B8B8B5]/60' : ''
                }`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#B8B8B5]/60 bg-[#F5F5F3] text-[#080808]">
                  <BenefitIcon name={benefit.iconName} className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-display text-lg font-bold text-[#080808]">
                  {benefit.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#414340]">
                  {benefit.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Scholarship Banner */}
      <ScholarshipBanner variant="courses" />

      {/* Slide-Over Course Details Drawer */}
      {activeCourse && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#080808]/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-course-title"
          onClick={handleCloseDetails}
        >
          <div
            className="relative flex h-full w-full max-w-xl flex-col justify-between overflow-y-auto overscroll-contain bg-white p-5 sm:p-10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-start justify-between gap-4 border-b border-[#B8B8B5]/60 pb-6">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#B8B8B5]/60 bg-[#F5F5F3] text-[#080808]">
                    <CourseIcon name={activeCourse.iconName} className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#414340]">
                      {activeCourse.category}
                    </p>
                    <h2
                      id="drawer-course-title"
                      className="font-display text-2xl font-bold text-[#080808]"
                    >
                      {activeCourse.title}
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCloseDetails}
                  aria-label="Close course details"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#B8B8B5]/60 text-[#414340] transition-colors hover:bg-[#F5F5F3] hover:text-[#080808]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-7 space-y-7">
                <div>
                  <h3 className="font-display text-xs font-bold tracking-wide text-[#414340]">
                    Program Overview
                  </h3>
                  <p className="mt-2.5 text-base leading-relaxed text-[#080808]">
                    {activeCourse.overview}
                  </p>
                </div>

                <div className="rounded-xl border border-[#B8B8B5]/60 bg-[#F5F5F3] p-5">
                  <p className="text-xs font-semibold tracking-wide text-[#414340]">
                    Faculty Mentor
                  </p>
                  <p className="mt-1.5 font-display text-lg font-bold text-[#080808]">
                    {activeCourse.instructor}
                  </p>
                  {activeCourse.instructorNote && (
                    <p className="mt-1 text-xs font-medium text-[#414340]">
                      {activeCourse.instructorNote}
                    </p>
                  )}
                </div>

                <div>
                  <h3 className="font-display text-xs font-bold tracking-wide text-[#414340]">
                    Key Learning Focus
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {activeCourse.focusAreas.map((area) => (
                      <li
                        key={area}
                        className="flex items-start gap-2.5 text-sm text-[#080808]"
                      >
                        <Check
                          className="h-4 w-4 shrink-0 text-[#414340] mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{area}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-[#B8B8B5]/60 pt-5 text-sm text-[#414340]">
                  Format: 100% Online Live Zoom Classes with Class Recordings.
                  Contact IDH admissions directly for upcoming cohort schedule,
                  fee, and enrollment details.
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 border-t border-[#B8B8B5]/60 pt-6">
              <Link
                to={`/contact?course=${encodeURIComponent(activeCourse.title)}`}
                className="inline-flex min-h-[44px] w-full sm:w-auto sm:flex-1 items-center justify-center gap-2 rounded-lg bg-[#080808] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#414340] whitespace-nowrap"
              >
                <span>Inquire About This Course</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={handleCloseDetails}
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center rounded-lg border border-[#B8B8B5] px-5 py-3 text-sm font-semibold text-[#080808] transition-colors hover:bg-[#F5F5F3]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
