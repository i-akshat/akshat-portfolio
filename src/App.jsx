import React, { lazy, Suspense, useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { projects, moreProjects } from "./data.js";

gsap.registerPlugin(ScrollTrigger);
const Scene = lazy(() => import("./Scene.jsx"));
const reel = [...projects, ...moreProjects];
const words = "I started with a few lines of HTML. I stayed for the feeling of making an idea real.".split(" ");
const path = [
  ["HTML", "Where it clicked: code I could see, change and share."],
  ["CSS", "Turning structure into atmosphere."],
  ["JavaScript", "Making interfaces think and respond."],
  ["DSA", "Just started: breaking problems down with care."],
  ["Full stack", "Where I’m heading."],
];

export default function App() {
  const root = useRef(null), progress = useRef(0);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const lenis = still ? null : new Lenis({ anchors: true });
    const raf = (t) => lenis?.raf(t * 1000);
    lenis?.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(raf);
    const mm = gsap.matchMedia(root);
    ScrollTrigger.create({ start: 0, end: "max", onUpdate: (s) => (progress.current = s.progress) });
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(".name span", { yPercent: 120, rotateX: -90, stagger: 0.06, duration: 1.3, ease: "expo.out" });
      gsap.to(".hero-inner", { scale: 1.25, autoAlpha: 0, filter: "blur(12px)", ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom 20%", scrub: true } });
      gsap.fromTo(".word", { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: ".story", start: "top 70%", end: "center 40%", scrub: true } });
      gsap.utils.toArray(".step").forEach((el) => gsap.from(el, { xPercent: -12, autoAlpha: 0, scrollTrigger: { trigger: el, start: "top 90%", end: "top 60%", scrub: true } }));
    });
    mm.add("(min-width: 800px) and (prefers-reduced-motion: no-preference)", () => {
      const track = root.current.querySelector(".track");
      track.classList.add("sideways");
      const dist = () => track.scrollWidth - window.innerWidth;
      gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: ".work", pin: true, scrub: 0.6, end: () => `+=${dist()}`, invalidateOnRefresh: true } });
      return () => track.classList.remove("sideways");
    });
    return () => { mm.revert(); ScrollTrigger.getAll().forEach((t) => t.kill()); gsap.ticker.remove(raf); lenis?.destroy(); };
  }, [still]);

  return (
    
    <div ref={root}>
      {!still && <div className="curtain" aria-hidden="true"><i /><i /></div>}
      <Suspense fallback={null}><Scene progress={progress} still={still} /></Suspense>
      <header><a href="#top">Akshat Verma</a><nav><a href="#work">Work</a><a href="#path">Path</a><a href="#contact">Contact</a></nav></header>
      <main id="top">
        <section className="hero">
          <div className="hero-inner">
            <h1 className="name" aria-label="Akshat Verma">{[..."AKSHAT"].map((c, i) => <span key={i} aria-hidden="true">{c}</span>)}<span className="surname">{[..."VERMA"].map((c, i) => <span key={i} aria-hidden="true">{c}</span>)}</span></h1>
            <p>Second-year B.Tech Computer Science student learning full-stack development. I like starting with a problem and building something useful with code and AI.</p>
          </div>
        </section>
        <div className="marquee"><span>Ideas made real <i>✳</i> Code, curiosity and AI <i>✳</i> Ideas made real</span></div>
        <section className="story"><h2>{words.map((w, i) => <React.Fragment key={i}><span className="word">{w}</span> </React.Fragment>)}</h2></section>
        <section className="work" id="work">
          <h2>Things I’ve made</h2>
          <div className="track">
            {reel.map((p, i) => (
              <article key={p.name} className="card">
              <div className="body" style={{ "--h": (i * 47 + 250) % 360 }}>
                <b aria-hidden="true">{p.name[0]}</b>
                <h3>{p.name}</h3>
                <p>{p.description || p.summary}</p>
                <div className="links">{p.href && p.href !== p.repo && <a href={p.href} target="_blank" rel="noreferrer">Live site</a>}<a href={p.repo} target="_blank" rel="noreferrer">Code</a></div>
              </div>
              </article>
            ))}
          </div>
        </section>
        <section className="path" id="path">
          <h2>Still becoming</h2>
          {path.map(([t, d]) => <div className="step" key={t}><h3>{t}</h3><p>{d}</p></div>)}
          <p className="note">I use AI to explore and debug, then follow the code until I can explain it. A few hackathons taught me how fast you learn against the clock.</p>
        </section>
        <section className="contact" id="contact">
          <h2>Let’s make something.</h2>
          <p>Looking to start an internship by my third year.</p>
          <a href="https://github.com/i-akshat" target="_blank" rel="noreferrer">Find me on GitHub</a>
        </section>
      </main>
    </div>
    
  );
}

