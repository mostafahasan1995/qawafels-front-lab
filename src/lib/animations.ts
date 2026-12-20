"use client";

import type { Variants } from "framer-motion";

// ═══════════════════════════════════════════════════════════════════════════════
// 🎬 Professional Animation Library for Annual Auctions
// ═══════════════════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────────────────
// Fade Animations
// ─────────────────────────────────────────────────────────────────────────────
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.6, ease: "easeOut" },
  },
};

export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

export const fadeInDown: Variants = {
  hidden: { opacity: 0, y: -40 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

export const fadeInLeft: Variants = {
  hidden: { opacity: 0, x: -40 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

export const fadeInRight: Variants = {
  hidden: { opacity: 0, x: 40 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Scale Animations
// ─────────────────────────────────────────────────────────────────────────────
export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

export const scaleInBounce: Variants = {
  hidden: { opacity: 0, scale: 0.5 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.6,
      ease: [0.34, 1.56, 0.64, 1],
    },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Stagger Container (for lists/grids)
// ─────────────────────────────────────────────────────────────────────────────
export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    },
  },
};

export const staggerContainerFast: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.05,
    },
  },
};

export const staggerContainerSlow: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.2,
    },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Card Animations
// ─────────────────────────────────────────────────────────────────────────────
export const cardVariants: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

export const cardHover = {
  scale: 1.02,
  y: -8,
  boxShadow: "0 20px 40px rgba(0, 0, 0, 0.15)",
  transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const },
};

export const cardTap = {
  scale: 0.98,
  transition: { duration: 0.1 },
};

// ─────────────────────────────────────────────────────────────────────────────
// Hero/Header Animations
// ─────────────────────────────────────────────────────────────────────────────
export const heroTitle: Variants = {
  hidden: { opacity: 0, y: 30, filter: "blur(10px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
  },
};

export const heroSubtitle: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] },
  },
};

export const heroBadge: Variants = {
  hidden: { opacity: 0, scale: 0.8, y: -10 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.5, delay: 0.1, ease: [0.34, 1.56, 0.64, 1] },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Button Animations
// ─────────────────────────────────────────────────────────────────────────────
export const buttonVariants: Variants = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
};

export const buttonHover = {
  scale: 1.05,
  transition: { duration: 0.2 },
};

export const buttonTap = {
  scale: 0.95,
};

// ─────────────────────────────────────────────────────────────────────────────
// Tab/Filter Animations
// ─────────────────────────────────────────────────────────────────────────────
export const tabVariants: Variants = {
  hidden: { opacity: 0, y: -10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: "easeOut" },
  },
};

export const tabIndicator: Variants = {
  hidden: { scaleX: 0 },
  visible: {
    scaleX: 1,
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Table Row Animations
// ─────────────────────────────────────────────────────────────────────────────
export const tableRowVariants: Variants = {
  hidden: { opacity: 0, x: -20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.4, ease: "easeOut" },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Countdown/Timer Animations
// ─────────────────────────────────────────────────────────────────────────────
export const countdownBox: Variants = {
  hidden: { opacity: 0, scale: 0.5, rotateY: -90 },
  visible: {
    opacity: 1,
    scale: 1,
    rotateY: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

export const countdownPulse = {
  scale: [1, 1.1, 1],
  transition: { duration: 0.3, ease: "easeInOut" },
};

// ─────────────────────────────────────────────────────────────────────────────
// Badge/Status Animations
// ─────────────────────────────────────────────────────────────────────────────
export const badgeVariants: Variants = {
  hidden: { opacity: 0, scale: 0, rotate: -180 },
  visible: {
    opacity: 1,
    scale: 1,
    rotate: 0,
    transition: { duration: 0.5, ease: [0.34, 1.56, 0.64, 1] },
  },
};

export const liveBadgePulse = {
  scale: [1, 1.05, 1],
  opacity: [1, 0.8, 1],
  transition: { duration: 1.5, repeat: Infinity, ease: "easeInOut" },
};

// ─────────────────────────────────────────────────────────────────────────────
// Slide Animations
// ─────────────────────────────────────────────────────────────────────────────
export const slideInFromBottom: Variants = {
  hidden: { opacity: 0, y: 100 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

export const slideInFromTop: Variants = {
  hidden: { opacity: 0, y: -100 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Shimmer/Loading Animation
// ─────────────────────────────────────────────────────────────────────────────
export const shimmer = {
  backgroundPosition: ["200% 0", "-200% 0"],
  transition: { duration: 1.5, repeat: Infinity, ease: "linear" },
};

// ─────────────────────────────────────────────────────────────────────────────
// Page Transition
// ─────────────────────────────────────────────────────────────────────────────
export const pageTransition: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.4, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.3, ease: "easeIn" },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Floating Animation (for decorative elements)
// ─────────────────────────────────────────────────────────────────────────────
export const float = {
  y: [0, -10, 0],
  transition: { duration: 3, repeat: Infinity, ease: "easeInOut" },
};

// ─────────────────────────────────────────────────────────────────────────────
// Glow Animation (for live badges)
// ─────────────────────────────────────────────────────────────────────────────
export const glowPulse = {
  boxShadow: [
    "0 0 0 0 rgba(231, 76, 60, 0.4)",
    "0 0 0 10px rgba(231, 76, 60, 0)",
    "0 0 0 0 rgba(231, 76, 60, 0)",
  ],
  transition: { duration: 1.5, repeat: Infinity, ease: "easeInOut" },
};

// ─────────────────────────────────────────────────────────────────────────────
// Icon Animations
// ─────────────────────────────────────────────────────────────────────────────
export const iconSpin = {
  rotate: 360,
  transition: { duration: 1, ease: "linear", repeat: Infinity },
};

export const iconBounce = {
  y: [0, -5, 0],
  transition: { duration: 0.6, repeat: Infinity, ease: "easeInOut" },
};

// ─────────────────────────────────────────────────────────────────────────────
// Number Counter Animation Helper
// ─────────────────────────────────────────────────────────────────────────────
export const numberChange: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    y: -20,
    transition: { duration: 0.2, ease: "easeIn" },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Viewport Settings for scroll animations
// ─────────────────────────────────────────────────────────────────────────────
export const viewportOnce = { once: true, margin: "-50px" };
export const viewportAlways = { once: false, margin: "-50px" };
