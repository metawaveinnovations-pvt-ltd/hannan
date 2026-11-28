import idhOfficialLogo from '../assets/images/WhatsApp Image 2026-11-18 at 11.14.00 PM.jpeg';

interface IdhBrandMarkProps {
  variant?: 'light' | 'dark';
  className?: string;
}

export function IdhBrandMark({
  variant = 'dark',
  className = 'h-9 w-9',
}: IdhBrandMarkProps) {
  if (variant === 'light') {
    return (
      <span
        className={`inline-flex items-center justify-center overflow-hidden rounded-lg bg-white p-0.5 shadow-sm ${className}`}
      >
        <img
          src={idhOfficialLogo}
          alt="Innovative Design Hub (IDH) logo"
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain select-none"
        />
      </span>
    );
  }

  return (
    <img
      src={idhOfficialLogo}
      alt="Innovative Design Hub (IDH) logo"
      referrerPolicy="no-referrer"
      className={`object-contain mix-blend-multiply select-none ${className}`}
    />
  );
}
