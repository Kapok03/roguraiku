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
  /** extra enemy HP on this stage (tuned with tools/stages.ts) */
  hpMul?: number;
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
    nest: '#ff006e', home: '#c77dff', homeAccent: '#ff006e', bg: 0x07020f, table: 0x8a6fb0, portal: 0xff006e, baseWeight: 0.6, hpMul: 1.3,
  },
];

export function themeIndex(threat: number): number {
  return Math.max(0, Math.min(THEMES.length - 1, threat));
}

export function themeOf(threat: number): StageTheme {
  return THEMES[themeIndex(threat)];
}

/** enemies introduced by a stage (for menus / codex) */
export function stageEnemies(threat: number): EnemyDef[] {
  const t = themeIndex(threat);
  return Object.values(ENEMIES).filter((d) => d.themes?.includes(t));
}
