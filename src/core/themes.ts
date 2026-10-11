import { ENEMIES, type EnemyDef } from './enemies';
import { TEXT2 as X } from '../config/text_part2';
import { fillText } from '../config/cards';

/** Each threat level is played on a different board with its own enemies. */
export interface StageTheme {
  name: string;
  /** board palette */
  tileA: string;
  tileB: string;
  border: string;
  accent: string;
  inner: string;
  nest: string;
  home: string;
  homeAccent: string;
  /** scene background / fog */
  bg: number;
  /** tint for the wooden table */
  table: number;
  /** portal swirl colour */
  portal: number;
  /** how much the classic enemies still appear (1 = as usual) */
  baseWeight: number;
  /** mixes the enemies of earlier stages (魔界 / 混沌) */
  mix?: boolean;
}

export const THEMES: StageTheme[] = [
  {
    name: '草原の盤', tileA: '#f2e8cf', tileB: '#a7c4a0', border: '#7b2d26', accent: '#f4a261', inner: '#e9d8a6',
    nest: '#3c096c', home: '#e9c46a', homeAccent: '#d4a017', bg: 0x1c120c, table: 0xffffff, portal: 0xc77dff, baseWeight: 1,
  },
  {
    name: '砂漠の盤', tileA: '#f6e7c1', tileB: '#e3b874', border: '#8a5a24', accent: '#ffd166', inner: '#f1d9a8',
    nest: '#9c4a1a', home: '#f4a261', homeAccent: '#e76f51', bg: 0x2a180a, table: 0xffe2b8, portal: 0xffb703, baseWeight: 0.55,
  },
  {
    name: '氷雪の盤', tileA: '#f4f9fc', tileB: '#a9d6e5', border: '#1d3557', accent: '#bde0fe', inner: '#dbe9f4',
    nest: '#023e8a', home: '#90e0ef', homeAccent: '#48cae4', bg: 0x0b1a2a, table: 0xc9dcff, portal: 0x4cc9f0, baseWeight: 0.55,
  },
  {
    name: '火山の盤', tileA: '#5a4a42', tileB: '#2e2622', border: '#6a040f', accent: '#ff7b00', inner: '#3d2f29',
    nest: '#d00000', home: '#ff9e00', homeAccent: '#e85d04', bg: 0x1a0705, table: 0xff9a7a, portal: 0xff4800, baseWeight: 0.5,
  },
  {
    name: '墓地の盤', tileA: '#cfc8d8', tileB: '#7d7489', border: '#2d1e3e', accent: '#9d8df1', inner: '#a39bb0',
    nest: '#3c096c', home: '#b8b3e9', homeAccent: '#7b6fd6', bg: 0x0e0b14, table: 0xa59ec0, portal: 0x9d8df1, baseWeight: 0.5,
  },
  {
    name: '魔界の盤', tileA: '#3d2f55', tileB: '#1c1530', border: '#10002b', accent: '#ff006e', inner: '#2a1f3d',
    nest: '#ff006e', home: '#c77dff', homeAccent: '#ff006e', bg: 0x07020f, table: 0x8a6fb0, portal: 0xff006e, baseWeight: 0.6, mix: true,
  },
  {
    name: '天空の盤', tileA: '#ffffff', tileB: '#bde0fe', border: '#3a5a8c', accent: '#ffd166', inner: '#e3f2fd',
    nest: '#5e60ce', home: '#ffe066', homeAccent: '#fcbf49', bg: 0x10223d, table: 0xdcefff, portal: 0xffd166, baseWeight: 0.5,
  },
  {
    name: '深海の盤', tileA: '#7fc8f8', tileB: '#2a6f97', border: '#0b2545', accent: '#00f5d4', inner: '#5aa9e6',
    nest: '#012a4a', home: '#72efdd', homeAccent: '#00b4d8', bg: 0x02121f, table: 0x7fb7d6, portal: 0x00f5d4, baseWeight: 0.45,
  },
  {
    name: '機械の盤', tileA: '#e9dcc9', tileB: '#8d99ae', border: '#5c4033', accent: '#e0a458', inner: '#c9bba8',
    nest: '#3d405b', home: '#f2cc8f', homeAccent: '#e07a5f', bg: 0x14110e, table: 0xd4b483, portal: 0xffb703, baseWeight: 0.5,
  },
  {
    name: '毒沼の盤', tileA: '#b5c99a', tileB: '#587d44', border: '#283618', accent: '#9ef01a', inner: '#8fa676',
    nest: '#38b000', home: '#ccff33', homeAccent: '#70e000', bg: 0x0a1406, table: 0x8ba870, portal: 0x9ef01a, baseWeight: 0.45,
  },
  {
    name: '混沌の盤', tileA: '#3a3a6a', tileB: '#141428', border: '#05050f', accent: '#f72585', inner: '#24244a',
    nest: '#7209b7', home: '#4cc9f0', homeAccent: '#f72585', bg: 0x030010, table: 0x5a4fcf, portal: 0xf72585, baseWeight: 0.45, mix: true,
  },
];
// stage names from config/text_part2.ts (stage.names)
THEMES.forEach((t, i) => (t.name = X.stage.names[i] ?? t.name));

