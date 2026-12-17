import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

const EyeStage = lazy(() => import("./EyeScene.jsx"));

const projects = [
  {
    id: "redquill",
    number: "01",
    name: "Redquill",
    type: "A private, browser-only code review",
    description:
      "A calmer first pass through code: local pattern checks, useful explanations, and suggested edits that stay under your control.",
    tags: ["Privacy-first", "13 languages", "Offline-ready"],
    href: "https://redquilll.netlify.app/",
    repo: "https://github.com/i-akshat/Redquill",
    art: "redquill",
  },
  {
    id: "xenolex",
    number: "02",
    name: "Xenolex",
    type: "A language translation experience",
    description:
      "An expressive translation workspace that turns the small ritual of finding the right words into a product of its own.",
    tags: ["Translation", "Three.js", "PWA"],
    href: "https://xenolex.netlify.app/",
    repo: "https://github.com/i-akshat/Xenolex",
    art: "xenolex",
  },
  {
    id: "sovereignty",
    number: "03",
    name: "Sovereignty",
    type: "A private digital sanctuary",
    description:
      "A local-first diary for pages, memories, notes, and projects—with a spatial archive that makes reflection feel like a place.",
    tags: ["Local-first", "React Three Fiber", "Personal data"],
    href: "https://github.com/i-akshat/Sovereignty",
    repo: "https://github.com/i-akshat/Sovereignty",
    art: "sovereignty",
  },
];

const moreProjects = [
  {
    name: "Farmit",
    kind: "HEALTH · OFFLINE-FIRST",
    summary: "Livestock symptom triage and outbreak alerts, designed for farmers and vets who may be offline.",
    repo: "https://github.com/i-akshat/sih-farmit",
    mark: "F",
    color: "lime",
  },
  {
    name: "Placement Compass",
    kind: "LEARNING · PLANNING",
    summary: "A personal planner for semester study, placement preparation, goals, and progress.",
    repo: "https://github.com/i-akshat/placement-compass",
    mark: "↗",
    color: "blue",
  },
  {
    name: "Exit Interview",
    kind: "STORY · INTERACTIVE",
    summary: "A quiet, unwinnable narrative sim about twelve years at a startup.",
    repo: "https://github.com/i-akshat/ei-by-akshat",
    mark: "12",
    color: "red",
  },
  {
    name: "Taproot",
    kind: "CIVIC TECH · INSIGHT",
    summary: "Grievance intelligence that looks for repeat complaints and turns patterns into investigation leads.",
    repo: "https://github.com/i-akshat/taproot1",
    mark: "⌁",
    color: "cream",
  },
  {
    name: "Mosaic",
    kind: "MEDIA · PLAYBACK",
    summary: "A focused space for films, music, and clips.",
    repo: "https://github.com/i-akshat/mosaic-akver",
    mark: "▥",
    color: "violet",
  },
  {
    name: "RGPV Tracker",
    kind: "STUDENT LIFE · ORGANIZATION",
    summary: "A semester dashboard for subjects, attendance, exams, goals, and study streaks. Data stays in the browser.",
    repo: "https://github.com/i-akshat/akshat-rgpv-tracker",
    mark: "◎",
    color: "blue",
  },
  {
    name: "My Roadmap",
    kind: "LEARNING · FULL STACK",
    summary: "A personal learning dashboard for milestones, daily focus, DSA, and building projects along the way.",
    repo: "https://github.com/i-akshat/roadmap-for-akshat",
    mark: "→",
    color: "lime",
  },
];

