import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  HeroCourseArtworkStage,
  type HeroArtworkSlide,
} from './HeroCourseArtworkStage';
import artGraphicDesign from '../assets/images/studio3d_graphic_design_1794695804903.jpg';
import artFoundationAi from '../assets/images/studio3d_foundation_ai_1794695805133.jpg';
import artPython from '../assets/images/studio3d_python_programming_1794695806191.jpg';
import artWebDesignAi from '../assets/images/studio3d_web_design_ai_1794695806300.jpg';
import artDigitalMarketing from '../assets/images/studio3d_digital_marketing_1794695808423.jpg';
import artEnglishLanguage from '../assets/images/studio3d_english_language_1794695809175.jpg';
import artCyberSecurity from '../assets/images/studio3d_cyber_security_1794695809336.jpg';

interface SynchronizedSlide extends HeroArtworkSlide {
  slug: string;
  courseQueryName: string;
  description: string;
}

const SLIDES: SynchronizedSlide[] = [
  {
    id: 'slide-01',
    slug: 'graphic-design',
    courseQueryName: 'Graphic Design',
    category: 'CREATIVE DESIGN',
    title: 'Graphic Design',
    description:
      'Turn your imagination into powerful visual designs. Develop creative skills and learn to communicate ideas through professional graphic design.',
    image: artGraphicDesign,
    alt: 'Studio 3D illustration of a digital pen tablet, floating frosted glass Bezier curves, color swatches, artist brush, drafting pencils, typographic blocks, and refractive glass prism',
    primaryGlow: 'rgba(65, 67, 64, 0.16)',
    secondaryGlow: 'rgba(184, 184, 181, 0.24)',
    rimTint: '#414340',
    satellites: [
      { shape: 'sapphire-prism', positionClass: 'top-8 left-4', size: 22, floatRange: 11, duration: 5.8 },
      { shape: 'gold-cube', positionClass: 'bottom-16 right-4', size: 18, floatRange: 9, duration: 6.6 },
      { shape: 'glass-orb', positionClass: 'top-16 right-8', size: 20, floatRange: 12, duration: 7.1 },
    ],
  },
  {
    id: 'slide-02',
    slug: 'foundation-of-ai',
    courseQueryName: 'Foundation of AI',
    category: 'FUTURE TECHNOLOGY',
    title: 'Foundation of AI',
    description:
      'Explore the world of artificial intelligence and understand the intelligent technologies transforming our future.',
    image: artFoundationAi,
    alt: 'Studio 3D illustration of a sleek ceramic and titanium AI companion beside a luminous crystal neural brain orb and orbiting data rings',
    primaryGlow: 'rgba(8, 8, 8, 0.14)',
    secondaryGlow: 'rgba(184, 184, 181, 0.24)',
    rimTint: '#080808',
    satellites: [
      { shape: 'glass-orb', positionClass: 'top-10 left-6', size: 24, floatRange: 12, duration: 6.2 },
      { shape: 'metallic-ring', positionClass: 'bottom-20 left-10', size: 22, floatRange: 10, duration: 6.9 },
      { shape: 'sapphire-prism', positionClass: 'top-14 right-6', size: 18, floatRange: 9, duration: 5.9 },
    ],
  },
  {
    id: 'slide-03',
    slug: 'python-programming',
    courseQueryName: 'Python Programming',
    category: 'PROGRAMMING',
    title: 'Python Programming',
    description:
      'Learn programming fundamentals, develop logical thinking, and start building your journey in technology.',
    image: artPython,
    alt: 'Studio 3D illustration of an anodized navy laptop with floating frosted code panes, cobalt and gold ribbons, brushed steel brackets, and geometric polyhedra',
    primaryGlow: 'rgba(65, 67, 64, 0.16)',
    secondaryGlow: 'rgba(184, 184, 181, 0.22)',
    rimTint: '#414340',
    satellites: [
      { shape: 'gold-cube', positionClass: 'top-10 left-8', size: 20, floatRange: 10, duration: 6.5 },
      { shape: 'sapphire-prism', positionClass: 'bottom-14 right-6', size: 20, floatRange: 11, duration: 5.7 },
      { shape: 'glass-orb', positionClass: 'bottom-24 left-3', size: 18, floatRange: 9, duration: 7.2 },
    ],
  },
  {
    id: 'slide-04',
    slug: 'web-design-with-ai',
    courseQueryName: 'Web Design with AI',
    category: 'DIGITAL CREATION',
    title: 'Web Design with AI',
    description:
      'Learn to create modern websites and digital experiences using creative design skills and AI-powered tools.',
    image: artWebDesignAi,
    alt: 'Studio 3D illustration of layered frosted glass browser stages, responsive mobile viewports, interactive UI controls, and a spherical AI design drone projecting alignment rays',
    primaryGlow: 'rgba(8, 8, 8, 0.14)',
    secondaryGlow: 'rgba(184, 184, 181, 0.24)',
    rimTint: '#080808',
    satellites: [
      { shape: 'glass-orb', positionClass: 'top-8 right-6', size: 22, floatRange: 11, duration: 6.1 },
      { shape: 'sapphire-prism', positionClass: 'bottom-16 left-5', size: 19, floatRange: 10, duration: 6.8 },
      { shape: 'metallic-ring', positionClass: 'top-20 left-4', size: 20, floatRange: 8, duration: 7.4 },
    ],
  },
  {
    id: 'slide-05',
    slug: 'digital-marketing',
    courseQueryName: 'Digital Marketing',
    category: 'DIGITAL BUSINESS',
    title: 'Digital Marketing',
    description:
      'Discover digital marketing strategies, build brand awareness, and understand how businesses grow online.',
    image: artDigitalMarketing,
    alt: 'Studio 3D illustration of sculpted glass and cobalt ascending growth bars, sapphire-and-gold directional arrow ribbon, analytics panels, and social medallions',
    primaryGlow: 'rgba(65, 67, 64, 0.16)',
    secondaryGlow: 'rgba(184, 184, 181, 0.22)',
    rimTint: '#414340',
    satellites: [
      { shape: 'gold-cube', positionClass: 'top-10 right-8', size: 19, floatRange: 10, duration: 6.4 },
      { shape: 'glass-orb', positionClass: 'bottom-16 left-6', size: 22, floatRange: 11, duration: 5.9 },
      { shape: 'metallic-ring', positionClass: 'top-20 left-5', size: 19, floatRange: 9, duration: 7.0 },
    ],
  },
  {
    id: 'slide-06',
    slug: 'english-language-program',
    courseQueryName: 'English Language Program',
    category: 'COMMUNICATION SKILLS',
    title: 'English Language',
    description:
      'Improve your English communication, develop confidence, and express yourself more effectively.',
    image: artEnglishLanguage,
    alt: 'Studio 3D illustration of linen-bound books, matte navy and satin gold Aa typography, frosted glass speech bubbles, studio headphones, and fountain pen nib',
    primaryGlow: 'rgba(8, 8, 8, 0.14)',
    secondaryGlow: 'rgba(184, 184, 181, 0.24)',
    rimTint: '#080808',
    satellites: [
      { shape: 'gold-cube', positionClass: 'top-12 left-5', size: 18, floatRange: 10, duration: 6.7 },
      { shape: 'glass-orb', positionClass: 'top-14 right-6', size: 21, floatRange: 11, duration: 6.0 },
      { shape: 'metallic-ring', positionClass: 'bottom-16 right-8', size: 20, floatRange: 8, duration: 7.3 },
    ],
  },
  {
    id: 'slide-07',
    slug: 'cyber-security',
    courseQueryName: 'Cyber Security',
    category: 'DIGITAL PROTECTION',
    title: 'Cyber Security',
    description:
      'Understand cybersecurity fundamentals and explore how digital systems, information, and networks are protected.',
    image: artCyberSecurity,
    alt: 'Studio 3D illustration of a precision-machined navy and brushed-titanium shield with glowing sapphire padlock core, sentinel orb drone, and optical protection rings',
    primaryGlow: 'rgba(65, 67, 64, 0.16)',
    secondaryGlow: 'rgba(184, 184, 181, 0.24)',
    rimTint: '#414340',
    satellites: [
      { shape: 'sapphire-prism', positionClass: 'top-8 left-6', size: 21, floatRange: 10, duration: 6.3 },
      { shape: 'glass-orb', positionClass: 'bottom-16 right-5', size: 22, floatRange: 12, duration: 5.8 },
      { shape: 'metallic-ring', positionClass: 'bottom-20 left-5', size: 20, floatRange: 9, duration: 7.1 },
    ],
  },
];

