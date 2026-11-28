import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { COURSES, type CourseItem } from '../data/academy';
import { CourseIcon } from './CourseIcon';

function DisciplineGraphic({ slug }: { slug: string }) {
  switch (slug) {
    case 'graphic-design':
      return (
        <svg
          viewBox="0 0 240 160"
          fill="none"
          aria-hidden="true"
          className="h-full w-full opacity-25 transition-transform duration-500 group-hover:scale-105"
        >
          <circle cx="170" cy="64" r="48" stroke="#B8B8B5" strokeWidth="1.5" />
          <rect
            x="96"
            y="42"
            width="84"
            height="84"
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />
          <line x1="60" y1="140" x2="220" y2="20" stroke="#B8B8B5" strokeWidth="1" />
        </svg>
      );
    case 'foundation-of-ai':
      return (
        <svg
          viewBox="0 0 200 140"
          fill="none"
          aria-hidden="true"
          className="h-full w-full opacity-30 transition-transform duration-500 group-hover:scale-105"
        >
          <circle cx="50" cy="40" r="5" fill="#414340" />
          <circle cx="110" cy="28" r="5" fill="#B8B8B5" />
          <circle cx="160" cy="70" r="6" fill="#080808" />
          <circle cx="100" cy="105" r="5" fill="#414340" />
          <path
            d="M50 40 L110 28 L160 70 L100 105 Z M50 40 L160 70 M110 28 L100 105"
            stroke="#414340"
            strokeWidth="1.2"
          />
        </svg>
      );
    case 'python-programming':
      return (
        <svg
          viewBox="0 0 180 120"
          fill="none"
          aria-hidden="true"
          className="h-full w-full opacity-25 transition-transform duration-500 group-hover:translate-x-1"
        >
          <path d="M36 32 L18 60 L36 88" stroke="#414340" strokeWidth="2" />
          <path d="M144 32 L162 60 L144 88" stroke="#414340" strokeWidth="2" />
          <line x1="74" y1="92" x2="106" y2="28" stroke="#B8B8B5" strokeWidth="2" />
        </svg>
      );
    case 'web-design-with-ai':
      return (
        <svg
          viewBox="0 0 220 120"
          fill="none"
          aria-hidden="true"
          className="h-full w-full opacity-25 transition-transform duration-500 group-hover:scale-105"
        >
          <rect x="20" y="16" width="180" height="88" rx="8" stroke="#414340" strokeWidth="1.4" />
          <line x1="20" y1="38" x2="200" y2="38" stroke="#414340" strokeWidth="1.2" />
          <rect x="34" y="52" width="68" height="36" rx="4" stroke="#B8B8B5" strokeWidth="1.2" />
          <line x1="116" y1="56" x2="182" y2="56" stroke="#414340" strokeWidth="1.5" />
          <line x1="116" y1="70" x2="164" y2="70" stroke="#B8B8B5" strokeWidth="1.5" />
          <line x1="116" y1="84" x2="174" y2="84" stroke="#414340" strokeWidth="1.5" />
        </svg>
      );
    case 'digital-marketing':
      return (
        <svg
          viewBox="0 0 180 120"
          fill="none"
          aria-hidden="true"
          className="h-full w-full opacity-30 transition-transform duration-500 group-hover:-translate-y-1"
        >
          <polyline
            points="20,96 62,72 96,82 156,28"
            stroke="#414340"
            strokeWidth="2"
          />
          <circle cx="156" cy="28" r="5" fill="#080808" />
          <line x1="20" y1="104" x2="164" y2="104" stroke="#B8B8B5" strokeWidth="1.2" />
        </svg>
      );
    case 'english-language-program':
      return (
        <svg
          viewBox="0 0 180 120"
          fill="none"
          aria-hidden="true"
          className="h-full w-full opacity-25"
        >
          <rect x="36" y="42" width="4" height="36" rx="2" fill="#414340" />
          <rect x="52" y="26" width="4" height="68" rx="2" fill="#B8B8B5" />
          <rect x="68" y="34" width="4" height="52" rx="2" fill="#414340" />
          <rect x="84" y="20" width="4" height="80" rx="2" fill="#080808" />
          <rect x="100" y="38" width="4" height="44" rx="2" fill="#414340" />
          <rect x="116" y="48" width="4" height="24" rx="2" fill="#B8B8B5" />
        </svg>
      );
    default:
      return (
        <svg
          viewBox="0 0 180 120"
          fill="none"
          aria-hidden="true"
          className="h-full w-full opacity-30 transition-transform duration-500 group-hover:scale-105"
        >
          <path
            d="M90 18 L138 36 V66 C138 90 116 104 90 112 C64 104 42 90 42 66 V36 L90 18 Z"
            stroke="#414340"
            strokeWidth="1.6"
          />
          <path
            d="M90 32 L122 44 V65 C122 81 107 91 90 97 C73 91 58 81 58 65 V44 L90 32 Z"
            stroke="#B8B8B5"
            strokeWidth="1.2"
          />
        </svg>
      );
  }
}

