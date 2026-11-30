import {join} from 'node:path';
process.env.QUEST_DATA ||=join(process.env.LOCALAPPDATA,'Kochavit','data');
const {provision}=await import('./operator.mjs');
console.log('Account: owner\nPrivate operator key (save now): '+provision());
