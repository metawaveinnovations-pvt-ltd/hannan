import {
  Palette,
  BrainCircuit,
  Code2,
  Globe,
  Languages,
  Megaphone,
  ShieldCheck,
  Award,
  Video,
  PlayCircle,
  Layers,
  FileCheck2,
  Briefcase,
} from 'lucide-react';
import type { CourseItem } from '../data/academy';

export function CourseIcon({
  name,
  className = 'h-5 w-5',
}: {
  name: CourseItem['iconName'];
  className?: string;
}) {
  switch (name) {
    case 'palette':
      return <Palette className={className} aria-hidden="true" />;
    case 'brain':
      return <BrainCircuit className={className} aria-hidden="true" />;
    case 'code':
      return <Code2 className={className} aria-hidden="true" />;
    case 'globe':
      return <Globe className={className} aria-hidden="true" />;
    case 'languages':
      return <Languages className={className} aria-hidden="true" />;
    case 'megaphone':
      return <Megaphone className={className} aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className={className} aria-hidden="true" />;
  }
}

export function BenefitIcon({
  name,
  className = 'h-5 w-5',
}: {
  name: 'award' | 'video' | 'playCircle' | 'layers' | 'fileCheck' | 'briefcase';
  className?: string;
}) {
  switch (name) {
    case 'award':
      return <Award className={className} aria-hidden="true" />;
    case 'video':
      return <Video className={className} aria-hidden="true" />;
    case 'playCircle':
      return <PlayCircle className={className} aria-hidden="true" />;
    case 'layers':
      return <Layers className={className} aria-hidden="true" />;
    case 'fileCheck':
      return <FileCheck2 className={className} aria-hidden="true" />;
    case 'briefcase':
      return <Briefcase className={className} aria-hidden="true" />;
  }
}
