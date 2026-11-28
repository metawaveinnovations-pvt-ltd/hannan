import { useState } from 'react';
import { Award, Compass, Layers, Sparkles } from 'lucide-react';
import { FACULTY_MEDIA, FACULTY_MEMBERS, TEACHING_PHILOSOPHY } from '../data/academy';
import { IdhBrandMark } from './IdhBrandMark';

interface FacultyShowcaseFrameProps {
  variant: 'leadership' | 'philosophy';
  className?: string;
}

/**
 * Editorial showcase container for the two official IDH faculty assets.
 * Preserves natural proportions without face-cropping when official images
 * are configured in FACULTY_MEDIA, and renders a bespoke Swiss-editorial
 * architectural composition when no image asset path is present yet.
 */
export function FacultyShowcaseFrame({
  variant,
  className = '',
}: FacultyShowcaseFrameProps) {
  const [imageFailed, setImageFailed] = useState(false);

  if (variant === 'leadership') {
    const leadership = FACULTY_MEDIA.leadershipExperts;
    const hasLeadershipImage = Boolean(leadership.src) && !imageFailed;

    return (
      <div className={`relative lg:pl-4 lg:pt-4 ${className}`}>
        {/* Architectural Offset Layering */}
        <div
          aria-hidden="true"
          className="absolute inset-x-4 top-0 bottom-4 rounded-2xl border border-[#B8B8B5] bg-[#F5F5F3] lg:left-0 lg:right-6"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-3 right-6 h-16 w-40 rounded-lg border border-[#B8B8B5]/80"
        />

        {/* Floating editorial label */}
        <div className="relative z-10 mb-3 inline-flex items-center gap-2 rounded-lg border border-[#B8B8B5]/70 bg-white px-3.5 py-2 text-xs font-semibold text-[#080808] shadow-[0_6px_18px_rgba(8,8,8,0.08)] lg:absolute lg:-top-1 lg:right-4 lg:mb-0">
          <Award className="h-4 w-4 text-[#414340]" aria-hidden="true" />
          <span>{leadership.floatingLabel}</span>
        </div>

        <figure className="relative overflow-hidden rounded-2xl border border-[#414340] bg-[#080808] shadow-[0_24px_60px_rgba(8,8,8,0.18)]">
          {hasLeadershipImage && leadership.src ? (
            <img
              src={leadership.src}
              alt={leadership.alt}
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="block w-full h-auto max-h-[540px] object-contain bg-[#080808]"
            />
          ) : (
            <div className="relative flex min-h-[360px] sm:min-h-[450px] flex-col justify-between p-5 sm:p-10 text-white">
              {/* Architectural Swiss Grid Overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(184,184,181,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(184,184,181,0.18) 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />
              {/* Crisp structural diagonal accent beam */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#414340]/35 blur-3xl"
              />

              <div className="relative flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-b border-white/15 pb-5">
                <div className="flex min-w-0 items-center gap-3">
                  <IdhBrandMark variant="light" className="h-9 w-9 shrink-0" />
                  <div>
                    <p className="font-display text-sm font-bold text-white">
                      Innovative Design Hub
                    </p>
                    <p className="text-xs text-[#B8B8B5]">
                      The Creative Designing Hub
                    </p>
                  </div>
                </div>
                <span className="text-xs font-medium text-[#B8B8B5] tabular-nums">
                  Est. 29 July 2024
                </span>
              </div>

              <div className="relative my-8 space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#B8B8B5]">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Academy Leadership & Senior Mentors</span>
                </div>
                <h2 className="font-display text-2xl sm:text-[2rem] font-extrabold leading-[1.15] tracking-tight text-white text-balance">
                  {leadership.headline}
                </h2>
                <p className="max-w-md text-sm leading-relaxed text-[#B8B8B5]">
                  Practical training across creative design, artificial
                  intelligence, software development, digital growth, and cyber
                  security.
                </p>
              </div>

              <div className="relative flex flex-wrap justify-between gap-4 sm:grid sm:grid-cols-3 border-t border-white/15 pt-5">
                <div>
                  <p className="text-xs text-[#B8B8B5]">Programs</p>
                  <p className="mt-1 font-display text-sm font-bold text-white tabular-nums">
                    7 Specializations
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#B8B8B5]">Format</p>
                  <p className="mt-1 font-display text-sm font-bold text-white">
                    Live Zoom
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#B8B8B5]">Scholarship</p>
                  <p className="mt-1 font-display text-sm font-bold text-[#F5F5F3] tabular-nums">
                    100+ Seats
                  </p>
                </div>
              </div>
            </div>
          )}

          <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#080808] px-5 py-3.5 text-xs text-[#B8B8B5]">
            <span className="font-semibold text-white">
              {leadership.caption}
            </span>
            <span className="text-[#B8B8B5]">
              Design · Technology · Career Development
            </span>
          </figcaption>
        </figure>
      </div>
    );
  }

  const philosophy = FACULTY_MEDIA.facultyPhilosophy;
  const hasPhilosophyImage = Boolean(philosophy.src) && !imageFailed;

  return (
    <div className={`relative ${className}`}>
      <div
        aria-hidden="true"
        className="absolute -top-2 -left-2 sm:-top-3 sm:-left-3 h-full w-full rounded-2xl border border-[#B8B8B5]/60 bg-[#F5F5F3]"
      />
      <figure className="relative overflow-hidden rounded-2xl border border-[#B8B8B5]/70 bg-white shadow-[0_16px_40px_rgba(8,8,8,0.08)]">
        {hasPhilosophyImage && philosophy.src ? (
          <img
            src={philosophy.src}
            alt={philosophy.alt}
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="block w-full h-auto max-h-[500px] object-contain bg-[#080808]"
          />
        ) : (
          <div className="relative bg-gradient-to-br from-[#080808] via-[#1C1D1C] to-[#414340] p-5 sm:p-9 text-white">
            <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-b border-white/15 pb-4">
              <div className="flex items-center gap-2.5">
                <Compass className="h-4 w-4 text-[#B8B8B5]" aria-hidden="true" />
                <span className="text-xs font-semibold tracking-wide text-[#F5F5F3]">
                  IDH Faculty & Teaching Philosophy
                </span>
              </div>
              <span className="text-xs font-medium text-[#B8B8B5] tabular-nums">
                {FACULTY_MEMBERS.length} Mentors
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {TEACHING_PHILOSOPHY.map((item, idx) => (
                <div
                  key={item.value}
                  className="rounded-xl border border-white/15 bg-white/[0.04] p-4"
                >
                  <p className="text-xs font-semibold text-[#B8B8B5] tabular-nums">
                    0{idx + 1}. {item.title}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#F5F5F3]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 border-t border-white/15 pt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#B8B8B5]">
              <span className="inline-flex items-center gap-1.5 font-medium text-white">
                <Sparkles className="h-3.5 w-3.5 text-[#B8B8B5]" aria-hidden="true" />
                <span>Dedicated Faculty Specializations</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Design, AI, Python, Web, Marketing, English & Cyber Security</span>
            </div>
          </div>
        )}
        <figcaption className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 border-t border-[#B8B8B5]/60 bg-white px-5 py-3.5 text-xs text-[#414340]">
          <span className="font-semibold text-[#080808]">{philosophy.headline}</span>
          <span>{philosophy.caption}</span>
        </figcaption>
      </figure>
    </div>
  );
}
