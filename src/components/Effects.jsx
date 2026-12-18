import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/\\<>*#+=_";
const SPARK_COLORS = ["#ff6547", "#d9ff6b", "#a99bff", "#f1efe8"];

/** Tracks the user's reduced-motion preference. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event) => setReduced(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

/** Spotlight panel with subtle 3D mouse-tilt. */
export function SpotlightCard({
  children,
  className = "",
  style = {},
  tilt = 5,
  as: Tag = "div",
  ...props
}) {
  const ref = useRef(null);
  const [state, setState] = useState({ x: 50, y: 50, rx: 0, ry: 0, active: false });

  const handleMove = (e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setState({
      x: px * 100,
      y: py * 100,
      rx: (0.5 - py) * tilt,
      ry: (px - 0.5) * tilt,
      active: true,
    });
  };

  return (
    <Tag
      ref={ref}
      className={`spotlight-card ${className}`}
      style={{
        "--mx": `${state.x}%`,
        "--my": `${state.y}%`,
        "--spot-opacity": state.active ? 1 : 0,
        transform: state.active
          ? `perspective(900px) rotateX(${state.rx}deg) rotateY(${state.ry}deg) translateY(-3px)`
          : "perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)",
        ...style,
      }}
      onMouseMove={handleMove}
      onMouseLeave={() => setState((s) => ({ ...s, rx: 0, ry: 0, active: false }))}
      {...props}
    >
      {children}
    </Tag>
  );
}

/**
 * Magnetic pull button/link for tactile hero and contact CTAs.
 */
export function Magnetic({ children, className = "", strength = 0.28, as: Tag = "a", ...props }) {
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const onMove = (e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const y = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setOffset({ x, y });
  };

  return (
    <Tag
      ref={ref}
      className={`magnetic ${className}`}
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
      onMouseMove={onMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      {...props}
    >
      {children}
    </Tag>
  );
}

/** Shimmering availability badge. */
export function ShinyBadge({ children }) {
  return (
    <span className="shiny-badge">
      <span className="pulse-dot" aria-hidden="true" />
      <Sparkles size={12} aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}

/** Animated count-up when a panel enters view. */
export function CountUp({ to, pad = 0 }) {
  const ref = useRef(null);
  const [val, setVal] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const start = performance.now();
          const duration = 900;
          const tick = (now) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            setVal(Math.round(eased * to));
            if (t < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [to]);

  const formatted = pad > 0 ? String(val).padStart(pad, "0") : String(val);
  return <span ref={ref}>{formatted}</span>;
}

/** React Bits-inspired living gradient / sheen text. */
export function ShinyText({ children, className = "", as: Tag = "span", ...props }) {
  return (
    <Tag className={`shiny-text ${className}`.trim()} {...props}>
      {children}
    </Tag>
  );
}

/**
 * Rotating words with a vertical slide (React Bits RotatingText inspired).
 * The first word is announced to assistive tech; the rotation is decorative.
 */
export function RotatingText({ words, interval = 2600, className = "" }) {
  const [index, setIndex] = useState(0);
  const still = useReducedMotion();

  useEffect(() => {
    if (still || words.length < 2) return undefined;
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % words.length);
    }, interval);
    return () => window.clearInterval(id);
  }, [still, words.length, interval]);

  const longest = words.reduce((a, b) => (b.length > a.length ? b : a), words[0] || "");

  return (
    <span className={`rotating-text ${className}`.trim()}>
      <span className="sr-only">{words[0]}</span>
      <span className="rotating-text__sizer" aria-hidden="true">
        {longest}
      </span>
      {words.map((word, i) => {
        const state =
          i === index ? "is-active" : i === (index - 1 + words.length) % words.length ? "is-prev" : "is-next";
        return (
          <span key={word} aria-hidden="true" className={`rotating-text__word ${state}`}>
            {word}
          </span>
        );
      })}
    </span>
  );
}

/**
 * Hacker-style decryption reveal (React Bits DecryptedText inspired).
 * Runs once when scrolled into view; renders plain text for reduced motion.
 */
export function ScrambleText({ text, className = "", as: Tag = "span", duration = 820 }) {
  const ref = useRef(null);
  const still = useReducedMotion();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const chars = Array.from(text);

    if (still) {
      el.textContent = text;
      return undefined;
    }

    let raf = 0;
    let started = false;
    let start = 0;
    const randomGlyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];

    el.textContent = chars
      .map((c) => (c === " " || c === "·" ? c : randomGlyph()))
      .join("");

    const tick = (now) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / duration);
      const reveal = Math.floor(t * chars.length * 1.25);
      let out = "";
      for (let i = 0; i < chars.length; i += 1) {
        const c = chars[i];
        if (c === " " || c === "·") out += c;
        else if (i < reveal) out += c;
        else out += randomGlyph();
      }
      el.textContent = out;
      if (t < 1) raf = requestAnimationFrame(tick);
      else el.textContent = text;
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) {
          started = true;
          observer.disconnect();
          raf = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [text, still, duration]);

  return (
    <Tag className={`scramble-text ${className}`.trim()}>
      <span className="sr-only">{text}</span>
      <span ref={ref} className="scramble-text__glyphs" aria-hidden="true" />
    </Tag>
  );
}

