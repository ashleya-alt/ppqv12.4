import assert from 'node:assert/strict';
import { CAMPAIGNS } from '../src/data/campaigns';
import { initGame,isChoiceAvailable } from '../src/game/gameLogic';
import { resolveV11 } from '../src/game/resolveV11';
const enc=CAMPAIGNS.fitness.find(e=>e.id==='f_conversion')!;
assert.ok(enc.flavor.startsWith('Payments are live'));
for(const flags of [[],['on_buyrate'],['on_buyrate','premature_buyrate'],['on_buyrate','buy_rate_ready'],['on_buyrate','split_model'],['premature_buyrate','buy_rate_ready']]){
 const gs={...initGame('fitness'),flags};const buy=flags.includes('on_buyrate');const c=enc.choices[1];
 assert.equal(isChoiceAvailable(gs,c),!buy);
 assert.equal(!c.hidden||isChoiceAvailable(gs,c),!buy);
 for(const i of [0,2])for(const ok of [false,true]){
  const r=resolveV11(gs,enc,i,ok,x=>x)!;
  assert.equal(Object.hasOwn(r.counterfactuals,1),!buy);
  assert.equal(r.outcome.addFlag?.includes('on_buyrate')||false,false);
 }
 if(!buy)assert.match(resolveV11(gs,enc,1,true,x=>x)!.outcome.msg,/renegotiate the split/);
 console.log('PASS Conversion Forge gating and debrief: '+(flags.join(', ')||'rev share'));
}
console.log('PASS 6 Conversion Forge state fixtures; both other choices and successful/failed outcomes checked. Not browser playthroughs.');
