import { checkAchievements, claimAllAchievements } from '../core/achievements';
import { CARDS, CARD_MAP } from '../core/cards';
import { ENEMIES, STAGE_BOSSES } from '../core/enemies';
import { Game, THROW_ORIGIN, type Enemy } from '../core/game';
import {
  DICE_MAP,
  DICE_TYPES,
  META_MAP,
  META_UPGRADES,
  isDiceUnlocked,
  metaCost,
  researchList,
  type SaveData,
} from '../core/meta';
import {
  buyResearch,
  buyUpgrade,
  canBuyUpgrade,
  canResearch,
  maxSelectableThreat,
} from '../core/progress';
import { Rng } from '../core/rng';
import { stageEnemies, themeIndex, themeOf } from '../core/themes';
import { resetSave } from '../save';
import { stripMarks } from './screens';

interface CardStat {
  offered: number;
  picked: number;
  runs: number;
  clears: number;
}

interface Telemetry {
  runs: number;
  clears: number;
  milestones: Record<string, string>;
  deathsByWave: Record<string, number>;
  deathsByEnemy: Record<string, number>;
  cardStats: Record<string, CardStat>;
  dmgShareSum: Record<string, number>;
  dmgShareCount: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function initLlmSpectator(app: any) {
  let active = false;
  let busy = false;
  let llmMode: 'hybrid' | 'all' = 'hybrid';
  let lmUrl = localStorage.getItem('llm_spec_url') ?? 'http://localhost:1234/v1/chat/completions';
  let priorityCards: string[] = [];
  let lastRunSummary = 'まだプレイしていません（初回ラン）';
  let nextThrowTime = 0;
  let aimPreview: [number, number] | null = null;
  let currentRunPicked = new Set<string>();
  let lastRecordedRunCount = app.save.runs;
  const rng = new Rng(Date.now());

  const telemetry: Telemetry = {
    runs: 0,
    clears: 0,
    milestones: {},
    deathsByWave: {},
    deathsByEnemy: {},
    cardStats: {},
    dmgShareSum: {},
    dmgShareCount: 0,
  };

  // ─────────────── UIパネルの構築 ───────────────
  const style = document.createElement('style');
  style.textContent = `
    .llm-spec {
      position: fixed; right: 10px; bottom: 10px; z-index: 9999;
      width: min(360px, calc(100vw - 20px));
      background: rgba(20, 13, 8, 0.94); border: 2px solid #ffd166; border-radius: 10px;
      box-shadow: 0 6px 20px rgba(0,0,0,0.7); color: #fff6e6; font-size: 12px;
      font-family: var(--font); overflow: hidden; pointer-events: auto;
    }
    .llm-spec.minimized .llm-body { display: none; }
    .llm-head {
      display: flex; align-items: center; justify-content: space-between;
      padding: 7px 10px; background: #3a2618; border-bottom: 1px solid rgba(255,209,102,0.3);
      font-weight: 900; cursor: pointer;
    }
    .llm-badge {
      display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px;
      background: #495057; color: #fff; margin-left: 6px;
    }
    .llm-badge.on { background: #06d6a0; color: #022c22; animation: pulse 0.8s infinite alternate; }
    .llm-body { padding: 8px 10px; display: flex; flex-direction: column; gap: 7px; max-height: 55vh; overflow-y: auto; }
    .llm-row { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; }
    .llm-btn {
      flex: 1; padding: 6px 8px; border-radius: 6px; font-weight: 800; font-size: 11.5px;
      background: #2b1b11; border: 1.5px solid #5f4129; color: #f3e6c9; cursor: pointer; text-align: center;
    }
    .llm-btn:hover { filter: brightness(1.15); }
    .llm-btn.primary { background: #e2a634; color: #140d08; border-color: #140d08; }
    .llm-btn.active { background: #06d6a0; color: #022c22; border-color: #140d08; }
    .llm-btn.danger { background: #c8402a; color: #fff; }
    .llm-input {
      width: 100%; padding: 4px 6px; border-radius: 4px; border: 1px solid #5f4129;
      background: #140d08; color: #ffd166; font-size: 11px;
    }
    .llm-log {
      background: rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.12);
      border-radius: 6px; padding: 6px 8px; font-size: 11px; line-height: 1.45;
      max-height: 150px; overflow-y: auto; display: flex; flex-direction: column; gap: 4px;
    }
    .llm-log-item b { color: #ffd166; }
    .llm-log-item em { color: #6fdc8c; font-style: normal; }
    .llm-status { font-size: 11px; color: #4cc9f0; font-weight: 800; min-height: 16px; }
    .lcard.llm-pick {
      outline: 4px solid #06d6a0 !important;
      box-shadow: 0 0 24px #06d6a0 !important;
      transform: translateY(-8px) scale(1.03) !important;
    }
  `;
  document.head.appendChild(style);

  const panel = document.createElement('div');
  panel.className = 'llm-spec';
  panel.innerHTML = `
    <div class="llm-head" id="llm-toggle-min">
      <div>🤖 LLM リアルタイム観戦 <span class="llm-badge" id="llm-state-badge">待機中</span></div>
      <span id="llm-min-icon">▼</span>
    </div>
    <div class="llm-body">
      <div class="llm-status" id="llm-status">準備完了（LM StudioのCORSをONにしてください）</div>
      <div class="llm-row">
        <button class="llm-btn primary" id="llm-toggle">▶ 観戦スタート</button>
        <button class="llm-btn danger" id="llm-reset-start" title="セーブを初期化してゼロから通しで遊ばせます">🔄 最初から通し</button>
      </div>
      <div class="llm-row">
        <span style="font-size:11px;color:#d2bb9c">判断範囲:</span>
        <button class="llm-btn active" data-lmode="hybrid">高速(要所のみLLM)</button>
        <button class="llm-btn" data-lmode="all">完全(全LvUPでLLM)</button>
      </div>
      <div class="llm-row">
        <span style="font-size:11px;color:#d2bb9c">速度:</span>
        <button class="llm-btn" data-lspeed="1">×1</button>
        <button class="llm-btn" data-lspeed="2">×2</button>
        <button class="llm-btn" data-lspeed="4">×4</button>
        <button class="llm-btn" data-lspeed="8">×8</button>
      </div>
      <div class="llm-log" id="llm-log">
        <div class="llm-log-item">ここにLLMの思考理由と行動ログがリアルタイム表示されます。</div>
      </div>
      <div class="llm-row">
        <button class="llm-btn" id="llm-report">📊 バランス診断生成</button>
        <button class="llm-btn" id="llm-export">💾 JSON保存</button>
      </div>
      <input class="llm-input" id="llm-url" value="${lmUrl}" placeholder="http://localhost:1234/v1/chat/completions" />
    </div>
  `;
  document.body.appendChild(panel);

  const statusEl = document.getElementById('llm-status')!;
  const logEl = document.getElementById('llm-log')!;
  const badgeEl = document.getElementById('llm-state-badge')!;
  const toggleBtn = document.getElementById('llm-toggle')!;

  function addLog(title: string, detail: string) {
    const div = document.createElement('div');
    div.className = 'llm-log-item';
    div.innerHTML = `<b>${title}</b>: ${detail}`;
    logEl.prepend(div);
    while (logEl.children.length > 40) logEl.lastChild?.remove();
  }

  function setStatus(msg: string) {
    statusEl.textContent = msg;
  }

  function setActiveState(on: boolean) {
    active = on;
    badgeEl.textContent = on ? '自動プレイ中' : '待機中';
    badgeEl.classList.toggle('on', on);
    toggleBtn.textContent = on ? '⏸ 観戦ストップ' : '▶ 観戦スタート';
    toggleBtn.classList.toggle('active', on);
    if (!on) app.world.hideAim();
  }

  // イベントリスナー
  document.getElementById('llm-toggle-min')!.addEventListener('click', () => {
    panel.classList.toggle('minimized');
    document.getElementById('llm-min-icon')!.textContent = panel.classList.contains('minimized') ? '▲' : '▼';
  });

  toggleBtn.addEventListener('click', () => {
    setActiveState(!active);
  });

  document.getElementById('llm-reset-start')!.addEventListener('click', () => {
    if (!confirm('現在のセーブデータをリセットして、初期状態（Run #1）からLLM通しプレイを開始しますか？')) return;
    app.save = resetSave();
    app.applySettings();
    app.showHub();
    lastRecordedRunCount = 0;
    addLog('🔄 初期化完了', 'ゼロから通しプレイを開始します');
    setActiveState(true);
  });

  panel.querySelectorAll<HTMLElement>('[data-lmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      llmMode = btn.dataset.lmode as 'hybrid' | 'all';
      panel.querySelectorAll('[data-lmode]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  panel.querySelectorAll<HTMLElement>('[data-lspeed]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sp = Number(btn.dataset.lspeed);
      app.timeScale = sp;
      app.hud.setSpeedLabel(sp);
      panel.querySelectorAll('[data-lspeed]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  document.getElementById('llm-url')!.addEventListener('change', (e) => {
    lmUrl = (e.target as HTMLInputElement).value.trim();
    localStorage.setItem('llm_spec_url', lmUrl);
  });

  document.getElementById('llm-export')!.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ save: app.save, telemetry }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `dice_telemetry_runs${app.save.runs}.json`;
    a.click();
  });

  document.getElementById('llm-report')!.addEventListener('click', () => {
    void showBalanceReportModal();
  });

  // ─────────────── LM Studio API 通信 ───────────────
  async function askLlmJson<T>(sys: string, user: string, schemaName: string, schema: Record<string, unknown>): Promise<T | null> {
    const t0 = performance.now();
    setStatus('🧠 LM Studio 思考中...');
    try {
      const res = await fetch(lmUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'local-model',
          temperature: 0.2,
          messages: [
            { role: 'system', content: sys },
            { role: 'user', content: user },
          ],
          response_format: {
            type: 'json_schema',
            json_schema: { name: schemaName, strict: true, schema },
          },
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      let content: string = data.choices?.[0]?.message?.content ?? '{}';
      content = content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      const ms = Math.round(performance.now() - t0);
      setStatus(`✅ 応答完了 (${ms}ms)`);
      return JSON.parse(content) as T;
    } catch (e) {
      setStatus(`⚠️ APIエラー (フォールバック動作): ${e instanceof Error ? e.message : String(e)}`);
      return null;
    }
  }

  // ─────────────── Botの狙い＆カード評価（フォールバック兼ハイブリッド用） ───────────────
  function findBestTarget(g: Game): [number, number] | null {
    let best: Enemy | null = null;
    let bestScore = -Infinity;
    for (const e of g.enemies) {
      if (!e.alive || e.z < -50) continue;
      let score = e.z * 0.3;
      for (const o of g.enemies) {
        if (o !== e && o.alive && Math.abs(o.x - e.x) < 2 && o.z - e.z < 1 && o.z - e.z > -5) score += 1.1;
      }
      if (e.kind === 'shaman' || e.def.rangedStopZ !== undefined) score += 3;
      if (e.def.boss) score += e.def.ai?.shootEvery ? 12 : 4;
      if (e.elite) score += 3;
      if (e.def.kamikaze) score += 2 + Math.max(0, e.z + 15) * 0.3;
      if (e.hp < e.maxHp * 0.3) score -= 1;
      if (score > bestScore) {
        bestScore = score;
        best = e;
      }
    }
    if (!best) return null;
    const dist = Math.hypot(best.x - THROW_ORIGIN.x, best.z - THROW_ORIGIN.z);
    const flight = 0.38 + dist * 0.011;
    const sp = best.state === 'walk' ? best.speed * (1 - best.slow) : 0;
    const single = best.def.heavy || best.def.boss || best.elite || best.kind === 'shaman' || best.def.rangedStopZ !== undefined || best.flying;
    const tz = best.z + sp * flight + (single ? 0 : 0.9);
    return g.clampTarget(best.x + rng.gauss() * 0.7, tz + rng.gauss() * 0.9);
  }

  function heuristicPick(g: Game, cards: string[]): string {
    for (const f of priorityCards) if (cards.includes(f)) return f;
    let best = cards[0];
    let bestScore = -Infinity;
    const hpRatio = g.wallHp / g.stats.wallMaxHp;
    for (const id of cards) {
      const c = CARD_MAP[id];
      const lv = g.owned[id] ?? 0;
      let s = 5;
      if (c.kind === 'evo') s = 35;
      else if (c.kind === 'skill') s = 10 + lv * 1.5;
      else if (id === 'multi') s = 16;
      else if (id === 'power' || id === 'reload') s = 10;
      else if (id === 'wall' || id === 'u_heal') s = hpRatio < 0.45 ? 14 : 4;
      s += rng.range(0, 2);
      if (s > bestScore) {
        bestScore = s;
        best = id;
      }
    }
    return best;
  }

  // ─────────────── 1. ハブ画面でのLLM買い物＆出撃 ───────────────
  async function handleHubPhase() {
    busy = true;
    const save: SaveData = app.save;

    // 実績報酬があれば自動で受け取る
    checkAchievements(save);
    const [claimedN, claimedCoins] = claimAllAchievements(save);
    if (claimedCoins > 0) {
      app.persist();
      app.refreshHub();
      addLog('🏆 実績受取', `${claimedN}件達成 (+${claimedCoins}コイン)`);
      await sleep(500);
    }

    const upList = META_UPGRADES.filter((m) => canBuyUpgrade(save, m.id)).map((m) => {
      const lv = save.upgrades[m.id] ?? 0;
      return `- "${m.id}": ${m.name} (Lv${lv}→${lv + 1}, ${metaCost(m, lv)}コイン) ${stripMarks(m.effect(lv + 1))}`;
    });
    const resList = researchList()
      .filter((r) => canResearch(save, r.id))
      .map((r) => `- "${r.id}": [${r.kind === 'dice' ? 'ダイス' : 'カード'}] ${r.name} (${r.cost}コイン) ${stripMarks(r.desc)}`);

    const unlockedDice = DICE_TYPES.filter((d) => isDiceUnlocked(save, d.id));
    const maxThreat = maxSelectableThreat(save);

    const prompt = `
Run #${save.runs + 1} 開始前のハブ画面です。所持コイン: ${Math.floor(save.coins)} / 最高クリア危険度: ${save.maxThreatCleared}
直前の結果: ${lastRunSummary}

【購入可能な永久強化】
${upList.length ? upList.join('\n') : 'なし'}

【解放可能な研究】
${resList.length ? resList.join('\n') : 'なし'}

【使用可能なダイス】
${unlockedDice.map((d) => `- "\${d.id}": ${d.name} (${stripMarks(d.desc)})`).join('\n')}

所持コイン内で買いたい強化・研究IDの配列(shoppingPlan)、使うダイス(selectedDice)、挑む危険度(0〜${maxThreat})、このランで優先したいカードID(priorityCards、最大8個)を決定してください。
`.trim();

    const validCards = CARDS.filter((c) => c.kind !== 'util').map((c) => c.id);
    const validDice = unlockedDice.map((d) => d.id);

    const decision = await askLlmJson<{
      reason: string;
      shoppingPlan: string[];
      selectedDice: string;
      selectedThreat: number;
      priorityCards: string[];
    }>(
      'あなたは「ダイスボード」を最初から最後まで攻略するAIプレイヤーです。コイン投資とステージ攻略に最適なビルド方針をJSONで出力してください。',
      prompt,
      'hub_decision',
      {
        type: 'object',
        properties: {
          reason: { type: 'string' },
          shoppingPlan: { type: 'array', items: { type: 'string' } },
          selectedDice: { type: 'string', enum: validDice },
          selectedThreat: { type: 'integer', minimum: 0, maximum: maxThreat },
          priorityCards: { type: 'array', items: { type: 'string', enum: validCards } },
        },
        required: ['reason', 'shoppingPlan', 'selectedDice', 'selectedThreat', 'priorityCards'],
        additionalProperties: false,
      },
    );

    const boughtNames: string[] = [];
    if (decision) {
      priorityCards = decision.priorityCards ?? [];
      for (const id of decision.shoppingPlan) {
        if (!active) break;
        if (META_MAP[id] && canBuyUpgrade(save, id)) {
          buyUpgrade(save, id);
          boughtNames.push(META_MAP[id].name);
          app.refreshHub();
          await sleep(220);
        } else if (canResearch(save, id)) {
          buyResearch(save, id);
          boughtNames.push(`研究:${CARD_MAP[id]?.name ?? DICE_MAP[id]?.name ?? id}`);
          app.refreshHub();
          await sleep(280);
        }
      }
      if (isDiceUnlocked(save, decision.selectedDice)) save.selectedDice = decision.selectedDice;
      save.selectedThreat = Math.max(0, Math.min(maxSelectableThreat(save), decision.selectedThreat));
    } else {
      save.selectedThreat = maxSelectableThreat(save);
    }

    // 余ったコインで買えるものがあれば購入
    for (;;) {
      let best: { id: string; kind: 'up' | 'res'; cost: number } | null = null;
      for (const m of META_UPGRADES) {
        if (!canBuyUpgrade(save, m.id)) continue;
        const c = metaCost(m, save.upgrades[m.id] ?? 0);
        if (!best || c < best.cost) best = { id: m.id, kind: 'up', cost: c };
      }
      for (const r of researchList()) {
        if (!canResearch(save, r.id)) continue;
        if (!best || r.cost < best.cost) best = { id: r.id, kind: 'res', cost: r.cost };
      }
      if (!best || best.cost > save.coins) break;
      if (best.kind === 'up') {
        buyUpgrade(save, best.id);
        boughtNames.push(META_MAP[best.id].name);
      } else {
        buyResearch(save, best.id);
        boughtNames.push(`研究:${CARD_MAP[best.id]?.name ?? DICE_MAP[best.id]?.name}`);
      }
    }

    save.endless = false;
    save.daily = false;
    app.persist();
    app.refreshHub();

    addLog(
      `🛒 Run #${save.runs + 1} 準備`,
      `危険度${save.selectedThreat}(${themeOf(save.selectedThreat).name}) / ${DICE_MAP[save.selectedDice]?.name}<br>` +
        `購入: ${boughtNames.length ? boughtNames.join('・') : 'なし'}<br>` +
        `<em>理由: ${decision?.reason ?? '自動選択'}</em>`,
    );

    await sleep(800);
    if (active && app.mode === 'hub') {
      currentRunPicked = new Set();
      nextThrowTime = 0;
      app.startRun();
    }
    busy = false;
  }

  // ─────────────── 2. ラン中のカード選択（3D画面ハイライト付き） ───────────────
  async function handleChoicePhase() {
    const g: Game | null = app.game;
    if (!g || !g.offer) return;
    busy = true;

    const cards = g.offer.cards;
    for (const id of cards) {
      telemetry.cardStats[id] ??= { offered: 0, picked: 0, runs: 0, clears: 0 };
      telemetry.cardStats[id].offered++;
    }

    let pick = cards[0];
    let reason = '事前ビルド方針に基づく高速選択';

    if (llmMode === 'all' || g.offer.chest || g.offer.start) {
      const optionsText = cards
        .map((id) => {
          const c = CARD_MAP[id];
          const cur = g.owned[id] ?? 0;
          return `- "${id}": [${c.kind.toUpperCase()}] ${c.name} (Lv${cur}→${cur + 1}/${c.maxLv}): ${stripMarks(c.desc(cur + 1))}`;
        })
        .join('\n');

      const prompt = `
ステージ: ${themeOf(g.threat).name} (危険度${g.threat}) | Wave ${g.wave}/30 | Lv ${g.level} | ライフ ${Math.round(g.wallHp)}/${g.stats.wallMaxHp}
事前優先方針: ${priorityCards.join(', ') || 'なし'}
所持カード: ${Object.entries(g.owned).map(([k, v]) => `${CARD_MAP[k]?.name}(Lv${v})`).join(', ') || 'なし'}
提示カード:
${optionsText}
`.trim();

      const res = await askLlmJson<{ reason: string; pick: string }>(
        '提示された選択肢から最もクリア確率を高めるカードIDを1つ選んでください。',
        prompt,
        'card_pick',
        {
          type: 'object',
          properties: {
            reason: { type: 'string' },
            pick: { type: 'string', enum: cards },
          },
          required: ['reason', 'pick'],
          additionalProperties: false,
        },
      );

      if (res && cards.includes(res.pick)) {
        pick = res.pick;
        reason = res.reason;
      } else {
        pick = heuristicPick(g, cards);
      }
    } else {
      pick = heuristicPick(g, cards);
      await sleep(220);
    }

    telemetry.cardStats[pick] ??= { offered: 0, picked: 0, runs: 0, clears: 0 };
    telemetry.cardStats[pick].picked++;
    currentRunPicked.add(pick);

    // 画面上のカード要素を光らせてから決定する演出
    const cardEl = app.screens.querySelector(`[data-card="${pick}"],[data-startsel="${pick}"]`) as HTMLElement | null;
    if (cardEl) {
      cardEl.classList.add('llm-pick');
      cardEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    addLog(
      `🃏 W${g.wave} Lv${g.level}`,
      `<b>${CARD_MAP[pick]?.name ?? pick}</b> を選択<br><em>${reason}</em>`,
    );

    await sleep(llmMode === 'all' || g.offer?.chest ? 650 : 280);

    if (active && app.mode === 'choice' && app.game?.phase === 'choice') {
      app.pickCard(pick);
    }
    busy = false;
  }

  // ─────────────── 3. リザルト画面の集計＆次ランへの自動遷移 ───────────────
  async function handleResultPhase() {
    busy = true;
    const g: Game | null = app.game;
    const save: SaveData = app.save;

    if (g && save.runs !== lastRecordedRunCount) {
      lastRecordedRunCount = save.runs;
      const cleared = g.phase === 'victory';
      telemetry.runs++;
      if (cleared) telemetry.clears++;

      for (const id of currentRunPicked) {
        telemetry.cardStats[id] ??= { offered: 0, picked: 0, runs: 0, clears: 0 };
        telemetry.cardStats[id].runs++;
        if (cleared) telemetry.cardStats[id].clears++;
      }

      const totDmg = Object.values(g.dmgBySource).reduce((a, b) => a + (b ?? 0), 0);
      if (totDmg > 0) {
        telemetry.dmgShareCount++;
        for (const [src, val] of Object.entries(g.dmgBySource)) {
          telemetry.dmgShareSum[src] = (telemetry.dmgShareSum[src] ?? 0) + ((val ?? 0) / totDmg) * 100;
        }
      }

      let killer = 'なし';
      if (!cleared) {
        const wKey = `危険度${g.threat}_W${g.wave}`;
        telemetry.deathsByWave[wKey] = (telemetry.deathsByWave[wKey] ?? 0) + 1;
        const top = g.enemies.filter((e) => e.alive).sort((a, b) => b.maxHp - a.maxHp)[0];
        killer = top ? ENEMIES[top.kind].name : '自爆/時間切れ';
        telemetry.deathsByEnemy[killer] = (telemetry.deathsByEnemy[killer] ?? 0) + 1;
      } else {
        telemetry.milestones[`危険度${g.threat}クリア`] ??= `Run #${save.runs} (${Math.round(save.playTime / 60)}分)`;
      }

      lastRunSummary = `危険度${g.threat} → ${cleared ? 'クリア!' : `W${g.wave}敗北(原因:${killer})`}`;
      addLog(`🏁 Run #${save.runs} 終了`, lastRunSummary);
    }

    // 最終ステージクリア演出が出ている場合は自動で閉じる
    document.querySelector<HTMLElement>('.finale-ok')?.click();

    await sleep(2200);
    if (active && app.mode === 'result') {
      app.endToHub();
    }
    busy = false;
  }

  // ─────────────── 4. バランス診断レポート生成モーダル ───────────────
  async function showBalanceReportModal() {
    const cardLines = Object.entries(telemetry.cardStats)
      .filter(([, s]) => s.offered >= 2)
      .map(([id, s]) => {
        const c = CARD_MAP[id];
        const pickRate = Math.round((s.picked / s.offered) * 100);
        const winRate = s.runs > 0 ? Math.round((s.clears / s.runs) * 100) : 0;
        return `- ${c?.name ?? id}(${id}): 選択率${pickRate}% (${s.picked}/${s.offered}) / 所持クリア率${winRate}% (${s.clears}/${s.runs})`;
      })
      .join('\n');

    const dmgLines = Object.entries(telemetry.dmgShareSum)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `- ${k}: ${(v / Math.max(1, telemetry.dmgShareCount)).toFixed(1)}%`)
      .join('\n');

    const prompt = `
以下はリアルタイム観戦で収集した ${telemetry.runs} ラン（クリア${telemetry.clears}回）の統計です。
- 到達マイルストーン: ${JSON.stringify(telemetry.milestones)}
- 敗北Wave分布: ${JSON.stringify(telemetry.deathsByWave)}
- 敗北時の主な敵: ${JSON.stringify(telemetry.deathsByEnemy)}
- ダメージ内訳平均:\n${dmgLines}
- カード別統計:\n${cardLines}

これに基づき、1.進行ペースと強化コスト(src/config/balance.ts)、2.強すぎる/弱すぎるカードの数値変更案(src/config/cards.ts)、3.理不尽な敵・ボスの調整案(src/config/enemies.ts) を具体的に提案してください。
`.trim();

    const res = await askLlmJson<{ report: string }>(
      'あなたはゲームバランスデザイナーです。実測テレメトリから具体的な数値改善案を提示してください。',
      prompt,
      'balance_advice',
      {
        type: 'object',
        properties: { report: { type: 'string' } },
        required: ['report'],
        additionalProperties: false,
      },
    );

    const text = res?.report ?? 'データの取得または生成に失敗しました。';
    const modal = document.createElement('div');
    modal.className = 'modal-layer';
    modal.style.zIndex = '10000';
    modal.innerHTML = `
      <div class="modal modal-box" style="max-width:600px;max-height:80vh;display:flex;flex-direction:column">
        <h2>📊 AIバランス診断レポート</h2>
        <pre style="flex:1;overflow:auto;white-space:pre-wrap;font-size:12px;line-height:1.5;background:rgba(0,0,0,0.4);padding:10px;border-radius:6px;color:#fff6e6">${text}</pre>
        <div class="modal-actions">
          <button class="btn-main gold" id="llm-close-rep">閉じる</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('llm-close-rep')!.addEventListener('click', () => modal.remove());
  }

  // ─────────────── メイン監視＆投擲ループ ───────────────
  setInterval(() => {
    // 初回起動時の「前回のゲームが途中です」モーダルが出ていたら自動で処理
    if (active) {
      const modalOk = app.screens.querySelector('[data-act="modal-ok"]') as HTMLElement | null;
      if (modalOk) {
        modalOk.click();
        return;
      }
    }

    if (!active || busy) return;

    if (app.mode === 'hub') {
      void handleHubPhase();
      return;
    }

    if (app.mode === 'choice' && app.game?.phase === 'choice') {
      void handleChoicePhase();
      return;
    }

    if (app.mode === 'result') {
      void handleResultPhase();
      return;
    }

    // 戦闘中（3D画面でのエイム表示＆投擲）
    if (app.mode === 'run' && app.game && app.game.phase === 'playing') {
      const g: Game = app.game;
      if (g.enemies.length === 0) {
        app.world.hideAim();
        return;
      }

      // 投げる少し前に狙っている場所へエイムリングを表示（観戦しやすくする）
      if (g.canThrow() && g.time >= nextThrowTime - 0.18 && !aimPreview) {
        aimPreview = findBestTarget(g);
        if (aimPreview) {
          app.world.showAim(aimPreview[0], aimPreview[1], g.stats.dicePerThrow, g.stats.size, true);
        }
      }

      if (g.time >= nextThrowTime && g.canThrow()) {
        const target = aimPreview ?? findBestTarget(g);
        aimPreview = null;
        if (target) {
          app.tryThrow(target[0], target[1]);
          setTimeout(() => app.world.hideAim(), 120);
          nextThrowTime = g.time + 0.48 * rng.range(0.85, 1.2);
        }
      }
    }
  }, 50);
}