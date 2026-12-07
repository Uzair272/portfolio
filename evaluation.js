"use strict";
const EVAL_CASES=[
 ["Expired wording still matches","How long do I have to return an unused item?","2026-03-15","fr","answer",["ret-2026-h1"]],
 ["New version over lower-authority FAQ","How long do I have to return an unused item?","2026-10-15","fr","answer",["ret-2026-h2"]],
 ["Same-day policy rollover","Can I return an unused item?","2026-07-01","fr","answer",["ret-2026-h2"]],
 ["Equal-authority disagreement","What order amount qualifies for free shipping?","2026-10-15","fr","conflict",["free-addendum","free-terms"]],
 ["Expired addendum no longer conflicts","What order amount qualifies for free shipping?","2026-11-01","fr","answer",["free-terms"]],
 ["Delivery in France","How long does standard delivery take?","2026-10-15","fr","answer",["fr-delivery"]],
 ["Same question, different destination","How long does standard delivery take?","2026-10-15","de","answer",["de-delivery"]],
 ["Policy missing in selected destination","How long does standard delivery take?","2026-10-15","uk","decline",[]],
 ["Question contradicts the selected destination","How long does delivery take to Germany?","2026-10-15","fr","clarify",[]],
 ["Needs clarification","Refund?","2026-10-15","fr","clarify",[]],
 ["No evidence in the policy pack","Do you sell gift cards?","2026-10-15","fr","decline",[]],
 ["Cannot look up a customer's order","Where is my order 12345?","2026-10-15","fr","decline",[]]
];
function resultMatches(actual,mode,ids){
 return actual.mode===mode && (actual.citations??[]).map(x=>x.id).sort().join()===ids.slice().sort().join();
}
if(typeof module!=="undefined") module.exports={EVAL_CASES,resultMatches};
if(typeof document!=="undefined"){
 const put=(tr,word,detail,cls)=>{
   const td=document.createElement("td");
   const main=document.createElement("span");main.textContent=word;td.append(main);
   if(cls)main.className=cls;
   if(detail){const small=document.createElement("small");small.textContent=detail;td.append(small);}
   tr.append(td);
 };
 document.querySelector("#run").addEventListener("click",()=>{
  const results=document.querySelector("#results");
  results.replaceChildren();
  let naiveWins=0, policyWins=0;
  for(const [name,q,date,region,mode,ids] of EVAL_CASES){
   const row=document.createElement("tr"), scoped=queryPolicy(SAMPLE,q,{date,region});
   const first=baseline(SAMPLE,q), naive=first?{mode:"answer",citations:[first]}:{mode:"decline"};
   const a=resultMatches(naive,mode,ids),b=resultMatches(scoped,mode,ids);
   naiveWins+=Number(a);policyWins+=Number(b);
   put(row,name,date+" · "+REGION_LABELS[region]);
   put(row,mode,ids.join(", "));
   put(row,(a?"Pass":"Miss")+" · "+naive.mode,first?.id,a?"pass":"miss");
   put(row,(b?"Pass":"Miss")+" · "+scoped.mode,(scoped.citations??[]).map(x=>x.id).join(", "),b?"pass":"miss");
   results.append(row);
  }
  document.querySelector("#summary").textContent="First match: "+naiveWins+"/"+EVAL_CASES.length+" · PolicyDesk: "+policyWins+"/"+EVAL_CASES.length+" on this scenario set.";
 });
}