/** 危険度11〜20 (・極): same enemies as 1〜10, but each gets a new board look (index 11〜20 of LOOKS) */
const HARD_LOOKS: StageTheme[] = [
  { name: '砂漠の盤・極', tileA: '#3d3a5c', tileB: '#c9a227', border: '#1b1736', accent: '#ffd166', inner: '#2e2b4a', nest: '#7f5539', home: '#ffd166', homeAccent: '#b08900', bg: 0x0b0a1f, table: 0x6c63a8, portal: 0xffd166, baseWeight: 0.55 },
  { name: '氷雪の盤・極', tileA: '#e0fbfc', tileB: '#7b9acc', border: '#240046', accent: '#b388ff', inner: '#c2dfe3', nest: '#3a0ca3', home: '#80ffdb', homeAccent: '#7209b7', bg: 0x070b24, table: 0x9fa8ff, portal: 0x80ffdb, baseWeight: 0.55 },
  { name: '火山の盤・極', tileA: '#2b2b2b', tileB: '#0d0d0d', border: '#9d0208', accent: '#ff0054', inner: '#1b1b1b', nest: '#ff0054', home: '#ff5400', homeAccent: '#9d0208', bg: 0x0a0202, table: 0x7a2e2e, portal: 0xff0054, baseWeight: 0.5 },
  { name: '墓地の盤・極', tileA: '#b5a8a8', tileB: '#5c3d46', border: '#3d0008', accent: '#ff0033', inner: '#8a7a7d', nest: '#6a040f', home: '#ff4d6d', homeAccent: '#a4133c', bg: 0x14030a, table: 0x8a5a66, portal: 0xff0033, baseWeight: 0.5 },
  { name: '魔界の盤・極', tileA: '#1f1235', tileB: '#0b0616', border: '#ff006e', accent: '#ff4ecd', inner: '#160d26', nest: '#ff006e', home: '#e0aaff', homeAccent: '#ff006e', bg: 0x030008, table: 0x4a2f7a, portal: 0xff4ecd, baseWeight: 0.6, mix: true },
  { name: '天空の盤・極', tileA: '#ffe5d9', tileB: '#ffb4a2', border: '#6d597a', accent: '#ffd166', inner: '#ffcdb2', nest: '#b56576', home: '#ffd166', homeAccent: '#e56b6f', bg: 0x2b1a33, table: 0xf2b8a2, portal: 0xff7b00, baseWeight: 0.5 },
  { name: '深海の盤・極', tileA: '#0f4c5c', tileB: '#062a33', border: '#00f5d4', accent: '#00f5d4', inner: '#0b3a46', nest: '#012a4a', home: '#00f5d4', homeAccent: '#00b4d8', bg: 0x00080f, table: 0x2a5a6a, portal: 0x00f5d4, baseWeight: 0.45 },
  { name: '機械の盤・極', tileA: '#22223b', tileB: '#0f0f1a', border: '#39ff14', accent: '#00e5ff', inner: '#1a1a2e', nest: '#00e5ff', home: '#39ff14', homeAccent: '#00e5ff', bg: 0x05050c, table: 0x3a3a5a, portal: 0x39ff14, baseWeight: 0.5 },
  { name: '毒沼の盤・極', tileA: '#5a3d6b', tileB: '#2d1b3a', border: '#b5179e', accent: '#f72585', inner: '#45304f', nest: '#b5179e', home: '#c77dff', homeAccent: '#f72585', bg: 0x0d0414, table: 0x6b4a7a, portal: 0xf72585, baseWeight: 0.45 },
  { name: '混沌の盤・極', tileA: '#1c1c1c', tileB: '#000000', border: '#ffd700', accent: '#ffd700', inner: '#141414', nest: '#ffd700', home: '#ffe066', homeAccent: '#b08900', bg: 0x000000, table: 0x6b5a2a, portal: 0xffd700, baseWeight: 0.45, mix: true },
];
HARD_LOOKS.forEach((t, i) => (t.name = fillText(X.stage.hard, { name: THEMES[i + 1].name })));

/** every board look: 0〜10 = the stages, 11〜20 = their ・極 versions */
export const LOOKS: StageTheme[] = [...THEMES, ...HARD_LOOKS];

/** which board look a threat level is played on */
export function lookIndex(threat: number): number {
  const t = Math.max(0, Math.round(threat));
  return t < LOOKS.length ? t : themeIndex(t);
}

/** stages of 危険度1〜10; 危険度11〜20 play them again as the stronger 「・極」 versions */
const BASE_STAGES = THEMES.length - 1;

export function themeIndex(threat: number): number {
  const t = Math.max(0, Math.round(threat));
  return t <= BASE_STAGES ? t : ((t - 1) % BASE_STAGES) + 1;
}

/** 「・極」 names for the replayed stages */
const HARD_THEMES: StageTheme[] = THEMES.map((t) => ({ ...t, name: fillText(X.stage.hard, { name: t.name }) }));

export function themeOf(threat: number): StageTheme {
  return threat > BASE_STAGES ? HARD_THEMES[themeIndex(threat)] : THEMES[themeIndex(threat)];
}

/** enemies introduced by a stage (for menus / codex) */
export function stageEnemies(threat: number): EnemyDef[] {
  const t = themeIndex(threat);
  return Object.values(ENEMIES).filter((d) => d.themes?.includes(t));
}
