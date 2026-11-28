import type { CourseItem } from './academy';

export interface InternshipFieldItem {
  id: string;
  title: string;
  trackLabel: string;
  iconName: CourseItem['iconName'];
  shortDescription: string;
  skills: string[];
}

export interface InternshipGainItem {
  num: string;
  title: string;
  description: string;
}

export interface InternshipStepItem {
  step: string;
  title: string;
  description: string;
}

export interface InternshipFaqItem {
  id: string;
  question: string;
  answer: string;
  policyNote?: string;
}

/**
 * Editable Internship Program Configuration.
 * Update applicationStatus, dates, duration, and policy notes here as IDH confirms each intake cycle.
 */
export const INTERNSHIP_PROGRAM_CONFIG = {
  applicationStatus: 'open_for_applications' as
    | 'open_for_applications'
    | 'pending_cycle_confirmation'
    | 'closed',
  statusLabel: 'Intake & Review Active',
  statusSummary:
    'Applications are reviewed by the IDH team. Exact cohort start dates, schedule, and duration will be confirmed directly with selected applicants.',
  deliveryFormat: 'Online Collaborative Cohort (IDH Administration Confirmed Mode)',
  durationPolicy: 'To be confirmed per intake cycle by IDH administration',
  certificatePolicy:
    'Certificate of completion may be issued if offered by IDH for the active cohort, subject to project and attendance requirements.',
};

export const INTERNSHIP_FIELDS: InternshipFieldItem[] = [
  {
    id: 'graphic-design',
    title: 'Graphic Design',
    trackLabel: 'Visual & Brand Design',
    iconName: 'palette',
    shortDescription:
      'Practice brand identity systems, visual layout composition, typography, and digital media creatives on structured studio briefs.',
    skills: [
      'Visual hierarchy & layout systems',
      'Brand identity & typography discipline',
      'Digital campaign & social creatives',
      'Portfolio presentation briefs',
    ],
  },
  {
    id: 'web-development-with-ai',
    title: 'Web Development with AI',
    trackLabel: 'Frontend & AI Workflows',
    iconName: 'globe',
    shortDescription:
      'Build responsive interfaces and modern web experiences by combining clean frontend structure with AI-assisted development workflows.',
    skills: [
      'Responsive UI & layout architecture',
      'Component-driven web development',
      'AI-assisted build & debugging workflows',
      'Production-ready project structuring',
    ],
  },
  {
    id: 'python-programming',
    title: 'Python Programming',
    trackLabel: 'Software & Logic',
    iconName: 'code',
    shortDescription:
      'Strengthen algorithmic thinking, clean coding practices, and practical scripting through applied Python exercises and mini-projects.',
    skills: [
      'Structured problem-solving & logic',
      'Modular Python functions & data handling',
      'Practical scripting & workflow utilities',
      'Code organization & debugging',
    ],
  },
  {
    id: 'artificial-intelligence',
    title: 'Artificial Intelligence',
    trackLabel: 'Applied AI',
    iconName: 'brain',
    shortDescription:
      'Explore applied AI workflows, structured prompt engineering, and modern intelligent tools tailored to real productivity challenges.',
    skills: [
      'Structured prompt design & iteration',
      'Practical AI tool integration',
      'Workflow automation framing',
      'Responsible & accurate AI evaluation',
    ],
  },
  {
    id: 'digital-marketing',
    title: 'Digital Marketing',
    trackLabel: 'Growth & Brand Strategy',
    iconName: 'megaphone',
    shortDescription:
      'Work on digital brand positioning, audience strategy, campaign planning, and content execution for modern online channels.',
    skills: [
      'Audience research & brand positioning',
      'Campaign planning & messaging',
      'Multi-channel content execution',
      'Growth strategy & performance review',
    ],
  },
  {
    id: 'cyber-security',
    title: 'Cyber Security',
    trackLabel: 'Digital Protection',
    iconName: 'shield',
    shortDescription:
      'Apply defensive security concepts, risk hygiene, threat awareness, and foundational system protection practices in guided scenarios.',
    skills: [
      'Core security & risk hygiene',
      'Digital threat & vulnerability awareness',
      'Network & data protection fundamentals',
      'Structured security documentation',
    ],
  },
];

