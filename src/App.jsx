import React, { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { ArrowUp, ArrowUpRight, Check, ChevronDown, Code2, Compass, Copy, GitBranch, Layers, Link2, Mail, Menu, Search, Terminal, X } from "lucide-react";
import { projects, moreProjects, profile } from "./data.js";
import { scrollState } from "./lib/scrollState.js";
import ProjectPreview from "./components/ProjectPreview.jsx";
import {
  ActivityRings,
  CircularText,
  ClickSpark,
  CountUp,
  CursorGlow,
  CursorRing,
  Dock,
  HoverPreview,
  Magnetic,
  RotatingText,
  ScrambleText,
  ShinyBadge,
  ShinyText,
  SpotlightCard,
} from "./components/Effects.jsx";
import CommandPalette from "./components/CommandPalette.jsx";

gsap.registerPlugin(ScrollTrigger);
const Scene = lazy(() => import("./Scene.jsx"));

const manifesto =
  "I started with a few lines of HTML. I stayed for the feeling of making an idea real.".split(" ");

const heroRotations = [
  "LEARNING BY BUILDING",
  "UI / UX EXPLORATION",
  "AI-ASSISTED PROTOTYPING",
];

const marqueePhrases = (
  <>
    Curiosity in code <i>✳</i> Interface design <i>✳</i> Learning by building{" "}
    <i>✳</i> Front-end in progress <i>✳</i> AI as a creative partner <i>✳</i>
  </>
);

const pathSteps = [
  ["01", "HTML", "Where it clicked: code I could see, change, and share."],
  ["02", "CSS", "Turning raw structure into atmosphere, rhythm, and craft."],
  ["03", "JavaScript", "Making interfaces think, animate, and respond."],
  ["04", "DSA", "Breaking complex problems down with patience and precision."],
  ["05", "Full Stack · next", "The direction I’m working toward after strengthening my front-end foundation."],
];

const sceneStages = [
  "01 / IGNITION",
  "02 / ORBIT",
  "03 / SIGNAL",
  "04 / MAKING",
  "05 / SYSTEMS",
  "06 / ASCENT",
  "07 / HORIZON",
];

/** Repo key used to match a project to its live GitHub activity. */
const repoKey = (item) => (item.repo || "").split("/").pop().toLowerCase();

/* One accent per chapter — drives cursor, scrollbar and HUD in step with
   the 3D particle palettes as the reader moves through the seven acts. */
const chapterAccents = [
  ["#ff6547", "#a99bff"],
  ["#ff8a5c", "#c86be5"],
  ["#7fd6ff", "#a99bff"],
  ["#ffb86b", "#ff6547"],
  ["#9fe3c1", "#7fd6ff"],
  ["#c86be5", "#ffd28a"],
  ["#ffc078", "#ff6547"],
];
const byNewest = (a, b) => new Date(b.date) - new Date(a.date);
const formatMonthYear = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
};
/** Merge live GitHub push dates over the static fallbacks in data.js. */
const withLiveDates = (list, liveDates) =>
  list.map((item) => ({ ...item, date: liveDates[repoKey(item)] || item.date }));

