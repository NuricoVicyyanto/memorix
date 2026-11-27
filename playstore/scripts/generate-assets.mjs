#!/usr/bin/env node
/**
 * Generates the Play Store graphic set in `playstore/graphics`.
 *
 * The screenshots are high-fidelity previews built from the same design tokens
 * as the app (there is no emulator in this environment). Replace them with real
 * device screenshots before publishing if you prefer.
 *
 * Usage:
 *   npm run store:assets
 * Requires the dev dependency `@resvg/resvg-js`.
 */
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(__dirname, '..', 'graphics');
const ICON_SOURCE = path.join(ROOT, 'assets', 'icon.png');

const C = {
  bg: '#FBFAF7',
  surface: '#FFFFFF',
  muted: '#F4F1EB',
  border: '#E7E2D9',
  text: '#12161C',
  secondary: '#59616D',
  faint: '#8A919C',
  navy: '#1F3A5F',
  soft: '#E8EFF7',
  accent: '#4C7FB8',
  accentSoft: '#EAF1F9',
  success: '#3E7C5A',
  successSoft: '#E4F0E9',
  warning: '#A9781C',
  warningSoft: '#FBF1DC',
  danger: '#A8453C',
  dangerSoft: '#F8E8E6',
  chartTrack: '#EDE9E1',
  white: '#FFFFFF',
};

const F = 'Segoe UI';

const esc = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const text = (x, y, value, opts = {}) => {
  const { size = 13, weight = 400, fill = C.text, anchor = 'start', opacity = 1, letter = 0 } = opts;
  return `<text x="${x}" y="${y}" font-family="${F}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" opacity="${opacity}" letter-spacing="${letter}">${esc(value)}</text>`;
};

