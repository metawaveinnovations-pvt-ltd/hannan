export type CourseCategory =
  | 'Design & Media'
  | 'AI & Software'
  | 'Growth & Communication'
  | 'Security';

export interface CourseItem {
  slug: string;
  title: string;
  featuredTitle?: string;
  category: CourseCategory;
  shortDescription: string;
  overview: string;
  focusAreas: string[];
  instructor: string;
  instructorNote?: string;
  featuredOnHome: boolean;
  iconName:
    | 'palette'
    | 'brain'
    | 'code'
    | 'globe'
    | 'languages'
    | 'megaphone'
    | 'shield';
}

export interface FacultyMember {
  id: string;
  name: string;
  specialization: string;
  additionalRole?: string;
}

export interface PhoneContact {
  id: string;
  display: string;
  telHref: string;
  whatsappHref: string;
  whatsappNumber: string;
}

export const ACADEMY_INFO = {
  name: 'Innovative Design Hub',
  shortName: 'IDH',
  tagline: 'The Creative Designing Hub',
  establishedDate: '29 July 2024',
  country: 'Pakistan',
  description:
    'Empowering students through creativity, technology, and practical skill development.',
};

/**
 * Official faculty asset configuration.
 * Replace `null` with the verified local asset paths once the two official
 * IDH faculty photographs are added (e.g. '/images/idh-three-experts.jpg'
 * and '/images/idh-young-faculty.jpg').
 */
export const FACULTY_MEDIA: {
  leadershipExperts: {
    src: string | null;
    alt: string;
    headline: string;
    floatingLabel: string;
    caption: string;
  };
  facultyPhilosophy: {
    src: string | null;
    alt: string;
    headline: string;
    caption: string;
  };
} = {
  leadershipExperts: {
    src: null,
    alt: 'Three senior experts of Innovative Design Hub — Three Experts. One Vision. Limitless Impact.',
    headline: 'Three Experts. One Vision. Limitless Impact.',
    floatingLabel: 'Expert-Led Learning',
    caption: 'Official IDH Leadership & Senior Mentors',
  },
  facultyPhilosophy: {
    src: null,
    alt: 'Innovative Design Hub faculty and teaching philosophy — Inspire, Guide, Empower, Excel.',
    headline: 'Inspire · Guide · Empower · Excel',
    caption: 'Young IDH Faculty & Teaching Philosophy',
  },
};

export interface ScholarshipConfig {
  programTitle: string;
  highlight: string;
  status: 'closed_pending_confirmation' | 'open';
  lastSuppliedDeadline: string;
  statusHeading: string;
  statusMessage: string;
  ctaLabelHome: string;
  ctaLabelCourses: string;
}

export const SCHOLARSHIP_CONFIG: ScholarshipConfig = {
  programTitle: 'IDH Skill Development Scholarship Program 2026',
  highlight: '100% Tuition Fee Scholarship',
  status: 'closed_pending_confirmation',
  lastSuppliedDeadline: '21 September 2026',
  statusHeading: 'Next Application Cycle Pending Confirmation',
  statusMessage:
    'The 21 September 2026 scholarship application deadline has passed. Please contact IDH administration directly to confirm the next application cycle and updated intake dates.',
  ctaLabelHome: 'Explore Scholarship',
  ctaLabelCourses: 'Contact Us to Apply',
};

export const CONTACT_PHONES: PhoneContact[] = [
  {
    id: 'primary-line',
    display: '03103816085',
    telHref: 'tel:+923103816085',
    whatsappHref: 'https://wa.me/923103816085',
    whatsappNumber: '923103816085',
  },
  {
    id: 'secondary-line',
    display: '0316 3042347',
    telHref: 'tel:+923163042347',
    whatsappHref: 'https://wa.me/923163042347',
    whatsappNumber: '923163042347',
  },
];

export const ACADEMY_HIGHLIGHTS = [
  {
    value: '100+',
    label: 'Scholarship Seats',
    detail: 'Merit-based access',
  },
  {
    value: '7',
    label: 'Specialized Learning Programs',
    detail: 'Design, AI, tech & language',
  },
  {
    value: 'Expert',
    label: 'Instructors',
    detail: 'Dedicated subject mentors',
  },
  {
    value: '100%',
    label: 'Online Learning',
    detail: 'Live Zoom sessions',
  },
] as const;

