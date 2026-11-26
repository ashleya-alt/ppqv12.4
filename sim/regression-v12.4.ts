import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CAMPAIGNS } from '../src/data/campaigns';
import { pricingModelObj, stageObj } from '../src/data/constants';
import { applyOutcome, calculateFinalScore, initGame, isChoiceAvailable } from '../src/game/gameLogic';
import { isActive, nextActiveIdx, resolveChoice } from '../src/game/resolveChoice';
import { GameState } from '../src/types';

let checks = 0;
function check(name: string, fn: () => void) {
  fn(); checks += 1; console.log('✓ ' + name);
}
function encounter(pid: string, id: string) {
  const index = CAMPAIGNS[pid].findIndex(e => e.id === id);
  assert.ok(index >= 0, `missing ${pid}/${id}`);
  return { index, enc: CAMPAIGNS[pid][index] };
}
function stateAt(pid: string, id: string, patch: Partial<GameState> = {}): GameState {
  const { index } = encounter(pid, id);
  return { ...initGame(pid), phase: 'encounter', currentEncIdx: index, ...patch };
}
function transition(pid: string, id: string, choice: number, patch: Partial<GameState> = {}, total?: number) {
  const before = stateAt(pid, id, { ...patch, choiceIdx: choice });
  const result = resolveChoice(before, choice, total);
  const after = applyOutcome(before, result, choice, total === undefined ? undefined : 1, total);
  return { before, result, after };
}
function continueAt(gs: GameState, id: string, choice: number, total?: number): GameState {
  const before = { ...gs, phase: 'encounter' as const, currentEncIdx: encounter(gs.platformId, id).index, choiceIdx: choice };
  return applyOutcome(before, resolveChoice(before, choice, total), choice, total === undefined ? undefined : 1, total);
}
function nextId(gs: GameState): string | undefined {
  const idx = nextActiveIdx(gs.platformId, gs, gs.currentEncIdx);
  return idx < 0 ? undefined : CAMPAIGNS[gs.platformId][idx].id;
}
function availableIndices(gs: GameState, id: string): number[] {
  const enc = encounter(gs.platformId, id).enc;
  return enc.choices.map((c, i) => isChoiceAvailable(gs, c) ? i : -1).filter(i => i >= 0);
}
function assertCounterfactualsWereAvailable(before: GameState, id: string, after: GameState) {
  const available = new Set(availableIndices(before, id));
  for (const key of Object.keys(after.counterfactuals)) assert.ok(available.has(Number(key)), `${id} leaked unavailable counterfactual ${key}`);
}
const maxed = { trust: 100, techCred: 100, execAccess: 100, productMastery: 100 };

check('all seven risky launch routes mark actual unproven launches and create permanent history', () => {
  const routes: Array<[string,string,number,Partial<GameState>,number|undefined]> = [
    ['fitness','f_convert',2,{flags:['facilitate_only']},undefined],
    ['fitness','f_whitelabel',2,{stage:1,flags:[]},undefined],
    ['fitness','f_crucible',0,{stage:1.5,flags:[]},0],
    ['fitness','f_harvest',3,{stage:1.5,flags:[]},undefined],
    ['fitness','f_rival',2,{stage:1.5,flags:[]},undefined],
    ['property','p_crossroads',2,{stage:1.5,flags:[]},undefined],
    ['property','p_crucible',0,{stage:1.5,flags:[]},0],
  ];
  for (const [pid,id,choice,patch,total] of routes) {
    const { after } = transition(pid,id,choice,patch,total);
    assert.equal(after.stage,2,`${id} did not switch to buy rate`);
    assert.ok(after.flags.includes('on_buyrate'),`${id} missing on_buyrate`);
    assert.ok(after.flags.includes('premature_buyrate'),`${id} missing premature_buyrate`);
    assert.ok(after.flags.includes('premature_buyrate_history'),`${id} missing permanent history`);
  }
});

