# AKSHAT VERMA — portfolio

A portfolio for AKSHAT VERMA, a second-year B.Tech Computer Science student in semester three. HTML started his curiosity in software; he is learning front-end development, exploring UI/UX and visual design, and building projects with AI as a creative partner while working toward full-stack development.

## Explore

- **Live site:** [i-akshat.github.io/akshat-portfolio](https://i-akshat.github.io/akshat-portfolio/)
- **GitHub profile:** [github.com/i-akshat](https://github.com/i-akshat)
- **LinkedIn:** [linkedin.com/in/akshat-verma-2447-dev](https://www.linkedin.com/in/akshat-verma-2447-dev/)
- **Source repository:** [github.com/i-akshat/akshat-portfolio](https://github.com/i-akshat/akshat-portfolio)
- **Container package:** [ghcr.io/i-akshat/akshat-portfolio](https://github.com/i-akshat/akshat-portfolio/pkgs/container/akshat-portfolio)

## Run locally

```sh
npm ci
npm run dev
```

Create and preview a production build with `npm run build` and `npm run preview`.

## Run the container package

```sh
docker pull ghcr.io/i-akshat/akshat-portfolio:v3.4.0
docker run --rm -p 8080:80 ghcr.io/i-akshat/akshat-portfolio:v3.4.0
```

Then open `http://localhost:8080`.

## The experience

- A ten-form Three.js particle field morphs through an eye, galaxy, trefoil, globe, crystal, wave, portal, and constellation while the camera travels through seven colorful lighting chapters, staged in indigo, coral, lavender, and mint.
- Five timed 3D set pieces—orbital archive, instrument system, portal, constellation, and horizon—join the metallic eye, a prismatic wake with three traveling color lights, shader atmosphere, moving key lights, sparkles, bloom, and vignette.
- GSAP ScrollTrigger and Lenis choreograph the hero arrival, scene, chapter indicator, text reveals, staged product previews, and pinned horizontal project showcase.
- Three featured builds get miniature product-interface scenes; all ten projects have direct live-build and source-code actions.
- The page moves from an editorial introduction through the about section, three featured projects, a seven-project archive, learning path, and closing contact section.
- Responsive layout, reduced-motion handling, keyboard focus, skip navigation, and clear top navigation are included.

## Projects

All ten projects open their live builds directly, with source code available on every card.

| Project | Live project | Source |
| --- | --- | --- |
| Redquill | [Open](https://redquilll.netlify.app/) | [GitHub](https://github.com/i-akshat/Redquill) |
| Xenolex | [Open](https://i-akshat.github.io/Xenolex/) | [GitHub](https://github.com/i-akshat/Xenolex) |
| Sovereignty | [Open](https://i-akshat.github.io/Sovereignty/) | [GitHub](https://github.com/i-akshat/Sovereignty) |
| Farmit | [Open](https://sih-farmit.netlify.app/) | [GitHub](https://github.com/i-akshat/sih-farmit) |
| Placement Compass | [Open](https://placement-compass.netlify.app/) | [GitHub](https://github.com/i-akshat/placement-compass) |
| Exit Interview | [Open](https://ei-by-akshat.netlify.app/) | [GitHub](https://github.com/i-akshat/ei-by-akshat) |
| Taproot | [Open](https://taproot1.netlify.app/) | [GitHub](https://github.com/i-akshat/taproot1) |
| Mosaic | [Open](https://mosaic-akver.netlify.app/) | [GitHub](https://github.com/i-akshat/mosaic-akver) |
| RGPV Tracker | [Open](https://akshat-rgpv-tracker.netlify.app/) | [GitHub](https://github.com/i-akshat/akshat-rgpv-tracker) |
| My Roadmap | [Open](https://roadmap-for-akshat.netlify.app/) | [GitHub](https://github.com/i-akshat/roadmap-for-akshat) |

## About Akshat

Akshat is a second-year B.Tech Computer Science student in his third semester. He has completed HTML and CSS, is learning JavaScript, and has started DSA. He uses AI as a creative partner to turn ideas into projects while exploring interface design and continuing to build his front-end foundation. Full-stack development is his next learning goal.

## Updating portfolio content

- Featured work lives in the `projects` array in `src/data.js`; the remaining collection lives in `moreProjects`. Keep each live URL, repository URL, summary, category, and fallback date current. GitHub push dates may override the fallback date at runtime.
- Skills and contact details are maintained in the `profile` object in the same file.
- There is no public resume yet. When one is ready, add the approved PDF under `public/`, add its URL to `profile`, and link it from the contact section. Do not publish a private resume.
