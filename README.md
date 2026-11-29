# Maharshi Soni — AI/ML & Automation Engineering Portfolio

[Live portfolio](https://sonimaharshi1999.github.io/ai-portfolio/) · [Engineering theme](https://sonimaharshi1999.github.io/ai-portfolio/engineering.html) · [Spiderman theme](https://sonimaharshi1999.github.io/ai-portfolio/spiderman.html) · [Printable resume](https://sonimaharshi1999.github.io/ai-portfolio/resume.html)

## Profile snapshot (November 21, 2026)

- 66 independent portfolio projects
- 278 indexed project technologies
- 42 certifications and course credentials
- 6 publication records

Project descriptions and credentials are self-reported profile records; independent projects are not employer deployment claims. The public profile is a curated projection of the November 21 source rather than a private workspace export.

## Update the portfolio and resume

Edit `data/resume.json`, then run `node scripts/render-profile.mjs` and `node scripts/render-profile.mjs --check`. The shared renderer uses templates in `templates/` and generates four static GitHub Pages files in `docs/`. The workflow synchronizes pages after JSON/template changes or manual dispatch. The old repository scanner remains available for separate inventory collection and no longer overwrites the published pages. Review inventory before adding entries to the profile.

GitHub Pages serves `main:/docs`.

## Cinematic preview

[Engineering Universe](https://sonimaharshi1999.github.io/ai-portfolio/cinematic/) is a React-based, static-hosted cinematic preview with project search, category filters, case files and accessible professional-mode links. The cinematic site is a bundled React 19 + TypeScript + Vite application with no runtime CDN dependency. The existing professional and comic themes remain unchanged. The public catalog is regenerated from `data/resume.json` using the existing render script. Build locally with `cd cinematic-src`, `npm ci`, and `npm run build`; copy dist/index.html and dist/assets into docs/cinematic, preserving profile.json. Phase 3 adds a lazy-loaded React Three Fiber orbital scene, shader-based accretion disk, pointer response, off-screen suspension and CSS fallback for mobile, reduced-motion and low-memory devices. The 3D chunk is loaded only on eligible devices.

Phase 4 adds desktop-only lazy-loaded GSAP ScrollTrigger, scroll-driven 3D camera travel, hero parallax and chapter reveals; reduced-motion and smaller screens retain the static layout.

Phase 5 adds an opt-in featured InterviewGuruji motion-graphics trailer, with reusable Remotion source in trailer-src. To render other projects install its pinned dependencies and run npm run render -- "Exact project title". Add the validated video to the preview registry before publishing.

Phase 6 adds a client-side profile command center: weighted keyword retrieval, structured profile answers, project case files and resume navigation. It is not an LLM and uses no external inference service. Test with node cinematic-src/command-engine.test.mjs.

Phase 7 browser regression: run `node cinematic-src/browser-qa.mjs` on Windows with Node 24 and Chrome installed. The test serves the checked-in docs locally, launches an isolated Chrome profile with software WebGL, verifies desktop and reduced-motion mobile behavior, video playback and navigation. Recorded results: 11/11 passing in browser-qa-results.json. Screenshots are local artifacts. This is not a real-device GPU benchmark or a comprehensive WCAG audit. Heavy animation chunks are loaded conditionally; the 3D chunk still exceeds Vite's advisory size threshold.

Accessibility hardening: pinned axe-core dev dependency, named preset group, stronger text backgrounds and forced-colors support. Desktop and mobile WCAG 2.1 A/AA automated scans report zero confirmed violations and no unresolved ARIA findings. Contrast requires manual review (147 desktop, 146 mobile elements, mostly decorative/pseudo-element backgrounds); no conformance claim is made.

Direct Three.js optimization: replaced React Three Fiber with direct Three.js rendering; preserves geometry, shaders, conditional loading and viewport fallback, with resource disposal and visibility pause. 3D chunk: 864.28 to 478.47 kB minified, 233.65 to 121.34 kB gzip. Removed 15 unused packages. Browser checks: 11/11; command engine: 12/12. Physical GPU and manual visual equivalence not verified.

Physical GPU benchmark: direct Three.js release 257db16, Intel HD Graphics 520 via ANGLE Direct3D11, 827 x 731 drawing buffer. 59.94 FPS, median 16.7 ms, p95 16.8 ms, zero frames above 33.34 ms out of 300, no runtime errors. Single five-second requestAnimationFrame sample per mode; not GPU presentation timing or utilization. CDP JS heap 5.70 MB active, 6.04 MB lite; total browser RAM not measured. No adaptive resolution change justified by this sample. Reproduce with cinematic-src/hardware-benchmark.mjs; results in cinematic-src/hardware-benchmark-results.json.
