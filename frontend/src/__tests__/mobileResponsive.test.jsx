import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import App from '../App.jsx';

describe('Mobile Hero & Resume Preview Responsive Layout', () => {
  const originalFetch = globalThis.fetch;
  const cssPath = path.resolve(process.cwd(), 'src/styles.css');
  const cssText = fs.readFileSync(cssPath, 'utf8');

  beforeEach(() => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), { status: 401 })
    );
  });

  afterEach(() => {
    cleanup();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('renders homepage hero sections in the exact non-overlapping mobile stack order (nav -> copy/CTA/proof -> resume preview)', () => {
    render(<App />);

    const nav = document.querySelector('header.public-nav');
    const hero = document.querySelector('section.hero');
    const copy = hero.querySelector('.hero-copy');
    const eyebrow = copy.querySelector('.hero-eyebrow');
    const heading = copy.querySelector('h1');
    const desc = copy.querySelector('p');
    const actions = copy.querySelector('.hero-actions');
    const proof = copy.querySelector('.hero-proof');
    const art = hero.querySelector('.hero-art');
    const paper = art.querySelector('.resume-paper');

    expect(nav).toBeTruthy();
    expect(eyebrow).toBeTruthy();
    expect(heading).toBeTruthy();
    expect(desc).toBeTruthy();
    expect(actions).toBeTruthy();
    expect(proof).toBeTruthy();
    expect(art).toBeTruthy();
    expect(paper).toBeTruthy();

    // Exact DOM vertical sequence 1..7 inside .landing -> .hero
    expect(nav.compareDocumentPosition(hero) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(copy.compareDocumentPosition(art) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(eyebrow.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(heading.compareDocumentPosition(desc) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(desc.compareDocumentPosition(actions) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(actions.compareDocumentPosition(proof) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(proof.compareDocumentPosition(art) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // Primary CTA buttons remain accessible inside .hero-copy
    expect(screen.getByRole('button', { name: /Create your resume/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Explore templates/i })).toBeTruthy();
  });

  it('defines non-overlapping mobile (<=767px, <=390px) and tablet (768px-960px) hero/preview styles while preserving desktop rules', () => {
    // Desktop base rules remain intact
    expect(cssText).toContain(
      '.hero{max-width:1120px;padding:69px 24px 51px;margin:auto;display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:35px;min-height:512px}'
    );
    expect(cssText).toContain(
      '.hero-art>.resume-paper{position:relative;z-index:2;width:300px;min-height:360px;transform:rotate(3deg);box-shadow:0 20px 55px #00000070}'
    );

    // Mobile breakpoint starts at 767px and flows hero_art + A4 preview without overflow or overlap
    const mobileIdx = cssText.indexOf('@media(max-width:767px){');
    expect(mobileIdx).toBeGreaterThan(-1);
    const mobileBlock = cssText.slice(mobileIdx, cssText.indexOf('@media(max-width:390px){'));

    expect(mobileBlock).toContain('.hero{grid-template-columns:1fr;padding:28px 18px 28px;gap:24px;min-height:0}');
    expect(mobileBlock).toContain('.hero-copy{position:relative;z-index:2;padding-bottom:0;min-width:0}');
    expect(mobileBlock).toContain('.hero-art{position:relative;z-index:1;height:auto;min-height:0;');
    expect(mobileBlock).toContain('overflow:hidden}');
    expect(mobileBlock).toContain('.floating-label{position:static;');
    expect(mobileBlock).toContain('width:min(100%,264px);max-width:100%;min-height:0;aspect-ratio:210/297;transform:none;');
    // Unscoped .resume-paper{width:210mm} must not override mobile hero preview
    expect(mobileBlock).toContain('.paper-stage .resume-paper{width:210mm;min-height:297mm}');
    expect(mobileBlock).not.toContain('}.resume-paper{width:210mm');

    // Tablet 768px-960px protection keeps A4 preview contained cleanly inside column
    expect(cssText).toContain('@media(min-width:768px) and (max-width:960px){');
    // Narrow 320px-390px support scales paper width safely inside narrow viewports
    const narrowBlock = cssText.slice(cssText.indexOf('@media(max-width:390px){'));
    expect(narrowBlock).toContain('.hero-art>.resume-paper{width:min(100%,242px);padding:14px 12px}');
  });
});
