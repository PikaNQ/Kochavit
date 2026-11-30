import {dateKey} from './bank.mjs';
export function migrateAccounting(db){
 db.exec('BEGIN IMMEDIATE');
 try{
 db.exec(`CREATE TABLE IF NOT EXISTS income_reversals(debit INTEGER REFERENCES ledger(id),income INTEGER REFERENCES ledger(id),amount INTEGER NOT NULL CHECK(amount>0),PRIMARY KEY(debit,income));
 CREATE TABLE IF NOT EXISTS manual_income(id INTEGER PRIMARY KEY REFERENCES ledger(id));
 CREATE INDEX IF NOT EXISTS reversal_income ON income_reversals(income);
 INSERT INTO ledger(child,delta,reason,source) SELECT child,-sum(delta),'איפוס יתרה שלילית קודמת','repair:073:'||child||':'||max(id) FROM ledger GROUP BY child HAVING sum(delta)<0;`);
 db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}
}
export const netIncome="x.delta - COALESCE((SELECT sum(amount) FROM income_reversals WHERE income=x.id),0)";
export function category(row){
 const type=row.source?.split(':')[0];
 if(type==='manual')return row.delta>0?'manual':'correction';
 if(type==='submission')return 'task';
 if(type==='order')return 'purchase';
 if(type==='refund')return 'refund';
 if(type==='saving')return 'saving';
 if(type==='repair')return 'repair';
 return row.delta>0?'bonus':'correction';
}
export function incomePeriods(rows,zone,now=new Date()){
 const today=dateKey(now,zone),start=new Date(today+'T12:00Z');
 start.setUTCDate(start.getUTCDate()-start.getUTCDay());
 const first=start.toISOString().slice(0,10),empty=()=>({today:0,week:0,month:0});
 const family=empty(),children={};
 for(const row of rows){
   if(!row.isIncome)continue;
   const day=dateKey(new Date(row.created.replace(' ','T')+'Z'),zone);
   if(day>today)continue;
   const child=children[row.child]??=empty();
   for(const totals of [child,family]){
     if(day===today)totals.today+=row.net;
     if(day>=first)totals.week+=row.net;
     if(day.slice(0,7)===today.slice(0,7))totals.month+=row.net;
   }
 }
 return {family,children};
}
