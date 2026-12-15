import type { PortfolioAddon, PortfolioTemplate } from "@/types/profile";

export interface PortfolioAddonMeta {
  id: PortfolioAddon;
  label: string;
  icon: string;
  tagline: string;
  swatchLight: string;
  swatchDark: string;
}

export const PORTFOLIO_ADDONS: PortfolioAddonMeta[] = [
  {
    id: "default",
    label: "Default",
    icon: "✨",
    tagline: "Standard JOBSIN-360 portfolio palette",
    swatchLight: "#176b5b",
    swatchDark: "#3c8ef7",
  },
  {
    id: "teacher",
    label: "Teacher",
    icon: "🎓",
    tagline: "Academic emerald & serif editorial styling",
    swatchLight: "#0f766e",
    swatchDark: "#34d399",
  },
  {
    id: "digital-marketing",
    label: "Digital Marketing",
    icon: "📣",
    tagline: "Bold growth coral & campaign gradient styling",
    swatchLight: "#e11d48",
    swatchDark: "#fb7185",
  },
  {
    id: "animation",
    label: "Animation",
    icon: "🎬",
    tagline: "Expressive studio violet & neon motion styling",
    swatchLight: "#7c3aed",
    swatchDark: "#a78bfa",
  },
  {
    id: "hr",
    label: "HR",
    icon: "🤝",
    tagline: "Executive sapphire & corporate trust styling",
    swatchLight: "#1d4ed8",
    swatchDark: "#60a5fa",
  },
];

export interface PortfolioAddonThemeTokens {
  canvasClass: string;
  cardSurface: string;
  cardBorder: string;
  mutedText: string;
  accentText: string;
  accentHex: string;
  ctaGradient: string;
  progressGradient: string;
  orbA: string;
  orbB: string;
  heroGradient: string;
  heroTextGradient: string;
  pillClass: string;
  pillIconClass: string;
  portraitBg: string;
  initialsChip: string;
  socialHover: string;
  cardRadius: string;
  headingFont: string;
  topActiveChip: string;
  badgeBgText: string;
  bannerSubtitle: string;
  bannerGradient: string;
  sidebarExtra: string;
  portraitShape: string;
  emptyBoxClass: string;
}

const DEFAULT_TEMPLATE_CANVAS: Record<
  PortfolioTemplate,
  { dark: string; light: string }
> = {
  lukas: {
    dark: "bg-[#0d1117] text-[#e6edf3]",
    light: "bg-[#f4f7f6] text-[#183638]",
  },
  seb: {
    dark: "bg-[#11213c] text-white",
    light: "bg-[#FCF6F5] text-[#0e2431]",
  },
  classic: {
    dark: "bg-[#111827] text-[#f3f4f6]",
    light: "bg-white text-[#111827]",
  },
  roberth: {
    dark: "bg-[#090c1a] text-[#e6edf7]",
    light: "bg-[#f4f7fb] text-[#0f172a]",
  },
};

