import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Copy,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  Send,
} from 'lucide-react';
import {
  ACADEMY_INFO,
  CONTACT_PHONES,
  COURSES,
} from '../data/academy';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  submitContactInquiry,
  type ContactSubmissionResult,
} from '../services/contactService';

interface FormState {
  fullName: string;
  email: string;
  phone: string;
  interestedCourse: string;
  subject: string;
  message: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const COURSE_OPTIONS = [
  ...COURSES.map((c) => c.title),
  'Scholarship Inquiry',
  'General Admissions Inquiry',
];

export function ContactPage() {
  usePageMeta({
    title: 'Contact Us — Innovative Design Hub (IDH)',
    description:
      'Get in touch with Innovative Design Hub (IDH) for course admissions, scholarship cycle details, and academic inquiries.',
  });

  const [searchParams] = useSearchParams();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState<FormState>({
    fullName: '',
    email: '',
    phone: '',
    interestedCourse: COURSES[0].title,
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] =
    useState<ContactSubmissionResult | null>(null);
  const [copied, setCopied] = useState(false);

  // Pre-fill course dropdown when navigated from a course or scholarship CTA
  useEffect(() => {
    const courseParam = searchParams.get('course');
    const topicParam = searchParams.get('topic');
    if (courseParam && COURSE_OPTIONS.includes(courseParam)) {
      setForm((prev) => ({
        ...prev,
        interestedCourse: courseParam,
        subject: prev.subject || `Inquiry about ${courseParam}`,
      }));
    } else if (topicParam === 'scholarship') {
      setForm((prev) => ({
        ...prev,
        interestedCourse: 'Scholarship Inquiry',
        subject: prev.subject || 'Scholarship Cycle & Admissions Inquiry',
      }));
    } else if (topicParam === 'admissions') {
      setForm((prev) => ({
        ...prev,
        interestedCourse: 'General Admissions Inquiry',
        subject: prev.subject || 'General Admissions Inquiry',
      }));
    }
  }, [searchParams]);

  const validate = (state: FormState): FormErrors => {
    const nextErrors: FormErrors = {};

    if (!state.fullName.trim() || state.fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name.';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!state.email.trim()) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!emailRegex.test(state.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    const cleanedPhone = state.phone.replace(/[\s()-]/g, '');
    if (!cleanedPhone) {
      nextErrors.phone = 'Please enter your phone or WhatsApp number.';
    } else if (!/^\+?\d{10,15}$/.test(cleanedPhone)) {
      nextErrors.phone =
        'Please enter a valid phone number (e.g. 03103816085).';
    }

    if (!state.interestedCourse) {
      nextErrors.interestedCourse = 'Please select a course or inquiry topic.';
    }

    if (!state.subject.trim() || state.subject.trim().length < 3) {
      nextErrors.subject = 'Please enter a brief subject for your inquiry.';
    }

    if (!state.message.trim() || state.message.trim().length < 10) {
      nextErrors.message =
        'Please write a brief message (at least 10 characters).';
    }

    return nextErrors;
  };

  const handleChange = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitContactInquiry(form);
      setSubmissionResult(result);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your inquiry right now. Please contact us via phone or WhatsApp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopySummary = async () => {
    if (!submissionResult) return;
    try {
      await navigator.clipboard.writeText(submissionResult.formattedMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleFocusForm = () => {
    if (submissionResult) {
      handleReset();
    }
    window.requestAnimationFrame(() => {
      nameInputRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
      nameInputRef.current?.focus();
    });
  };

  const handleReset = () => {
    setSubmissionResult(null);
    setSubmitError(null);
    setErrors({});
    setForm({
      fullName: '',
      email: '',
      phone: '',
      interestedCourse: COURSES[0].title,
      subject: '',
      message: '',
    });
  };

  const inputBaseClass =
    'mt-2 block w-full rounded-xl border bg-[#F5F5F3] px-4 py-3 text-sm text-[#080808] placeholder:text-[#414340]/65 transition-all duration-200 focus:bg-white focus:outline-none focus:ring-4';

  return (
    <div>
      {/* Hero */}
      <section className="bg-white pt-12 pb-14 sm:pt-16 sm:pb-16 border-b border-[#B8B8B5]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#414340]">
            Contact {ACADEMY_INFO.name} ({ACADEMY_INFO.shortName})
          </p>
          <h1 className="mt-4 font-display text-[clamp(1.9rem,4vw,3.5rem)] font-extrabold leading-[1.08] tracking-tight text-[#080808] text-balance">
            Let’s Start a Conversation.
          </h1>
          <p className="mt-4 max-w-2xl text-base sm:text-lg leading-relaxed text-[#414340]">
            Have questions about courses, scholarships, or admissions? Our team
            is ready to help.
          </p>
        </div>
      </section>

      {/* Main Split Section: Redesigned Creative Studio Contact Experience */}
      <section className="relative overflow-hidden bg-[#F5F5F3] py-14 sm:py-20 lg:py-24">
        {/* Abstract Creative Studio Background Gradients & Floating Geometric Accents */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div
            style={{
              background:
                'radial-gradient(circle, rgba(65, 67, 64, 0.12) 0%, rgba(245, 245, 243, 0) 70%)',
            }}
            className="absolute -top-28 -left-24 h-[440px] w-[440px] rounded-full blur-3xl"
          />
          <div
            style={{
              background:
                'radial-gradient(circle, rgba(8, 8, 8, 0.08) 0%, rgba(245, 245, 243, 0) 72%)',
            }}
            className="absolute -bottom-32 -right-24 h-[480px] w-[480px] rounded-full blur-3xl"
          />

          {/* Subtle Floating Geometric Rings */}
          <motion.div
            animate={
              prefersReducedMotion
                ? undefined
                : { y: [0, -10, 0], rotate: [0, 6, 0] }
            }
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 9, repeat: Infinity, ease: 'easeInOut' }
            }
            className="absolute top-14 right-[10%] hidden h-28 w-28 rounded-full border border-[#414340]/15 lg:block"
          />
          <motion.div
            animate={
              prefersReducedMotion
                ? undefined
                : { y: [0, 10, 0], rotate: [0, -8, 0] }
            }
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 11, repeat: Infinity, ease: 'easeInOut' }
            }
            className="absolute bottom-16 left-[42%] hidden h-20 w-20 rounded-2xl border border-[#080808]/[0.08] rotate-12 lg:block"
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
            {/* LEFT SIDE — Contact Information */}
            <motion.div
              initial={
                prefersReducedMotion ? undefined : { opacity: 0, y: 18 }
              }
              whileInView={
                prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
              }
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 space-y-6"
            >
              <div>
                <p className="text-xs font-bold tracking-[0.08em] text-[#414340]">
                  Direct Admissions &amp; Guidance
                </p>
                <h2 className="mt-3 font-display text-3xl sm:text-[2.15rem] font-extrabold leading-[1.14] tracking-tight text-[#080808] text-balance">
                  Let&apos;s Start Something Creative Together
                </h2>
                <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#414340]">
                  Whether you are ready to enroll in a skill program, exploring
                  upcoming scholarship cycles, or seeking curriculum guidance,
                  connect with the IDH team directly.
                </p>
              </div>

              {/* Individual Contact Information Elements */}
              <div className="space-y-3.5">
                {/* Phone Line 1 & 2 */}
                {CONTACT_PHONES.map((phone, idx) => (
                  <div
                    key={phone.id}
                    className="group rounded-2xl border border-[#B8B8B5]/60 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#080808] hover:shadow-[0_14px_34px_-18px_rgba(8,8,8,0.18)]"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-start gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F3] text-[#080808] transition-colors duration-200 group-hover:bg-[#080808] group-hover:text-white">
                          <Phone className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold tracking-wide text-[#414340]">
                            Phone · Direct Line 0{idx + 1}
                          </p>
                          <a
                            href={phone.telHref}
                            className="mt-1 inline-block font-display text-lg font-bold text-[#080808] tabular-nums transition-colors hover:text-[#414340]"
                          >
                            {phone.display}
                          </a>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pl-15 sm:pl-0 shrink-0">
                        <a
                          href={phone.telHref}
                          aria-label={`Call ${phone.display}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] text-[#080808] transition-colors hover:border-[#080808] hover:text-[#414340]"
                        >
                          <PhoneCall className="h-4 w-4" aria-hidden="true" />
                        </a>
                        <a
                          href={phone.whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`WhatsApp ${phone.display}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#080808] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#414340]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Academy Location / Learning Format */}
                <div className="group rounded-2xl border border-[#B8B8B5]/60 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#080808] hover:shadow-[0_14px_34px_-18px_rgba(8,8,8,0.18)]">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F3] text-[#080808] transition-colors duration-200 group-hover:bg-[#080808] group-hover:text-white">
                      <MapPin className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold tracking-wide text-[#414340]">
                        Academy
                      </p>
                      <p className="mt-1 font-display text-base font-bold text-[#080808]">
                        {ACADEMY_INFO.name} ({ACADEMY_INFO.shortName})
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#414340]">
                        {ACADEMY_INFO.country} · 100% Online Live Sessions via
                        Zoom with class recordings
                      </p>
                    </div>
                  </div>
                </div>

                {/* Inquiry Desk Quick Focus */}
                <div className="group rounded-2xl border border-[#B8B8B5]/60 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#080808] hover:shadow-[0_14px_34px_-18px_rgba(8,8,8,0.18)]">
                  <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F3] text-[#080808] transition-colors duration-200 group-hover:bg-[#080808] group-hover:text-white">
                        <Mail className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold tracking-wide text-[#414340]">
                          Online Inquiry Desk
                        </p>
                        <p className="mt-1 font-display text-base font-bold text-[#080808]">
                          Course &amp; Scholarship Counseling
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleFocusForm}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 text-xs font-semibold text-[#080808] transition-colors hover:border-[#080808] hover:text-[#414340] whitespace-nowrap shrink-0 ml-15 sm:ml-0"
                    >
                      <span>Write Now</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* RIGHT SIDE — Premium Contact Form */}
            <motion.div
              initial={
                prefersReducedMotion ? undefined : { opacity: 0, y: 22 }
              }
              whileInView={
                prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
              }
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7"
            >
              <div className="relative overflow-hidden rounded-2xl border border-[#B8B8B5]/60 bg-white p-5 sm:p-10 shadow-[0_24px_60px_-24px_rgba(8,8,8,0.14)]">
                {/* Refined Top Accent Strip */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#080808] via-[#414340] to-[#B8B8B5]"
                />

                {submissionResult ? (
                  <div className="space-y-6 pt-1">
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F3] text-[#080808]">
                        <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold tracking-wide text-[#414340]">
                          {submissionResult.mode === 'backend_delivered'
                            ? 'Confirmation'
                            : 'Validated & Prepared'}
                        </p>
                        <h2 className="mt-1 font-display text-2xl font-bold text-[#080808]">
                          {submissionResult.mode === 'backend_delivered'
                            ? 'Thank You — Message Delivered'
                            : 'Your Message Is Ready to Send'}
                        </h2>
                        <p className="mt-2 text-sm sm:text-base leading-relaxed text-[#414340]">
                          {submissionResult.mode === 'backend_delivered'
                            ? 'Thank you for contacting Innovative Design Hub. Our admissions team has received your message and will respond shortly.'
                            : 'Your message has been validated and structured below. Because no external email server endpoint is currently connected, send it directly to IDH via WhatsApp in one tap or copy the message.'}
                        </p>
                      </div>
                    </div>

                    <pre className="whitespace-pre-wrap break-words overflow-x-auto rounded-xl border border-[#B8B8B5]/60 bg-[#F5F5F3] p-4 sm:p-5 font-sans text-sm leading-relaxed text-[#080808]">
                      {submissionResult.formattedMessage}
                    </pre>

                    <div className="flex flex-wrap items-center gap-3">
                      {CONTACT_PHONES.map((phone) => (
                        <a
                          key={phone.id}
                          href={`${phone.whatsappHref}?text=${encodeURIComponent(
                            submissionResult.formattedMessage
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#080808] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#414340]"
                        >
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          <span>Send via WhatsApp ({phone.display})</span>
                        </a>
                      ))}

                      <button
                        type="button"
                        onClick={handleCopySummary}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#B8B8B5] bg-white px-4 py-2.5 text-sm font-semibold text-[#080808] transition-colors hover:bg-[#F5F5F3]"
                      >
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        <span>{copied ? 'Copied' : 'Copy Message'}</span>
                      </button>
                    </div>

                    <div className="border-t border-[#B8B8B5]/60 pt-5">
                      <button
                        type="button"
                        onClick={handleReset}
                        className="text-sm font-semibold text-[#414340] transition-colors hover:text-[#080808]"
                      >
                        Prepare Another Inquiry
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-5 pt-1">
                    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#B8B8B5]/60 pb-5">
                      <div>
                        <p className="text-xs font-semibold tracking-wide text-[#414340]">
                          Student &amp; Admissions Form
                        </p>
                        <h2 className="mt-1 font-display text-2xl font-bold text-[#080808]">
                          Send Us a Message
                        </h2>
                      </div>
                      <p className="text-xs text-[#414340]">
                        Required fields marked{' '}
                        <span className="font-semibold text-[#080808]">*</span>
                      </p>
                    </div>

                    {submitError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                      >
                        <AlertCircle
                          className="mt-0.5 h-5 w-5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{submitError}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      {/* Full Name */}
                      <div>
                        <label
                          htmlFor="fullName"
                          className="block text-sm font-semibold text-[#080808]"
                        >
                          Full Name <span className="text-[#414340]">*</span>
                        </label>
                        <input
                          ref={nameInputRef}
                          id="fullName"
                          name="fullName"
                          type="text"
                          required
                          value={form.fullName}
                          onChange={(e) =>
                            handleChange('fullName', e.target.value)
                          }
                          aria-invalid={Boolean(errors.fullName)}
                          aria-describedby={
                            errors.fullName ? 'fullName-error' : undefined
                          }
                          placeholder="Your full name"
                          className={`${inputBaseClass} ${
                            errors.fullName
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-200/60'
                              : 'border-[#B8B8B5] focus:border-[#080808] focus:ring-[#414340]/15'
                          }`}
                        />
                        {errors.fullName && (
                          <p
                            id="fullName-error"
                            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                          >
                            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{errors.fullName}</span>
                          </p>
                        )}
                      </div>

                      {/* Email Address */}
                      <div>
                        <label
                          htmlFor="email"
                          className="block text-sm font-semibold text-[#080808]"
                        >
                          Email Address <span className="text-[#414340]">*</span>
                        </label>
                        <input
                          id="email"
                          name="email"
                          type="email"
                          required
                          value={form.email}
                          onChange={(e) => handleChange('email', e.target.value)}
                          aria-invalid={Boolean(errors.email)}
                          aria-describedby={
                            errors.email ? 'email-error' : undefined
                          }
                          placeholder="you@example.com"
                          className={`${inputBaseClass} ${
                            errors.email
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-200/60'
                              : 'border-[#B8B8B5] focus:border-[#080808] focus:ring-[#414340]/15'
                          }`}
                        />
                        {errors.email && (
                          <p
                            id="email-error"
                            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                          >
                            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{errors.email}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      {/* Phone Number */}
                      <div>
                        <label
                          htmlFor="phone"
                          className="block text-sm font-semibold text-[#080808]"
                        >
                          Phone Number <span className="text-[#414340]">*</span>
                        </label>
                        <input
                          id="phone"
                          name="phone"
                          type="tel"
                          required
                          value={form.phone}
                          onChange={(e) => handleChange('phone', e.target.value)}
                          aria-invalid={Boolean(errors.phone)}
                          aria-describedby={
                            errors.phone ? 'phone-error' : undefined
                          }
                          placeholder="03XX XXXXXXX"
                          className={`${inputBaseClass} ${
                            errors.phone
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-200/60'
                              : 'border-[#B8B8B5] focus:border-[#080808] focus:ring-[#414340]/15'
                          }`}
                        />
                        {errors.phone && (
                          <p
                            id="phone-error"
                            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                          >
                            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{errors.phone}</span>
                          </p>
                        )}
                      </div>

                      {/* Select Course */}
                      <div>
                        <label
                          htmlFor="interestedCourse"
                          className="block text-sm font-semibold text-[#080808]"
                        >
                          Select Course <span className="text-[#414340]">*</span>
                        </label>
                        <div className="relative mt-2">
                          <select
                            id="interestedCourse"
                            name="interestedCourse"
                            required
                            value={form.interestedCourse}
                            onChange={(e) =>
                              handleChange('interestedCourse', e.target.value)
                            }
                            aria-invalid={Boolean(errors.interestedCourse)}
                            aria-describedby={
                              errors.interestedCourse
                                ? 'interestedCourse-error'
                                : undefined
                            }
                            className={`block w-full appearance-none rounded-xl border bg-[#F5F5F3] py-3 pl-4 pr-10 text-sm text-[#080808] transition-all duration-200 focus:bg-white focus:outline-none focus:ring-4 ${
                              errors.interestedCourse
                                ? 'border-red-400 focus:border-red-500 focus:ring-red-200/60'
                                : 'border-[#B8B8B5] focus:border-[#080808] focus:ring-[#414340]/15'
                            }`}
                          >
                            {COURSE_OPTIONS.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#414340]"
                            aria-hidden="true"
                          />
                        </div>
                        {errors.interestedCourse && (
                          <p
                            id="interestedCourse-error"
                            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                          >
                            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{errors.interestedCourse}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Subject */}
                    <div>
                      <label
                        htmlFor="subject"
                        className="block text-sm font-semibold text-[#080808]"
                      >
                        Subject <span className="text-[#414340]">*</span>
                      </label>
                      <input
                        id="subject"
                        name="subject"
                        type="text"
                        required
                        value={form.subject}
                        onChange={(e) => handleChange('subject', e.target.value)}
                        aria-invalid={Boolean(errors.subject)}
                        aria-describedby={
                          errors.subject ? 'subject-error' : undefined
                        }
                        placeholder="e.g. Admissions, Batch Timing, or Scholarship Inquiry"
                        className={`${inputBaseClass} ${
                          errors.subject
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-200/60'
                            : 'border-[#B8B8B5] focus:border-[#080808] focus:ring-[#414340]/15'
                        }`}
                      />
                      {errors.subject && (
                        <p
                          id="subject-error"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                        >
                          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{errors.subject}</span>
                        </p>
                      )}
                    </div>

                    {/* Message */}
                    <div>
                      <label
                        htmlFor="message"
                        className="block text-sm font-semibold text-[#080808]"
                      >
                        Message <span className="text-[#414340]">*</span>
                      </label>
                      <textarea
                        id="message"
                        name="message"
                        rows={4}
                        required
                        value={form.message}
                        onChange={(e) => handleChange('message', e.target.value)}
                        aria-invalid={Boolean(errors.message)}
                        aria-describedby={
                          errors.message ? 'message-error' : undefined
                        }
                        placeholder="Tell us about your learning goals, program questions, or scholarship inquiry..."
                        className={`${inputBaseClass} resize-y ${
                          errors.message
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-200/60'
                            : 'border-[#B8B8B5] focus:border-[#080808] focus:ring-[#414340]/15'
                        }`}
                      />
                      {errors.message && (
                        <p
                          id="message-error"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                        >
                          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{errors.message}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="group inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#080808] to-[#414340] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_12px_26px_-10px_rgba(8,8,8,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#414340] hover:to-[#080808] whitespace-nowrap shrink-0 disabled:opacity-60 disabled:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#080808]"
                      >
                        <Send
                          className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden="true"
                        />
                        <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                      </button>

                      <p className="text-xs text-[#414340]">
                        Live Zoom sessions · Recordings included
                      </p>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