function ProjectArt({ type }) {
  if (type === "redquill") {
    return (
      <div className="project-art art-paper" aria-hidden="true">
        <div className="mini-window mini-window--paper">
          <div className="mini-titlebar"><span /><span /><span /><b>redquill / local review</b><i>◌</i></div>
          <div className="mini-paper-content">
            <div className="mini-code">
              <small>src / checkout.js</small>
              <code><em>01</em> const <strong>token</strong> = input.value;</code>
              <code><em>02</em> if (token) {"{"} send(token) {"}"}</code>
              <code className="mini-code-mark"><em>03</em> catch (error) {"{"} retry() {"}"}</code>
              <code><em>04</em> return result;</code>
            </div>
            <div className="mini-finding">
              <span className="finding-icon">!</span>
              <small>REVIEW NOTE&nbsp; 03</small>
              <b>Broad catch</b>
              <p>Consider handling the error that can occur here.</p>
              <span className="finding-action">Inspect suggestion <span>↗</span></span>
            </div>
          </div>
          <div className="mini-status"><span>4 notes</span><span>Private · on this device</span><span>Ready</span></div>
        </div>
        <span className="art-stamp">01 / MADE OF CODE</span>
      </div>
    );
  }
  if (type === "xenolex") {
    return (
      <div className="project-art art-violet" aria-hidden="true">
        <div className="language-orb"><span /><b>あ</b><i>Æ</i></div>
        <div className="translation-card translation-card--top"><small>ENGLISH <span>↗</span></small><b>Curiosity opens doors.</b><em>Listen to original&nbsp; ◖</em></div>
        <div className="translation-card translation-card--bottom"><small>JAPANESE <span>◉</span></small><b>好奇心が扉を開く。</b><em>Language detected&nbsp; ·&nbsp; Ready</em></div>
        <span className="art-stamp">02 / MEANING IN MOTION</span>
      </div>
    );
  }
  return (
    <div className="project-art art-sovereignty" aria-hidden="true">
      <div className="orbit-lines"><i /><i /><i /><b>memory<br />in motion</b><span>29° 58' 18.4" N</span></div>
      <div className="diary-card"><small>MONDAY&nbsp; · &nbsp;A PAGE FOR TODAY</small><strong>Leave a little<br />room for wonder.</strong><span>“A private place to collect what stays.”</span><i>✳&nbsp; saved on this device</i></div>
      <span className="art-stamp">03 / A PLACE TO RETURN TO</span>
    </div>
  );
}

function MagneticLink({ href, children, className = "", external = false, onClick }) {
  const linkRef = useRef(null);
  const move = (event) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = linkRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const x = (event.clientX - bounds.left - bounds.width / 2) * 0.13;
    const y = (event.clientY - bounds.top - bounds.height / 2) * 0.13;
    gsap.to(linkRef.current, { x, y, duration: 0.35, ease: "power3.out" });
  };
  const reset = () => gsap.to(linkRef.current, { x: 0, y: 0, duration: 0.55, ease: "elastic.out(1, 0.45)" });
  return (
    <a
      ref={linkRef}
      href={href}
      className={`magnetic-link ${className}`}
      onMouseMove={move}
      onMouseLeave={reset}
      onClick={onClick}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
    >
      {children}
    </a>
  );
}

function ScrollProgress() {
  const lineRef = useRef(null);
  useEffect(() => {
    const animation = gsap.to(lineRef.current, {
      scaleX: 1,
      ease: "none",
      scrollTrigger: { trigger: document.documentElement, start: "top top", end: "bottom bottom", scrub: 0.15 },
    });
    return () => animation.scrollTrigger?.kill();
  }, []);
  return <div className="scroll-progress" ref={lineRef} aria-hidden="true" />;
}

function Header({ menuOpen, setMenuOpen }) {
  const close = () => setMenuOpen(false);
  return (
    <header className="site-header">
      <a className="wordmark" href="#home" onClick={close} aria-label="Akshat Verma, back to top">
        <span className="wordmark-eye"><i /></span>
        <span>AKSHAT<br /><b>VERMA</b></span>
      </a>
      <nav className={menuOpen ? "header-nav is-open" : "header-nav"} aria-label="Main navigation">
        <a href="#work" onClick={close}>Selected work <span>01</span></a>
        <a href="#approach" onClick={close}>How I build <span>02</span></a>
        <a href="#journey" onClick={close}>My path <span>03</span></a>
      </nav>
      <MagneticLink className="header-contact" href="https://github.com/i-akshat" external>
        Find me on GitHub <span>↗</span>
      </MagneticLink>
      <button className="menu-toggle" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>
        <span /><span />
      </button>
    </header>
  );
}

