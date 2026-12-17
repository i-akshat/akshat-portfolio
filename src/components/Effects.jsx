import React, { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";

/**
 * React Bits + Kokonut UI inspired SpotlightCard with subtle 3D mouse-tilt.
 */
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

/**
 * Kokonut UI shimmering status badge.
 */
export function ShinyBadge({ children }) {
  return (
    <span className="shiny-badge">
      <span className="pulse-dot" aria-hidden="true" />
      <Sparkles size={12} aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}

/**
 * React Bits style animated count-up when scrolled into view.
 */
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

/**
 * Watermelon UI inspired floating bottom glassmorphic dock.
 */
export function FloatingDock({ activeSection, scrollPercent }) {
  const items = [
    { id: "top", label: "Index" },
    { id: "about", label: "About" },
    { id: "work", label: "Work" },
    { id: "path", label: "Path" },
    { id: "contact", label: "Contact" },
  ];

  return (
    <nav className="floating-dock" aria-label="Quick section navigation">
      <div
        className="dock-progress"
        style={{ width: `${Math.round(scrollPercent * 100)}%` }}
        aria-hidden="true"
      />
      {items.map((item) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          className={activeSection === item.id ? "dock-item is-active" : "dock-item"}
          aria-current={activeSection === item.id ? "location" : undefined}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