export default function App() {
  const root = useRef(null);
  const marqueeRef = useRef(null);
  const loaderRef = useRef(null);
  const loaderNumRef = useRef(null);
  const loaderBarRef = useRef(null);
  const progress = useRef(0);
  const lenisRef = useRef(null);
  const [scrollPercent, setScrollPercent] = useState(0);
  const [stageIndex, setStageIndex] = useState(0);
  const [still, setStill] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const [accent, accent2] = chapterAccents[stageIndex] || chapterAccents[0];
    const css = document.documentElement.style;
    css.setProperty("--chapter", accent);
    css.setProperty("--chapter-2", accent2);
  }, [stageIndex]);
  const [liveDates, setLiveDates] = useState({});
  const [loading, setLoading] = useState(
    () =>
      typeof window !== "undefined" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [hoverItem, setHoverItem] = useState(null);
  const [copied, setCopied] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [sortMode, setSortMode] = useState("newest");
  const [bioOpen, setBioOpen] = useState(false);
  const sortBtnRefs = useRef({});
  const sortPillRef = useRef(null);
  const finePointer = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: fine) and (min-width: 860px)").matches,
    [],
  );
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };
  const scrollToTarget = (target) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 1.4 });
    } else if (typeof target === "number") {
      window.scrollTo({ top: target, behavior: "smooth" });
    } else {
      document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
    }
  };
  const openExternal = (url) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e) => setStill(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Self-arranging projects: sync last-push dates from GitHub, then sort newest first.
  useEffect(() => {
    let cancelled = false;
    fetch("https://api.github.com/users/i-akshat/repos?sort=pushed&direction=desc&per_page=100", {
      headers: { Accept: "application/vnd.github+json" },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((repos) => {
        if (cancelled || !Array.isArray(repos)) return;
        const next = {};
        repos.forEach((repo) => {
          if (repo?.name && repo?.pushed_at) next[repo.name.toLowerCase()] = repo.pushed_at;
        });
        if (Object.keys(next).length) setLiveDates(next);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const sortedProjects = useMemo(
    () => withLiveDates(projects, liveDates).sort(byNewest),
    [liveDates],
  );
  const sortedMore = useMemo(() => {
    const list = withLiveDates(moreProjects, liveDates);
    if (sortMode === "oldest") return [...list].sort((a, b) => byNewest(b, a));
    if (sortMode === "az") return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list.sort(byNewest);
  }, [liveDates, sortMode]);
  const newestKey = useMemo(() => {
    const all = [...sortedProjects, ...sortedMore];
    return all.length ? repoKey(all.reduce((a, b) => (byNewest(a, b) <= 0 ? a : b))) : "";
  }, [sortedProjects, sortedMore]);

  const paletteItems = useMemo(
    () => [
      { id: "nav-about", group: "Navigate", label: "About", hint: "Section", icon: <Compass size={16} aria-hidden="true" />, run: () => scrollToTarget("#about") },
      { id: "nav-work", group: "Navigate", label: "Featured work", hint: "Section", icon: <Layers size={16} aria-hidden="true" />, run: () => scrollToTarget("#work") },
      { id: "nav-path", group: "Navigate", label: "Learning path", hint: "Section", icon: <Terminal size={16} aria-hidden="true" />, run: () => scrollToTarget("#path") },
      { id: "nav-contact", group: "Navigate", label: "Contact", hint: "Section", icon: <Mail size={16} aria-hidden="true" />, run: () => scrollToTarget("#contact") },
      ...sortedProjects.map((p) => ({
        id: `proj-${p.id}`,
        group: "Projects",
        label: p.name,
        hint: p.type,
        icon: <ArrowUpRight size={16} aria-hidden="true" />,
        run: () => p.href && openExternal(p.href),
      })),
      ...sortedMore.map((item) => ({
        id: `arch-${item.name}`,
        group: "Projects",
        label: item.name,
        hint: item.kind,
        icon: <ArrowUpRight size={16} aria-hidden="true" />,
        run: () => openExternal(item.href),
      })),
      { id: "soc-github", group: "Connect", label: "GitHub profile", hint: "External", icon: <GitBranch size={16} aria-hidden="true" />, run: () => openExternal(profile.githubUrl) },
      { id: "soc-linkedin", group: "Connect", label: "LinkedIn", hint: "External", icon: <Link2 size={16} aria-hidden="true" />, run: () => openExternal(profile.linkedInUrl) },
      { id: "act-copy", group: "Actions", label: "Copy email address", hint: profile.email, icon: <Copy size={16} aria-hidden="true" />, run: () => { copyEmail(); } },
      { id: "act-top", group: "Actions", label: "Back to top", hint: "Top", icon: <ArrowUp size={16} aria-hidden="true" />, run: () => scrollToTarget(0) },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sortedProjects, sortedMore],
  );

  // Command palette: Ctrl/Cmd+K toggles; page scroll locks while open
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (paletteOpen) {
      lenisRef.current?.stop();
      document.body.style.overflow = "hidden";
    } else {
      lenisRef.current?.start();
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [paletteOpen]);

  // Sliding pill position for the archive sort tabs (Watermelon Continuous Tabs pattern)
  useLayoutEffect(() => {
    const place = () => {
      const btn = sortBtnRefs.current[sortMode];
      const pill = sortPillRef.current;
      if (btn && pill) {
        pill.style.width = `${btn.offsetWidth}px`;
        pill.style.transform = `translateX(${btn.offsetLeft}px)`;
      }
    };
    place();
    document.fonts?.ready.then(place);
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [sortMode]);

  useEffect(() => {
    if (still) setLoading(false);
    const lenis = still ? null : new Lenis({ anchors: true, lerp: 0.085, smoothWheel: true });
    lenisRef.current = lenis;
    const marqueeEl = marqueeRef.current;
    const grainEl = root.current?.querySelector(".grain");
    const headerEl = root.current?.querySelector(".site-header");
    const marqueeTracks = marqueeEl
      ? Array.from(marqueeEl.querySelectorAll(".marquee-track"))
      : [];
    let lastSkew = "";
    let lastHeadSkew = "";

    const raf = (t) => {
      lenis?.raf(t * 1000);

      // Decay scroll velocity so velocity-driven effects settle when scrolling stops.
      scrollState.velocity *= 0.9;
      if (Math.abs(scrollState.velocity) < 0.01) scrollState.velocity = 0;

      if (marqueeEl && !still) {
        const v = scrollState.velocity;
        const skew = Math.max(-4.5, Math.min(4.5, v * 0.09));
        const skewValue = `${skew.toFixed(2)}deg`;
        if (skewValue !== lastSkew) {
          lastSkew = skewValue;
          marqueeEl.style.setProperty("--marquee-skew", skewValue);
        }
        const boost = 1 + Math.min(3.2, Math.abs(v) / 16);
        marqueeTracks.forEach((track) => {
          const anim = track.getAnimations?.()[0];
          if (anim) anim.playbackRate = boost;
        });
      }

      if (!still) {
        const headSkew = Math.max(-2.2, Math.min(2.2, -scrollState.velocity * 0.08));
        const headSkewValue = `${headSkew.toFixed(2)}deg`;
        if (headSkewValue !== lastHeadSkew) {
          lastHeadSkew = headSkewValue;
          root.current?.style.setProperty("--head-skew", headSkewValue);
        }
      }

      if (!still && grainEl) {
        const grainOpacity = 0.065 + Math.min(Math.abs(scrollState.velocity) * 0.004, 0.05);
        grainEl.style.opacity = grainOpacity.toFixed(3);
      }

      // Smart header: deepen after scrolling, hide on fast descent, return on ascent
      if (headerEl && !still) {
        const y = window.scrollY;
        headerEl.classList.toggle("is-scrolled", y > 40);
        const menuOpen = Boolean(
          root.current?.querySelector(".mobile-nav")?.classList.contains("open"),
        );
        if (!menuOpen && y > 420 && scrollState.velocity > 6) {
          headerEl.classList.add("is-hidden");
        } else if (menuOpen || scrollState.velocity < -1.5 || y < 320) {
          headerEl.classList.remove("is-hidden");
        }
      }
    };

    lenis?.on("scroll", (event) => {
      ScrollTrigger.update();
      scrollState.velocity = event.velocity ?? 0;
    });
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const mm = gsap.matchMedia(root);

    ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        progress.current = self.progress;
        scrollState.progress = self.progress;
        root.current?.style.setProperty("--scroll-progress", self.progress.toFixed(4));
        const nextPercent = Math.round(self.progress * 100) / 100;
        setScrollPercent((current) => current === nextPercent ? current : nextPercent);
        const nextStage = Math.min(6, Math.floor(self.progress * 7));
        setStageIndex((current) => current === nextStage ? current : nextStage);
      },
    });

    // Scrollspy: mark the nav link for the section currently in view
    const spyLinks = root.current?.querySelectorAll(".top-nav a, .mobile-nav a");
    [
      ["#about", ".about"],
      ["#work", ".work"],
      ["#path", ".path"],
      ["#contact", ".contact"],
    ].forEach(([hash, selector]) => {
      ScrollTrigger.create({
        trigger: selector,
        start: "top 55%",
        end: "bottom 45%",
        onToggle: (self) => {
          spyLinks?.forEach((link) => {
            const isMine = link.getAttribute("href") === hash;
            if (self.isActive && isMine) {
              link.classList.add("is-active");
              link.setAttribute("aria-current", "true");
            } else if (!self.isActive && isMine) {
              link.classList.remove("is-active");
              link.removeAttribute("aria-current");
            }
          });
        },
      });
    });

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) ScrollTrigger.refresh();
      });
    }

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const cleanupFns = [];

      // Cinematic intro: counter loader lifts away, then curtain + hero play.
      const introTl = gsap.timeline({ paused: true });
      introTl
        .from(".curtain-panel", {
          scaleY: 1,
          duration: 0.9,
          stagger: 0.08,
          ease: "expo.inOut",
        }, 0)
        .from(".name .char", {
          yPercent: 120,
          rotateX: -85,
          opacity: 0,
          stagger: 0.045,
          duration: 1.25,
          ease: "expo.out",
        }, 0.2)
        .from(".hero-reveal", {
          y: 26,
          opacity: 0,
          stagger: 0.1,
          duration: 1,
          ease: "power3.out",
        }, 0.45);

      const finishLoading = () => {
        document.documentElement.classList.remove("is-locked");
        setLoading(false);
      };

      let master = null;
      let forceTimer = null;
      if (loaderRef.current) {
        document.documentElement.classList.add("is-locked");
        const counter = { v: 0 };
        master = gsap.timeline({ onComplete: finishLoading });
        master
          .to(counter, {
            v: 100,
            duration: 1.15,
            ease: "power2.inOut",
            onUpdate: () => {
              if (loaderNumRef.current) {
                loaderNumRef.current.textContent = String(Math.round(counter.v)).padStart(3, "0");
              }
              if (loaderBarRef.current) {
                loaderBarRef.current.style.transform = `scaleX(${counter.v / 100})`;
              }
            },
          })
          .to(loaderRef.current, { yPercent: -100, duration: 0.9, ease: "expo.inOut" }, "+=0.15")
          .add(() => introTl.play(), "-=0.55")
          .set(loaderRef.current, { display: "none" });
        // Safety net: never trap the visitor behind the loader (e.g. hidden tab).
        forceTimer = window.setTimeout(() => {
          master?.kill();
          introTl.progress(1);
          finishLoading();
        }, 3200);
      } else {
        introTl.play();
        finishLoading();
      }

      gsap.to(".hero-inner", {
        scale: 1.12,
        autoAlpha: 0,
        filter: "blur(10px)",
        ease: "none",
        scrollTrigger: {
          trigger: ".hero",
          start: "top top",
          end: "bottom 15%",
          scrub: true,
        },
      });

      gsap.fromTo(
        ".word",
        { opacity: 0.14 },
        {
          opacity: 1,
          stagger: 0.08,
          ease: "none",
          scrollTrigger: {
            trigger: ".about",
            start: "top 72%",
            end: "center 42%",
            scrub: true,
          },
        },
      );

      gsap.from(".bento-reveal", {
        y: 36,
        opacity: 0,
        stagger: 0.1,
        duration: 0.85,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".about-bento",
          start: "top 82%",
        },
      });

      gsap.from(".archive-card", {
        y: 32,
        opacity: 0,
        stagger: 0.07,
        duration: 0.75,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".archive-grid",
          start: "top 84%",
        },
      });

      gsap.from(".work-heading-row .split-inner", {
        yPercent: 115,
        duration: 1.1,
        stagger: 0.09,
        ease: "expo.out",
        scrollTrigger: {
          trigger: ".work-heading-row",
          start: "top 84%",
        },
      });

      gsap.from(".work-heading-row p", {
        y: 24,
        autoAlpha: 0,
        duration: 0.9,
        delay: 0.3,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".work-heading-row",
          start: "top 84%",
        },
      });

      gsap.from(".path-intro .split-inner", {
        yPercent: 115,
        duration: 1.05,
        stagger: 0.1,
        ease: "expo.out",
        scrollTrigger: {
          trigger: ".path-intro",
          start: "top 84%",
        },
      });

      gsap.from(".path-note", {
        y: 22,
        autoAlpha: 0,
        duration: 0.9,
        delay: 0.35,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".path-intro",
          start: "top 84%",
        },
      });

      gsap.from(".archive-head", {
        y: 26,
        autoAlpha: 0,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".archive-head",
          start: "top 88%",
        },
      });

      gsap.from(".sort-tabs", {
        y: 18,
        autoAlpha: 0,
        duration: 0.8,
        delay: 0.12,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".archive-head",
          start: "top 88%",
        },
      });

      gsap.utils.toArray(".section-overline").forEach((el) => {
        gsap.from(el, {
          y: 16,
          opacity: 0,
          duration: 0.8,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 92%",
          },
        });
        gsap.fromTo(el, { "--overline-progress": 0 }, {
          "--overline-progress": 1,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top 97%", end: "top 62%", scrub: true },
        });
      });

      // Scrubbed chapter intertitles that sweep past as each section approaches
      gsap.utils.toArray(".chapter-card").forEach((card) => {
        const inner = card.querySelector(".chapter-inner");
        const target = card.dataset.target;
        if (!inner || !target) return;
        gsap.fromTo(inner, { xPercent: 14, opacity: 0 }, {
          xPercent: 0,
          opacity: 1,
          ease: "none",
          scrollTrigger: { trigger: target, start: "top 118%", end: "top 62%", scrub: true },
        });
        gsap.to(inner, {
          xPercent: -14,
          opacity: 0,
          ease: "none",
          scrollTrigger: { trigger: target, start: "top 62%", end: "top 22%", scrub: true },
        });
      });

      gsap.from(".contact-main", {
        y: 48,
        opacity: 0,
        clipPath: "inset(12% 0 0 0)",
        duration: 1.1,
        ease: "expo.out",
        scrollTrigger: {
          trigger: ".contact-main",
          start: "top 76%",
        },
      });

      gsap.utils.toArray(".step-row").forEach((el) => {
        gsap.from(el, {
          x: -28,
          autoAlpha: 0,
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            end: "top 58%",
            scrub: true,
          },
        });
        ScrollTrigger.create({
          trigger: el,
          start: "top 68%",
          onEnter: () => el.classList.add("is-passed"),
          onEnterBack: () => el.classList.add("is-passed"),
          onLeaveBack: () => el.classList.remove("is-passed"),
        });
      });

      // Subtle 3D pointer parallax on the hero name (fine pointers only)
      const nameEl = root.current?.querySelector(".name");
      if (nameEl && window.matchMedia("(pointer: fine)").matches) {
        gsap.set(nameEl, { transformPerspective: 900 });
        const rotateXTo = gsap.quickTo(nameEl, "rotationX", { duration: 0.7, ease: "power3.out" });
        const rotateYTo = gsap.quickTo(nameEl, "rotationY", { duration: 0.7, ease: "power3.out" });
        const onPointerMove = (event) => {
          rotateYTo((event.clientX / window.innerWidth - 0.5) * 6);
          rotateXTo((0.5 - event.clientY / window.innerHeight) * 5);
        };
        window.addEventListener("pointermove", onPointerMove, { passive: true });
        cleanupFns.push(() => window.removeEventListener("pointermove", onPointerMove));

        // Variable-proximity letter weights: name letters bolden near the cursor
        const chars = Array.from(nameEl.querySelectorAll(".char"));
        const levels = chars.map(() => 0);
        const lastWeights = chars.map(() => -1);
        let pointerX = -9999;
        let pointerY = -9999;
        let proximityRaf = 0;
        let proximityTicking = false;
        const proximityTick = () => {
          let settling = false;
          chars.forEach((char, i) => {
            const rect = char.getBoundingClientRect();
            const dist = Math.hypot(
              pointerX - (rect.left + rect.width / 2),
              pointerY - (rect.top + rect.height / 2),
            );
            const radius = 300;
            const target = dist < radius ? Math.pow(1 - dist / radius, 2) : 0;
            levels[i] += (target - levels[i]) * 0.18;
            if (Math.abs(target - levels[i]) > 0.003) settling = true;
            const weight = Math.round(480 + levels[i] * 220);
            if (weight !== lastWeights[i]) {
              lastWeights[i] = weight;
              char.style.fontVariationSettings = `'wght' ${weight}`;
            }
          });
          if (settling) {
            proximityRaf = requestAnimationFrame(proximityTick);
          } else {
            proximityTicking = false;
          }
        };
        const kickProximity = () => {
          if (!proximityTicking) {
            proximityTicking = true;
            proximityRaf = requestAnimationFrame(proximityTick);
          }
        };
        const onProximityMove = (event) => {
          pointerX = event.clientX;
          pointerY = event.clientY;
          kickProximity();
        };
        const onProximityScroll = () => {
          if (pointerX > -9000) kickProximity();
        };
        window.addEventListener("pointermove", onProximityMove, { passive: true });
        window.addEventListener("scroll", onProximityScroll, { passive: true });
        cleanupFns.push(() => {
          cancelAnimationFrame(proximityRaf);
          window.removeEventListener("pointermove", onProximityMove);
          window.removeEventListener("scroll", onProximityScroll);
          chars.forEach((char) => {
            char.style.fontVariationSettings = "";
          });
        });
      }

      return () => {
        if (forceTimer) window.clearTimeout(forceTimer);
        master?.kill();
        introTl.kill();
        document.documentElement.classList.remove("is-locked");
        cleanupFns.forEach((fn) => fn());
      };
    });

    mm.add("(min-width: 860px) and (prefers-reduced-motion: no-preference)", () => {
      const track = root.current?.querySelector(".featured-track");
      if (!track) return undefined;
      track.classList.add("sideways");
      const dist = () => Math.max(0, track.scrollWidth - window.innerWidth + 120);
      const indexWrap = root.current?.querySelector(".work-index");
      const indexNum = root.current?.querySelector(".work-index-current");
      const indexBar = root.current?.querySelector(".work-index-bar i");
      gsap.to(track, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: {
          trigger: ".featured-stage",
          pin: true,
          scrub: 0.7,
          end: () => `+=${dist()}`,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const idx = Math.min(3, Math.max(1, Math.round(self.progress * 2) + 1));
            if (indexNum) indexNum.textContent = String(idx).padStart(2, "0");
            if (indexBar) indexBar.style.transform = `scaleX(${self.progress})`;
            if (indexWrap) {
              indexWrap.classList.toggle(
                "is-visible",
                self.progress > 0.02 && self.progress < 0.98,
              );
            }
          },
        },
      });
      return () => {
        track.classList.remove("sideways");
        indexWrap?.classList.remove("is-visible");
      };
    });

    return () => {
      cancelled = true;
      mm.revert();
      ScrollTrigger.getAll().forEach((t) => t.kill());
      gsap.ticker.remove(raf);
      lenis?.destroy();
      lenisRef.current = null;
      scrollState.velocity = 0;
    };
  }, [still]);

  return (
    <div ref={root} className="portfolio-root">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {loading && (
        <div ref={loaderRef} className="cinema-loader" aria-hidden="true">
          <div className="loader-inner">
            <p className="loader-brand">AKSHAT VERMA</p>
            <p className="loader-role">FRONT-END · PORTFOLIO</p>
            <p className="loader-num">
              <span ref={loaderNumRef}>000</span>
              <span className="loader-pct">%</span>
            </p>
            <div className="loader-bar">
              <span ref={loaderBarRef} />
            </div>
            <p className="loader-note">CURATING THE EXPERIENCE</p>
          </div>
        </div>
      )}

      <div className="scroll-progress" aria-hidden="true">
        <span />
      </div>

      <div className="cinema-curtain" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((panel) => (
          <span className={`curtain-panel curtain-panel-${panel + 1}`} key={panel} />
        ))}
      </div>

      <Suspense fallback={null}>
        <Scene progress={progress} still={still} stageIndex={stageIndex} />
      </Suspense>

      <div className="chapter-layer" aria-hidden="true">
        {[
          ["01", "About", ".about"],
          ["02", "Work", ".work"],
          ["03", "Path", ".path"],
          ["04", "Contact", ".contact"],
        ].map(([num, word, target]) => (
          <div key={word} className="chapter-card" data-target={target}>
            <div className="chapter-inner">
              <small>Chapter {num}</small>
              <span>{word}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grain" aria-hidden="true" />
      <CursorGlow still={still} />
      <CursorRing still={still} />
      {finePointer && (
        <HoverPreview
          item={
            hoverItem
              ? {
                  ...hoverItem,
                  meta: `${hoverItem.kind} · ${formatMonthYear(hoverItem.date).toUpperCase()}`,
                }
              : null
          }
        />
      )}
      <ClickSpark still={still} />

      <Dock
        still={still}
        items={[
          {
            key: "github",
            label: "GitHub",
            href: profile.githubUrl,
            external: true,
            icon: <GitBranch size={20} aria-hidden="true" />,
          },
          {
            key: "linkedin",
            label: "LinkedIn",
            href: profile.linkedInUrl,
            external: true,
            icon: <Link2 size={20} aria-hidden="true" />,
          },
          {
            key: "email",
            label: "Say hello",
            href: `mailto:${profile.email}`,
            icon: <Mail size={20} aria-hidden="true" />,
          },
          {
            key: "top",
            label: "Back to top",
            onClick: () => scrollToTarget(0),
            icon: <ArrowUp size={20} aria-hidden="true" />,
          },
        ]}
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        items={paletteItems}
        onSelect={(item) => {
          item.run();
          setPaletteOpen(false);
        }}
      />

      <header className="site-header">
        <a href="#top" className="brand-mark">
          <span className="brand-orbit">AV</span>
          <span>{profile.name}</span>
        </a>

        <nav className="top-nav" aria-label="Primary navigation">
          <a href="#about">About</a>
          <a href="#work">Work</a>
          <a href="#path">Path</a>
          <a href="#contact">Contact</a>
        </nav>

        <button
          className="menu-toggle"
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((prev) => !prev)}
        >
          {mobileMenuOpen ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
        </button>

        <div className="header-actions">
          <button
            type="button"
            className="palette-hint"
            onClick={() => setPaletteOpen(true)}
            aria-label="Open command palette"
          >
            <Search size={13} aria-hidden="true" />
            <span>Search</span>
            <kbd>⌘K</kbd>
          </button>
          <Magnetic href={profile.githubUrl} target="_blank" rel="noreferrer" className="header-cta" strength={0.22}>
            <GitBranch size={14} aria-hidden="true" />
            <span>GitHub</span>
          </Magnetic>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="mobile-nav-overlay" onClick={() => setMobileMenuOpen(false)} aria-hidden="true" />
      )}

      <nav className={`mobile-nav ${mobileMenuOpen ? "open" : ""}`} aria-label="Mobile navigation">
        <a href="#about" onClick={() => setMobileMenuOpen(false)}>
          About
        </a>
        <a href="#work" onClick={() => setMobileMenuOpen(false)}>
          Work
        </a>
        <a href="#path" onClick={() => setMobileMenuOpen(false)}>
          Path
        </a>
        <a href="#contact" onClick={() => setMobileMenuOpen(false)}>
          Contact
        </a>
      </nav>

      <aside className="scene-hud" aria-hidden="true">
        <span className="hud-stage">{sceneStages[stageIndex]}</span>
        <span className="hud-beats">
          {sceneStages.map((stage, index) => (
            <i className={index <= stageIndex ? "is-passed" : ""} key={stage} />
          ))}
        </span>
        <span className="hud-pct">{String(Math.round(scrollPercent * 100)).padStart(2, "0")}%</span>
      </aside>

      <main id="main-content">
        {/* HERO */}
        <section className="hero" id="top">
          <div className="aurora" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>

          <CircularText text="SCROLL · AKSHAT VERMA · FRONT-END · " />

          <div className="hero-inner">
            <div className="hero-kicker-row hero-reveal">
              <ShinyBadge>Open to opportunities</ShinyBadge>
              <p className="hero-kicker">
                FRONT-END DEVELOPMENT <span className="kicker-sep" aria-hidden="true">·</span>{" "}
                <RotatingText words={heroRotations} />
              </p>
            </div>

            <h1 className="name" aria-label={profile.name}>
              <span className="name-line">
                {[..."AKSHAT"].map((c, i) => (
                  <span key={i} className="char" aria-hidden="true">
                    {c}
                  </span>
                ))}
              </span>
              <span className="surname">
                {[..."VERMA"].map((c, i) => (
                  <span key={i} className="char" aria-hidden="true">
                    {c}
                  </span>
                ))}
              </span>
            </h1>

            <div className="hero-bottom hero-reveal">
              <p className="hero-copy">
                Second-year Computer Science student, currently in semester three. HTML started
                my curiosity; now I’m learning front-end development, exploring UI/UX and visual
                design, and building projects with AI as a creative partner.
              </p>

              <div className="hero-ctas">
                <Magnetic href="#work" className="pill-primary">
                  <span className="star-ring" aria-hidden="true" />
                  <span>Explore Work</span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Magnetic>
                <Magnetic href="#about" className="pill-ghost">
                  <span>About Me</span>
                </Magnetic>
              </div>
            </div>

            <div className="hero-meta hero-reveal">
              <span>HTML + CSS · COMPLETED</span>
              <span>JAVASCRIPT · IN PROGRESS</span>
              <span>UI / UX · EXPLORING</span>
              <span>PROJECTS · BUILT WITH AI IN THE LOOP</span>
              <span className="hero-scroll">SCROLL TO EXPLORE</span>
            </div>
          </div>
        </section>

        {/* MARQUEE */}
        <div className="marquee" aria-hidden="true" ref={marqueeRef}>
          <div className="marquee-row">
            <div className="marquee-track">
              <span>{marqueePhrases}</span>
              <span>{marqueePhrases}</span>
            </div>
          </div>
          <div className="marquee-row marquee-row--ghost">
            <div className="marquee-track marquee-track--reverse">
              <span>{marqueePhrases}</span>
              <span>{marqueePhrases}</span>
            </div>
          </div>
        </div>

        {/* ABOUT SECTION (WITH DEPLOYED LINK) */}
        <section className="about section-shell" id="about">
          <div className="section-overline">
            <span>01 / ABOUT</span>
            <ScrambleText text="CURIOUS BY DEFAULT" />
          </div>

          <h2 className="manifesto">
            {manifesto.map((w, i) => (
              <React.Fragment key={i}>
                <span className="word">{w}</span>{" "}
              </React.Fragment>
            ))}
          </h2>

          <div className="about-bento">
            <SpotlightCard className="bento-card bento-bio bento-reveal">
              <div className="bento-label">
                <Terminal size={14} aria-hidden="true" />
                <span>WHO I AM</span>
              </div>
              <p>
                I’m <strong>{profile.name}</strong>, a {profile.role}. I’m working through
                front-end development and learning how thoughtful interfaces come together—from
                structure and styling to the details that make a product feel clear and enjoyable.
              </p>
              <p className="bento-sub">
                I use AI to help turn ideas into working projects, then explore the result, refine
                the experience, and keep learning from how it was made.
              </p>
              <div id="bio-expand-region" className={`bio-expand ${bioOpen ? "is-open" : ""}`}>
                <div className="bio-expand__inner">
                  <p className="bio-focus">{profile.focus}</p>
                  <ul className="bio-highlights">
                    {profile.highlights.map((h) => (
                      <li key={h.label}>
                        <span className="bio-highlight-value">{h.value}</span>
                        <span className="bio-highlight-label">{h.label}</span>
                        <span className="bio-highlight-detail">{h.detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <button
                type="button"
                className="bio-toggle"
                aria-expanded={bioOpen}
                aria-controls="bio-expand-region"
                onClick={() => setBioOpen((v) => !v)}
              >
                <span>{bioOpen ? "Show less" : "More highlights"}</span>
                <ChevronDown size={14} className="bio-toggle-icon" aria-hidden="true" />
              </button>
            </SpotlightCard>

            <SpotlightCard className="bento-card bento-metrics bento-reveal">
              <div className="bento-label">
                <Compass size={14} aria-hidden="true" />
                <span>RIGHT NOW</span>
              </div>
              <div className="metrics-grid">
                <div className="metric-item">
                  <strong><CountUp to={10} pad={2} /></strong>
                  <span>Public Builds</span>
                  <small>Shipped &amp; open-source on GitHub</small>
                </div>
                <div className="metric-item">
                  <strong>Year <CountUp to={2} pad={2} /></strong>
                  <span>Semester 3</span>
                  <small>B.Tech Computer Science</small>
                </div>
                <div className="metric-item">
                  <strong>UI / UX</strong>
                  <span>Curiosity</span>
                  <small>Visual design and better web experiences</small>
                </div>
              </div>
            </SpotlightCard>

            <SpotlightCard className="bento-card bento-stack bento-reveal">
              <div className="bento-label">
                <Layers size={14} aria-hidden="true" />
                <span>LEARNING &amp; EXPLORING</span>
              </div>
              <div className="stack-layout">
                <ActivityRings
                  items={[
                    { label: "HTML", value: 1, status: "Completed", color: "#ff6547" },
                    { label: "CSS", value: 0.92, status: "Completed", color: "#a99bff" },
                    { label: "JavaScript", value: 0.55, status: "In progress", color: "#d9ff6b" },
                  ]}
                />
                <div className="stack-main">
                  <div className="stack-pills">
                    {profile.stack.map((tech) => (
                      <span key={tech} className="stack-pill">
                        {tech}
                      </span>
                    ))}
                  </div>
                  <p className="stack-note">
                    New skills join the orbit as I learn them — one project, one concept at a time.
                  </p>
                </div>
              </div>
            </SpotlightCard>
          </div>
        </section>

        {/* WORK SHOWCASE */}
        <section className="work" id="work">
          <div className="featured-stage">
            <div className="work-header section-shell">
              <div className="section-overline dark">
                <span>02 / FEATURED WORK</span>
                <ScrambleText text="SELECTED PROJECTS · IDEAS MADE INTERACTIVE · NEWEST FIRST" />
              </div>
              <div className="work-heading-row">
                <h2 aria-label="Ideas, made real.">
                  <span className="split-line" aria-hidden="true">
                    <span className="split-inner">Ideas,</span>
                  </span>{" "}
                  <span className="split-line" aria-hidden="true">
                    <span className="split-inner">made</span>
                  </span>{" "}
                  <span className="split-line" aria-hidden="true">
                    <span className="split-inner">
                      real<span className="work-heading-period">.</span>
                    </span>
                  </span>
                </h2>
                <p>
                  A selection of projects I’ve explored with AI in the process—each one a chance
                  to shape an idea, learn by doing, and make the experience more considered.
                </p>
              </div>
            </div>

            <div className="featured-track">
              {sortedProjects.map((p, i) => (
                <SpotlightCard as="article" key={p.id} className={`feature-card theme-${p.art}`} tilt={3.5} data-cursor-label="VIEW ↗">
                  <div className="feature-art">
                    <span className="art-num">{String(i + 1).padStart(2, "0")}</span>
                    {repoKey(p) === newestKey && <span className="art-latest">Latest</span>}
                    <span className="art-ring" aria-hidden="true" />
                    <span className="art-glyph" aria-hidden="true">
                      {p.name[0]}
                    </span>
                    <ProjectPreview id={p.id} />
                    <span className="art-type">{p.type}</span>
                    <span className="art-date">{formatMonthYear(p.date).toUpperCase()}</span>
                  </div>

                  <div className="feature-body">
                    <h3>{p.name}</h3>
                    <p>{p.description}</p>

                    <div className="feature-tags">
                      {p.tags.map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>

                    <div className="feature-links">
                      {p.href && (
                        <a href={p.href} target="_blank" rel="noreferrer" className="link-live">
                          <span>Open live project</span>
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </a>
                      )}
                      <a href={p.repo} target="_blank" rel="noreferrer" className="link-code">
                        <Code2 size={14} aria-hidden="true" />
                        <span>Source Code</span>
                      </a>
                    </div>
                  </div>
                </SpotlightCard>
              ))}
            </div>

            <div className="work-index" aria-hidden="true">
              <span className="work-index-current">01</span>
              <span className="work-index-bar">
                <i />
              </span>
              <span>03</span>
            </div>
          </div>

          <div className="archive-shell section-shell">
            <div className="archive-head">
              <div>
                <h3>The rest of the collection</h3>
                <p className="archive-sort-note">
                  {sortMode === "newest" && "Auto-arranged · newest first · synced from GitHub"}
                  {sortMode === "oldest" && "Sorted · oldest first · synced from GitHub"}
                  {sortMode === "az" && "Sorted · A–Z · synced from GitHub"}
                </p>
              </div>
              <a href={profile.githubUrl} target="_blank" rel="noreferrer" className="archive-all">
                <span>View all on GitHub</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>

            <div className="sort-tabs" role="tablist" aria-label="Sort projects">
              <span className="sort-tabs__pill" ref={sortPillRef} aria-hidden="true" />
              {[
                ["newest", "Newest"],
                ["oldest", "Oldest"],
                ["az", "A–Z"],
              ].map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={sortMode === mode}
                  className={sortMode === mode ? "is-active" : ""}
                  ref={(el) => {
                    if (el) sortBtnRefs.current[mode] = el;
                  }}
                  onClick={() => setSortMode(mode)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="archive-grid" onMouseLeave={() => setHoverItem(null)}>
              {sortedMore.map((item) => (
                <SpotlightCard
                  key={item.name}
                  className={`archive-card accent-${item.color}`}
                  data-cursor-label="OPEN ↗"
                  onMouseEnter={() => setHoverItem(item)}
                >
                  <div className="archive-top">
                    <span className="archive-mark">{item.mark}</span>
                    {repoKey(item) === newestKey && (
                      <span className="archive-latest">Latest</span>
                    )}
                    <span className="archive-link-label">LIVE BUILD</span>
                  </div>
                  <span className="archive-kind">
                    {item.kind} · {formatMonthYear(item.date).toUpperCase()}
                  </span>
                  <h4>{item.name}</h4>
                  <p>{item.summary}</p>
                  <div className="archive-links">
                    <a href={item.href} target="_blank" rel="noreferrer" aria-label={`Open ${item.name} live project`}>
                      Open live project <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                    <a href={item.repo} target="_blank" rel="noreferrer" aria-label={`View ${item.name} source code`}>
                      <Code2 size={13} aria-hidden="true" /> Source
                    </a>
                  </div>
                </SpotlightCard>
              ))}
            </div>
          </div>
        </section>

        {/* LEARNING PATH */}
        <section className="path section-shell" id="path">
          <div className="section-overline">
            <span>03 / THE PATH</span>
            <ScrambleText text="STILL BECOMING" />
          </div>

          <div className="path-layout">
            <div className="path-intro">
              <h2 aria-label="Still becoming">
                <span className="split-line" aria-hidden="true">
                  <span className="split-inner">Still</span>
                </span>{" "}
                <span className="split-line" aria-hidden="true">
                  <ShinyText className="split-inner">becoming</ShinyText>
                </span>
              </h2>
              <p className="path-note">
                I’m building my front-end foundation now, studying data structures, and working
                toward full-stack development one project and one new concept at a time.
              </p>
            </div>

            <div className="path-list">
              {pathSteps.map(([num, title, desc]) => (
                <div className="step-row" key={title}>
                  <span className="step-num">{num}</span>
                  <h3>{title}</h3>
                  <p>{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CONTACT FINALE */}
        <section className="contact section-shell" id="contact">
          <div className="aurora aurora--contact" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <div className="contact-ghost" aria-hidden="true">
            AKSHAT
          </div>

          <div className="section-overline">
            <span>04 / CONTACT</span>
            <ScrambleText text="OPEN TO OPPORTUNITIES" />
          </div>

          <div className="contact-orbit" aria-hidden="true" />

          <div className="contact-main">
            <p className="contact-kicker">STUDENT · BUILDER · ALWAYS LEARNING</p>
            <h2>
              Let’s build something <ShinyText as="em">unforgettable.</ShinyText>
            </h2>
            <p className="contact-sub">
              I’m learning, making, and exploring where thoughtful design meets the web. Find me
              around the internet or send me a note.
            </p>

            <div className="contact-actions">
              <Magnetic href={`mailto:${profile.email}`} className="pill-primary">
                <span className="star-ring" aria-hidden="true" />
                <Mail size={16} aria-hidden="true" />
                <span>Say hello</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Magnetic>
              <Magnetic href={profile.linkedInUrl} target="_blank" rel="noreferrer" className="pill-ghost">
                <Link2 size={16} aria-hidden="true" />
                <span>LinkedIn</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Magnetic>
              <Magnetic href={profile.githubUrl} target="_blank" rel="noreferrer" className="pill-primary">
                <span className="star-ring" aria-hidden="true" />
                <GitBranch size={16} aria-hidden="true" />
                <span>Find me on GitHub</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Magnetic>
            </div>

            <button type="button" className="copy-email" onClick={copyEmail} aria-live="polite">
              {copied ? (
                <Check size={13} aria-hidden="true" />
              ) : (
                <Copy size={13} aria-hidden="true" />
              )}
              <span>{copied ? "Copied to clipboard" : profile.email}</span>
            </button>
          </div>

          <footer className="site-footer">
            <span>© {new Date().getFullYear()} {profile.name}</span>
            <a href="#top" className="to-top">
              <span>Back to top</span>
              <ArrowUp size={13} aria-hidden="true" />
            </a>
          </footer>
        </section>
      </main>
    </div>
  );
}
