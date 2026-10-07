import { ENEMIES, type EnemyDef } from './enemies';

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

/** stages of 危険度1〜10; 危険度11〜20 play them again as the stronger 「・極」 versions */
const BASE_STAGES = THEMES.length - 1;

export function themeIndex(threat: number): number {
  const t = Math.max(0, Math.round(threat));
  return t <= BASE_STAGES ? t : ((t - 1) % BASE_STAGES) + 1;
}

/** 「・極」 names for the replayed stages */
const HARD_THEMES: StageTheme[] = THEMES.map((t) => ({ ...t, name: `${t.name}・極` }));

export function themeOf(threat: number): StageTheme {
  return threat > BASE_STAGES ? HARD_THEMES[themeIndex(threat)] : THEMES[themeIndex(threat)];
}

/** enemies introduced by a stage (for menus / codex) */
export function stageEnemies(threat: number): EnemyDef[] {
  const t = themeIndex(threat);
  return Object.values(ENEMIES).filter((d) => d.themes?.includes(t));
}