export const COURSES: CourseItem[] = [
  {
    slug: 'graphic-design',
    title: 'Graphic Design',
    category: 'Design & Media',
    shortDescription:
      'Master visual composition, brand identity, typography, and digital design workflows through hands-on creative briefs.',
    overview:
      'Build a strong foundation in visual communication, layout principles, color harmony, and brand-oriented creative design guided by practical exercises.',
    focusAreas: [
      'Visual hierarchy and layout systems',
      'Typography and color discipline',
      'Brand identity and digital media design',
      'Practical portfolio exercises',
    ],
    instructor: 'Muhammad Ahsan Memon',
    featuredOnHome: true,
    iconName: 'palette',
  },
  {
    slug: 'foundation-of-ai',
    title: 'Foundation of AI',
    category: 'AI & Software',
    shortDescription:
      'Understand core artificial intelligence concepts, practical workflows, and modern AI applications for the digital era.',
    overview:
      'Gain structured grounding in Artificial Intelligence fundamentals, problem framing, and real-world digital productivity workflows.',
    focusAreas: [
      'Core concepts of Artificial Intelligence',
      'Practical AI tools and workflows',
      'Applied problem-solving exercises',
      'Responsible and effective AI usage',
    ],
    instructor: 'Muhammad Ahmed',
    instructorNote: 'Artificial Intelligence Specialization · Administrator of IDH',
    featuredOnHome: true,
    iconName: 'brain',
  },
  {
    slug: 'python-programming',
    title: 'Python Programming',
    category: 'AI & Software',
    shortDescription:
      'Develop structured problem-solving skills and clean coding fundamentals using one of the world’s most versatile languages.',
    overview:
      'Learn logical thinking, foundational programming structures, and practical Python scripting through guided coding exercises.',
    focusAreas: [
      'Programming logic and data structures',
      'Modular functions and clean syntax',
      'Hands-on problem-solving practice',
      'Applied real-world coding exercises',
    ],
    instructor: 'Syeda Aleena Fatima',
    featuredOnHome: true,
    iconName: 'code',
  },
  {
    slug: 'web-design-with-ai',
    title: 'Web Design with AI',
    category: 'AI & Software',
    shortDescription:
      'Combine modern web architecture with AI-assisted workflows to design and build responsive digital experiences.',
    overview:
      'Explore modern web development and interface design enhanced by AI-assisted workflows for building structured, responsive websites.',
    focusAreas: [
      'Modern web layout and responsive structure',
      'AI-assisted web development workflows',
      'User-centered interface composition',
      'Practical project implementation',
    ],
    instructor: 'Abdul Hannan Memon',
    instructorNote: 'Web Development with AI',
    featuredOnHome: true,
    iconName: 'globe',
  },
  {
    slug: 'english-language-program',
    title: 'English Language Program',
    category: 'Growth & Communication',
    shortDescription:
      'Strengthen spoken fluency, professional communication, and confidence through interactive conversation practice.',
    overview:
      'Build clarity, vocabulary, and everyday fluency in English through structured language coaching and guided conversation club practice.',
    focusAreas: [
      'Spoken fluency and pronunciation clarity',
      'Interactive Conversation Club sessions',
      'Professional and academic communication',
      'Confidence in real-world dialogue',
    ],
    instructor: 'Muhammad Ashnad Hussain',
    instructorNote: 'English Language & Conversation Club',
    featuredOnHome: true,
    iconName: 'languages',
  },
  {
    slug: 'digital-marketing',
    title: 'Digital Marketing',
    category: 'Growth & Communication',
    shortDescription:
      'Learn audience strategy, digital campaign planning, and online brand growth tailored for modern markets.',
    overview:
      'Develop practical skills in digital audience engagement, campaign structure, and strategic brand visibility across online channels.',
    focusAreas: [
      'Digital brand positioning and messaging',
      'Campaign planning and audience strategy',
      'Content and channel execution',
      'Practical growth exercises',
    ],
    instructor: 'Tofeeque Unar',
    featuredOnHome: true,
    iconName: 'megaphone',
  },
  {
    slug: 'cyber-security',
    title: 'Cyber Security',
    category: 'Security',
    shortDescription:
      'Explore foundational security principles, threat awareness, and digital protection practices for safer systems.',
    overview:
      'Understand core cyber security concepts, common digital risks, and defensive practices essential for safeguarding modern systems and data.',
    focusAreas: [
      'Foundational security principles',
      'Digital threat awareness and risk hygiene',
      'System and data protection concepts',
      'Practical security scenarios',
    ],
    instructor: 'Jannat e Khizra',
    featuredOnHome: false,
    iconName: 'shield',
  },
];