check('authored successful/assessed routes keep dice semantics and only actual premature transitions create history', () => {
  const fitSuccess = transition('fitness','f_crucible',0,{stage:1.5,flags:[]},99).after;
  assert.ok(fitSuccess.flags.includes('buy_rate_ready'));
  assert.equal(fitSuccess.flags.includes('premature_buyrate_history'),false);

  const rentFragile = transition('property','p_crucible',0,{stage:1.5,flags:[]},99).after;
  assert.ok(rentFragile.flags.includes('premature_buyrate'));
  assert.ok(rentFragile.flags.includes('premature_buyrate_history'));

  const rentReady = transition('property','p_crucible',0,{stage:1.5,flags:['readiness_roadmap']},99).after;
  assert.ok(rentReady.flags.includes('buy_rate_ready'));
  assert.equal(rentReady.flags.includes('premature_buyrate_history'),false);

  const attemptedOnly = transition('fitness','f_crucible',1,{stage:1.5,flags:[],minigame:{picks:[0,0,0,0],correct:0}},-50).after;
  assert.equal(attemptedOnly.flags.includes('on_buyrate'),false);
  assert.equal(attemptedOnly.flags.includes('premature_buyrate_history'),false);
});

check('permanent premature-launch score cap uses subtotal, adjustment, final total, and rank without raising low scores', () => {
  const high = { ...initGame('fitness'), stats:maxed, revenue:9999999, journey:4, flags:['premature_buyrate_history'] };
  const capped = calculateFinalScore(high);
  assert.ok(capped.subtotal >= 510);
  assert.equal(capped.total,509);
  assert.equal(capped.capAdjustment,509-capped.subtotal);
  assert.equal(capped.rank.title,'Champion');
  assert.match(capped.capReason || '',/permanently caps the final score at 509/);

  const low = calculateFinalScore({ ...initGame('fitness'), flags:['premature_buyrate_history'] });
  assert.equal(low.subtotal,160);
  assert.equal(low.capAdjustment,0);
  assert.equal(low.total,160);
  assert.ok(low.capReason);

  const legitimate = calculateFinalScore({ ...high, flags:['on_buyrate','buy_rate_ready'] });
  assert.equal(legitimate.capAdjustment,0);
  assert.equal(legitimate.total,legitimate.subtotal);
  assert.equal(legitimate.rank.title,'Legendary Strategist');

  const inheritedOrderOS = calculateFinalScore({ ...initGame('restaurant'), stats:maxed, revenue:9999999, journey:4 });
  assert.equal(inheritedOrderOS.capAdjustment,0);
  assert.equal(inheritedOrderOS.rank.title,'Legendary Strategist');
});

check('history survives segmented recovery, split, and full reversion', () => {
  const launch = transition('fitness','f_whitelabel',2,{stage:1,flags:[]}).after;
  const segmented = transition('fitness','f_harvest',4,{stage:launch.stage,flags:launch.flags}).after;
  assert.equal(segmented.stage,2.5);
  assert.ok(segmented.flags.includes('premature_buyrate_history'));
  assert.equal(segmented.flags.includes('buy_rate_ready'),false);

  const split = transition('fitness','f_margin_crisis',3,{stage:launch.stage,flags:launch.flags}).after;
  assert.ok(split.flags.includes('split_model'));
  assert.ok(split.flags.includes('premature_buyrate_history'));

  const reverted = transition('fitness','f_reckoning',2,{stage:launch.stage,flags:launch.flags}).after;
  assert.equal(reverted.flags.includes('on_buyrate'),false);
  assert.ok(reverted.flags.includes('premature_buyrate_history'));
  const capped = calculateFinalScore({ ...reverted, stats:maxed, revenue:9999999, journey:4 });
  assert.equal(capped.total,509);
});

check('FitStack split recovery suppresses repeat Wyrm and renews both books without whole-book buy renewal', () => {
  const split = transition('fitness','f_margin_crisis',3,{stage:2,flags:['on_buyrate','premature_buyrate']}).after;
  const wyrm = encounter('fitness','f_reckoning').enc;
  assert.equal(wyrm.conditional!(split),false);
  const renewal = encounter('fitness','f_renewal').enc;
  const renewalState = { ...split, currentEncIdx:encounter('fitness','f_renewal').index, phase:'encounter' as const };
  assert.equal(isChoiceAvailable(renewalState,renewal.choices[1]),false);
  assert.equal(isChoiceAvailable(renewalState,renewal.choices[4]),true);
  const continued = transition('fitness','f_renewal',4,{stage:split.stage,flags:split.flags}).after;
  assert.match(continued.resultMsg,/existing split model renews as designed/i);
  assert.match(continued.resultMsg,/front book continues on Rev Share 2\.0/i);
  assert.match(continued.resultMsg,/back book continues on repaired buy rate/i);
  assert.equal(continued.flags.filter(f=>f==='split_model').length,1);
});

