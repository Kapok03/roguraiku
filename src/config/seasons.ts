/**
 * ═════════════════════════════════════════════════════════════════
 *  シーズンの設定ファイル（ハロウィン・クリスマスなどの特別な見た目）
 * ═════════════════════════════════════════════════════════════════
 *
 * シーズン中は、盤面の色・ダイスの色・敵の頭の飾り・兵士の頭・盤の周りの小物がそのシーズン仕様になる。
 *
 * ■ SEASONS … シーズン1つ分
 *   name   : 名前
 *   day    : その日（'MM-DD'）
 *   before : その日の何日前から自動でオンになるか（設定の「シーズンの自動切り替え」がONの時。毎年1度だけ）
 *   after  : その日の何日後まで続くか（過ぎると1度だけ自動でオフに戻る）
 *   board  : 盤面の色（tileA/tileB = マス目、border = 縁、accent = 飾り、inner = 内側、nest = 敵の巣、home = 自陣、
 *            homeAccent = 自陣の飾り、bg = 空の色、table = 机の色、portal = 敵の出てくる渦）
 *   dice   : ダイスの色（body = 本体、pip = 目）
 *   hat    : 敵の頭の飾り（'witch' 魔女帽子 / 'santa' サンタ帽 / 'band' はちまき / 'flower' 花かんざし / 'straw' 麦わら帽子）
 *   hatColor / hatAccent : 飾りの色
 *   soldierHead : 兵士の頭（'pumpkin' かぼちゃ / 'snowman' 雪だるま / 'none' いつもの頭）
 *   heroColor   : 自分のコマ（手前の王様）の色。書かなければいつもの赤。コマも hat の飾りをかぶる
 *
 * ■ SEASON_ORDER … 設定画面などに並ぶ順番
 */

export type SeasonId = 'halloween' | 'christmas' | 'newyear' | 'sakura' | 'summer';
export type HatStyle = 'witch' | 'santa' | 'band' | 'flower' | 'straw';

export interface SeasonCfg {
  name: string;
  day: string;
  before: number;
  after: number;
  board: { tileA: string; tileB: string; border: string; accent: string; inner: string; nest: string; home: string; homeAccent: string; bg: number; table: number; portal: number };
  dice: { body: number; pip: string };
  hat: HatStyle;
  hatColor: number;
  hatAccent: number;
  soldierHead: 'pumpkin' | 'snowman' | 'none';
  heroColor?: number;
}

export const SEASONS: Record<SeasonId, SeasonCfg> = {
  halloween: {
    name: 'ハロウィン', day: '10-31', before: 7, after: 0,
    board: { tileA: '#f3e9dc', tileB: '#f4a259', border: '#1b1029', accent: '#ff7518', inner: '#e8d5c4', nest: '#7b2cbf', home: '#ff9f1c', homeAccent: '#9d4edd', bg: 0x140a1f, table: 0x8c6a9c, portal: 0xff7518 },
    dice: { body: 0xff7518, pip: '#2b0f00' },
    hat: 'witch', hatColor: 0x1b1029, hatAccent: 0xff7518,
    soldierHead: 'pumpkin',
  },
  christmas: {
    name: 'クリスマス', day: '12-25', before: 7, after: 0,
    board: { tileA: '#f6f1e7', tileB: '#c9dfcf', border: '#7a1f1f', accent: '#d4a72c', inner: '#efe6d6', nest: '#4a1f3a', home: '#2a6e48', homeAccent: '#f6f1e7', bg: 0x0d1a2b, table: 0x8a5a44, portal: 0xd4a72c },
    dice: { body: 0xc0392b, pip: '#fff6e6' },
    hat: 'santa', hatColor: 0xc0392b, hatAccent: 0xf6f1e7,
    soldierHead: 'snowman',
    heroColor: 0xd61f2c,
  },
  newyear: {
    name: 'お正月', day: '01-01', before: 4, after: 6,
    board: { tileA: '#f8f1e2', tileB: '#e9c8a0', border: '#8c1c13', accent: '#d4a72c', inner: '#f2e3c8', nest: '#2d3a2e', home: '#d4a72c', homeAccent: '#8c1c13', bg: 0x10141f, table: 0x9a6a3a, portal: 0xd4a72c },
    dice: { body: 0xf8f1e2, pip: '#b3261e' },
    hat: 'band', hatColor: 0xf6f1e7, hatAccent: 0xc0392b,
    soldierHead: 'none',
  },
  sakura: {
    name: 'お花見', day: '04-05', before: 7, after: 5,
    board: { tileA: '#fbf1f2', tileB: '#f2c9d2', border: '#6a3b4a', accent: '#e58fa5', inner: '#f7e4e8', nest: '#5a7a4a', home: '#e58fa5', homeAccent: '#8a5a6a', bg: 0x2a2140, table: 0xb08a6a, portal: 0xf2a6b8 },
    dice: { body: 0xfbe3ea, pip: '#a33a5a' },
    hat: 'flower', hatColor: 0xf2a6b8, hatAccent: 0xffe08a,
    soldierHead: 'none',
  },
  summer: {
    name: '夏祭り', day: '08-15', before: 7, after: 2,
    board: { tileA: '#fff6e0', tileB: '#a8d8e8', border: '#1d3557', accent: '#e63946', inner: '#f3ead2', nest: '#264653', home: '#f4a261', homeAccent: '#e63946', bg: 0x0b1530, table: 0x9a6a44, portal: 0xffb703 },
    dice: { body: 0x4cc9f0, pip: '#ffffff' },
    hat: 'straw', hatColor: 0xe0c27a, hatAccent: 0xc0392b,
    soldierHead: 'none',
  },
};

export const SEASON_ORDER: SeasonId[] = ['newyear', 'sakura', 'summer', 'halloween', 'christmas'];
