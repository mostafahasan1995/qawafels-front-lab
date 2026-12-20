export type FaqItem = {
  q: string;
  a: string;
  tags?: string[];
};

export type FaqProps = {
  data?: FaqItem[];
  presets?: string[];
  stagger?: number;
  baseDelay?: number;
  enableWhileInView?: boolean;
};