check('First Harvest remediation resolves the recovery predicate without claiming readiness and distinguishes split back book', () => {
  const repaired = transition('fitness','f_harvest',4,{stage:2,flags:['on_buyrate','premature_buyrate']}).after;
  assert.equal(repaired.stage,2.5);
  assert.equal(repaired.flags.includes('buy_rate_ready'),false);
  assert.equal(encounter('fitness','f_reckoning').enc.conditional!(repaired),false);
  assert.match(repaired.resultMsg,/segmented pricing/i);

  const split = transition('fitness','f_harvest',4,{stage:2,flags:['on_buyrate','premature_buyrate','split_model']}).after;
  assert.equal(split.stage,2);
  assert.ok(split.flags.includes('split_model'));
  assert.match(split.resultMsg,/buy-rate back book/i);
  assert.match(split.resultMsg,/front book stays unchanged/i);
});

check('RentFlow Cost of Power is model-aware with a truthful fallback and split back-book copy', () => {
  const enc = encounter('property','p_cost').enc;
  const rev = stateAt('property','p_cost',{stage:1.5,flags:[]});
  assert.deepEqual(availableIndices(rev,'p_cost'),[1,2]);
  const revOutcome = transition('property','p_cost',1,{stage:1.5,flags:[]}).after;
  assert.match(revOutcome.resultMsg,/Rev Share 2\.0 split improves/);
  assert.doesNotMatch(revOutcome.resultMsg,/RentFlow raised card rates/i);

  const buy = stateAt('property','p_cost',{stage:2,flags:['on_buyrate']});
  assert.deepEqual(availableIndices(buy,'p_cost'),[0,2]);
  const buyOutcome = transition('property','p_cost',0,{stage:2,flags:['on_buyrate']}).after;
  assert.equal(buyOutcome.stage,2.5);
  assert.match(buyOutcome.resultMsg,/live buy-rate book/i);

  const split = transition('property','p_cost',0,{stage:2,flags:['on_buyrate','split_model','premature_buyrate']}).after;
  assert.match(split.resultMsg,/buy-rate back book/i);
  assert.match(split.resultMsg,/Rev Share 2\.0 front book remains/i);
  assert.ok(split.flags.includes('split_model'));
  assert.equal(enc.choices[0].hidden,true);
  assert.equal(enc.choices[1].hidden,true);
});

check('RentFlow recovered paths reach Cost of Power through real nextActiveIdx progression while unresolved buy rate skips it', () => {
  const cost = encounter('property','p_cost').enc;
  const launch = transition('property','p_crossroads',2,{stage:1.5,flags:[]}).after;
  assert.equal(nextId(launch),'p_technical');
  assert.equal(isActive(cost,launch),false,'fresh unresolved launch must exclude Cost of Power');

  const technical = continueAt(launch,'p_technical',0);
  assert.equal(nextId(technical),'p_margin_crisis');

  const segmented = continueAt(technical,'p_margin_crisis',0);
  assert.equal(segmented.stage,2.5);
  assert.equal(isActive(cost,segmented),true);
  assert.equal(nextId(segmented),'p_cost');

  const reverted = continueAt(technical,'p_margin_crisis',1);
  assert.equal(nextId(reverted),'p_crucible');
  const held = continueAt(reverted,'p_crucible',2);
  assert.equal(held.flags.includes('on_buyrate'),false);
  assert.equal(isActive(cost,held),true);
  assert.equal(nextId(held),'p_cost');

  const split = continueAt(technical,'p_margin_crisis',3);
  assert.ok(split.flags.includes('split_model'));
  assert.equal(isActive(cost,split),true);
  assert.equal(nextId(split),'p_cost');

  const unresolved = continueAt(technical,'p_margin_crisis',2);
  assert.equal(unresolved.stage,2);
  assert.ok(unresolved.flags.includes('on_buyrate'));
  assert.equal(isActive(cost,unresolved),false);
  assert.equal(nextId(unresolved),'p_expansion');
});

check('RentFlow split renewal continues both books and excludes ordinary whole-book buy rate', () => {
  const enc = encounter('property','p_renewal').enc;
  const gs = stateAt('property','p_renewal',{stage:2,flags:['on_buyrate','premature_buyrate','split_model']});
  assert.equal(isChoiceAvailable(gs,enc.choices[0]),false);
  assert.equal(isChoiceAvailable(gs,enc.choices[4]),true);
  const after = transition('property','p_renewal',4,{stage:2,flags:gs.flags}).after;
  assert.match(after.resultMsg,/existing split model renews as designed/i);
  assert.match(after.resultMsg,/front book continues on Rev Share 2\.0/i);
  assert.match(after.resultMsg,/back book continues on repaired dual-rail buy rate/i);
});