/** Soft glow that trails the pointer. Desktop / fine-pointer only. */
export function CursorGlow({ still = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || still) return undefined;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!finePointer.matches) return undefined;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let x = targetX;
    let y = targetY;
    let raf = 0;
    let active = false;

    const tick = () => {
      x += (targetX - x) * 0.14;
      y += (targetY - y) * 0.14;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (Math.abs(targetX - x) > 0.3 || Math.abs(targetY - y) > 0.3) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const onMove = (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!active) {
        active = true;
        x = targetX;
        y = targetY;
        el.classList.add("is-active");
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onLeave = () => {
      active = false;
      el.classList.remove("is-active");
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, [still]);

  if (still) return null;
  return <div ref={ref} className="cursor-glow" aria-hidden="true" />;
}

/** Spark burst on every click / tap (React Bits ClickSpark inspired). */
export function ClickSpark({ still = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (still) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let w = window.innerWidth;
    let h = window.innerHeight;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const sparks = [];
    const MAX_SPARKS = 96;
    let raf = 0;
    let last = 0;

    const draw = (now) => {
      const dt = Math.min(34, now - last || 16) / 1000;
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";

      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        s.vx *= 0.98;
        s.vy = s.vy * 0.98 + 560 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const k = s.life / s.max;
        ctx.globalAlpha = k;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width * (0.4 + k * 0.6);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (sparks.length) {
        raf = requestAnimationFrame(draw);
      } else {
        raf = 0;
        last = 0;
        ctx.clearRect(0, 0, w, h);
      }
    };

    const onPointerDown = (event) => {
      const count = 11;
      for (let i = 0; i < count; i += 1) {
        if (sparks.length >= MAX_SPARKS) sparks.shift();
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const speed = 150 + Math.random() * 270;
        sparks.push({
          x: event.clientX,
          y: event.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 50,
          life: 0.42 + Math.random() * 0.3,
          max: 0.72,
          color: SPARK_COLORS[i % SPARK_COLORS.length],
          width: 1.4 + Math.random() * 1.5,
        });
      }
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(draw);
      }
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onPointerDown);
      cancelAnimationFrame(raf);
    };
  }, [still]);

  if (still) return null;
  return <canvas ref={canvasRef} className="click-spark" aria-hidden="true" />;
}

/** Rotating circular text badge (React Bits CircularText inspired). */
export function CircularText({ text, href = "#about", className = "" }) {
  const pathId = `ct-circle-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <a
      href={href}
      className={`circular-text ${className}`.trim()}
      aria-label="Scroll to the about section"
    >
      <svg className="circular-text__svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        <defs>
          <path id={pathId} d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
        </defs>
        <text className="circular-text__text">
          <textPath href={`#${pathId}`}>{text}</textPath>
        </text>
      </svg>
      <span className="circular-text__arrow" aria-hidden="true">
        ↓
      </span>
    </a>
  );
}

