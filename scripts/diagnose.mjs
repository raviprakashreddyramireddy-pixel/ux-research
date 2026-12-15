#!/usr/bin/env node
/**
 * diagnose.mjs — Converts .uxprobe/probe.json into prioritized pure-user friction findings & usability score.
 * Usage: node diagnose.mjs [--dir .uxprobe]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const iDir = args.indexOf('--dir');
const dir = resolve(iDir >= 0 && args[iDir + 1] ? args[iDir + 1] : '.uxprobe');
const probePath = join(dir, 'probe.json');

if (!existsSync(probePath)) {
  console.error(`Missing ${probePath}. Run probe.mjs first.`);
  process.exit(2);
}

const probe = JSON.parse(readFileSync(probePath, 'utf8'));
const findings = [];

const addFinding = (item) => {
  findings.push({ id: `ux-${findings.length + 1}`, ...item });
};

for (const page of probe.pages) {
  for (const [vpName, vp] of Object.entries(page.viewports)) {
    // P0: HTTP error or navigation failure
    if (vp.status >= 400 || vp.pageErrors.length > 0) {
      addFinding({
        severity: 'P0',
        dimension: 'Feedback, Errors & Dead Ends',
        page: page.path,
        viewport: vpName,
        title: `Page returned HTTP ${vp.status || 'error'} or threw runtime JS errors`,
        userExperience: `When visiting ${page.path} on ${vpName}, the user hits a broken page or silent script crash (${vp.pageErrors[0] || `HTTP ${vp.status}`}).`,
        whyItHurts: 'Users cannot complete their task and immediately lose trust.',
        exactChange: 'Fix the failing route or runtime exception and add a user-friendly recovery state with a clear next action.',
      });
    }

    // P0: Horizontal overflow on mobile or desktop
    if (vp.horizontalOverflow) {
      addFinding({
        severity: vpName === 'mobile' ? 'P0' : 'P1',
        dimension: 'Mobile & Touch Ergonomics',
        page: page.path,
        viewport: vpName,
        title: `Horizontal scrolling detected on ${vpName}`,
        userExperience: `On ${vpName}, content overflows past the screen width, forcing the user to pan sideways.`,
        whyItHurts: 'Sideways scrolling breaks reading flow and hides buttons off-screen.',
        exactChange: 'Set `overflow-x: clip` on `html, body`, replace fixed pixel widths with `max-width: 100%`, and use `minmax(0, 1fr)` on grid tracks.',
      });
    }

    // P0: Broken images
    if (vp.brokenImages.length > 0) {
      addFinding({
        severity: 'P0',
        dimension: 'Feedback, Errors & Dead Ends',
        page: page.path,
        viewport: vpName,
        title: `${vp.brokenImages.length} broken image(s) fail to load`,
        userExperience: `User sees broken image icons on ${page.path} (${vp.brokenImages[0]}).`,
        whyItHurts: 'Broken visuals make the site feel abandoned or untrustworthy.',
        exactChange: 'Fix the image URLs/paths, serve valid assets, and add graceful fallback styling.',
      });
    }

    // P1: No H1 or no above-the-fold CTA on desktop
    if (vpName === 'desktop' && !vp.h1Text) {
      addFinding({
        severity: 'P1',
        dimension: 'First-5-Seconds Clarity',
        page: page.path,
        viewport: vpName,
        pin: { xPct: 50, yPct: 22 },
        title: 'Missing main H1 heading',
        userExperience: 'First-time visitor lands on the page without a clear primary headline.',
        whyItHurts: 'Without a dominant H1, users struggle to understand what the page offers in the first 5 seconds.',
        exactChange: 'Add one clear `<h1>` above the fold stating what this page does for the user.',
      });
    }

    if (vp.aboveFoldCtaCount === 0) {
      addFinding({
        severity: 'P1',
        dimension: 'First-5-Seconds Clarity',
        page: page.path,
        viewport: vpName,
        pin: { xPct: 50, yPct: 45 },
        title: `No interactive action visible above the fold on ${vpName}`,
        userExperience: `On ${vpName}, the user sees zero buttons or links in the initial viewport and has to scroll just to figure out what to do next.`,
        whyItHurts: 'Users hesitate when there is no obvious next step.',
        exactChange: 'Place one clear primary CTA button above the fold alongside the headline.',
      });
    }

    // P1: Navigation choice overload
    if (vpName === 'desktop' && vp.navLinks > 7) {
      addFinding({
        severity: 'P1',
        dimension: 'Navigation & Information Scent',
        page: page.path,
        viewport: vpName,
        pin: vp.navPin || { xPct: 55, yPct: 6 },
        title: `Top navigation has ${vp.navLinks} links (choice overload)`,
        userExperience: `User scans ${vp.navLinks} competing links in the header and has to pause to decide where to click.`,
        whyItHurts: "Hick's Law: too many top-level choices slow down decision-making and dilute the primary path.",
        exactChange: 'Reduce top-level nav links to 4–6 clear destinations and move secondary links to the footer or a grouped menu.',
      });
    }

    // P1: Unlabelled form inputs
    if (vp.unlabelledInputs > 0) {
      addFinding({
        severity: 'P1',
        dimension: 'Task & Form Friction',
        page: page.path,
        viewport: vpName,
        pin: vp.unlabelledPin || { xPct: 50, yPct: 55 },
        title: `${vp.unlabelledInputs} form input(s) missing visible or accessible labels`,
        userExperience: 'When the user clicks into a form field, placeholder text disappears or screen readers announce an unlabelled input.',
        whyItHurts: 'Users forget what the field asks for mid-typing and make more validation errors.',
        exactChange: 'Add explicit `<label for="...">` elements above each input (never rely on placeholder text alone).',
      });
    }

    // P1: Small mobile tap targets
    if (vpName === 'mobile' && vp.smallTapTargets.length > 0) {
      const first = vp.smallTapTargets[0];
      const sample = vp.smallTapTargets.slice(0, 3).map((t) => `"${t.text}" (${t.w}×${t.h}px)`).join(', ');
      addFinding({
        severity: 'P1',
        dimension: 'Mobile & Touch Ergonomics',
        page: page.path,
        viewport: 'mobile',
        pin: first.xPct ? { xPct: first.xPct, yPct: first.yPct } : { xPct: 85, yPct: 8 },
        title: `${vp.smallTapTargets.length} mobile tap target(s) smaller than 44×44px`,
        userExperience: `Thumb taps on mobile miss or hit neighboring links on small controls like ${sample}.`,
        whyItHurts: "Fitts's Law: targets under 44×44px cause frequent mis-taps on touchscreens.",
        exactChange: 'Increase clickable padding/min-height to at least `44px × 44px` with `>= 8px` gap between adjacent targets.',
      });
    }

    // P1: Low contrast text
    if (vp.lowContrastSamples.length > 0) {
      const sample = vp.lowContrastSamples[0];
      addFinding({
        severity: 'P1',
        dimension: 'Accessibility & Readability',
        page: page.path,
        viewport: vpName,
        pin: sample.xPct ? { xPct: sample.xPct, yPct: sample.yPct } : undefined,
        title: `Low text contrast detected (down to ${sample.ratio}:1)`,
        userExperience: `Text like "${sample.text}" blends into its background (${sample.ratio}:1 vs WCAG 4.5:1 minimum).`,
        whyItHurts: 'Users on bright screens or with low vision strain to read key labels.',
        exactChange: 'Darken text (or lighten it on dark surfaces) so all body/UI text meets at least `4.5:1` contrast.',
      });
    }

    // P2: Slow load time
    if (vp.loadTimeMs > 3500) {
      addFinding({
        severity: 'P2',
        dimension: 'Trust & Cognitive Load',
        page: page.path,
        viewport: vpName,
        title: `Slow page load (${(vp.loadTimeMs / 1000).toFixed(1)}s on ${vpName})`,
        userExperience: `User waits ${(vp.loadTimeMs / 1000).toFixed(1)}s before the page settles.`,
        whyItHurts: 'Every extra second of wait time increases bounce rate before the user even sees the product.',
        exactChange: 'Compress hero images, defer non-critical scripts, and preload primary fonts.',
      });
    }

    // P2: Missing image alt or heading skips or tiny text
    if (vp.missingAlt > 0) {
      addFinding({
        severity: 'P2',
        dimension: 'Accessibility & Readability',
        page: page.path,
        viewport: vpName,
        title: `${vp.missingAlt} image(s) missing alt attributes`,
        userExperience: 'Screen-reader users hear raw filenames or nothing at all for images.',
        whyItHurts: 'Breaks accessibility compliance and leaves context missing when images fail to load.',
        exactChange: 'Add descriptive `alt="..."` text on meaningful images and `alt=""` on decorative ones.',
      });
    }

    if (vp.headingSkips > 0) {
      addFinding({
        severity: 'P2',
        dimension: 'Accessibility & Readability',
        page: page.path,
        viewport: vpName,
        title: `${vp.headingSkips} heading level skip(s) (e.g., H1 → H3)`,
        userExperience: 'Document outline jumps levels, making scanning by hierarchy harder.',
        whyItHurts: 'Weakens visual hierarchy and breaks screen-reader landmark navigation.',
        exactChange: 'Use sequential heading levels (`h1` → `h2` → `h3`) for structure, and CSS classes for visual sizing.',
      });
    }

    if (vp.smallTextCount > 0) {
      addFinding({
        severity: 'P2',
        dimension: 'Accessibility & Readability',
        page: page.path,
        viewport: vpName,
        title: `${vp.smallTextCount} text element(s) smaller than 12px`,
        userExperience: 'Fine print and micro-labels require squinting, especially on mobile.',
        whyItHurts: 'Reduces legibility and slows down scanning.',
        exactChange: 'Raise micro-labels to at least `12px–13px` and body copy to `>= 16px`.',
      });
    }
  }
}

// Compute Usability Score (start at 100, deduct P0=-15, P1=-7, P2=-2, floor 0)
const counts = { P0: 0, P1: 0, P2: 0 };
for (const f of findings) counts[f.severity] = (counts[f.severity] || 0) + 1;
const score = Math.max(0, 100 - counts.P0 * 15 - counts.P1 * 7 - counts.P2 * 2);

const diagnosis = {
  targetUrl: probe.targetUrl,
  diagnosedAt: new Date().toISOString(),
  usabilityScore: score,
  counts,
  findings,
};

writeFileSync(join(dir, 'diagnosis.json'), JSON.stringify(diagnosis, null, 2));
console.log(`Usability Score: ${score}/100 | P0: ${counts.P0}, P1: ${counts.P1}, P2: ${counts.P2}`);