check('Adyen comparison and concession name the current model without undocumented migration', () => {
  const cases = [
    {name:'rev',stage:1.5,flags:[],phrase:/current Rev Share 2\.0 economics/},
    {name:'buy',stage:2,flags:['on_buyrate'],phrase:/current buy-rate economics and operating model/},
    {name:'segmented',stage:2.5,flags:['on_buyrate'],phrase:/current buy-rate economics and operating model/},
    {name:'split',stage:2,flags:['on_buyrate','split_model'],phrase:/current split model: Rev Share 2\.0 on the front book and dual-rail buy rate on the back book/},
    {name:'reverted',stage:1.5,flags:['premature_buyrate','reverted_from_buyrate'],phrase:/current Rev Share 2\.0 economics/},
  ];
  for (const c of cases) {
    const defense = transition('property','p_adyen',0,{stage:c.stage,flags:c.flags},99).after;
    assert.match(defense.resultMsg,c.phrase,`${c.name} comparison`);
    assert.equal(defense.stage,c.stage);
    const concession = transition('property','p_adyen',2,{stage:c.stage,flags:c.flags}).after;
    assert.equal(concession.stage,c.stage);
    if (c.flags.includes('split_model')) assert.match(concession.resultMsg,/existing split model/);
    else if (c.flags.includes('on_buyrate')) assert.match(concession.resultMsg,/current buy rate/);
    else assert.match(concession.resultMsg,/current Rev Share 2\.0 split/);
  }
});

check('OrderOS renewals require earned IC++, preserve Imperial prerequisites, and hide buy-rate choices on IC++', () => {
  const enc = encounter('restaurant','r_renewal').enc;
  const inherited = stateAt('restaurant','r_renewal',{stage:2.5,flags:['defended'],companions:['sa','tam','proserv']});
  assert.equal(isChoiceAvailable(inherited,enc.choices[0]),false);
  assert.equal(isChoiceAvailable(inherited,enc.choices[1]),true);
  assert.equal(isChoiceAvailable(inherited,enc.choices[2]),false);
  assert.equal(isChoiceAvailable(inherited,enc.choices[3]),true);
  assert.equal(enc.choices[0].hidden,true);

  const icpp = stateAt('restaurant','r_renewal',{stage:3,flags:['on_icpp','defended'],companions:['sa','tam','proserv']});
  assert.equal(isChoiceAvailable(icpp,enc.choices[0]),true);
  assert.equal(isChoiceAvailable(icpp,enc.choices[1]),false);
  assert.equal(isChoiceAvailable(icpp,enc.choices[2]),true);
  assert.equal(isChoiceAvailable(icpp,enc.choices[3]),false);

  const noDefense = stateAt('restaurant','r_renewal',{stage:3,flags:['on_icpp'],companions:['sa','tam','proserv']});
  assert.equal(isChoiceAvailable(noDefense,enc.choices[2]),false);
});

check('OrderOS raid receipts name only the pricing model actually earned', () => {
  const inherited = transition('restaurant','r_raid',0,{stage:2,flags:[]},99).after;
  assert.match(inherited.resultMsg,/inherited blended buy-rate economics/i);
  assert.doesNotMatch(inherited.resultMsg,/earned IC\+\+/i);
  const segmented = transition('restaurant','r_raid',0,{stage:2.5,flags:[]},99).after;
  assert.match(segmented.resultMsg,/segmented buy-rate pricing/i);
  const icpp = transition('restaurant','r_raid',0,{stage:3,flags:['on_icpp']},99).after;
  assert.match(icpp.resultMsg,/earned IC\+\+/i);
});

check('FitStack live-buy-rate Rival choices 0 and 3 retain each other as decision-time Roads Not Taken alternatives', () => {
  for (const choice of [0,3]) {
    const { before, after } = transition('fitness','f_rival',choice,{stage:2,flags:['on_buyrate']},99);
    assert.deepEqual(availableIndices(before,'f_rival'),[0,3]);
    assertCounterfactualsWereAvailable(before,'f_rival',after);
    const counterpart = choice === 0 ? 3 : 0;
    assert.ok(after.counterfactuals[counterpart],`choice ${choice} missing counterpart ${counterpart}`);
    assert.deepEqual(Object.keys(after.counterfactuals).map(Number).sort(),[0,3]);
  }

  const revShare = transition('fitness','f_rival',0,{stage:1.5,flags:[]},99);
  assert.deepEqual(availableIndices(revShare.before,'f_rival'),[0,1,2]);
  assert.equal(revShare.after.counterfactuals[3],undefined,'buy-rate hold must stay filtered on rev share');
});