/** Floating macOS-style dock with proximity magnification (Watermelon "Dock" pattern). */
export function Dock({ items, still = false }) {
  const ref = useRef(null);

  useEffect(() => {
    if (still) return undefined;
    const el = ref.current;
    if (!el || !window.matchMedia("(pointer: fine)").matches) return undefined;
    const itemEls = Array.from(el.querySelectorAll(".dock-item"));

    const onMove = (event) => {
      itemEls.forEach((itemEl) => {
        const r = itemEl.getBoundingClientRect();
        const dx = event.clientX - (r.left + r.width / 2);
        const scale = 1 + 0.45 * Math.exp(-(dx * dx) / (2 * 55 * 55));
        itemEl.style.transform = `translateY(${(-(scale - 1) * 14).toFixed(2)}px) scale(${scale.toFixed(3)})`;
      });
    };

    const onLeave = () => {
      itemEls.forEach((itemEl) => {
        itemEl.style.transform = "";
      });
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [still]);

  return (
    <nav ref={ref} className="dock" aria-label="Quick links">
      {items.map((item) => {
        const content = (
          <>
            <span className="dock-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span className="dock-tip" aria-hidden="true">
              {item.label}
            </span>
          </>
        );
        return item.href ? (
          <a
            key={item.key}
            href={item.href}
            {...(item.external ? { target: "_blank", rel: "noreferrer" } : {})}
            className="dock-item"
            aria-label={item.label}
          >
            {content}
          </a>
        ) : (
          <button
            key={item.key}
            type="button"
            className="dock-item"
            aria-label={item.label}
            onClick={item.onClick}
          >
            {content}
          </button>
        );
      })}
    </nav>
  );
}

/** Spring-lagging ring that trails the pointer and expands over interactive elements.
 *  Upgraded: instant chapter-coloured centre dot, press compression, and a
 *  filled labelled disc over [data-cursor-label] targets (project cards). */
export function CursorRing({ still = false }) {
  const ref = useRef(null);
  const labelRef = useRef(null);

  useEffect(() => {
    if (still) return undefined;
    const el = ref.current;
    if (!el || !window.matchMedia("(pointer: fine)").matches) return undefined;
    document.documentElement.classList.add("has-custom-cursor");

    let tx = window.innerWidth / 2;
    let ty = window.innerHeight / 2;
    let x = tx;
    let y = ty;
    let raf = 0;
    let shown = false;

    const tick = () => {
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      raf = requestAnimationFrame(tick);
    };

    const onMove = (event) => {
      tx = event.clientX;
      ty = event.clientY;
      if (!shown) {
        shown = true;
        x = tx;
        y = ty;
        el.classList.add("is-on");
        if (!raf) raf = requestAnimationFrame(tick);
      }
    };

    const onOver = (event) => {
      const labelled = event.target.closest?.("[data-cursor-label]");
      if (labelled) {
        if (labelRef.current) {
          labelRef.current.textContent = labelled.getAttribute("data-cursor-label") || "";
        }
        el.classList.add("is-labelled");
        el.classList.remove("is-hover");
        return;
      }
      el.classList.remove("is-labelled");
      el.classList.toggle(
        "is-hover",
        Boolean(event.target.closest?.("a, button, .spotlight-card")),
      );
    };
    const onDown = () => el.classList.add("is-pressed");
    const onUp = () => el.classList.remove("is-pressed");

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("mouseover", onOver, { passive: true });
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);

    return () => {
      document.documentElement.classList.remove("has-custom-cursor");
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("mouseover", onOver);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
    };
  }, [still]);

  if (still) return null;
  return (
    <div ref={ref} className="cursor-ring" aria-hidden="true">
      <span />
      <i className="cursor-dot" />
      <em ref={labelRef} className="cursor-label" />
    </div>
  );
}

/** Floating project card that trails the cursor over the archive grid (desktop). */
export function HoverPreview({ item }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    let tx = window.innerWidth / 2;
    let ty = window.innerHeight / 2;
    let x = tx;
    let y = ty;
    let lastX = tx;
    let raf = 0;

    const tick = () => {
      x += (tx - x) * 0.16;
      y += (ty - y) * 0.16;
      const vx = Math.max(-18, Math.min(18, (x - lastX) * 0.55));
      lastX = x;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(vx * 0.3).toFixed(2)}deg)`;
      raf = requestAnimationFrame(tick);
    };

    const onMove = (event) => {
      tx = event.clientX;
      ty = event.clientY;
    };

    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div ref={ref} className={`hover-preview ${item ? "is-active" : ""}`} aria-hidden="true">
      <div className={`hover-preview__card ${item ? `accent-${item.color}` : ""}`}>
        {item && (
          <>
            <span className="hover-preview__mark">{item.mark}</span>
            <span className="hover-preview__name">{item.name}</span>
            <span className="hover-preview__meta">{item.meta}</span>
          </>
        )}
      </div>
    </div>
  );
}

/** Apple-style activity rings that fill when scrolled into view. */
export function ActivityRings({ items }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const radii = [40, 30.5, 21];

  return (
    <div ref={ref} className="activity-rings">
      <svg className="activity-rings__svg" viewBox="0 0 100 100" aria-hidden="true">
        {items.map((item, i) => {
          const r = radii[i % radii.length];
          const c = 2 * Math.PI * r;
          return (
            <g key={item.label}>
              <circle className="ring-track" cx="50" cy="50" r={r} />
              <circle
                className="ring-value"
                cx="50"
                cy="50"
                r={r}
                stroke={item.color}
                strokeDasharray={c.toFixed(1)}
                strokeDashoffset={visible ? (c * (1 - item.value)).toFixed(1) : c.toFixed(1)}
                style={{ transitionDelay: `${i * 0.18}s` }}
                transform="rotate(-90 50 50)"
              />
            </g>
          );
        })}
      </svg>
      <ul className="activity-rings__legend">
        {items.map((item) => (
          <li key={item.label}>
            <span className="ring-dot" style={{ background: item.color }} aria-hidden="true" />
            <span className="ring-name">{item.label}</span>
            <span className="ring-status">
              {item.status} · {Math.round(item.value * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
