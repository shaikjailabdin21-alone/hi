import React from 'react';
import {
  Award,
  BarChart3,
  BriefcaseBusiness,
  FileText,
  GraduationCap,
  LayoutTemplate,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
  Zap,
} from 'lucide-react';

const ICON_MAP = {
  GraduationCap,
  Sparkles,
  BriefcaseBusiness,
  LayoutTemplate,
  FileText,
  BarChart3,
  Award,
  Settings,
  UserRound,
  Zap,
  ShieldCheck,
};

export const iconFor = (name) => ICON_MAP[name] || FileText;

export const sampleResume = () => ({
  personalInformation: {
    fullName: 'Jordan Morgan',
    professionalTitle: 'Product designer',
    email: 'jordan.morgan@email.com',
    phone: '+1 415 555 0182',
    location: 'San Francisco, CA',
  },
  summary:
    'Product designer creating thoughtful digital experiences that make complex things feel simple.',
  experience: [
    {
      title: 'Senior Product Designer',
      company: 'Northstar Studio',
      startDate: '2022',
      endDate: 'Present',
      description:
        'Led product design across a portfolio of customer-facing products, improving onboarding completion by 28%.',
    },
    {
      title: 'Product Designer',
      company: 'Fieldwork',
      startDate: '2019',
      endDate: '2022',
      description: 'Partnered with product and engineering teams to bring new experiences to life.',
    },
  ],
  education: [
    {
      degree: 'BFA, Interaction Design',
      institution: 'California College of the Arts',
      endDate: '2019',
    },
  ],
  skills: ['Product strategy', 'Prototyping', 'Figma', 'Design systems'],
});

export function SiteFooter({ className = 'workspace-footer' }) {
  return (
    <footer className={className}>
      <a href="https://fullnesslabs.tech/" className="brand dark-brand">
        <span className="brand-mark">
          <Sparkles size={15} />
        </span>
        <span>
          fullness<span className="brand-light">labs</span>
        </span>
      </a>
      <small className="footer-meta">
        <span className="footer-credit">
          DESIGN &amp; DEVELOPER: <b>SHAIK.JAILABDIN</b> ·{' '}
          <a href="https://fullnesslabs.tech/">fullness labs</a>
        </span>
      </small>
    </footer>
  );
}

export const MiniResume = React.memo(function MiniResume({ color, layout = 0 }) {
  return (
    <div className={`mini-resume mini-layout-${Math.max(0, layout)}`}>
      <div className="mini-side" style={{ backgroundColor: color }}>
        <i />
        <b />
        <b />
        <b />
        <span />
        <span />
        <span />
      </div>
      <div className="mini-main">
        <b />
        <i />
        <div />
        <div />
        <div />
        <b />
        <div />
        <div />
        <b />
        <div />
        <div />
      </div>
    </div>
  );
});