check('counterfactuals are filtered against decision-time prerequisites across all affected campaigns', () => {
  const scenarios: Array<[string,string,number,Partial<GameState>,number|undefined]> = [
    ['fitness','f_harvest',0,{stage:1.5,flags:[]},undefined],
    ['fitness','f_harvest',4,{stage:2,flags:['on_buyrate','premature_buyrate']},undefined],
    ['fitness','f_rival',0,{stage:1.5,flags:[]},99],
    ['fitness','f_rival',3,{stage:2,flags:['on_buyrate']},99],
    ['fitness','f_renewal',0,{stage:1.5,flags:[]},undefined],
    ['fitness','f_renewal',4,{stage:2,flags:['on_buyrate','split_model','premature_buyrate']},undefined],
    ['property','p_cost',1,{stage:1.5,flags:[]},undefined],
    ['property','p_cost',0,{stage:2,flags:['on_buyrate']},undefined],
    ['property','p_renewal',1,{stage:1.5,flags:[]},undefined],
    ['property','p_renewal',4,{stage:2,flags:['on_buyrate','split_model','premature_buyrate']},undefined],
    ['restaurant','r_renewal',1,{stage:2.5,flags:[]},undefined],
    ['restaurant','r_renewal',0,{stage:3,flags:['on_icpp']},undefined],
  ];
  for (const [pid,id,choice,patch,total] of scenarios) {
    const { before, after } = transition(pid,id,choice,patch,total);
    assertCounterfactualsWereAvailable(before,id,after);
  }
});

check('historical readiness no longer boosts a reverted rev-share renewal', () => {
  const plain = resolveChoice(stateAt('fitness','f_renewal',{stage:1.5,flags:[]}),0).outcome.rev;
  const stale = resolveChoice(stateAt('fitness','f_renewal',{stage:1.5,flags:['buy_rate_ready','reverted_from_buyrate']}),0).outcome.rev;
  assert.equal(stale,plain);
});

check('split pricing display helper labels both books while inherited and reverted models retain stage labels', () => {
  const split = pricingModelObj(2,['on_buyrate','split_model']);
  assert.equal(split.title,'Split: Rev Share 2.0 front book + Buy Rate back book');
  assert.equal(split.tag,'Split');
  assert.equal(pricingModelObj(2.5,['on_buyrate','split_model']).title,split.title);

  const inherited = pricingModelObj(2,initGame('restaurant').flags);
  assert.deepEqual(inherited,stageObj(2));
  assert.equal(inherited.title,'Buy Rate (Blended)');
  const reverted = pricingModelObj(1.5,['premature_buyrate','premature_buyrate_history','reverted_from_buyrate']);
  assert.deepEqual(reverted,stageObj(1.5));
  assert.equal(reverted.title,'Rev Share 2.0');
});

check('all current-state pricing display surfaces use the split-aware helper while the initial briefing stays stage-based', () => {
  const components = fs.readFileSync('src/components/index.tsx','utf8');
  const app = fs.readFileSync('src/App.tsx','utf8');
  assert.equal((components.match(/pricingModelObj\(gs\.stage,gs\.flags\)/g) || []).length,3,'ResultPanel, Sidebar, and EndScreen must use helper');
  assert.equal((app.match(/pricingModelObj\(gs\.stage,gs\.flags\)/g) || []).length,1,'App header must use helper');
  assert.doesNotMatch(components,/stageObj\(gs\.stage\)/);
  assert.doesNotMatch(app,/stageObj\(gs\.stage\)/);
  assert.match(components,/stageObj\(plat\.startStage\)/,'initial briefing must keep platform start-stage label');
});

check('end screen visibly explains subtotal, zero-or-negative cap adjustment, and final total', () => {
  const ui = fs.readFileSync('src/components/index.tsx','utf8');
  assert.match(ui,/Score subtotal/);
  assert.match(ui,/Premature buy-rate history cap adjustment/);
  assert.match(ui,/No points are removed because the subtotal is already at or below the cap/);
  assert.match(ui,/Final score/);
});

console.log(`\nV12.4 regression suite passed: ${checks} checks.`);
