import assert from 'node:assert/strict';
import { CAMPAIGNS } from '../src/data/campaigns';
import { initGame, isChoiceAvailable } from '../src/game/gameLogic';
const cases = [
  {name:'rev share',stage:1,flags:[]},
  {name:'optimized rev share',stage:1.5,flags:[]},
  {name:'qualified buy rate',stage:2,flags:['on_buyrate','buy_rate_ready']},
  {name:'premature buy rate',stage:2,flags:['on_buyrate','premature_buyrate']},
  {name:'segmented buy rate',stage:2.5,flags:['on_buyrate','buy_rate_ready']},
  {name:'existing split',stage:2,flags:['on_buyrate','split_model','premature_buyrate']},
  {name:'reverted rev share with historical flags',stage:1.5,flags:['premature_buyrate','reverted_from_buyrate','buy_rate_ready']},
];
let checked=0;
for(const [pid,id,buyIdx,revIdx] of [['fitness','f_renewal',1,0],['property','p_renewal',0,1]] as const){
 const enc=CAMPAIGNS[pid].find(e=>e.id===id)!;
 for(const c of cases){const gs={...initGame(pid),stage:c.stage,flags:c.flags};const buy=c.flags.includes('on_buyrate');const split=c.flags.includes('split_model');const wholeBookBuy=buy&&!split;
 const visible=(i:number)=>!enc.choices[i].hidden||isChoiceAvailable(gs,enc.choices[i]);
 assert.equal(isChoiceAvailable(gs,enc.choices[buyIdx]),wholeBookBuy);
 assert.equal(visible(buyIdx),wholeBookBuy);
 for(const i of [revIdx,3]){assert.equal(isChoiceAvailable(gs,enc.choices[i]),!buy);assert.equal(visible(i),!buy);}
 assert.equal(isChoiceAvailable(gs,enc.choices[4]),buy,'Prospective or continuing split option follows live buy-rate state');
 if(split)assert.equal(visible(buyIdx),false,'Existing split must not render an ordinary whole-book buy-rate renewal');
 assert.ok(enc.choices.some((_,i)=>visible(i)&&isChoiceAvailable(gs,enc.choices[i])));
 checked++;console.log(`PASS ${pid}: ${c.name}`);
 }
}
assert.ok(!CAMPAIGNS.restaurant.find(e=>e.id==='r_renewal')!.choices.some(c=>/rev share/i.test(c.label)));
console.log(`PASS ${checked} renewal-state cases; OrderOS has no rev-share renewal. These are gating fixtures, not browser playthroughs.`);
