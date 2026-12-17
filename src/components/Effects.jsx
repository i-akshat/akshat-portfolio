import React, { useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, Globe, Share2, Sparkles } from "lucide-react";

/**
 * React Bits + Kokonut UI inspired mouse-tracking radial spotlight card.
 */
export function SpotlightCard({ children, className = "", style = {}, as: Tag = "div", ...props }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ x: 50, y: 50, active: false });

  const handleMove = (e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPos({ x, y, active: true });
  };

  return (
    <Tag
      ref={ref}
      className={`spotlight-card ${className}`}
      style={{
        "--mx": `${pos.x}%`,
        "--my": `${pos.y}%`,
        "--spot-opacity": pos.active ? 1 : 0,
        ...style,
      }}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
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
 * Deployed portfolio card inside the About section.
 */
export function DeployedLinkCard({ url }) {
  const [copied, setCopied] = useState(false);

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard is unavailable
    }
  };

  const shareUrl = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Akshat Verma — Portfolio",
          text: "Check out Akshat Verma's 3D interactive portfolio.",
          url,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    copyUrl();
  };

  return (
    <SpotlightCard className="deployed-card">
      <div className="deployed-head">
        <span className="deployed-status">
          <span className="pulse-dot" aria-hidden="true" />
          LIVE DEPLOYMENT · GITHUB PAGES
        </span>
        <Globe size={15} className="deployed-icon" aria-hidden="true" />
      </div>

      <a href={url} target="_blank" rel="noreferrer" className="deployed-url">
        <span>{url}</span>
        <ArrowUpRight size={16} aria-hidden="true" />
      </a>

      <div className="deployed-actions">
        <button type="button" onClick={copyUrl} className="glass-btn">
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          <span>{copied ? "Copied URL" : "Copy link"}</span>
        </button>
        <button type="button" onClick={shareUrl} className="glass-btn">
          <Share2 size={14} aria-hidden="true" />
          <span>Share</span>
        </button>
      </div>
    </SpotlightCard>
  );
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
      <div className="dock-progress" style={{ width: `${Math.round(scrollPercent * 100)}%` }} aria-hidden="true" />
      {items.map((item) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          className={activeSection === item.id ? "dock-item is-active" : "dock-item"}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
