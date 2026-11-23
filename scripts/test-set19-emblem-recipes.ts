import assert from 'node:assert/strict';
import { SET19_EMBLEMS } from '../src/lib/adapters/set19-ground-truth';
const expected: Record<string, string[]> = { Pentakill:['Spatula','BFSword'], Classical:['Spatula','RecurveBow'], KDA:['Spatula','NeedlesslyLargeRod'], BeachPop:['Spatula','TearOfTheGoddess'], Heartsteel:['Spatula','ChainVest'], IonicSpark:['Spatula','NegatronCloak'], Illbeats:['Spatula','GiantsBelt'], Rock:['Spatula','SparringGloves'], Hitmaker:['FryingPan','BFSword'], Swiftstriker:['FryingPan','RecurveBow'], Arcanist:['FryingPan','NeedlesslyLargeRod'], Prodigy:['FryingPan','TearOfTheGoddess'], Bodyguard:['FryingPan','ChainVest'], Slayer:['FryingPan','NegatronCloak'], Frontman:['FryingPan','GiantsBelt'], Renegade:['FryingPan','SparringGloves'] };
assert.equal(SET19_EMBLEMS.length,16);
for (const e of SET19_EMBLEMS) { const key=e.id.replace('TFT19_Item_','').replace('EmblemItem',''); assert.deepEqual(e.composition,expected[key].map(x=>'TFT_Item_'+x)); }
console.log('16 emblem recipes verified');