const rect = (x, y, w, h, fill, r = 0, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;

const strokeRect = (x, y, w, h, r, stroke, width = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${stroke}" stroke-width="${width}"/>`;

const circle = (cx, cy, r, fill, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;

const line = (x1, y1, x2, y2, stroke, width = 1, extra = '') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;

const card = (x, y, w, h, r = 16, fill = C.surface) =>
  `${rect(x, y, w, h, fill, r)}${strokeRect(x, y, w, h, r, C.border, 1)}`;

const icon = (name, x, y, size, color = C.navy, width = 1.7) => {
  const paths = {
    home: '<path d="M3 10.2 10 4l7 6.2V17H3z"/><path d="M8 17v-5h4v5"/>',
    library: '<rect x="4" y="4" width="12" height="16" rx="2"/><path d="M8 4v16"/>',
    layers: '<path d="M10 3l7 4-7 4-7-4z"/><path d="M3 11l7 4 7-4"/><path d="M3 15l7 4 7-4"/>',
    chart: '<path d="M4 17V11M10 17V5M16 17v-8"/>',
    search: '<circle cx="9" cy="9" r="5"/><path d="M13 13l4 4"/>',
    plus: '<path d="M10 4v12M4 10h12"/>',
    play: '<path d="M7 4l9 6-9 6z" fill="' + color + '" stroke="none"/>',
    arrow: '<path d="M12 4l-7 6 7 6"/>',
    back: '<path d="M12 4l-7 7 7 7"/>',
    alarm: '<circle cx="10" cy="11" r="6"/><path d="M10 8v3l2 2M5 4 3 6M15 4l2 2"/>',
    check: '<path d="M4 11l4 4 8-9"/>',
    flame: '<path d="M10 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-2 1-3 2-5 1 1 2 2 3 2 0-2 0-4 0-6z"/>',
    cards: '<rect x="7" y="3" width="10" height="14" rx="2"/><path d="M4 6v11a1 1 0 0 0 1 1h9"/>',
    alarmSmall: '<circle cx="10" cy="11" r="6"/><path d="M10 8v3l2 2"/>',
    bell: '<path d="M6 15h8l-1-2V9a3 3 0 0 0-6 0v4z"/><path d="M8 17a2 2 0 0 0 4 0"/>',
    download: '<path d="M10 4v9M6 10l4 4 4-4M4 17h12"/>',
    upload: '<path d="M10 14V5M6 8l4-4 4 4M4 17h12"/>',
    lock: '<rect x="4" y="9" width="12" height="8" rx="2"/><path d="M7 9V7a3 3 0 0 1 6 0v2"/>',
    spark: '<path d="M10 3l1.7 5.3L17 10l-5.3 1.7L10 17l-1.7-5.3L3 10l5.3-1.7z"/>',
    chevron: '<path d="M8 4l7 6-7 6"/>',
    minus: '<path d="M4 10h12"/>',
  };
  const body = paths[name] ?? '';
  return `<g transform="translate(${x} ${y}) scale(${size / 20})" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
};

const settingsIcon = (x, y, color = C.text, scale = 1) =>
  `<g transform="translate(${x} ${y}) scale(${scale})" stroke="${color}" stroke-width="1.6" stroke-linecap="round">${line(0, 4, 16, 4, color, 1.6)}${line(0, 10, 16, 10, color, 1.6)}${line(0, 16, 16, 16, color, 1.6)}${circle(5, 4, 2.2, C.surface)}${circle(11, 10, 2.2, C.surface)}${circle(6, 16, 2.2, C.surface)}</g>`;

const logo = (x, y, size) => {
  const u = size / 64;
  return `<g transform="translate(${x} ${y})">
    ${rect(0, 0, size, size, 'url(#navyGrad)', size * 0.27)}
    ${circle(53 * u, 9 * u, 15 * u, '#FFFFFF', 'opacity="0.06"')}
    ${circle(7 * u, 56 * u, 11 * u, '#6FA0D8', 'opacity="0.18"')}
    ${rect(24 * u, 13 * u, 29 * u, 22 * u, '#33597F', 6 * u)}
    ${rect(20 * u, 19 * u, 30 * u, 22 * u, '#6FA0D8', 6 * u)}
    ${rect(13 * u, 25 * u, 33 * u, 24 * u, '#FBFAF7', 7 * u)}
    <path d="M${22 * u} ${43 * u}V${32.5 * u}L${29.5 * u} ${39 * u}L${37 * u} ${32.5 * u}V${43 * u}" stroke="#1F3A5F" stroke-width="${3.1 * u}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  </g>`;
};

const statusBar = () => `
  ${text(24, 19, '9:41', { size: 11, weight: 600 })}
  <g fill="${C.text}">
    <rect x="466" y="13" width="3" height="5" rx="1"/>
    <rect x="471" y="11" width="3" height="7" rx="1"/>
    <rect x="476" y="9" width="3" height="9" rx="1"/>
    <rect x="481" y="7" width="3" height="11" rx="1"/>
    <path d="M490 10a12 12 0 0 1 16 0l-2.4 2.3a8.6 8.6 0 0 0-11.2 0z"/>
    ${circle(498, 15.4, 1.7, C.text)}
  </g>
  <rect x="512" y="8" width="22" height="11" rx="3" fill="none" stroke="${C.text}" stroke-width="1.2" opacity="0.6"/>
  <rect x="514" y="10" width="16" height="7" rx="1.6" fill="${C.text}"/>
  <rect x="535" y="11" width="2" height="5" rx="1" fill="${C.text}" opacity="0.5"/>
`;

const tabBar = (active) => {
  const tabs = [
    { key: 'home', label: 'Home', icon: 'home' },
    { key: 'library', label: 'Library', icon: 'library' },
    { key: 'review', label: 'Review', icon: 'layers' },
    { key: 'insights', label: 'Insights', icon: 'chart' },
  ];
  const centers = [67.5, 202.5, 337.5, 472.5];
  const items = tabs
    .map((tab, index) => {
      const on = tab.key === active;
      const color = on ? C.navy : C.faint;
      const x = centers[index];
      return `${icon(tab.icon, x - 10, 902, 20, color, 1.7)}
        ${text(x, 938, tab.label, { size: 10.5, weight: on ? 600 : 500, fill: color, anchor: 'middle' })}`;
    })
    .join('');
  return `${rect(0, 884, 540, 76, C.surface)}${line(0, 884, 540, 884, C.border, 1, 'opacity="0.8"')}${items}`;
};

const gestureBar = () => `${rect(220, 944, 100, 4, '#C9C2B6', 2, 'opacity="0.7"')}`;

/* ------------------------------------------------------------------ */
/* Tablet helpers (logical canvas 800x1280, 5:8)                       */
/* ------------------------------------------------------------------ */

const tabletStatusBar = () => `
  ${text(40, 25, '9:41', { size: 14, weight: 600 })}
  <g fill="${C.text}">
    <rect x="660" y="17" width="4" height="6" rx="1"/>
    <rect x="667" y="14" width="4" height="9" rx="1"/>
    <rect x="674" y="11" width="4" height="12" rx="1"/>
    <rect x="681" y="8" width="4" height="15" rx="1"/>
    <path d="M693 12a14 14 0 0 1 19 0l-2.8 2.8a10 10 0 0 0-13.4 0z"/>
    ${circle(702.5, 19, 2, C.text)}
  </g>
  <rect x="726" y="10" width="30" height="14" rx="4" fill="none" stroke="${C.text}" stroke-width="1.4" opacity="0.6"/>
  <rect x="729" y="13" width="22" height="8" rx="2" fill="${C.text}"/>
  <rect x="758" y="14" width="3" height="6" rx="1.5" fill="${C.text}" opacity="0.5"/>
`;

const tabletTabBar = (active) => {
  const tabs = [
    { key: 'home', label: 'Home', icon: 'home' },
    { key: 'library', label: 'Library', icon: 'library' },
    { key: 'review', label: 'Review', icon: 'layers' },
    { key: 'insights', label: 'Insights', icon: 'chart' },
  ];
  const centers = [100, 300, 500, 700];
  const items = tabs
    .map((tab, index) => {
      const on = tab.key === active;
      const color = on ? C.navy : C.faint;
      const x = centers[index];
      return `${icon(tab.icon, x - 12, 1204, 24, color, 1.8)}
        ${text(x, 1258, tab.label, { size: 12, weight: on ? 600 : 500, fill: color, anchor: 'middle' })}`;
    })
    .join('');
  return `${rect(0, 1188, 800, 92, C.surface)}${line(0, 1188, 800, 1188, C.border, 1, 'opacity="0.8"')}${items}`;
};

const tabletGestureBar = () => `${rect(340, 1264, 120, 5, '#C9C2B6', 2.5, 'opacity="0.7"')}`;

const miniDeckTile = (x, y, { name, cards, due, color, progress }) => `
  ${card(x, y, 226, 176, 20)}
  ${rect(x + 18, y + 18, 42, 42, color, 13)}
  ${icon('layers', x + 27, y + 27, 24, C.white, 1.8)}
  ${icon('chevron', x + 192, y + 32, 18, C.faint, 1.6)}
  ${text(x + 18, y + 88, name, { size: 15, weight: 600 })}
  ${text(x + 18, y + 110, `${cards} cards`, { size: 10.5, fill: C.faint })}
  ${circle(x + 88, y + 106, 1.8, C.border)}
  ${text(x + 96, y + 110, due > 0 ? `${due} due` : 'Done', { size: 10.5, weight: 500, fill: due > 0 ? C.warning : C.success })}
  ${rect(x + 18, y + 146, 190, 6, C.chartTrack, 3)}
  ${rect(x + 18, y + 146, 190 * progress, 6, color, 3)}
`;

const tabletDeckTile = (x, y, { name, cards, due, color, progress }) => `
  ${card(x, y, 348, 170, 20)}
  ${rect(x + 20, y + 20, 48, 48, color, 14)}
  ${icon('layers', x + 31, y + 31, 26, C.white, 1.8)}
  ${icon('chevron', x + 314, y + 32, 18, C.faint, 1.6)}
  ${text(x + 82, y + 44, name, { size: 16, weight: 600 })}
  ${text(x + 82, y + 66, `${cards} cards`, { size: 11, fill: C.faint })}
  ${circle(x + 156, y + 62, 1.8, C.border)}
  ${text(x + 164, y + 66, due > 0 ? `${due} due` : 'Done', { size: 11, weight: 500, fill: due > 0 ? C.warning : C.success })}
  ${text(x + 328, y + 116, `${Math.round(progress * 100)}% studied`, { size: 10, fill: C.faint, anchor: 'end' })}
  ${rect(x + 20, y + 128, 308, 6, C.chartTrack, 3)}
  ${rect(x + 20, y + 128, 308 * progress, 6, color, 3)}
`;

const tabletReviewTile = (x, y, { name, cards, badge, tone, bg, dot, progress }) => `
  ${card(x, y, 348, 150, 20)}
  ${circle(x + 24, y + 34, 5, dot)}
  ${text(x + 42, y + 40, name, { size: 17, weight: 600 })}
  ${text(x + 42, y + 62, `${cards} cards`, { size: 11, fill: C.faint })}
  ${rect(x + 236, y + 22, 64, 28, bg, 14)}
  ${text(x + 268, y + 40, badge, { size: 10.5, weight: 600, fill: tone, anchor: 'middle' })}
  ${icon('chevron', x + 316, y + 26, 18, C.faint, 1.6)}
  ${rect(x + 22, y + 112, 304, 6, C.chartTrack, 3)}
  ${rect(x + 22, y + 112, 304 * progress, 6, dot, 3)}
`;

const tabletInsightDeck = (x, y, { name, pct, caption, color }) => `
  ${card(x, y, 348, 96, 18)}
  ${circle(x + 22, y + 32, 5, color)}
  ${text(x + 38, y + 37, name, { size: 14, weight: 600 })}
  ${text(x + 326, y + 37, caption, { size: 10.5, fill: C.faint, anchor: 'end' })}
  ${rect(x + 22, y + 58, 304, 6, C.chartTrack, 3)}
  ${rect(x + 22, y + 58, 304 * pct, 6, color, 3)}
`;

/* ------------------------------------------------------------------ */
/* Tablet screens (800x1280)                                           */
/* ------------------------------------------------------------------ */

const tabletHomeScreen = () => wrap(
  `
  ${rect(0, 0, 800, 1280, C.bg)}
  ${tabletStatusBar()}

  ${logo(40, 56, 56)}
  ${text(112, 88, 'Good evening', { size: 30, weight: 700, letter: -0.7 })}
  ${text(112, 110, '27 Nov 2026', { size: 12, fill: C.faint })}
  ${settingsIcon(738, 74, C.secondary, 1.3)}

  <g>
    <defs><clipPath id="tabletHero"><rect x="40" y="140" width="720" height="250" rx="28"/></clipPath></defs>
    <g clip-path="url(#tabletHero)">
      ${rect(40, 140, 720, 250, 'url(#heroGrad)', 28)}
      ${circle(728, 180, 120, '#FFFFFF', 'opacity="0.05"')}
      ${circle(110, 332, 50, '#6FA0D8', 'opacity="0.12"')}
      ${circle(650, 270, 120, 'none', 'stroke="#FFFFFF" stroke-opacity="0.08"')}
      ${text(68, 184, 'TODAY', { size: 11, weight: 600, fill: C.white, opacity: 0.6, letter: 2 })}
      ${text(68, 282, '12', { size: 72, weight: 700, fill: C.white, letter: -2.5 })}
      ${text(68, 314, 'cards due', { size: 16, fill: C.white, opacity: 0.72 })}
      ${circle(640, 240, 52, 'none', 'stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="9"')}
      <path d="M640 188 a52 52 0 0 1 41 33" fill="none" stroke="#9DBBE0" stroke-width="9" stroke-linecap="round"/>
      ${text(640, 244, '7/20', { size: 16, weight: 600, fill: C.white, anchor: 'middle' })}
      ${text(640, 264, 'GOAL', { size: 10, fill: C.white, opacity: 0.55, anchor: 'middle', letter: 1.2 })}
      ${rect(68, 330, 664, 56, C.white, 16)}
      ${icon('play', 338, 348, 20, C.navy)}
      ${text(368, 364, 'Start review', { size: 16, weight: 600, fill: C.navy })}
    </g>
  </g>

  <g>
    ${card(40, 414, 720, 90, 20)}
    ${text(160, 454, '8', { size: 26, weight: 700, anchor: 'middle' })}
    ${text(160, 476, 'Decks', { size: 12, fill: C.faint, anchor: 'middle' })}
    ${line(293, 434, 293, 484, C.border, 1)}
    ${text(400, 454, '95', { size: 26, weight: 700, anchor: 'middle' })}
    ${text(400, 476, 'Cards', { size: 12, fill: C.faint, anchor: 'middle' })}
    ${line(533, 434, 533, 484, C.border, 1)}
    ${text(640, 454, '6', { size: 26, weight: 700, fill: C.warning, anchor: 'middle' })}
    ${text(640, 476, 'Day streak', { size: 12, fill: C.faint, anchor: 'middle' })}
  </g>

  ${text(40, 552, 'Recent decks', { size: 22, weight: 600, letter: -0.3 })}
  ${text(760, 552, 'See all', { size: 13, weight: 500, fill: C.accent, anchor: 'end' })}
  ${miniDeckTile(40, 570, { name: 'Biology', cards: 24, due: 5, color: '#1F3A5F', progress: 0.62 })}
  ${miniDeckTile(287, 570, { name: 'Spanish', cards: 18, due: 2, color: '#4C7FB8', progress: 0.41 })}
  ${miniDeckTile(534, 570, { name: 'Chemistry', cards: 12, due: 3, color: '#3E7C5A', progress: 0.25 })}

  ${text(40, 796, 'This week', { size: 22, weight: 600, letter: -0.3 })}
  ${card(40, 814, 720, 220, 20)}
  ${[4, 8, 3, 11, 7, 5, 9]
    .map((value, index) => {
      const x = 72 + index * 100;
      const h = Math.max(6, value * 9.5);
      return `${rect(x, 982 - h, 56, h, index === 6 ? C.accent : '#B7CBE2', 5)}
        ${text(x + 28, 1006, ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'][index], { size: 10.5, fill: C.faint, anchor: 'middle' })}`;
    })
    .join('')}

  ${text(400, 1080, 'All data stays on your device.', { size: 11, fill: C.faint, anchor: 'middle' })}

  ${tabletTabBar('home')}
  `,
  { width: 800, height: 1280 },
);

const tabletLibraryScreen = () => {
  const decks = [
    { name: 'Biology', cards: 24, due: 5, color: '#1F3A5F', progress: 0.62 },
    { name: 'Spanish', cards: 18, due: 2, color: '#4C7FB8', progress: 0.41 },
    { name: 'History', cards: 14, due: 0, color: '#8A5A44', progress: 1 },
    { name: 'Chemistry', cards: 12, due: 3, color: '#3E7C5A', progress: 0.25 },
    { name: 'Physics', cards: 9, due: 1, color: '#A9781C', progress: 0.33 },
    { name: 'Design', cards: 6, due: 0, color: '#6B5B95', progress: 0.16 },
    { name: 'Geography', cards: 7, due: 0, color: '#2F6F6B', progress: 0.8 },
    { name: 'Art', cards: 5, due: 0, color: '#A8453C', progress: 0.2 },
  ];

  return wrap(
    `
    ${rect(0, 0, 800, 1280, C.bg)}
    ${tabletStatusBar()}

    ${text(40, 96, 'Library', { size: 30, weight: 700, letter: -0.6 })}
    ${text(40, 118, '8 decks · 95 cards', { size: 12, fill: C.faint })}
    ${rect(656, 70, 104, 44, C.navy, 22)}
    ${icon('plus', 674, 82, 20, C.white, 2)}
    ${text(702, 98, 'New', { size: 13, weight: 500, fill: C.white })}

    ${card(40, 138, 720, 56, 15)}
    ${icon('search', 60, 153, 22, C.faint, 1.6)}
    ${text(92, 171, 'Search decks', { size: 15, fill: C.faint })}

    ${decks
      .map((deck, index) => {
        const col = index % 2;
        const row = Math.floor(index / 2);
        return tabletDeckTile(40 + col * 372, 208 + row * 190, deck);
      })
      .join('')}

    ${text(400, 1010, 'All data stays on your device.', { size: 11, fill: C.faint, anchor: 'middle' })}
    ${tabletTabBar('library')}
    `,
    { width: 800, height: 1280 },
  );
};

const tabletReviewScreen = () => {
  const decks = [
    { name: 'Biology', cards: 24, badge: '5 due', tone: C.warning, bg: C.warningSoft, dot: '#1F3A5F', progress: 0.62 },
    { name: 'Chemistry', cards: 12, badge: '3 due', tone: C.warning, bg: C.warningSoft, dot: '#3E7C5A', progress: 0.25 },
    { name: 'Spanish', cards: 18, badge: '2 due', tone: C.warning, bg: C.warningSoft, dot: '#4C7FB8', progress: 0.41 },
    { name: 'Physics', cards: 9, badge: '1 due', tone: C.warning, bg: C.warningSoft, dot: '#A9781C', progress: 0.33 },
    { name: 'Geography', cards: 7, badge: '1 due', tone: C.warning, bg: C.warningSoft, dot: '#2F6F6B', progress: 0.8 },
    { name: 'History', cards: 14, badge: 'Done', tone: C.success, bg: C.successSoft, dot: '#8A5A44', progress: 1 },
    { name: 'Design', cards: 6, badge: 'Done', tone: C.success, bg: C.successSoft, dot: '#6B5B95', progress: 0.16 },
    { name: 'Art', cards: 5, badge: 'Done', tone: C.success, bg: C.successSoft, dot: '#A8453C', progress: 0.2 },
  ];

  return wrap(
    `
    ${rect(0, 0, 800, 1280, C.bg)}
    ${tabletStatusBar()}

    ${text(40, 96, 'Review', { size: 30, weight: 700, letter: -0.6 })}
    ${text(40, 118, '12 due · 95 cards', { size: 12, fill: C.faint })}

    <g>
      <defs><clipPath id="tabletReviewHero"><rect x="40" y="140" width="720" height="250" rx="28"/></clipPath></defs>
      <g clip-path="url(#tabletReviewHero)">
        ${rect(40, 140, 720, 250, 'url(#heroGrad)', 28)}
        ${circle(730, 170, 120, '#FFFFFF', 'opacity="0.05"')}
        ${circle(110, 330, 48, '#6FA0D8', 'opacity="0.12"')}
        ${rect(68, 168, 56, 56, '#FFFFFF', 16, 'opacity="0.14"')}
        ${icon('alarm', 80, 180, 32, '#FFFFFF', 1.7)}
        ${text(140, 196, '12 cards due', { size: 20, weight: 600, fill: C.white })}
        ${text(140, 218, '3 new · 5 decks', { size: 12, fill: C.white, opacity: 0.7 })}
        ${rect(68, 300, 664, 54, C.white, 16)}
        ${icon('play', 338, 317, 20, C.navy)}
        ${text(368, 333, 'Start review', { size: 15, weight: 600, fill: C.navy })}
      </g>
    </g>

    ${text(40, 442, 'Decks', { size: 22, weight: 600, letter: -0.3 })}
    ${text(760, 442, '5 due', { size: 13, weight: 500, fill: C.accent, anchor: 'end' })}

    ${decks
      .map((deck, index) => {
        const col = index % 2;
        const row = Math.floor(index / 2);
        return tabletReviewTile(40 + col * 372, 460 + row * 170, deck);
      })
      .join('')}

    ${tabletTabBar('review')}
    `,
    { width: 800, height: 1280 },
  );
};

const tabletInsightsScreen = () => {
  const tiles = [
    { x: 40, icon: 'cards', value: '95', label: 'Cards', tone: C.navy, bg: C.soft },
    { x: 224, icon: 'alarm', value: '12', label: 'Due', tone: C.warning, bg: C.warningSoft },
    { x: 408, icon: 'check', value: '116', label: 'Remembered', tone: C.success, bg: C.successSoft },
    { x: 592, icon: 'layers', value: '142', label: 'Reviews', tone: C.secondary, bg: C.muted },
  ];

  const decks = [
    { name: 'Biology', pct: 0.7, caption: '17/24', color: '#1F3A5F' },
    { name: 'Spanish', pct: 0.55, caption: '10/18', color: '#4C7FB8' },
    { name: 'Chemistry', pct: 0.4, caption: '5/12', color: '#3E7C5A' },
    { name: 'Physics', pct: 0.33, caption: '3/9', color: '#A9781C' },
    { name: 'Geography', pct: 0.8, caption: '6/7', color: '#2F6F6B' },
    { name: 'History', pct: 1, caption: '14/14', color: '#8A5A44' },
  ];

  return wrap(
    `
    ${rect(0, 0, 800, 1280, C.bg)}
    ${tabletStatusBar()}

    ${text(40, 96, 'Insights', { size: 30, weight: 700, letter: -0.6 })}

    ${tiles
      .map(
        (tile) => `${card(tile.x, 120, 168, 150, 20)}
          ${rect(tile.x + 18, 138, 36, 36, tile.bg, 10)}
          ${icon(tile.icon, tile.x + 27, 147, 18, tile.tone, 1.7)}
          ${text(tile.x + 18, 228, tile.value, { size: 26, weight: 700 })}
          ${text(tile.x + 18, 248, tile.label, { size: 11, fill: C.faint })}`,
      )
      .join('')}

    ${card(40, 288, 720, 130, 20)}
    ${text(64, 322, 'Accuracy', { size: 18, weight: 600 })}
    ${text(736, 326, '82%', { size: 26, weight: 700, fill: C.success, anchor: 'end' })}
    ${rect(64, 346, 672, 10, C.chartTrack, 5)}
    ${rect(64, 346, 551, 10, C.success, 5)}
    ${text(64, 386, '116 of 142 reviews · 6 day streak · best 9', { size: 11, fill: C.faint })}

    ${text(40, 452, 'Last 14 days', { size: 22, weight: 600, letter: -0.3 })}
    ${card(40, 470, 720, 210, 20)}
    ${[3, 5, 2, 8, 4, 7, 9, 6, 4, 8, 10, 7, 9, 11]
      .map((value, index) => {
        const x = 64 + index * 50;
        const h = Math.max(6, value * 10);
        return `${rect(x, 630 - h, 32, h, index === 13 ? C.accent : '#B7CBE2', 4)}`;
      })
      .join('')}
    ${text(64, 654, '29 Oct', { size: 9, fill: C.faint })}
    ${text(736, 654, 'Today', { size: 9, fill: C.faint, anchor: 'end' })}

    ${text(40, 714, 'By deck', { size: 22, weight: 600, letter: -0.3 })}
    ${decks
      .map((deck, index) => {
        const col = index % 2;
        const row = Math.floor(index / 2);
        return tabletInsightDeck(40 + col * 372, 732 + row * 110, deck);
      })
      .join('')}

    ${text(400, 1076, 'All data stays on your device.', { size: 11, fill: C.faint, anchor: 'middle' })}
    ${tabletTabBar('insights')}
    `,
    { width: 800, height: 1280 },
  );
};

const tabletSessionScreen = () => wrap(
  `
  ${rect(0, 0, 800, 1280, C.bg)}
  ${tabletStatusBar()}

  <g>
    ${icon('back', 42, 58, 26, C.text, 1.8)}
    ${text(400, 74, 'Biology', { size: 15, weight: 600, anchor: 'middle' })}
    ${text(400, 94, '3 / 10', { size: 12, fill: C.faint, anchor: 'middle' })}
    ${rect(40, 108, 720, 6, C.chartTrack, 3)}
    ${rect(40, 108, 216, 6, C.navy, 3)}
  </g>

  <g>
    ${rect(40, 132, 84, 30, C.soft, 15)}
    ${text(82, 152, 'Biology', { size: 11, weight: 600, fill: C.navy, anchor: 'middle' })}
    ${rect(136, 132, 64, 30, C.muted, 15)}
    ${text(168, 152, '#cells', { size: 11, weight: 500, fill: C.secondary, anchor: 'middle' })}
    ${rect(212, 132, 74, 30, C.warningSoft, 15)}
    ${text(249, 152, 'Review', { size: 11, weight: 600, fill: C.warning, anchor: 'middle' })}
  </g>

  ${card(80, 180, 640, 250, 24)}
  ${text(108, 220, 'QUESTION', { size: 11, weight: 600, fill: C.faint, letter: 1.6 })}
  ${text(108, 282, 'What is the powerhouse', { size: 30, weight: 600, letter: -0.8 })}
  ${text(108, 320, 'of the cell?', { size: 30, weight: 600, letter: -0.8 })}
  ${text(108, 360, 'Think of the answer, then reveal it.', { size: 13, fill: C.faint })}

  ${card(80, 450, 640, 290, 24)}
  ${text(108, 490, 'ANSWER', { size: 11, weight: 600, fill: C.faint, letter: 1.6 })}
  ${text(108, 546, 'The mitochondrion.', { size: 28, weight: 600, letter: -0.6 })}
  ${line(108, 576, 692, 576, C.border, 1)}
  ${text(108, 614, 'It produces ATP, the cell’s energy currency.', { size: 14, fill: C.secondary })}
  ${text(108, 642, 'Often called the “powerhouse” of the cell.', { size: 14, fill: C.faint })}

  ${text(400, 826, 'Rate your recall', { size: 12, fill: C.faint, anchor: 'middle' })}
  ${[
    { label: 'Again', interval: '1d', bg: C.dangerSoft, fg: C.danger, x: 80, y: 844 },
    { label: 'Hard', interval: '14d', bg: C.warningSoft, fg: C.warning, x: 410, y: 844 },
    { label: 'Good', interval: '15d', bg: C.successSoft, fg: C.success, x: 80, y: 938 },
    { label: 'Easy', interval: '16d', bg: C.soft, fg: C.navy, x: 410, y: 938 },
  ]
    .map(
      (grade) => `${rect(grade.x, grade.y, 310, 84, grade.bg, 18)}
        ${text(grade.x + 155, grade.y + 34, grade.label, { size: 16, weight: 600, fill: grade.fg, anchor: 'middle' })}
        ${text(grade.x + 155, grade.y + 58, grade.interval, { size: 12, fill: grade.fg, opacity: 0.8, anchor: 'middle' })}`,
    )
    .join('')}

  ${text(400, 1150, 'All data stays on your device.', { size: 11, fill: C.faint, anchor: 'middle' })}
  ${tabletGestureBar()}
  `,
  { width: 800, height: 1280 },
);


const heroGradient = `
  <linearGradient id="heroGrad" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#2C537C"/>
    <stop offset="0.55" stop-color="#1B3550"/>
    <stop offset="1" stop-color="#132538"/>
  </linearGradient>`;

const navyGradient = `
  <linearGradient id="navyGrad" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#2C537C"/>
    <stop offset="1" stop-color="#122238"/>
  </linearGradient>`;

const wrap = (content, { width = 540, height = 960 } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>${navyGradient}${heroGradient}</defs>
  ${content}
</svg>`;

/* ------------------------------------------------------------------ */
/* Shared screen pieces                                                */
/* ------------------------------------------------------------------ */

const deckCard = (x, y, { name, cards, due, color, progress }) => `
  ${card(x, y, 500, 72)}
  ${rect(x + 16, y + 17, 38, 38, color, 11)}
  ${icon('layers', x + 25, y + 26, 20, C.white, 1.8)}
  ${text(x + 66, y + 31, name, { size: 14, weight: 600 })}
  ${text(x + 66, y + 48, `${cards} cards`, { size: 10.5, fill: C.faint })}
  ${circle(x + 122, y + 44, 1.6, C.border)}
  ${text(x + 130, y + 48, due > 0 ? `${due} due` : 'Done', { size: 10.5, weight: 500, fill: due > 0 ? C.warning : C.success })}
  ${icon('chevron', x + 472, y + 26, 16, C.faint, 1.5)}
  ${rect(x + 66, y + 58, 418, 4, C.chartTrack, 2)}
  ${rect(x + 66, y + 58, 418 * progress, 4, color, 2)}
`;

const sectionHeader = (y, title, action) => `
  ${text(20, y, title, { size: 17, weight: 600, letter: -0.2 })}
  ${action ? text(520, y, action, { size: 11, weight: 500, fill: C.accent, anchor: 'end' }) : ''}
`;

/* ------------------------------------------------------------------ */
/* Screens                                                             */
/* ------------------------------------------------------------------ */

const homeScreen = () => wrap(`
  ${rect(0, 0, 540, 960, C.bg)}
  ${statusBar()}

  ${logo(20, 38, 42)}
  ${text(74, 58, 'Good evening', { size: 23, weight: 700, letter: -0.4 })}
  ${text(74, 76, '27 Nov 2026', { size: 10.5, fill: C.faint })}
  ${settingsIcon(492, 48, C.secondary)}

  <g>
    <defs><clipPath id="heroClip"><rect x="20" y="98" width="500" height="196" rx="22"/></clipPath></defs>
    <g clip-path="url(#heroClip)">
    ${rect(20, 98, 500, 196, 'url(#heroGrad)', 22)}
    ${circle(474, 132, 92, '#FFFFFF', 'opacity="0.05"')}
    ${circle(74, 248, 40, '#6FA0D8', 'opacity="0.12"')}
    ${circle(420, 192, 96, 'none', `stroke="#FFFFFF" stroke-opacity="0.08"`)}
    ${text(38, 130, 'TODAY', { size: 9.5, weight: 600, fill: C.white, opacity: 0.6, letter: 1.6 })}
    ${text(38, 194, '12', { size: 56, weight: 700, fill: C.white, letter: -2 })}
    ${text(38, 216, 'cards due', { size: 12, fill: C.white, opacity: 0.72 })}
    ${circle(442, 178, 38, 'none', 'stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="7"')}
    <path d="M442 140 a38 38 0 0 1 30 24" fill="none" stroke="#9DBBE0" stroke-width="7" stroke-linecap="round"/>
    ${text(442, 178, '7/20', { size: 12, weight: 600, fill: C.white, anchor: 'middle' })}
    ${text(442, 192, 'GOAL', { size: 8, fill: C.white, opacity: 0.55, anchor: 'middle', letter: 1 })}
    ${rect(38, 244, 464, 48, C.white, 14)}
    ${icon('play', 219, 258, 18, C.navy)}
    ${text(245, 274, 'Start review', { size: 13, weight: 600, fill: C.navy })}
    </g>
  </g>

  <g>
    ${card(20, 310, 500, 66)}
    ${text(103, 340, '8', { size: 19, weight: 700, anchor: 'middle' })}
    ${text(103, 356, 'Decks', { size: 9.5, fill: C.faint, anchor: 'middle' })}
    ${line(187, 324, 187, 362, C.border, 1)}
    ${text(270, 340, '95', { size: 19, weight: 700, anchor: 'middle' })}
    ${text(270, 356, 'Cards', { size: 9.5, fill: C.faint, anchor: 'middle' })}
    ${line(354, 324, 354, 362, C.border, 1)}
    ${text(437, 340, '6', { size: 19, weight: 700, fill: C.warning, anchor: 'middle' })}
    ${text(437, 356, 'Day streak', { size: 9.5, fill: C.faint, anchor: 'middle' })}
  </g>

  ${sectionHeader(408, 'Recent decks', 'See all')}
  ${deckCard(20, 424, { name: 'Biology', cards: 24, due: 5, color: '#1F3A5F', progress: 0.62 })}
  ${deckCard(20, 506, { name: 'Spanish', cards: 18, due: 2, color: '#4C7FB8', progress: 0.41 })}
  ${deckCard(20, 588, { name: 'Chemistry', cards: 12, due: 3, color: '#3E7C5A', progress: 0.25 })}

  ${sectionHeader(700, 'This week')}
  ${card(20, 716, 500, 104)}
  ${[4, 8, 3, 11, 7, 5, 9]
    .map((value, index) => {
      const x = 44 + index * 66;
      const h = Math.max(4, value * 4.2);
      return `${rect(x, 784 - h, 34, h, index === 6 ? C.accent : '#B7CBE2', 3)}
        ${text(x + 17, 806, ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'][index], { size: 8.5, fill: C.faint, anchor: 'middle' })}`;
    })
    .join('')}

  ${tabBar('home')}
`);

const libraryScreen = () => wrap(`
  ${rect(0, 0, 540, 960, C.bg)}
  ${statusBar()}

  ${text(20, 58, 'Library', { size: 23, weight: 700, letter: -0.4 })}
  ${text(20, 76, '8 decks · 95 cards', { size: 10.5, fill: C.faint })}
  ${rect(432, 42, 88, 32, C.navy, 16)}
  ${icon('plus', 448, 48, 18, C.white, 2)}
  ${text(470, 62, 'New', { size: 11, weight: 500, fill: C.white })}

  ${card(20, 96, 500, 44, 12)}
  ${icon('search', 38, 107, 18, C.faint, 1.6)}
  ${text(64, 123, 'Search decks', { size: 12, fill: C.faint })}

  ${deckCard(20, 158, { name: 'Biology', cards: 24, due: 5, color: '#1F3A5F', progress: 0.62 })}
  ${deckCard(20, 240, { name: 'Spanish', cards: 18, due: 2, color: '#4C7FB8', progress: 0.41 })}
  ${deckCard(20, 322, { name: 'History', cards: 14, due: 0, color: '#8A5A44', progress: 1 })}
  ${deckCard(20, 404, { name: 'Chemistry', cards: 12, due: 3, color: '#3E7C5A', progress: 0.25 })}
  ${deckCard(20, 486, { name: 'Physics', cards: 9, due: 1, color: '#A9781C', progress: 0.33 })}
  ${deckCard(20, 568, { name: 'Design', cards: 6, due: 0, color: '#6B5B95', progress: 0.16 })}
  ${deckCard(20, 650, { name: 'Geography', cards: 7, due: 0, color: '#2F6F6B', progress: 0.8 })}
  ${deckCard(20, 732, { name: 'Art', cards: 5, due: 0, color: '#A8453C', progress: 0.2 })}

  ${tabBar('library')}
`);

const reviewScreen = () => wrap(`
  ${rect(0, 0, 540, 960, C.bg)}
  ${statusBar()}

  ${text(20, 58, 'Review', { size: 23, weight: 700, letter: -0.4 })}
  ${text(20, 76, '12 due · 95 cards', { size: 10.5, fill: C.faint })}

  <g>
    <defs><clipPath id="heroClip"><rect x="20" y="98" width="500" height="186" rx="22"/></clipPath></defs>
    <g clip-path="url(#heroClip)">
    ${rect(20, 98, 500, 186, 'url(#heroGrad)', 22)}
    ${circle(470, 130, 90, '#FFFFFF', 'opacity="0.05"')}
    ${circle(74, 244, 36, '#6FA0D8', 'opacity="0.12"')}
    ${rect(38, 120, 46, 46, '#FFFFFF', 13, 'opacity="0.14"')}
    ${icon('alarm', 47, 129, 28, '#FFFFFF', 1.6)}
    ${text(100, 140, '12 cards due', { size: 16, weight: 600, fill: C.white })}
    ${text(100, 158, '3 new · 4 decks', { size: 10.5, fill: C.white, opacity: 0.7 })}
    ${rect(38, 226, 464, 44, C.white, 13)}
    ${icon('play', 218, 239, 17, C.navy)}
    ${text(244, 253, 'Start review', { size: 12.5, weight: 600, fill: C.navy })}
    </g>
  </g>

  ${sectionHeader(322, 'Decks', '5 due')}
  ${[
    { name: 'Biology', badge: '5 due', tone: C.warning, bg: C.warningSoft },
    { name: 'Chemistry', badge: '3 due', tone: C.warning, bg: C.warningSoft },
    { name: 'Spanish', badge: '2 due', tone: C.warning, bg: C.warningSoft },
    { name: 'Physics', badge: '1 due', tone: C.warning, bg: C.warningSoft },
    { name: 'Geography', badge: '1 due', tone: C.warning, bg: C.warningSoft },
    { name: 'History', badge: 'Done', tone: C.success, bg: C.successSoft },
  ]
    .map((deck, index) => {
      const y = 338 + index * 82;
      return `${card(20, y, 500, 68)}
        ${circle(40, y + 34, 4.5, index === 0 ? '#1F3A5F' : index === 1 ? '#3E7C5A' : index === 2 ? '#4C7FB8' : index === 3 ? '#A9781C' : '#8A5A44')}
        ${text(56, y + 31, deck.name, { size: 13.5, weight: 600 })}
        ${rect(418, y + 21, 58, 25, deck.bg, 12.5)}
        ${text(447, y + 37, deck.badge, { size: 9.5, weight: 600, fill: deck.tone, anchor: 'middle' })}
        ${icon('chevron', 484, y + 26, 16, C.faint, 1.5)}`;
    })
    .join('')}

  ${tabBar('review')}
`);

const sessionScreen = () => wrap(`
  ${rect(0, 0, 540, 960, C.bg)}
  ${statusBar()}

  <g>
    ${icon('back', 26, 44, 22, C.text, 1.8)}
    ${text(270, 54, 'Biology', { size: 12, weight: 600, anchor: 'middle' })}
    ${text(270, 70, '3 / 10', { size: 10, fill: C.faint, anchor: 'middle' })}
    ${rect(20, 84, 500, 5, C.chartTrack, 2.5)}
    ${rect(20, 84, 150, 5, C.navy, 2.5)}
  </g>

  <g>
    ${rect(20, 106, 66, 24, C.soft, 12)}
    ${text(53, 122, 'Biology', { size: 9.5, weight: 600, fill: C.navy, anchor: 'middle' })}
    ${rect(94, 106, 50, 24, C.muted, 12)}
    ${text(119, 122, '#cells', { size: 9.5, weight: 500, fill: C.secondary, anchor: 'middle' })}
    ${rect(152, 106, 56, 24, C.warningSoft, 12)}
    ${text(180, 122, 'Review', { size: 9.5, weight: 600, fill: C.warning, anchor: 'middle' })}
  </g>

  ${card(20, 144, 500, 190, 18)}
  ${text(40, 172, 'QUESTION', { size: 9.5, weight: 600, fill: C.faint, letter: 1.4 })}
  ${text(40, 210, 'What is the powerhouse', { size: 23, weight: 600, letter: -0.5 })}
  ${text(40, 242, 'of the cell?', { size: 23, weight: 600, letter: -0.5 })}


  ${card(20, 348, 500, 206, 18)}
  ${text(40, 376, 'ANSWER', { size: 9.5, weight: 600, fill: C.faint, letter: 1.4 })}
  ${text(40, 414, 'The mitochondrion.', { size: 22, weight: 600, letter: -0.4 })}
  ${line(40, 436, 500, 436, C.border, 1)}
  ${text(40, 462, 'It produces ATP, the cell’s energy currency.', { size: 11.5, fill: C.secondary })}
  ${text(40, 484, 'Often called the “powerhouse” of the cell.', { size: 11.5, fill: C.faint })}

  ${text(270, 606, 'Rate your recall', { size: 10.5, fill: C.faint, anchor: 'middle' })}
  ${[
    { label: 'Again', interval: '1d', bg: C.dangerSoft, fg: C.danger, x: 20, y: 622 },
    { label: 'Hard', interval: '14d', bg: C.warningSoft, fg: C.warning, x: 274, y: 622 },
    { label: 'Good', interval: '15d', bg: C.successSoft, fg: C.success, x: 20, y: 696 },
    { label: 'Easy', interval: '16d', bg: C.soft, fg: C.navy, x: 274, y: 696 },
  ]
    .map(
      (grade) => `${rect(grade.x, grade.y, 246, 62, grade.bg, 13)}
        ${text(grade.x + 123, grade.y + 23, grade.label, { size: 12.5, weight: 600, fill: grade.fg, anchor: 'middle' })}
        ${text(grade.x + 123, grade.y + 40, grade.interval, { size: 9.5, fill: grade.fg, opacity: 0.8, anchor: 'middle' })}`,
    )
    .join('')}

  ${gestureBar()}
`);

const insightsScreen = () => wrap(`
  ${rect(0, 0, 540, 960, C.bg)}
  ${statusBar()}

  ${text(20, 58, 'Insights', { size: 23, weight: 700, letter: -0.4 })}

  ${[
    { x: 20, y: 84, icon: 'cards', value: '95', label: 'Cards', tone: C.navy, bg: C.soft },
    { x: 274, y: 84, icon: 'alarm', value: '12', label: 'Due', tone: C.warning, bg: C.warningSoft },
    { x: 20, y: 176, icon: 'check', value: '116', label: 'Remembered', tone: C.success, bg: C.successSoft },
    { x: 274, y: 176, icon: 'layers', value: '142', label: 'Reviews', tone: C.secondary, bg: C.muted },
  ]
    .map(
      (tile) => `${card(tile.x, tile.y, 246, 82)}
        ${rect(tile.x + 14, tile.y + 14, 28, 28, tile.bg, 8)}
        ${icon(tile.icon, tile.x + 21, tile.y + 21, 14, tile.tone, 1.6)}
        ${text(tile.x + 14, tile.y + 64, tile.value, { size: 20, weight: 700 })}
        ${text(tile.x + 50, tile.y + 64, tile.label, { size: 9.5, fill: C.faint })}`,
    )
    .join('')}

  ${card(20, 270, 500, 104)}
  ${text(38, 296, 'Accuracy', { size: 13.5, weight: 600 })}
  ${text(502, 298, '82%', { size: 18, weight: 700, fill: C.success, anchor: 'end' })}
  ${rect(38, 312, 464, 8, C.chartTrack, 4)}
  ${rect(38, 312, 380, 8, C.success, 4)}
  ${text(38, 340, '116 of 142 reviews · 6 day streak · best 9', { size: 9.5, fill: C.faint })}

  ${sectionHeader(404, 'Last 14 days')}
  ${card(20, 420, 500, 140)}
  ${[3, 5, 2, 8, 4, 7, 9, 6, 4, 8, 10, 7, 9, 11]
    .map((value, index) => {
      const x = 38 + index * 33;
      const h = Math.max(4, value * 6);
      return `${rect(x, 526 - h, 22, h, index === 13 ? C.accent : '#B7CBE2', 3)}`;
    })
    .join('')}
  ${text(38, 548, '29 Oct', { size: 8, fill: C.faint })}
  ${text(502, 548, 'Today', { size: 8, fill: C.faint, anchor: 'end' })}

  ${sectionHeader(588, 'By deck')}
  ${[
    { name: 'Biology', pct: 0.7, caption: '17/24', color: '#1F3A5F' },
    { name: 'Spanish', pct: 0.55, caption: '10/18', color: '#4C7FB8' },
    { name: 'Chemistry', pct: 0.4, caption: '5/12', color: '#3E7C5A' },
    { name: 'Physics', pct: 0.33, caption: '3/9', color: '#A9781C' },
  ]
    .map((deck, index) => {
      const y = 600 + index * 66;
      return `${card(20, y, 500, 58)}
        ${circle(40, y + 21, 4.5, deck.color)}
        ${text(54, y + 25, deck.name, { size: 12.5, weight: 600 })}
        ${text(502, y + 25, deck.caption, { size: 9.5, fill: C.faint, anchor: 'end' })}
        ${rect(38, y + 38, 464, 5, C.chartTrack, 2.5)}
        ${rect(38, y + 38, 464 * deck.pct, 5, deck.color, 2.5)}`;
    })
    .join('')}

  ${tabBar('insights')}
`);

const settingsScreen = () => wrap(`
  ${rect(0, 0, 540, 960, C.bg)}
  ${statusBar()}

  ${icon('back', 26, 44, 22, C.text, 1.8)}
  ${text(270, 58, 'Settings', { size: 16, weight: 600, anchor: 'middle' })}

  ${card(20, 92, 500, 106)}
  ${text(38, 118, 'Appearance', { size: 13.5, weight: 600 })}
  ${rect(38, 132, 464, 44, C.muted, 12)}
  ${rect(41, 135, 152, 38, C.surface, 9)}
  ${text(117, 158, 'System', { size: 10, weight: 600, anchor: 'middle' })}
  ${text(268, 158, 'Light', { size: 10, weight: 500, fill: C.secondary, anchor: 'middle' })}
  ${text(400, 158, 'Dark', { size: 10, weight: 500, fill: C.secondary, anchor: 'middle' })}

  ${card(20, 208, 500, 64)}
  ${text(38, 236, 'Daily goal', { size: 13.5, weight: 600 })}
  ${text(462, 235, '20', { size: 13.5, weight: 600, anchor: 'end' })}
  ${rect(388, 218, 30, 30, C.muted, 8)}
  ${icon('minus', 395, 225, 16, C.secondary, 1.8)}
  ${rect(480, 218, 30, 30, C.muted, 8)}
  ${icon('plus', 487, 225, 16, C.secondary, 1.8)}

  ${card(20, 282, 500, 170)}
  ${text(38, 310, 'Daily reminder', { size: 13.5, weight: 600 })}
  ${rect(456, 294, 46, 26, C.navy, 13)}
  ${circle(489, 307, 10, C.white)}
  ${text(38, 350, 'Time', { size: 11, fill: C.secondary })}
  ${rect(300, 330, 220, 34, C.muted, 10)}
  ${icon('minus', 311, 339, 16, C.faint, 1.8)}
  ${text(360, 352, '20', { size: 13, weight: 600, anchor: 'middle' })}
  ${text(386, 352, ':', { size: 13, weight: 600, fill: C.faint, anchor: 'middle' })}
  ${text(414, 352, '00', { size: 13, weight: 600, anchor: 'middle' })}
  ${icon('plus', 490, 339, 16, C.faint, 1.8)}
  ${rect(38, 380, 464, 42, C.muted, 12)}
  ${text(270, 406, 'Apply schedule', { size: 11.5, weight: 600, anchor: 'middle' })}
  ${text(38, 438, 'On at 20:00.', { size: 9.5, fill: C.faint })}

  ${sectionHeader(488, 'Backup')}
  ${card(20, 504, 500, 152)}
  ${rect(38, 522, 222, 40, C.muted, 11)}
  ${icon('download', 54, 532, 16, C.secondary, 1.6)}
  ${text(117, 546, 'Export JSON', { size: 10.5, weight: 500, anchor: 'middle' })}
  ${rect(280, 522, 222, 40, C.muted, 11)}
  ${text(391, 546, 'Export CSV', { size: 10.5, weight: 500, anchor: 'middle' })}
  ${rect(38, 572, 222, 40, 'none', 11, `stroke="${C.border}"`)}
  ${icon('upload', 54, 582, 16, C.secondary, 1.6)}
  ${text(117, 596, 'Import JSON', { size: 10.5, weight: 500, anchor: 'middle' })}
  ${rect(280, 572, 222, 40, 'none', 11, `stroke="${C.border}"`)}
  ${text(391, 596, 'Import CSV', { size: 10.5, weight: 500, anchor: 'middle' })}
  ${text(38, 636, 'Duplicate cards are skipped.', { size: 9.5, fill: C.faint })}

  ${sectionHeader(690, 'About')}
  ${card(20, 706, 500, 92)}
  ${logo(38, 726, 44)}
  ${text(96, 748, 'Memorix 1.0.0', { size: 13, weight: 600 })}
  ${text(96, 766, 'Offline flashcards with spaced repetition.', { size: 9.5, fill: C.faint })}
  ${text(96, 786, 'View guide', { size: 10, weight: 500, fill: C.accent })}

  ${gestureBar()}
`);

const onboardingScreen = () => wrap(`
  ${rect(0, 0, 540, 960, C.bg)}
  ${circle(486, 54, 190, C.soft, 'opacity="0.75"')}
  ${circle(24, 900, 150, C.accentSoft, 'opacity="0.8"')}
  ${statusBar()}

  ${logo(44, 140, 68)}
  ${text(44, 270, 'Remember more.', { size: 34, weight: 700, letter: -0.8 })}
  ${text(44, 300, 'Offline flashcards with', { size: 14, fill: C.secondary })}
  ${text(44, 320, 'spaced repetition.', { size: 14, fill: C.secondary })}

  ${[
    { icon: 'cards', title: 'Your own decks', body: 'Create cards for any subject.', y: 372 },
    { icon: 'layers', title: 'Smart scheduling', body: 'SM-2 brings cards back at the right time.', y: 456 },
    { icon: 'lock', title: 'Fully offline', body: 'No account. All data stays on your device.', y: 540 },
  ]
    .map(
      (feature) => `${rect(44, feature.y, 40, 40, C.soft, 12)}
        ${icon(feature.icon, 54, feature.y + 10, 20, C.navy, 1.7)}
        ${text(98, feature.y + 17, feature.title, { size: 14, weight: 600 })}
        ${text(98, feature.y + 35, feature.body, { size: 11, fill: C.secondary })}`,
    )
    .join('')}

  ${rect(44, 648, 452, 50, C.navy, 14)}
  ${text(270, 679, 'Get started', { size: 13.5, weight: 600, fill: C.white, anchor: 'middle' })}
  ${text(270, 734, 'Skip', { size: 11, weight: 500, fill: C.secondary, anchor: 'middle' })}

  ${gestureBar()}
`);

/* ------------------------------------------------------------------ */
/* Feature graphic + icon                                              */
/* ------------------------------------------------------------------ */

const featureGraphic = () => {
  const width = 1024;
  const height = 500;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      ${navyGradient}
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#2C537C"/>
        <stop offset="0.6" stop-color="#1B3550"/>
        <stop offset="1" stop-color="#0F1E2E"/>
      </linearGradient>
    </defs>
    ${rect(0, 0, width, height, 'url(#bg)')}
    ${circle(900, 40, 280, '#FFFFFF', 'opacity="0.05"')}
    ${circle(80, 500, 200, '#6FA0D8', 'opacity="0.10"')}
    ${circle(830, 380, 150, 'none', `stroke="#FFFFFF" stroke-opacity="0.1"`)}
    <rect x="80" y="158" width="150" height="150" rx="40.5" fill="none" stroke="#FFFFFF" stroke-opacity="0.18"/>
    ${logo(80, 158, 150)}
    ${text(272, 244, 'Memorix', { size: 86, weight: 700, fill: C.white, letter: -2.5 })}
    ${text(276, 300, 'Offline flashcards. Smarter recall.', { size: 30, weight: 400, fill: '#D7E3F0' })}
    ${text(276, 348, 'Spaced repetition · No account · No ads', { size: 20, weight: 400, fill: '#9DBBE0' })}
    <g transform="translate(800 110) rotate(6)">
      ${rect(0, 0, 170, 118, '#FFFFFF', 18)}
      ${rect(18, 26, 118, 10, '#C9D6E4', 5)}
      ${rect(18, 48, 82, 10, '#C9D6E4', 5)}
      ${circle(130, 84, 9, '#6FA0D8')}
    </g>
    <g transform="translate(750 204) rotate(-5)">
      ${rect(0, 0, 170, 118, '#6FA0D8', 18)}
      ${rect(0, 0, 170, 118, 'none', 18)}
    </g>
  </svg>`;
};

const icon512 = () => {
  const base64 = fs.readFileSync(ICON_SOURCE).toString('base64');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <image href="data:image/png;base64,${base64}" x="0" y="0" width="512" height="512"/>
  </svg>`;
};

/* ------------------------------------------------------------------ */

const render = (svg, targetWidth) => {
  const resvg = new Resvg(svg, {
    font: { loadSystemFonts: true, defaultFontFamily: F },
    fitTo: { mode: 'width', value: targetWidth },
  });
  return resvg.render().asPng();
};

const write = (relativePath, buffer) => {
  const file = path.join(OUT, relativePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, buffer);
  console.log(`  ✓ ${relativePath} (${(buffer.length / 1024).toFixed(0)} KB)`);
};

const writeSource = (relativePath, svg) => {
  const file = path.join(ROOT, 'playstore', 'source', relativePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, svg);
};

const screens = [
  ['phone/01-home.png', homeScreen()],
  ['phone/02-library.png', libraryScreen()],
  ['phone/03-review.png', reviewScreen()],
  ['phone/04-session.png', sessionScreen()],
  ['phone/05-insights.png', insightsScreen()],
  ['phone/06-settings.png', settingsScreen()],
  ['phone/07-onboarding.png', onboardingScreen()],
];

const tabletScreens = [
  ['01-home', tabletHomeScreen()],
  ['02-library', tabletLibraryScreen()],
  ['03-review', tabletReviewScreen()],
  ['04-session', tabletSessionScreen()],
  ['05-insights', tabletInsightsScreen()],
];

console.log('Generating Play Store graphics…');
fs.mkdirSync(OUT, { recursive: true });

for (const [file, svg] of screens) {
  write(file, render(svg, 1080));
  writeSource(file.replace('.png', '.svg'), svg);
}

for (const [name, svg] of tabletScreens) {
  // 7-inch tablet: 1200 x 1920 (5:8)
  write(`tablet/7-inch/${name}.png`, render(svg, 1200));
  // 10-inch tablet: 1600 x 2560 (5:8)
  write(`tablet/10-inch/${name}.png`, render(svg, 1600));
  writeSource(`tablet/${name}.svg`, svg);
}

write('feature-graphic-1024x500.png', render(featureGraphic(), 1024));
writeSource('feature-graphic.svg', featureGraphic());
write('icon-512.png', render(icon512(), 512));

console.log('Done.');
