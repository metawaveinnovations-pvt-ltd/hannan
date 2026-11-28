import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function ClosingCta() {
  return (
    <section
      aria-labelledby="closing-cta-heading"
      className="bg-[#080808] py-16 sm:py-24 text-white"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2
              id="closing-cta-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance"
            >
              Ready to Turn Your Potential Into Skills?
            </h2>
            <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#B8B8B5]">
              Your journey towards creativity, technology, and professional growth
              starts with IDH.
            </p>
          </div>

          <div className="shrink-0">
            <Link
              to="/contact"
              className="inline-flex min-h-[48px] items-center gap-2.5 rounded-lg bg-white px-7 py-3.5 text-sm font-semibold text-[#080808] transition-colors duration-150 hover:bg-[#F5F5F3] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>Get in Touch</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