function FeatureCard({ project, index }) {
  return (
    <article className={`feature-card feature-card--${project.art} reveal`}>
      <div className="feature-art-wrap"><ProjectArt type={project.art} /><span className="feature-index">PROJECT&nbsp; {project.number}</span></div>
      <div className="feature-copy">
        <div className="feature-heading"><div><p className="eyebrow">{project.type}</p><h3>{project.name}<span className="project-number">{project.number}</span></h3></div><a className="arrow-circle" href={project.href} target="_blank" rel="noreferrer" aria-label={`Open ${project.name}`}>↗</a></div>
        <p className="feature-description">{project.description}</p>
        <div className="tag-list">{project.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
        <a className="text-link" href={project.repo} target="_blank" rel="noreferrer">Explore the build <span>↗</span></a>
      </div>
    </article>
  );
}

function ProjectArchive({ open }) {
  return (
    <div className={`archive-grid ${open ? "archive-grid--open" : ""}`}>
      {moreProjects.map((project, index) => (
        <article className="archive-card reveal" key={project.name}>
          <div className={`archive-mark archive-mark--${project.color}`}><span>{project.mark}</span><i>{String(index + 4).padStart(2, "0")}</i></div>
          <div className="archive-card-copy"><p className="eyebrow">{project.kind}</p><h3>{project.name}</h3><p>{project.summary}</p><a href={project.repo} target="_blank" rel="noreferrer">View repo <span>↗</span></a></div>
        </article>
      ))}
    </div>
  );
}

function App() {
  const pageRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [shareText, setShareText] = useState("Share this portfolio");

  useEffect(() => {
    let idleId = 0;
    let timerId = 0;
    const activateScene = () => setSceneReady(true);
    if ("requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(activateScene, { timeout: 1600 });
    } else {
      timerId = window.setTimeout(activateScene, 900);
    }
    return () => {
      if (idleId) window.cancelIdleCallback?.(idleId);
      if (timerId) window.clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(motionQuery.matches);
    updateMotion();
    motionQuery.addEventListener?.("change", updateMotion);

    const lenis = motionQuery.matches ? null : new Lenis({
      duration: 1.12,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.1,
    });
    const raf = (time) => lenis?.raf(time * 1000);
    if (lenis) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }

    const context = gsap.context(() => {
      if (!motionQuery.matches) {
        gsap.from(".hero-kicker", { y: 16, autoAlpha: 0, duration: 0.8, delay: 0.15, ease: "power3.out" });
        gsap.from(".hero-title-line", { yPercent: 115, rotate: 2, stagger: 0.1, duration: 1.05, delay: 0.2, ease: "power4.out" });
        gsap.from(".hero-summary, .hero-actions, .hero-learning", { y: 22, autoAlpha: 0, stagger: 0.13, duration: 0.8, delay: 0.58, ease: "power3.out" });
        gsap.to(".eye-stage", {
          scale: 0.76,
          yPercent: -8,
          opacity: 0.56,
          ease: "none",
          scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.7 },
        });
        gsap.utils.toArray(".reveal").forEach((element) => {
          gsap.fromTo(element, { y: 30, autoAlpha: 0 }, {
            y: 0,
            autoAlpha: 1,
            duration: 0.85,
            ease: "power3.out",
            scrollTrigger: { trigger: element, start: "top 86%", once: true },
          });
        });
        gsap.from(".journey-beam", {
          scaleY: 0,
          transformOrigin: "top center",
          ease: "none",
          scrollTrigger: { trigger: ".journey", start: "top 70%", end: "bottom 75%", scrub: 0.5 },
        });
      }
    }, pageRef);

    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 240);
    return () => {
      window.clearTimeout(refresh);
      context.revert();
      motionQuery.removeEventListener?.("change", updateMotion);
      if (lenis) {
        gsap.ticker.remove(raf);
        lenis.destroy();
      }
    };
  }, []);

  const handleShare = async () => {
    const shareData = { title: "Akshat Verma — ideas, made interactive", text: "Explore the projects and experiments of Akshat Verma.", url: window.location.href };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareText("Thanks for sharing");
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setShareText("Link copied");
      }
    } catch (error) {
      if (error?.name !== "AbortError") setShareText("Copy link from address bar");
    }
    window.setTimeout(() => setShareText("Share this portfolio"), 2400);
  };

  return (
    <div ref={pageRef}>
      <a className="skip-link" href="#main">Skip to content</a>
      <ScrollProgress />
      <Header menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
      <main id="main">
        <section className="hero" id="home">
          <div className="hero-noise" aria-hidden="true" />
          <div className="eye-stage" aria-hidden="true">
            {sceneReady ? <Suspense fallback={<div className="eye-scene-fallback" />}><EyeStage reducedMotion={reducedMotion} /></Suspense> : <div className="eye-scene-fallback" />}
          </div>
          <div className="hero-copy">
            <p className="hero-kicker"><span className="live-dot" /> A curious builder, making things to learn</p>
            <h1>
              <span className="hero-title-line">Ideas,</span>
              <span className="hero-title-line">made <em>interactive.</em></span>
            </h1>
            <p className="hero-summary">I’m Akshat Verma, a second-year B.Tech Computer Science student working toward full-stack development. I like starting with a problem and building something useful with code and AI.</p>
            <div className="hero-actions">
              <MagneticLink className="button button--lime" href="#work">Explore the work <span>↓</span></MagneticLink>
              <MagneticLink className="button button--quiet" href="https://github.com/i-akshat" external>Open GitHub <span>↗</span></MagneticLink>
            </div>
            <div className="hero-learning">
              <span>NOW LEARNING</span>
              <b>JavaScript <i /> DSA <i /> Full stack</b>
              <span className="learning-aside">always in progress</span>
            </div>
          </div>
          <div className="hero-side-note"><span>01 / 10+</span><i /> PRODUCTS & EXPERIMENTS</div>
          <a className="scroll-cue" href="#intro"><span>Scroll to explore</span><i><b /></i></a>
          <div className="hero-coordinate">A SMALL INTERNET, BUILT WITH CURIOSITY <span>© 2026</span></div>
        </section>

        <section className="intro-section section-wrap" id="intro">
          <div className="intro-label reveal"><span className="section-index">01</span><span>THE SHORT VERSION</span></div>
          <div className="intro-content reveal">
            <p className="eyebrow">FROM A FIRST HTML PAGE TO WHAT’S NEXT</p>
            <h2>I started with a few lines of HTML. I stayed for the <span>feeling of making an idea real.</span></h2>
            <div className="intro-bottom"><p>Curiosity about computers and mobiles started early. HTML made technology feel open: small pieces of code, instant feedback, a page that suddenly existed. Now I’m learning the foundations behind the things I build—and using each project to get a little better.</p><span className="orbit-stamp">CURIOUS<br />BY DEFAULT <b>✳</b></span></div>
          </div>
        </section>

        <section className="work-section section-wrap" id="work">
          <div className="section-heading reveal">
            <div><p className="eyebrow"><span className="section-index">02</span> SELECTED WORK / FROM THE BUILD LOG</p><h2>Things I’ve <em>made.</em></h2></div>
            <p>Some began as prompts, some as problems, all became a reason to learn the next thing.</p>
          </div>
          <div className="featured-grid">{projects.map((project, index) => <FeatureCard key={project.id} project={project} index={index} />)}</div>
          <div className="archive-heading reveal"><div><p className="eyebrow">MORE BUILDS / MORE QUESTIONS</p><h3>A few more from the lab<span>↘</span></h3></div><p>Tools, stories, experiments, and practical ideas I wanted to take further.</p></div>
          <ProjectArchive open={archiveOpen} />
          <div className="archive-toggle-wrap"><button className="archive-toggle" onClick={() => setArchiveOpen((open) => !open)} aria-expanded={archiveOpen}>{archiveOpen ? "Show fewer projects" : "Open the full project shelf"}<span>{archiveOpen ? "↑" : "↓"}</span></button></div>
        </section>

        <section className="approach-section" id="approach">
          <div className="approach-backdrop" aria-hidden="true"><div /><div /><div /></div>
          <div className="section-wrap approach-inner">
            <div className="approach-heading reveal"><p className="eyebrow"><span className="section-index">03</span> MY WAY OF MAKING</p><h2>AI speeds up the first draft.<br /><span>Understanding makes it mine.</span></h2><p>I use AI to explore, sketch, debug, and move an idea forward. Then I follow the code, test the choices, and keep learning until I can explain what I’ve made. I’m especially curious about emerging technologies and how they can solve real problems.</p></div>
            <div className="approach-cards">
              <article className="approach-card reveal"><span className="approach-card-number">A / 01</span><span className="approach-icon approach-icon--eye">◎</span><h3>Start with a question</h3><p>A useful build begins with something I want to understand or make easier.</p><span className="approach-word">CURIOSITY</span></article>
              <article className="approach-card reveal"><span className="approach-card-number">A / 02</span><span className="approach-icon approach-icon--spark">✳</span><h3>Build, then look closer</h3><p>AI helps me explore possibilities. Reading, changing, and debugging the result help me learn.</p><span className="approach-word">ITERATION</span></article>
              <article className="approach-card reveal"><span className="approach-card-number">A / 03</span><span className="approach-icon approach-icon--orbit">↗</span><h3>Make it useful</h3><p>I care about the final experience: clear, thoughtful, and satisfying to use.</p><span className="approach-word">CRAFT</span></article>
            </div>
            <div className="stack-note reveal"><span>IN THE TOOLKIT</span><div><b>HTML</b><i /> <b>CSS</b><i /> <b>JavaScript</b><i /> <b>AI-assisted workflow</b><i /> <b>Curiosity</b></div><p>Learning the foundations while building in public.</p></div>
          </div>
        </section>

        <section className="journey section-wrap" id="journey">
          <div className="journey-top reveal"><p className="eyebrow"><span className="section-index">04</span> STILL BECOMING</p><h2>The learning is <em>part of the work.</em></h2><p>Not a straight line. A set of skills, attempts, and questions that keep connecting.</p></div>
          <div className="journey-map">
            <div className="journey-beam" aria-hidden="true" />
            <article className="journey-stop reveal"><span className="journey-node">01</span><div className="journey-copy"><p className="eyebrow">THE SPARK</p><h3>HTML</h3><p>The first time code became something I could see, change, and share. Curiosity clicked.</p></div><span className="journey-state journey-state--done">FOUNDATION</span></article>
            <article className="journey-stop reveal"><span className="journey-node">02</span><div className="journey-copy"><p className="eyebrow">MAKING IT FEEL RIGHT</p><h3>CSS</h3><p>Turning structure into atmosphere, hierarchy, and experiences with a point of view.</p></div><span className="journey-state journey-state--done">FOUNDATION</span></article>
            <article className="journey-stop reveal"><span className="journey-node journey-node--now">03</span><div className="journey-copy"><p className="eyebrow">IN PROGRESS</p><h3>JavaScript</h3><p>Halfway through the fundamentals, finding out how interfaces think and respond.</p></div><span className="journey-state journey-state--current"><i /> CURRENT FOCUS</span></article>
            <article className="journey-stop reveal"><span className="journey-node journey-node--next">04</span><div className="journey-copy"><p className="eyebrow">JUST STARTED</p><h3>Data structures & algorithms</h3><p>Practicing how to break down problems, recognize patterns, and reason with care.</p></div><span className="journey-state journey-state--future">NEXT FRONTIER</span></article>
          </div>
          <div className="hackathon-note reveal"><span className="hackathon-asterisk">✳</span><div><p className="eyebrow">BUILT IN THE ROOM, TOO</p><h3>Hackathons taught me how much you can learn when the clock is running.</h3></div><p>I’ve joined a few, met new constraints, worked with other builders, and left with more questions—and a little more confidence each time.</p></div>
        </section>

        <section className="closing-section" id="contact">
          <div className="closing-orbit" aria-hidden="true"><i /><i /><i /><b>AV</b></div>
          <div className="closing-content reveal"><p className="eyebrow"><span className="section-index">05</span> NEXT: SOMETHING NEW</p><h2>Have a good question?<br /><em>Let’s make something from it.</em></h2><p>I’m always up for talking about technology, projects, and what I’m learning next.</p><div className="closing-actions"><MagneticLink className="button button--lime" href="https://github.com/i-akshat" external>Connect on GitHub <span>↗</span></MagneticLink><button className="share-button" onClick={handleShare}>{shareText}<span>↗</span></button></div><span className="contact-note">Second-year B.Tech CSE · aiming to start an internship by my third year.</span></div>
          <footer className="site-footer"><a className="footer-mark" href="#home">AV<span>✳</span></a><span>Built with curiosity by Akshat Verma</span><button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>Back to top ↑</button><span>© 2026</span></footer>
        </section>
      </main>
    </div>
  );
}

export default App;