export const INTERN_GAINS: InternshipGainItem[] = [
  {
    num: '01',
    title: 'Practical, Project-Based Learning',
    description:
      'Move beyond theory by working through structured tasks and guided project deliverables modeled on real industry workflows.',
  },
  {
    num: '02',
    title: 'Real-World Skill Development',
    description:
      'Strengthen technical, creative, and problem-solving capability through regular feedback and hands-on practice.',
  },
  {
    num: '03',
    title: 'Portfolio-Building Opportunities',
    description:
      'Create tangible work samples and documented project outcomes that demonstrate your capabilities to future employers or clients.',
  },
  {
    num: '04',
    title: 'Professional Guidance & Mentorship',
    description:
      'Receive structured direction from IDH mentors who help refine your workflow, standards, and creative confidence.',
  },
  {
    num: '05',
    title: 'Teamwork & Collaboration',
    description:
      'Practice clear communication, milestone coordination, and collaborative problem-solving alongside fellow learners.',
  },
  {
    num: '06',
    title: 'Certificate of Completion',
    description:
      'Earn an official Certificate of Completion, if offered by IDH for your cohort and subject to meeting program requirements.',
  },
];

export const INTERNSHIP_PROCESS_STEPS: InternshipStepItem[] = [
  {
    step: '01',
    title: 'Explore Available Fields',
    description:
      'Review the six internship tracks and pick the discipline aligned with your current skills and career direction.',
  },
  {
    step: '02',
    title: 'Complete the Application Form',
    description:
      'Submit your contact details, academic background, skills summary, and motivation using the form below.',
  },
  {
    step: '03',
    title: 'Application Review & Selection',
    description:
      'IDH administration reviews submitted profiles and shortlists candidates based on readiness and seat availability.',
  },
  {
    step: '04',
    title: 'Receive Confirmation & Details',
    description:
      'Selected applicants receive official onboarding confirmation, schedule details, and cohort guidelines.',
  },
  {
    step: '05',
    title: 'Begin Your Internship Journey',
    description:
      'Start collaborating with mentors and peers on practical assignments and portfolio-grade projects.',
  },
];

export const INTERNSHIP_FAQS: InternshipFaqItem[] = [
  {
    id: 'who-can-apply',
    question: 'Who can apply?',
    answer:
      'Students, IDH learners, and motivated individuals looking to apply foundational creative or technical knowledge in a structured environment are welcome to submit an application. Specific cohort eligibility criteria are confirmed by IDH administration.',
    policyNote: 'Editable Policy: Cohort eligibility criteria can be updated by IDH administration.',
  },
  {
    id: 'previous-experience',
    question: 'Do I need previous experience?',
    answer:
      'Prior formal job experience is not required. However, applicants should have basic familiarity or introductory learning in their chosen field so they can participate actively in practical assignments.',
    policyNote: 'Editable Policy: Track-specific prerequisites may vary by intake.',
  },
  {
    id: 'available-fields',
    question: 'Which internship fields are available?',
    answer:
      'The IDH Internship Program includes six core tracks: Graphic Design, Web Development with AI, Python Programming, Artificial Intelligence, Digital Marketing, and Cyber Security.',
  },
  {
    id: 'how-to-apply',
    question: 'How do I apply?',
    answer:
      'Explore the available tracks on this page, click "Apply Now" on your preferred field, and complete the Internship Application Form with accurate details and a short motivation note.',
  },
  {
    id: 'online-or-onsite',
    question: 'Is the internship online or onsite?',
    answer:
      'IDH conducts its core educational programs 100% online via Zoom. Exact internship delivery mode (online, hybrid, or onsite where applicable) is confirmed in your official onboarding details for the active intake.',
    policyNote: 'Editable Policy: Delivery mode is subject to cohort announcement.',
  },
  {
    id: 'certificate',
    question: 'Will I receive a certificate?',
    answer:
      'A Certificate of Completion is provided if offered by IDH for the specific internship cycle and upon successful completion of assigned projects and participation requirements.',
    policyNote: 'Editable Policy: Certification availability & criteria confirmed at onboarding.',
  },
  {
    id: 'duration',
    question: 'What is the internship duration?',
    answer:
      'The exact internship duration, weekly schedule, and milestone timeline have not been fixed globally on this page and are shared directly by IDH administration with selected applicants upon confirmation.',
    policyNote: 'Editable Placeholder: Update with confirmed cohort duration (e.g., weeks/months).',
  },
];
