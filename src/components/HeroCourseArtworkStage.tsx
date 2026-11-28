import { useState, type MouseEvent } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';

export interface HeroArtworkSlide {
  id: string;
  category: string;
  title: string;
  image: string;
  alt: string;
  primaryGlow: string;
  secondaryGlow: string;
  rimTint: string;
  satellites: [
    {
      shape: 'glass-orb' | 'gold-cube' | 'sapphire-prism' | 'metallic-ring';
      positionClass: string;
      size: number;
      floatRange: number;
      duration: number;
    },
    {
      shape: 'glass-orb' | 'gold-cube' | 'sapphire-prism' | 'metallic-ring';
      positionClass: string;
      size: number;
      floatRange: number;
      duration: number;
    },
    {
      shape: 'glass-orb' | 'gold-cube' | 'sapphire-prism' | 'metallic-ring';
      positionClass: string;
      size: number;
      floatRange: number;
      duration: number;
    },
  ];
}

interface HeroCourseArtworkStageProps {
  slide: HeroArtworkSlide;
  prefersReducedMotion: boolean;
}

const LIGHT_PARTICLES = [
  { top: '14%', left: '22%', size: 5, duration: 6.4, delay: 0.2, color: '#414340' },
  { top: '24%', left: '82%', size: 6, duration: 7.2, delay: 0.9, color: '#B8B8B5' },
  { top: '68%', left: '14%', size: 4, duration: 5.8, delay: 0.5, color: '#080808' },
  { top: '76%', left: '84%', size: 5, duration: 6.9, delay: 1.2, color: '#414340' },
  { top: '42%', left: '9%', size: 4, duration: 7.5, delay: 0.3, color: '#B8B8B5' },
  { top: '48%', left: '90%', size: 4, duration: 6.1, delay: 1.5, color: '#414340' },
];

function SculpturalSatellite({
  shape,
  size,
  rimTint,
}: {
  shape: 'glass-orb' | 'gold-cube' | 'sapphire-prism' | 'metallic-ring';
  size: number;
  rimTint: string;
}) {
  if (shape === 'glass-orb') {
    return (
      <span
        style={{
          width: size,
          height: size,
          background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.95) 0%, rgba(184,184,181,0.65) 38%, ${rimTint}55 78%, rgba(8,8,8,0.28) 100%)`,
          boxShadow: `0 10px 22px -6px rgba(8,8,8,0.22), inset 0 2px 4px rgba(255,255,255,0.85)`,
        }}
        className="block rounded-full backdrop-blur-[2px]"
      />
    );
  }

  if (shape === 'gold-cube') {
    return (
      <span
        style={{
          width: size,
          height: size,
          background:
            'linear-gradient(135deg, #F5F5F3 0%, #B8B8B5 52%, #414340 100%)',
          boxShadow:
            '0 12px 24px -6px rgba(8,8,8,0.22), inset 1px 1px 3px rgba(255,255,255,0.75)',
        }}
        className="block rounded-[6px] rotate-12"
      />
    );
  }

  if (shape === 'sapphire-prism') {
    return (
      <span
        style={{
          width: size,
          height: size,
          background: `linear-gradient(145deg, rgba(255,255,255,0.92) 0%, #B8B8B5 42%, #414340 85%, #080808 100%)`,
          boxShadow:
            '0 14px 26px -6px rgba(8,8,8,0.28), inset 1px 1px 4px rgba(255,255,255,0.8)',
        }}
        className="block rotate-45 rounded-[4px]"
      />
    );
  }

  return (
    <span
      style={{
        width: size,
        height: size,
        borderColor: rimTint,
        boxShadow: `0 8px 18px -4px rgba(8,8,8,0.18), inset 0 2px 4px rgba(255,255,255,0.7)`,
      }}
      className="block rounded-full border-[3px] opacity-80"
    />
  );
}

