import type {
  Benefit,
  CTA,
  FAQ,
  ProcessStep,
  Service,
  SectionIntro,
} from './content';

export type SectionConfig =
  | { type: 'services'; intro: SectionIntro; items: Service[] }
  | { type: 'benefits'; intro: SectionIntro; items: Benefit[] }
  | { type: 'process'; intro: SectionIntro; items: ProcessStep[] }
  | { type: 'faq'; intro: SectionIntro; items: FAQ[] }
  | { type: 'cta'; content: CTA };