export const FACULTY_MEMBERS: FacultyMember[] = [
  {
    id: 'abdul-hannan-memon',
    name: 'Abdul Hannan Memon',
    specialization: 'Web Development with AI',
  },
  {
    id: 'muhammad-ahsan-memon',
    name: 'Muhammad Ahsan Memon',
    specialization: 'Graphic Design',
  },
  {
    id: 'tofeeque-unar',
    name: 'Tofeeque Unar',
    specialization: 'Digital Marketing',
  },
  {
    id: 'muhammad-ahmed',
    name: 'Muhammad Ahmed',
    specialization: 'Artificial Intelligence',
    additionalRole: 'Administrator of IDH',
  },
  {
    id: 'muhammad-ashnad-hussain',
    name: 'Muhammad Ashnad Hussain',
    specialization: 'English Language & Conversation Club',
  },
  {
    id: 'syeda-aleena-fatima',
    name: 'Syeda Aleena Fatima',
    specialization: 'Python Programming',
  },
  {
    id: 'jannat-e-khizra',
    name: 'Jannat e Khizra',
    specialization: 'Cyber Security',
  },
];

export const LEARNING_BENEFITS = [
  {
    title: 'Expert Instructors',
    description:
      'Learn from knowledgeable instructors with practical expertise.',
    iconName: 'award' as const,
  },
  {
    title: '100% Online Classes',
    description: 'Attend convenient live sessions through Zoom.',
    iconName: 'video' as const,
  },
  {
    title: 'Class Recordings',
    description: 'Revisit lessons and strengthen your understanding.',
    iconName: 'playCircle' as const,
  },
  {
    title: 'Practical Learning',
    description:
      'Build skills through hands-on exercises and real-world applications.',
    iconName: 'layers' as const,
  },
  {
    title: 'Certificates',
    description:
      'Receive certificates upon successful completion, subject to program requirements.',
    iconName: 'fileCheck' as const,
  },
  {
    title: 'Internship Opportunities',
    description: 'Explore opportunities for professional experience.',
    iconName: 'briefcase' as const,
  },
];

export const TEACHING_PHILOSOPHY = [
  {
    value: 'INSPIRE',
    title: 'Inspire',
    description: 'We ignite curiosity and encourage creative thinking.',
  },
  {
    value: 'GUIDE',
    title: 'Guide',
    description: 'We guide with purpose and teach with passion.',
  },
  {
    value: 'EMPOWER',
    title: 'Empower',
    description: 'We empower students to become confident and capable.',
  },
  {
    value: 'EXCEL',
    title: 'Excel',
    description: 'We strive for excellence in every idea and every effort.',
  },
] as const;

export const ACADEMY_COMMITMENTS = [
  {
    title: 'Innovative Teaching',
    description:
      'Combining clear instructional structure with modern creative and digital workflows.',
  },
  {
    title: 'Student-Focused Learning',
    description:
      'Accessible live Zoom instruction supported by recordings so students can review at their own pace.',
  },
  {
    title: 'Practical Skill Development',
    description:
      'Hands-on exercises designed to translate concepts into real-world capability.',
  },
  {
    title: 'Continuous Improvement',
    description:
      'Refining curriculum focus to align with evolving digital and creative industry expectations.',
  },
  {
    title: 'Academic Excellence',
    description:
      'Maintaining dedicated mentorship and high standards across all seven learning programs.',
  },
] as const;