/** Returns color and styling tokens for the selected portfolio profession add-on. */
export function getPortfolioAddonTokens(
  addon: PortfolioAddon,
  isDark: boolean,
  template: PortfolioTemplate
): PortfolioAddonThemeTokens {
  if (addon === "teacher") {
    return isDark
      ? {
          canvasClass: "bg-[#0b1614] text-[#ecfdf5]",
          cardSurface: "bg-[#10201d]",
          cardBorder: "border-[#23473f]",
          mutedText: "text-[#9cc5b9]",
          accentText: "text-[#34d399]",
          accentHex: "#34d399",
          ctaGradient:
            "bg-gradient-to-r from-[#0f766e] to-[#10b981] shadow-[0_0_24px_rgba(52,211,153,0.3)] hover:shadow-[0_0_32px_rgba(52,211,153,0.5)]",
          progressGradient:
            "bg-gradient-to-r from-[#0f766e] via-[#34d399] to-[#fbbf24] shadow-[0_0_12px_rgba(52,211,153,0.65)]",
          orbA: "bg-[#10b981]/14",
          orbB: "bg-[#fbbf24]/10",
          heroGradient:
            "bg-gradient-to-r from-[#34d399] via-[#fde68a] to-[#34d399]",
          heroTextGradient:
            "bg-gradient-to-r from-[#ecfdf5] via-[#a7f3d0] to-[#ecfdf5]",
          pillClass: "border-[#23473f] bg-[#10201d]/90 text-[#ecfdf5]",
          pillIconClass: "bg-[#34d399]/15 text-[#34d399]",
          portraitBg: "bg-[#142a25]",
          initialsChip: "bg-[#34d399]/20 text-[#34d399]",
          socialHover:
            "border-[#23473f] text-[#9cc5b9] hover:border-[#34d399] hover:bg-[#34d399]/10 hover:text-[#6ee7b7] hover:shadow-[0_0_20px_rgba(52,211,153,0.28)]",
          cardRadius: "rounded-xl",
          headingFont: "font-serif",
          topActiveChip: "bg-[#0f766e] text-white",
          badgeBgText: "bg-[#34d399]/15 text-[#6ee7b7]",
          bannerSubtitle: "Curriculum, Teaching Philosophy & Classroom Impact",
          bannerGradient: "linear-gradient(120deg, #0d2b24 0%, #0f766e 65%, #92400e 100%)",
          sidebarExtra: "border-l-[6px] border-l-[#34d399] shadow-[0_12px_32px_rgba(16,185,129,0.16)]",
          portraitShape: "rounded-t-full rounded-b-2xl border-2 border-[#fbbf24]/50",
          emptyBoxClass: "rounded-xl border-2 border-dashed border-[#2b584d] bg-[#10201d]/75 font-serif text-[#9cc5b9]",
        }
      : {
          canvasClass: "bg-[#faf8f2] text-[#172e29]",
          cardSurface: "bg-[#fffefb]",
          cardBorder: "border-[#c7dcd2]",
          mutedText: "text-[#546e66]",
          accentText: "text-[#0f766e]",
          accentHex: "#0f766e",
          ctaGradient:
            "bg-gradient-to-r from-[#0f766e] to-[#0d9488] shadow-[0_6px_20px_rgba(15,118,110,0.28)] hover:shadow-[0_8px_28px_rgba(15,118,110,0.42)]",
          progressGradient:
            "bg-gradient-to-r from-[#0f766e] via-[#14b8a6] to-[#d97706] shadow-[0_0_10px_rgba(15,118,110,0.45)]",
          orbA: "bg-[#0f766e]/10",
          orbB: "bg-[#d97706]/10",
          heroGradient:
            "bg-gradient-to-r from-[#0f766e] via-[#d97706] to-[#0f766e]",
          heroTextGradient:
            "bg-gradient-to-r from-[#172e29] via-[#0f766e] to-[#172e29]",
          pillClass:
            "border-[#c7dcd2] bg-[#fffefb]/95 text-[#172e29] shadow-[0_2px_10px_rgba(15,118,110,0.06)]",
          pillIconClass: "bg-[#0f766e]/12 text-[#0f766e]",
          portraitBg: "bg-[#e7f3ee]",
          initialsChip: "bg-[#0f766e]/15 text-[#0f766e]",
          socialHover:
            "border-[#c7dcd2] text-[#546e66] hover:border-[#0f766e] hover:bg-[#e7f5f0] hover:text-[#0f766e] hover:shadow-md",
          cardRadius: "rounded-xl",
          headingFont: "font-serif",
          topActiveChip: "bg-[#0f766e] text-white",
          badgeBgText: "bg-[#0f766e]/10 text-[#0f766e]",
          bannerSubtitle: "Curriculum, Teaching Philosophy & Classroom Impact",
          bannerGradient: "linear-gradient(120deg, #0f4c42 0%, #0f766e 65%, #b45309 100%)",
          sidebarExtra: "border-l-[6px] border-l-[#0f766e] shadow-[0_10px_28px_rgba(15,118,110,0.12)]",
          portraitShape: "rounded-t-full rounded-b-2xl border-2 border-[#d97706]/45",
          emptyBoxClass: "rounded-xl border-2 border-dashed border-[#bcd4c9] bg-[#fffefb]/85 font-serif text-[#546e66]",
        };
  }

  if (addon === "digital-marketing") {
    return isDark
      ? {
          canvasClass: "bg-[#130a14] text-[#fdf2f8]",
          cardSurface: "bg-[#1d1020]",
          cardBorder: "border-[#6e2a55]",
          mutedText: "text-[#cba8c8]",
          accentText: "text-[#fb7185]",
          accentHex: "#fb7185",
          ctaGradient:
            "bg-gradient-to-r from-[#e11d48] to-[#f97316] shadow-[0_0_24px_rgba(251,113,133,0.35)] hover:shadow-[0_0_32px_rgba(251,113,133,0.55)]",
          progressGradient:
            "bg-gradient-to-r from-[#e11d48] via-[#fb7185] to-[#fb923c] shadow-[0_0_12px_rgba(251,113,133,0.65)]",
          orbA: "bg-[#e11d48]/14",
          orbB: "bg-[#f97316]/12",
          heroGradient:
            "bg-gradient-to-r from-[#fb7185] via-[#fdba74] to-[#fb7185]",
          heroTextGradient:
            "bg-gradient-to-r from-[#fdf2f8] via-[#fda4af] to-[#fdf2f8]",
          pillClass: "border-[#6e2a55] bg-[#1d1020]/90 text-[#fdf2f8]",
          pillIconClass: "bg-[#fb7185]/15 text-[#fb7185]",
          portraitBg: "bg-[#29152c]",
          initialsChip: "bg-[#fb7185]/20 text-[#fb7185]",
          socialHover:
            "border-[#6e2a55] text-[#cba8c8] hover:border-[#fb7185] hover:bg-[#fb7185]/10 hover:text-[#fda4af] hover:shadow-[0_0_20px_rgba(251,113,133,0.3)]",
          cardRadius: "rounded-xl",
          headingFont: "font-black uppercase tracking-[-0.02em]",
          topActiveChip: "bg-[#e11d48] text-white",
          badgeBgText: "bg-[#fb7185]/15 text-[#fda4af]",
          bannerSubtitle: "Campaign Growth, ROI & Brand Performance",
          bannerGradient: "linear-gradient(120deg, #4c0519 0%, #e11d48 55%, #ea580c 100%)",
          sidebarExtra: "border-2 shadow-[6px_6px_0px_rgba(251,113,133,0.35)]",
          portraitShape: "rounded-xl -rotate-1 border-2 border-[#fb7185]",
          emptyBoxClass: "rounded-xl border-2 border-[#6e2a55] bg-[#1d1020]/90 shadow-[5px_5px_0px_rgba(251,113,133,0.22)] text-[#f5cfe6]",
        }
      : {
          canvasClass: "bg-[#fff8f9] text-[#2a121c]",
          cardSurface: "bg-white",
          cardBorder: "border-[#e69eb0]",
          mutedText: "text-[#7a5461]",
          accentText: "text-[#e11d48]",
          accentHex: "#e11d48",
          ctaGradient:
            "bg-gradient-to-r from-[#e11d48] to-[#f97316] shadow-[0_6px_20px_rgba(225,29,72,0.28)] hover:shadow-[0_8px_28px_rgba(225,29,72,0.42)]",
          progressGradient:
            "bg-gradient-to-r from-[#e11d48] via-[#fb7185] to-[#f97316] shadow-[0_0_10px_rgba(225,29,72,0.45)]",
          orbA: "bg-[#e11d48]/10",
          orbB: "bg-[#f97316]/10",
          heroGradient:
            "bg-gradient-to-r from-[#e11d48] via-[#f97316] to-[#e11d48]",
          heroTextGradient:
            "bg-gradient-to-r from-[#2a121c] via-[#e11d48] to-[#2a121c]",
          pillClass:
            "border-[#e69eb0] bg-white/95 text-[#2a121c] shadow-[3px_3px_0px_rgba(225,29,72,0.12)]",
          pillIconClass: "bg-[#e11d48]/12 text-[#e11d48]",
          portraitBg: "bg-[#fdecef]",
          initialsChip: "bg-[#e11d48]/15 text-[#e11d48]",
          socialHover:
            "border-[#f0c6d2] text-[#7a5461] hover:border-[#e11d48] hover:bg-[#fff1f4] hover:text-[#e11d48] hover:shadow-md",
          cardRadius: "rounded-xl",
          headingFont: "font-black uppercase tracking-[-0.02em]",
          topActiveChip: "bg-[#e11d48] text-white",
          badgeBgText: "bg-[#e11d48]/10 text-[#e11d48]",
          bannerSubtitle: "Campaign Growth, ROI & Brand Performance",
          bannerGradient: "linear-gradient(120deg, #9f1239 0%, #e11d48 55%, #f97316 100%)",
          sidebarExtra: "border-2 shadow-[6px_6px_0px_rgba(225,29,72,0.22)]",
          portraitShape: "rounded-xl -rotate-1 border-2 border-[#e11d48]",
          emptyBoxClass: "rounded-xl border-2 border-[#f3c4d0] bg-white shadow-[5px_5px_0px_rgba(225,29,72,0.14)] text-[#7a5461]",
        };
  }

  if (addon === "animation") {
    return isDark
      ? {
          canvasClass: "bg-[#0b0718] text-[#f3efff]",
          cardSurface: "bg-[#130d27]",
          cardBorder: "border-[#543a9e]",
          mutedText: "text-[#b2a4db]",
          accentText: "text-[#a78bfa]",
          accentHex: "#a78bfa",
          ctaGradient:
            "bg-gradient-to-r from-[#7c3aed] via-[#a855f7] to-[#ec4899] shadow-[0_0_24px_rgba(167,139,250,0.4)] hover:shadow-[0_0_32px_rgba(236,72,153,0.55)]",
          progressGradient:
            "bg-gradient-to-r from-[#7c3aed] via-[#ec4899] to-[#22d3ee] shadow-[0_0_12px_rgba(167,139,250,0.75)]",
          orbA: "bg-[#7c3aed]/22",
          orbB: "bg-[#ec4899]/18",
          heroGradient:
            "bg-gradient-to-r from-[#a78bfa] via-[#f472b6] to-[#22d3ee]",
          heroTextGradient:
            "bg-gradient-to-r from-[#f3efff] via-[#c4b5fd] to-[#f3efff]",
          pillClass: "border-[#543a9e] bg-[#130d27]/90 text-[#f3efff]",
          pillIconClass: "bg-[#a78bfa]/15 text-[#a78bfa]",
          portraitBg: "bg-[#1d1439]",
          initialsChip: "bg-[#a78bfa]/20 text-[#c4b5fd]",
          socialHover:
            "border-[#543a9e] text-[#b2a4db] hover:border-[#a78bfa] hover:bg-[#a78bfa]/10 hover:text-[#ddd6fe] hover:shadow-[0_0_20px_rgba(167,139,250,0.35)]",
          cardRadius: "rounded-[32px]",
          headingFont: "tracking-tight",
          topActiveChip: "bg-[#7c3aed] text-white",
          badgeBgText: "bg-[#a78bfa]/15 text-[#c4b5fd]",
          bannerSubtitle: "Motion Reels, Keyframes & Visual Storytelling",
          bannerGradient: "linear-gradient(120deg, #3b0764 0%, #7c3aed 50%, #db2777 100%)",
          sidebarExtra: "border-2 shadow-[0_0_36px_rgba(167,139,250,0.28)]",
          portraitShape: "rounded-full ring-4 ring-[#ec4899]/45 ring-offset-4 ring-offset-[#130d27]",
          emptyBoxClass: "rounded-[30px] border-2 border-dotted border-[#6d4ac2] bg-[#160f2d]/85 shadow-[0_0_24px_rgba(124,58,237,0.2)] text-[#c6b8ed]",
        }
      : {
          canvasClass: "bg-[#f6f3ff] text-[#1e123b]",
          cardSurface: "bg-white",
          cardBorder: "border-[#c4b5fd]",
          mutedText: "text-[#63558a]",
          accentText: "text-[#7c3aed]",
          accentHex: "#7c3aed",
          ctaGradient:
            "bg-gradient-to-r from-[#7c3aed] to-[#ec4899] shadow-[0_6px_20px_rgba(124,58,237,0.3)] hover:shadow-[0_8px_28px_rgba(236,72,153,0.42)]",
          progressGradient:
            "bg-gradient-to-r from-[#7c3aed] via-[#ec4899] to-[#06b6d4] shadow-[0_0_10px_rgba(124,58,237,0.45)]",
          orbA: "bg-[#7c3aed]/14",
          orbB: "bg-[#ec4899]/12",
          heroGradient:
            "bg-gradient-to-r from-[#7c3aed] via-[#ec4899] to-[#7c3aed]",
          heroTextGradient:
            "bg-gradient-to-r from-[#1e123b] via-[#7c3aed] to-[#1e123b]",
          pillClass:
            "border-[#c4b5fd] bg-white/95 text-[#1e123b] shadow-[0_4px_16px_rgba(124,58,237,0.1)]",
          pillIconClass: "bg-[#7c3aed]/12 text-[#7c3aed]",
          portraitBg: "bg-[#ede8ff]",
          initialsChip: "bg-[#7c3aed]/15 text-[#7c3aed]",
          socialHover:
            "border-[#d4c6fc] text-[#63558a] hover:border-[#7c3aed] hover:bg-[#f3eeff] hover:text-[#7c3aed] hover:shadow-md",
          cardRadius: "rounded-[32px]",
          headingFont: "tracking-tight",
          topActiveChip: "bg-[#7c3aed] text-white",
          badgeBgText: "bg-[#7c3aed]/10 text-[#7c3aed]",
          bannerSubtitle: "Motion Reels, Keyframes & Visual Storytelling",
          bannerGradient: "linear-gradient(120deg, #5b21b6 0%, #8b5cf6 52%, #ec4899 100%)",
          sidebarExtra: "border-2 shadow-[0_14px_34px_rgba(124,58,237,0.18)]",
          portraitShape: "rounded-full ring-4 ring-[#ec4899]/35 ring-offset-4 ring-offset-white",
          emptyBoxClass: "rounded-[30px] border-2 border-dotted border-[#b8a2fa] bg-white/90 shadow-[0_10px_28px_rgba(124,58,237,0.1)] text-[#63558a]",
        };
  }

  if (addon === "hr") {
    return isDark
      ? {
          canvasClass: "bg-[#091120] text-[#ebf2fc]",
          cardSurface: "bg-[#0f1a2e]",
          cardBorder: "border-[#2a4570]",
          mutedText: "text-[#9cb1cf]",
          accentText: "text-[#60a5fa]",
          accentHex: "#60a5fa",
          ctaGradient:
            "bg-gradient-to-r from-[#1d4ed8] to-[#0d9488] shadow-[0_0_24px_rgba(96,165,250,0.3)] hover:shadow-[0_0_32px_rgba(45,212,191,0.45)]",
          progressGradient:
            "bg-gradient-to-r from-[#1d4ed8] via-[#60a5fa] to-[#2dd4bf] shadow-[0_0_12px_rgba(96,165,250,0.65)]",
          orbA: "bg-[#1d4ed8]/15",
          orbB: "bg-[#0d9488]/12",
          heroGradient:
            "bg-gradient-to-r from-[#60a5fa] via-[#5eead4] to-[#60a5fa]",
          heroTextGradient:
            "bg-gradient-to-r from-[#ebf2fc] via-[#93c5fd] to-[#ebf2fc]",
          pillClass: "border-[#2a4570] bg-[#0f1a2e]/90 text-[#ebf2fc]",
          pillIconClass: "bg-[#60a5fa]/15 text-[#60a5fa]",
          portraitBg: "bg-[#15233c]",
          initialsChip: "bg-[#60a5fa]/20 text-[#93c5fd]",
          socialHover:
            "border-[#2a4570] text-[#9cb1cf] hover:border-[#60a5fa] hover:bg-[#60a5fa]/10 hover:text-[#93c5fd] hover:shadow-[0_0_20px_rgba(96,165,250,0.28)]",
          cardRadius: "rounded-lg",
          headingFont: "tracking-tight",
          topActiveChip: "bg-[#1d4ed8] text-white",
          badgeBgText: "bg-[#60a5fa]/15 text-[#93c5fd]",
          bannerSubtitle: "Talent Strategy, People Operations & Culture Leadership",
          bannerGradient: "linear-gradient(120deg, #0f172a 0%, #1e40af 65%, #0f766e 100%)",
          sidebarExtra: "border-t-[5px] border-t-[#60a5fa] shadow-[0_10px_28px_rgba(37,99,235,0.16)]",
          portraitShape: "rounded-full border-2 border-[#60a5fa]/50",
          emptyBoxClass: "rounded-lg border border-[#2a4570] border-t-2 border-t-[#60a5fa] bg-[#0f1a2e]/85 text-[#9cb1cf]",
        }
      : {
          canvasClass: "bg-[#f3f6fb] text-[#0f1f38]",
          cardSurface: "bg-white",
          cardBorder: "border-[#bfd2ec]",
          mutedText: "text-[#4e617d]",
          accentText: "text-[#1d4ed8]",
          accentHex: "#1d4ed8",
          ctaGradient:
            "bg-gradient-to-r from-[#1d4ed8] to-[#0d9488] shadow-[0_6px_20px_rgba(29,78,216,0.26)] hover:shadow-[0_8px_28px_rgba(13,148,136,0.38)]",
          progressGradient:
            "bg-gradient-to-r from-[#1d4ed8] via-[#3b82f6] to-[#0d9488] shadow-[0_0_10px_rgba(29,78,216,0.45)]",
          orbA: "bg-[#1d4ed8]/10",
          orbB: "bg-[#0d9488]/10",
          heroGradient:
            "bg-gradient-to-r from-[#1d4ed8] via-[#0d9488] to-[#1d4ed8]",
          heroTextGradient:
            "bg-gradient-to-r from-[#0f1f38] via-[#1d4ed8] to-[#0f1f38]",
          pillClass:
            "border-[#bfd2ec] bg-white/95 text-[#0f1f38] shadow-[0_2px_10px_rgba(29,78,216,0.05)]",
          pillIconClass: "bg-[#1d4ed8]/12 text-[#1d4ed8]",
          portraitBg: "bg-[#e5edf9]",
          initialsChip: "bg-[#1d4ed8]/15 text-[#1d4ed8]",
          socialHover:
            "border-[#c4d4ec] text-[#4e617d] hover:border-[#1d4ed8] hover:bg-[#eff5ff] hover:text-[#1d4ed8] hover:shadow-md",
          cardRadius: "rounded-lg",
          headingFont: "tracking-tight",
          topActiveChip: "bg-[#1d4ed8] text-white",
          badgeBgText: "bg-[#1d4ed8]/10 text-[#1d4ed8]",
          bannerSubtitle: "Talent Strategy, People Operations & Culture Leadership",
          bannerGradient: "linear-gradient(120deg, #172554 0%, #1d4ed8 65%, #0d9488 100%)",
          sidebarExtra: "border-t-[5px] border-t-[#1d4ed8] shadow-[0_8px_24px_rgba(29,78,216,0.1)]",
          portraitShape: "rounded-full border-2 border-[#1d4ed8]/40",
          emptyBoxClass: "rounded-lg border border-[#bfd2ec] border-t-2 border-t-[#1d4ed8] bg-white/95 text-[#4e617d]",
        };
  }

  // Default add-on (preserves original template palette 100%)
  const canvasClass = isDark
    ? DEFAULT_TEMPLATE_CANVAS[template].dark
    : DEFAULT_TEMPLATE_CANVAS[template].light;

  return isDark
    ? {
        canvasClass,
        cardSurface: "bg-[#0d1117]",
        cardBorder: "border-[#4b4d55]",
        mutedText: "text-[#8b949e]",
        accentText: "text-[#3c8ef7]",
        accentHex: "#3c8ef7",
        ctaGradient:
          "bg-gradient-to-r from-[#1b5fd1] to-[#3c8ef7] shadow-[0_0_24px_rgba(60,142,247,0.35)] hover:shadow-[0_0_32px_rgba(60,142,247,0.55)]",
        progressGradient:
          "bg-gradient-to-r from-[#1b5fd1] via-[#3c8ef7] to-[#7cc0ff] shadow-[0_0_12px_rgba(60,142,247,0.7)]",
        orbA: "bg-[#3c8ef7]/12",
        orbB: "bg-[#1b5fd1]/12",
        heroGradient:
          "bg-gradient-to-r from-[#3c8ef7] via-[#9fd0ff] to-[#3c8ef7]",
        heroTextGradient:
          "bg-gradient-to-r from-[#e6edf3] via-[#9fd0ff] to-[#e6edf3]",
        pillClass: "border-[#4b4d55] bg-[#161b22]/85 text-[#e6edf3]",
        pillIconClass: "bg-[#3c8ef7]/15 text-[#67abff]",
        portraitBg: "bg-[#161e28]",
        initialsChip: "bg-[#3c8ef7]/20 text-[#3c8ef7]",
        socialHover:
          "border-[#4b4d55] text-[#8b949e] hover:border-[#3c8ef7] hover:bg-[#3c8ef7]/10 hover:text-[#67abff] hover:shadow-[0_0_20px_rgba(60,142,247,0.3)]",
        cardRadius: "rounded-[24px]",
        headingFont: "",
        topActiveChip: "bg-[#3c8ef7] text-white",
        badgeBgText: "bg-[#3c8ef7]/15 text-[#67abff]",
        bannerSubtitle: "",
        bannerGradient: "",
        sidebarExtra: "",
        portraitShape: "rounded-[24px]",
        emptyBoxClass: "rounded-[20px] border border-dashed border-[#30363d] bg-[#161b22]/60 text-[#8b949e]",
      }
    : {
        canvasClass,
        cardSurface: "bg-white",
        cardBorder: "border-[#d4e0dc]",
        mutedText: "text-[#5f7471]",
        accentText: "text-[#176b5b]",
        accentHex: "#176b5b",
        ctaGradient:
          "bg-gradient-to-r from-[#115447] to-[#176b5b] shadow-[0_6px_20px_rgba(23,107,91,0.28)] hover:shadow-[0_8px_28px_rgba(23,107,91,0.42)]",
        progressGradient:
          "bg-gradient-to-r from-[#115447] via-[#176b5b] to-[#27a88e] shadow-[0_0_10px_rgba(23,107,91,0.45)]",
        orbA: "bg-[#176b5b]/10",
        orbB: "bg-[#22a087]/10",
        heroGradient:
          "bg-gradient-to-r from-[#115447] via-[#20a388] to-[#115447]",
        heroTextGradient:
          "bg-gradient-to-r from-[#183638] via-[#176b5b] to-[#183638]",
        pillClass:
          "border-[#d4e0dc] bg-white/95 text-[#183638] shadow-[0_2px_10px_rgba(15,45,50,0.04)]",
        pillIconClass: "bg-[#176b5b]/12 text-[#176b5b]",
        portraitBg: "bg-[#e8f1ee]",
        initialsChip: "bg-[#176b5b]/15 text-[#176b5b]",
        socialHover:
          "border-[#cbdad7] text-[#5f7471] hover:border-[#176b5b] hover:bg-[#e8f5ef] hover:text-[#176b5b] hover:shadow-md",
        cardRadius: "rounded-[24px]",
        headingFont: "",
        topActiveChip: "bg-[#176b5b] text-white",
        badgeBgText: "bg-[#176b5b]/12 text-[#176b5b]",
        bannerSubtitle: "",
        bannerGradient: "",
        sidebarExtra: "",
        portraitShape: "rounded-[24px]",
        emptyBoxClass: "rounded-[20px] border border-dashed border-[#cbd5e1] bg-white/70 text-[#64748b]",
      };
}