export function HeroCourseArtworkStage({
  slide,
  prefersReducedMotion,
}: HeroCourseArtworkStageProps) {
  const [hasImageError, setHasImageError] = useState(false);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothX = useSpring(pointerX, { stiffness: 110, damping: 22, mass: 0.6 });
  const smoothY = useSpring(pointerY, { stiffness: 110, damping: 22, mass: 0.6 });

  const tiltY = useTransform(smoothX, [-1, 1], [-4.5, 4.5]);
  const tiltX = useTransform(smoothY, [-1, 1], [4.5, -4.5]);
  const fgShiftX = useTransform(smoothX, [-1, 1], [-10, 10]);
  const fgShiftY = useTransform(smoothY, [-1, 1], [-8, 8]);
  const bgShiftX = useTransform(smoothX, [-1, 1], [8, -8]);
  const bgShiftY = useTransform(smoothY, [-1, 1], [6, -6]);

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handleMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <motion.div
      initial={
        prefersReducedMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.92, y: 12 }
      }
      animate={
        prefersReducedMotion
          ? { opacity: 1 }
          : { opacity: 1, scale: 1, y: 0 }
      }
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: 1100 }}
      className="relative flex w-full max-w-[490px] items-center justify-center py-2"
    >
      {/* Depth Layer 0: Studio Atmospheric Key & Violet-Blue Rim Lighting */}
      <motion.div
        aria-hidden="true"
        style={
          prefersReducedMotion
            ? undefined
            : { x: bgShiftX, y: bgShiftY }
        }
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [0.96, 1.05, 0.96], opacity: [0.7, 0.95, 0.7] }
          }
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 7.5, repeat: Infinity, ease: 'easeInOut' }
          }
          style={{
            background: `radial-gradient(circle, ${slide.primaryGlow} 0%, rgba(245,245,243,0) 70%)`,
          }}
          className="h-[240px] w-[240px] sm:h-[400px] sm:w-[400px] rounded-full blur-3xl"
        />
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [1.04, 0.94, 1.04], opacity: [0.55, 0.85, 0.55] }
          }
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 8.6, repeat: Infinity, ease: 'easeInOut' }
          }
          style={{
            background: `radial-gradient(circle, ${slide.secondaryGlow} 0%, rgba(245,245,243,0) 72%)`,
          }}
          className="absolute -top-2 right-4 h-56 w-56 sm:h-64 sm:w-64 rounded-full blur-3xl"
        />
      </motion.div>

      {/* Depth Layer 1: Tilted 3D Perspective Orbital Halo Rings (Freeform) */}
      <motion.div
        aria-hidden="true"
        style={
          prefersReducedMotion
            ? undefined
            : { x: bgShiftX, y: bgShiftY }
        }
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div
          style={{
            transform: 'rotateX(68deg) rotateZ(-18deg)',
            borderColor: `${slide.rimTint}2B`,
          }}
          className="relative h-[240px] w-[240px] sm:h-[410px] sm:w-[410px] rounded-full border"
        >
          <motion.span
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 24, repeat: Infinity, ease: 'linear' }
            }
            className="absolute inset-0 block"
          >
            <span
              style={{
                background: `radial-gradient(circle at 35% 35%, #FFFFFF, ${slide.rimTint})`,
                boxShadow: `0 0 14px ${slide.rimTint}66`,
              }}
              className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full"
            />
          </motion.span>
        </div>

        <div
          style={{
            transform: 'rotateX(72deg) rotateZ(22deg)',
            borderColor: 'rgba(65, 67, 64, 0.22)',
          }}
          className="absolute h-[200px] w-[200px] sm:h-[350px] sm:w-[350px] rounded-full border border-dashed"
        >
          <motion.span
            animate={prefersReducedMotion ? undefined : { rotate: -360 }}
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 30, repeat: Infinity, ease: 'linear' }
            }
            className="absolute inset-0 block"
          >
            <span
              style={{
                background: 'radial-gradient(circle at 35% 35%, #FFFFFF, #414340)',
                boxShadow: '0 0 12px rgba(65,67,64,0.45)',
              }}
              className="absolute -bottom-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full"
            />
          </motion.span>
        </div>
      </motion.div>

      {/* Ambient Floating Light Particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {LIGHT_PARTICLES.map((particle, idx) => (
          <motion.span
            key={idx}
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    y: [0, -14, 0],
                    x: [0, idx % 2 === 0 ? 5 : -5, 0],
                    opacity: [0.25, 0.7, 0.25],
                  }
            }
            transition={
              prefersReducedMotion
                ? undefined
                : {
                    duration: particle.duration,
                    delay: particle.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
            style={{
              top: particle.top,
              left: particle.left,
              width: particle.size,
              height: particle.size,
              backgroundColor: particle.color,
              boxShadow: `0 0 10px ${particle.color}`,
            }}
            className="absolute rounded-full blur-[0.5px]"
          />
        ))}
      </div>

      {/* Depth Layer 2: Central Commissioned 3D Studio Artwork (420–470px desktop) */}
      <div className="relative flex flex-col items-center">
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : {
                  rotateX: tiltX,
                  rotateY: tiltY,
                  transformStyle: 'preserve-3d',
                }
          }
          className="relative flex items-center justify-center"
        >
          <motion.div
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    y: [0, -9, 0],
                    rotateZ: [-0.6, 0.6, -0.6],
                  }
            }
            transition={
              prefersReducedMotion
                ? undefined
                : {
                    duration: 5.8,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
            className="relative w-[min(290px,78vw)] sm:w-[390px] lg:w-[465px] aspect-square flex items-center justify-center"
          >
            {hasImageError ? (
              <div className="flex flex-col items-center justify-center text-center p-6">
                <p className="text-xs font-bold tracking-wider text-[#414340]">
                  {slide.category}
                </p>
                <p className="mt-2 font-display text-2xl font-bold text-[#080808]">
                  {slide.title}
                </p>
              </div>
            ) : (
              <img
                src={slide.image}
                alt={slide.alt}
                referrerPolicy="no-referrer"
                onError={() => setHasImageError(true)}
                style={{
                  WebkitMaskImage:
                    'radial-gradient(closest-side, rgba(0,0,0,1) 75%, rgba(0,0,0,0.92) 86%, rgba(0,0,0,0) 99%)',
                  maskImage:
                    'radial-gradient(closest-side, rgba(0,0,0,1) 75%, rgba(0,0,0,0.92) 86%, rgba(0,0,0,0) 99%)',
                }}
                className="h-full w-full object-contain mix-blend-multiply select-none pointer-events-none"
              />
            )}
          </motion.div>

          {/* Depth Layer 3: Foreground 3D Sculptural Satellites (Parallax Depth) */}
          <motion.div
            aria-hidden="true"
            style={
              prefersReducedMotion
                ? undefined
                : { x: fgShiftX, y: fgShiftY }
            }
            className="pointer-events-none absolute inset-0"
          >
            {slide.satellites.map((sat, idx) => (
              <motion.div
                key={idx}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        y: [0, -sat.floatRange, 0],
                        rotate: idx === 1 ? [0, 14, 0] : [0, -10, 0],
                      }
                }
                transition={
                  prefersReducedMotion
                    ? undefined
                    : {
                        duration: sat.duration,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }
                }
                className={`absolute ${sat.positionClass}`}
              >
                <SculpturalSatellite
                  shape={sat.shape}
                  size={sat.size}
                  rimTint={slide.rimTint}
                />
              </motion.div>
            ))}
          </motion.div>
        </motion.div>

        {/* Depth Layer 4: Dual-Layered Soft Ambient Occlusion Contact Shadow */}
        <motion.div
          aria-hidden="true"
          animate={
            prefersReducedMotion
              ? undefined
              : { scaleX: [1, 0.91, 1], opacity: [0.42, 0.26, 0.42] }
          }
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 5.8, repeat: Infinity, ease: 'easeInOut' }
          }
          className="-mt-3 flex flex-col items-center"
        >
          <div className="h-3.5 w-48 sm:w-64 rounded-full bg-[#080808]/15 blur-md" />
          <div className="-mt-2 h-2 w-28 sm:w-36 rounded-full bg-[#414340]/15 blur-sm" />
        </motion.div>
      </div>
    </motion.div>
  );
}