const AUTOPLAY_MS = 4000;

export function HeroFullCarousel() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(timer);
  }, [activeSlide, isPaused]);

  const goToSlide = (index: number) => {
    if (index === activeSlide) return;
    setDirection(index > activeSlide ? 1 : -1);
    setActiveSlide(index);
  };

  const handlePrev = () => {
    setDirection(-1);
    setActiveSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  };

  const handleNext = () => {
    setDirection(1);
    setActiveSlide((prev) => (prev + 1) % SLIDES.length);
  };

  const handleTouchStart = (e: TouchEvent<HTMLElement>) => {
    setIsPaused(true);
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLElement>) => {
    if (touchStartX.current !== null) {
      const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
      const delta = endX - touchStartX.current;

      if (Math.abs(delta) >= 40) {
        if (delta < 0) {
          handleNext();
        } else {
          handlePrev();
        }
      }
      touchStartX.current = null;
    }
    setIsPaused(false);
  };

  const currentSlide = SLIDES[activeSlide];

  return (
    <section
      className="bg-[#F5F5F3] text-[#080808] border-b border-[#B8B8B5]/60 overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-roledescription="carousel"
      aria-label="Innovative Design Hub Featured Programs"
    >
      <div className="mx-auto flex max-w-7xl flex-col justify-between px-4 py-10 sm:px-6 sm:py-12 lg:min-h-[640px] lg:px-8 lg:py-12">
        {/* Synchronized Two-Column Slide Stage */}
        <div className="flex flex-1 items-center">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentSlide.id}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * 20 }
              }
              animate={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * -20 }
              }
              transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
              className="flex w-full flex-col items-center gap-6 px-0 lg:flex-row lg:justify-between lg:gap-10 lg:pl-[50px] lg:pr-[30px]"
            >
              {/* LEFT SIDE — 45% Width (Synchronized Course Content) */}
              <div className="w-full lg:w-[45%]">
                <motion.p
                  initial={
                    prefersReducedMotion ? undefined : { opacity: 0, y: 8 }
                  }
                  animate={
                    prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
                  }
                  transition={{ duration: 0.32, delay: 0.04 }}
                  className="text-xs font-bold tracking-[0.16em] text-[#414340]"
                >
                  {currentSlide.category}
                </motion.p>

                <motion.h1
                  initial={
                    prefersReducedMotion ? undefined : { opacity: 0, y: 10 }
                  }
                  animate={
                    prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
                  }
                  transition={{ duration: 0.36, delay: 0.08 }}
                  className="mt-4 font-display text-[2rem] sm:text-5xl lg:text-[3.35rem] font-extrabold leading-[1.08] tracking-tight text-[#080808] text-balance"
                >
                  {currentSlide.title}
                </motion.h1>

                <motion.p
                  initial={
                    prefersReducedMotion ? undefined : { opacity: 0, y: 10 }
                  }
                  animate={
                    prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
                  }
                  transition={{ duration: 0.36, delay: 0.13 }}
                  className="mt-5 min-h-[4.5rem] sm:min-h-[78px] max-w-lg text-base sm:text-lg leading-relaxed text-[#414340]"
                >
                  {currentSlide.description}
                </motion.p>

                <motion.div
                  initial={
                    prefersReducedMotion ? undefined : { opacity: 0, y: 8 }
                  }
                  animate={
                    prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
                  }
                  transition={{ duration: 0.36, delay: 0.18 }}
                  className="mt-8 flex flex-wrap items-center gap-3.5"
                >
                  <Link
                    to={`/courses?course=${currentSlide.slug}`}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#080808] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#414340] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#080808]"
                  >
                    <span>Explore Course</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>

                  <Link
                    to={`/contact?course=${encodeURIComponent(
                      currentSlide.courseQueryName
                    )}`}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-[#B8B8B5] bg-white px-6 py-3 text-sm font-semibold text-[#080808] transition-colors duration-150 hover:border-[#080808] hover:bg-[#F5F5F3] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#080808]"
                  >
                    <span>Apply Now</span>
                  </Link>
                </motion.div>
              </div>

              {/* RIGHT SIDE — Multi-Layered Freeform 3D Studio Artwork */}
              <div className="w-full lg:w-[55%] flex items-center justify-center lg:justify-end">
                <HeroCourseArtworkStage
                  slide={currentSlide}
                  prefersReducedMotion={prefersReducedMotion}
                />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Synchronized Carousel Controls & Progress Bar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-t border-[#B8B8B5]/60 pt-5">
          {/* Slide Counter */}
          <div className="font-display text-xs sm:text-sm font-bold text-[#080808] tabular-nums">
            0{activeSlide + 1}{' '}
            <span className="font-medium text-[#414340]">
              / 0{SLIDES.length}
            </span>
          </div>

          {/* Seven Animated Progress Indicators */}
          <div
            className="flex items-center gap-1.5 sm:gap-2"
            role="tablist"
            aria-label="Select course slide"
          >
            {SLIDES.map((slide, idx) => {
              const isActive = idx === activeSlide;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Slide ${idx + 1}: ${slide.title}`}
                  onClick={() => goToSlide(idx)}
                  className="flex h-8 items-center px-0.5 focus-visible:outline-2 focus-visible:outline-[#080808] rounded"
                >
                  <span
                    className={`relative block h-1.5 overflow-hidden rounded-full bg-[#B8B8B5]/55 transition-all duration-200 ${
                      isActive ? 'w-8 sm:w-10' : 'w-2.5 hover:bg-[#414340]/60'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        key={slide.id}
                        initial={{
                          scaleX: prefersReducedMotion ? 1 : 0,
                        }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: prefersReducedMotion
                            ? 0
                            : AUTOPLAY_MS / 1000,
                          ease: 'linear',
                        }}
                        style={{ transformOrigin: 'left' }}
                        className="absolute inset-0 rounded-full bg-[#080808]"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Previous & Next Arrows */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous course"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#B8B8B5] bg-white text-[#080808] transition-colors hover:border-[#080808] hover:bg-[#080808] hover:text-white focus-visible:outline-2 focus-visible:outline-[#080808]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next course"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#B8B8B5] bg-white text-[#080808] transition-colors hover:border-[#080808] hover:bg-[#080808] hover:text-white focus-visible:outline-2 focus-visible:outline-[#080808]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