export function HomeCourseBento() {
  const orderedSlugs = [
    'graphic-design',
    'foundation-of-ai',
    'python-programming',
    'web-design-with-ai',
    'digital-marketing',
    'english-language-program',
    'cyber-security',
  ];

  const orderedCourses = orderedSlugs
    .map((slug) => COURSES.find((c) => c.slug === slug))
    .filter((c): c is CourseItem => Boolean(c));

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
      {orderedCourses.map((course, index) => {
        const numLabel = `0${index + 1}`;
        const isFeatured = index === 0;
        const isSecond = index === 1;

        // Asymmetric Bento layout:
        // Row 1: 01 (7 cols, featured dark navy) + 02 (5 cols, crisp ice/blue)
        // Row 2: 03 (4 cols) + 04 (8 cols wide)
        // Row 3: 05 (4 cols) + 06 (4 cols) + 07 (4 cols)
        const spanClasses =
          index === 0
            ? 'md:col-span-2 lg:col-span-7 lg:min-h-[340px]'
            : index === 1
              ? 'md:col-span-2 lg:col-span-5 lg:min-h-[340px]'
              : index === 2
                ? 'lg:col-span-4 lg:min-h-[260px]'
                : index === 3
                  ? 'lg:col-span-8 lg:min-h-[260px]'
                  : index === 6
                    ? 'md:col-span-2 lg:col-span-4 lg:min-h-[250px]'
                    : 'lg:col-span-4 lg:min-h-[250px]';

        const surfaceClasses = isFeatured
          ? 'bg-[#080808] border-[#080808] text-white hover:border-[#414340]'
          : isSecond
            ? 'bg-white border-[#B8B8B5] text-[#080808] hover:border-[#080808]'
            : index === 3
              ? 'bg-[#EAEAE6] border-[#B8B8B5] text-[#080808] hover:border-[#080808]'
              : 'bg-white border-[#B8B8B5]/65 text-[#080808] hover:border-[#080808]';

        return (
          <Link
            key={course.slug}
            to={`/courses?course=${course.slug}`}
            className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-6 sm:p-8 transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#080808] ${spanClasses} ${surfaceClasses}`}
          >
            {/* Subtle Abstract Discipline Graphic */}
            <div className="pointer-events-none absolute right-2 bottom-2 h-32 w-44 sm:h-36 sm:w-52">
              <DisciplineGraphic slug={course.slug} />
            </div>

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-3 sm:gap-4">
                <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold tracking-wider">
                  <span
                    className={`tabular-nums ${
                      isFeatured ? 'text-[#B8B8B5]' : 'text-[#414340]'
                    }`}
                  >
                    {numLabel}
                  </span>
                  <span
                    aria-hidden="true"
                    className={isFeatured ? 'text-white/25' : 'text-[#B8B8B5]'}
                  >
                    /
                  </span>
                  <span
                    className={isFeatured ? 'text-[#F5F5F3]' : 'text-[#414340]'}
                  >
                    {course.category}
                  </span>
                </div>

                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                    isFeatured
                      ? 'border-white/15 bg-[#414340]/45 text-white'
                      : 'border-[#B8B8B5]/60 bg-[#F5F5F3] text-[#080808]'
                  }`}
                >
                  <CourseIcon name={course.iconName} className="h-4 w-4" />
                </div>
              </div>

              <h3
                className={`mt-6 font-display font-bold tracking-tight ${
                  isFeatured
                    ? 'text-2xl sm:text-3xl text-white'
                    : 'text-xl sm:text-2xl text-[#080808]'
                }`}
              >
                {course.title}
              </h3>

              <p
                className={`mt-3 max-w-md text-sm leading-relaxed ${
                  isFeatured ? 'text-[#B8B8B5] sm:text-base' : 'text-[#414340]'
                }`}
              >
                {course.shortDescription}
              </p>
            </div>

            <div
              className={`relative z-10 mt-8 flex flex-wrap items-center justify-between gap-2 border-t pt-4 ${
                isFeatured ? 'border-white/15' : 'border-[#B8B8B5]/50'
              }`}
            >
              <span
                className={`text-xs font-medium ${
                  isFeatured ? 'text-[#B8B8B5]' : 'text-[#414340]'
                }`}
              >
                {course.instructor}
              </span>

              <span
                className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold ${
                  isFeatured ? 'text-white' : 'text-[#080808]'
                }`}
              >
                <span>Explore</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
