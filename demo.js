/* PolicyDesk: version- and scope-aware evidence selection, browser-local. */
"use strict";
const REGION_LABELS={global:"Everywhere",fr:"France",de:"Germany",eu:"European Union",uk:"United Kingdom",us:"United States"};
const AUTHORITIES=["help-center","policy","contract"];
const DEMO_DATE="2026-10-15";
const mk=(id,rule,clause,title,terms,text,value,meta={})=>({id,rule,clause,title,terms,text,value,source:"Northline retail policy",version:"2.0",authority:"policy",region:"global",from:"2026-07-01",to:null,...meta});
const SAMPLE={
 schemaVersion:1,name:"Northline Supply · fictional shop",
 sections:[
  mk("ret-2026-h1","returns-window","Returns §1","Standard return window","unused unopened change mind return back standard deadline how many days","Unused items can be returned within 14 days of delivery. Keep the original packaging and include the order number.","14 calendar days",{version:"1.0",from:"2026-01-01",to:"2026-07-01"}),
  mk("ret-2026-h2","returns-window","Returns §1","Standard return window","unused unopened change mind return back standard deadline how many days","Unused items can be returned within 30 days of delivery. Keep the original packaging and include the order number.","30 calendar days"),
  mk("ret-faq","returns-window","Returns FAQ §4","Return window FAQ","unused unopened change mind return back standard refund deadline how many days","You have 45 days to send back an unused purchase.","45 calendar days",{source:"Northline help center",authority:"help-center",version:"2.1"}),
  mk("damage","damage","Returns §2","Damaged or incorrect items","broken cracked damage defective wrong incorrect arrived faulty photo replacement","Report damaged or incorrect items within 7 days of delivery with your order number and a photo. Return shipping is free for verified reports.","7 calendar days"),
  mk("engraved","custom-items","Returns §3","Personalized items","personalized personalised custom engraved engraving monogram bespoke return","Personalized items are not eligible for standard returns. Damaged or incorrect personalized items can still be reported under the damaged-item policy.","standard return not allowed"),
  mk("refund","refund-timing","Refunds §1","Refund processing","refund money back processing processed timing long days bank card payment waiting refund status","Approved refunds are issued to the original payment method within 5 business days of inspection. Your bank may take another 2–5 business days to display the refund.","5 business days"),
  mk("fr-delivery","delivery-times","Shipping §1","Standard delivery timing and transit times","ship shipping shipment delivery deliver time timing long days tracking track parcel arrive eta","Standard delivery in France takes 3–5 business days after dispatch. Tracking is emailed when your parcel leaves the warehouse.","3–5 business days",{region:"fr"}),
  mk("de-delivery","delivery-times","Shipping §1","Standard delivery times","ship shipping shipment delivery deliver time timing long days tracking track parcel arrive eta","Standard delivery in Germany takes 5–8 business days after dispatch.","5–8 business days",{region:"de"}),
  mk("fr-fee","delivery-fee","Shipping §2","Standard delivery cost and fees","shipping delivery cost price fee charge euros france","Standard delivery in mainland France costs €4.90.","EUR 4.90",{region:"fr"}),
  mk("de-fee","delivery-fee","Shipping §2","Standard delivery cost and fees","shipping delivery cost price fee charge euros germany","Standard delivery in Germany costs €7.90.","EUR 7.90",{region:"de"}),
  mk("free-terms","free-threshold","Shipping §3","Free shipping threshold","free shipping delivery minimum threshold qualify free basket","Delivery is free on orders of €60 or more before shipping charges.","EUR 60",{source:"Northline retail policy"}),
  mk("free-addendum","free-threshold","Delivery addendum §2","Free shipping threshold","free shipping delivery minimum threshold qualify free basket","Delivery is free on orders of €75 or more before shipping charges.","EUR 75",{source:"Northline seasonal delivery addendum",version:"1.0",from:"2026-10-01",to:"2026-11-01"}),
  mk("shipping-areas","delivery-areas","Shipping §4","International and overseas delivery destinations","where international overseas abroad countries outside mainland regions zones shipping deliver germany france","Northline Supply ships to mainland France and Germany only. Other destinations are not covered by the standard delivery policy.","France; Germany"),
  mk("order-change","order-change","Orders §1","Changes and cancellations","cancel cancellation change edit modify address order dispatch packing wrong update","Contact support to request a change or cancellation before dispatch. After dispatch, an order cannot be changed or cancelled, but eligible items can be returned.","before dispatch"),
  mk("payment","payment-method","Payment §1","Accepted payments","pay payment accepted methods visa mastercard card paypal apple cash bank transfer","Only Visa, Mastercard and Apple Pay are accepted. Cash on delivery and bank transfer are not accepted.","Visa; Mastercard; Apple Pay")
 ]};
const SEP=/[^a-z0-9]+/g;
const STOP=new Set("a an and are as am at be can could did do does for from get give had has have how i in into is it its me much my of on or please the their then they this to was were what when which who will with would you your tell want need help about shop northline supply policy still many can ask".split(" "));
const ALIAS={returning:"return",returned:"return",returns:"return",shipment:"shipping",ship:"shipping",deliver:"delivery",delivered:"delivery",cancelled:"cancel",canceled:"cancel",canceling:"cancel",cancelling:"cancel",damaged:"damage",personalised:"personalized",engraved:"engraving",costs:"cost",charged:"charge",fees:"fee",payments:"payment",refunded:"refund",refunds:"refund",quickly:"timing",long:"timing"};
function tokens(v){return v.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").split(SEP).filter(v=>v&&!STOP.has(v)).map(v=>ALIAS[v]||(v.length>4&&v.endsWith("s")?v.slice(0,-1):v));}
function dateOK(v){return typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;}
function validatePack(input){
 if(!input||typeof input!=="object"||Array.isArray(input)||input.schemaVersion!==1||typeof input.name!=="string"||!input.name.trim()||input.name.length>100)throw Error("Expected schemaVersion 1 and a pack name of 1–100 characters.");
 if(!Array.isArray(input.sections)||input.sections.length<1||input.sections.length>150)throw Error("A pack must contain 1–150 sections.");
 const ids=new Set();
 const read=(s,k,max)=>{if(typeof s[k]!=="string"||!s[k].trim()||s[k].length>max)throw Error("Invalid "+k+" in section "+String(s.id||"(missing id)").slice(0,48)+".");return s[k].trim();};
 const sections=input.sections.map(s=>{
   if(!s||typeof s!=="object"||Array.isArray(s))throw Error("Each section must be an object.");
   const id=read(s,"id",50),rule=read(s,"rule",50);
   if(!/^[a-z0-9][a-z0-9-]*$/.test(id)||!/^[a-z0-9][a-z0-9-]*$/.test(rule)||ids.has(id))throw Error("Section IDs must be unique; IDs and rule keys use lowercase letters, numbers and hyphens.");
   if(!AUTHORITIES.includes(s.authority)||!Object.hasOwn(REGION_LABELS,s.region))throw Error("Unknown authority or region in "+id+".");
   if(!dateOK(s.from)||!(s.to===null||dateOK(s.to)&&s.to>s.from))throw Error("Invalid effective dates in "+id+". Use YYYY-MM-DD and an exclusive end date or null.");
   ids.add(id);
   return {id,rule,clause:read(s,"clause",80),title:read(s,"title",120),terms:read(s,"terms",350),text:read(s,"text",2000),value:read(s,"value",120),source:read(s,"source",120),version:read(s,"version",30),authority:s.authority,region:s.region,from:s.from,to:s.to};
 });
 return {schemaVersion:1,name:input.name.trim(),sections};
}
function scopeRank(p,region){
 if(p.region===region)return 2;
 if(p.region==="eu"&&["fr","de"].includes(region))return 1;
 return p.region==="global"?0:-1;
}
function state(p,region,date){return date<p.from?"future":p.to&&date>=p.to?"expired":scopeRank(p,region)<0?"outside scope":"active";}
function rank(pack,q){
 const qt=[...new Set(tokens(q))];
 return pack.sections.map(p=>{
   const title=new Set(tokens(p.title)), terms=new Set(tokens(p.terms)), body=new Set(tokens(p.text));
   const matched=qt.filter(t=>title.has(t)||terms.has(t)||body.has(t));
   const score=matched.reduce((n,t)=>n+(title.has(t)?4:0)+(terms.has(t)?3:0)+(body.has(t)?1:0),0);
   return {p,score,matched,coverage:matched.length/(qt.length||1)};
 }).sort((a,b)=>b.score-a.score||a.p.id.localeCompare(b.p.id));
}
function baseline(pack,query){return rank(pack,query)[0]?.p;}
function queryPolicy(pack,query,{date=DEMO_DATE,region="fr"}={}){
 if(!dateOK(date)||!Object.hasOwn(REGION_LABELS,region))throw Error("Choose a valid date and destination.");
 const all=rank(pack,query);
 const common=new Set(["return","refund","shipping","delivery","order","payment","order status","support"]);
 const qt=[...new Set(tokens(query))];
 const parts=query.trim().split(/\?\s*(?=\S)|\band\s+(?=(?:can|could|do|does|how|what|when|where|why|is|are)\b)/i).map(x=>x.trim()).filter(x=>tokens(x).length>0);
 const regionsInText=[["fr",/\b(?:in|to|within|for|inside) (?:mainland )?france\b/i],["de",/\b(?:in|to|within|for) germany\b/i],["uk",/\b(?:in|to|within|for) (?:the )?(?:uk|united kingdom)\b/i],["us",/\b(?:in|to|within|for) (?:the )?(?:us|usa|united states)\b/i]].filter(x=>x[1].test(query)).map(x=>x[0]);
 const trace=all.filter(x=>x.score).slice(0,10).map(x=>({...x,state:state(x.p,region,date)}));
 const base={trace,region,date};
 if(parts.length>1)return {...base,mode:"clarify",message:"This contains more than one question. Ask them separately.",options:parts.slice(0,3)};
 if(regionsInText.some(r=>r!==region))return {...base,mode:"clarify",message:"The question names a different destination from the selected scope. Set the destination above so the cited policy matches."};
 if(qt.length===1&&common.has(qt[0]))return {...base,mode:"clarify",message:"Please narrow that down so I can identify the right policy clause."};
 if(/\b(?:where|track|status)\b/i.test(query)&&/\b\d{3,}\b/.test(query))return {...base,mode:"decline",message:"This demo can’t access individual orders. It only checks published policy clauses."};
 const first=all[0];
 if(!first||first.score<5||first.coverage<.45)return {...base,mode:"decline",message:"I couldn’t match this question to a policy clause closely enough to quote it."};
 const alternative=all.find(x=>x.p.rule!==first.p.rule);
 if(alternative && first.score-alternative.score<=1 && first.matched.length===alternative.matched.length)return {...base,mode:"clarify",message:"Two policy topics matched about equally. Add detail about which one you mean."};
 const candidates=pack.sections.filter(p=>p.rule===first.p.rule);
 const evidence=candidates.map(p=>({p,state:state(p,region,date),status:null}));
 const eligible=evidence.filter(x=>x.state==="active");
 if(!eligible.length)return {...base,mode:"decline",message:"A related policy exists, but none of its clauses apply to this date and destination.",evidence};
 const priority=p=>AUTHORITIES.indexOf(p.authority)*10+scopeRank(p,region);
 const best=Math.max(...eligible.map(x=>priority(x.p)));
 const contenders=eligible.filter(x=>priority(x.p)===best);
 const disagree=new Set(contenders.map(x=>x.p.value.toLowerCase().trim().replace(/\s+/g," "))).size>1;
 for(const x of eligible)x.status=contenders.includes(x)?(disagree?"conflicts":"selected"):"lower priority";
 if(disagree)return {...base,mode:"conflict",message:"Applicable clauses of equal precedence disagree. No answer is issued until a policy owner resolves the conflict.",evidence,citations:contenders.map(x=>x.p)};
 return {...base,mode:"answer",message:contenders[0].p.text,evidence,citations:[contenders[0].p]};
}
if(typeof module!=="undefined")module.exports={SAMPLE,DEMO_DATE,REGION_LABELS,validatePack,queryPolicy,baseline,state};

if(typeof document!=="undefined"&&document.querySelector("#ask")){
 const $=s=>document.querySelector(s);
 const scenes=[
  {label:"Conflicting rules",note:"Two active sources disagree",q:"What order amount qualifies for free shipping?",date:"2026-10-15",region:"fr"},
  {label:"After the addendum",note:"Same question, later date",q:"What order amount qualifies for free shipping?",date:"2026-11-01",region:"fr"},
  {label:"Earlier returns",note:"Old date → 14 days",q:"How long do I have to return an unused item?",date:"2026-03-15",region:"fr"},
  {label:"Updated returns",note:"New date → 30 days",q:"How long do I have to return an unused item?",date:"2026-10-15",region:"fr"},
  {label:"Germany delivery",note:"Regional clause wins",q:"How long does standard delivery take?",date:"2026-10-15",region:"de"}
 ];
 let pack=validatePack(SAMPLE), loadSequence=0;
 function node(tag,msg="",cls){const e=document.createElement(tag);e.textContent=msg;if(cls)e.className=cls;return e;}
 function sourceLabel(p){return p.source+" · "+p.clause+" · v"+p.version;}
 function meta(p){return AUTHORITIES[AUTHORITIES.indexOf(p.authority)].replace("-"," ")+" · "+REGION_LABELS[p.region]+" · "+p.from+" → "+(p.to||"ongoing");}
 function btn(text,fn,cls="chip"){const b=node("button",text,cls);b.type="button";b.addEventListener("click",fn);return b;}
 function renderPack(){
  $("#pack-name").textContent=pack.name+" · "+pack.sections.length+" clauses";
  $("#policy-list").replaceChildren(...pack.sections.map(p=>{
   const a=node("article");a.id="clause-"+p.id;
   a.append(node("h3",p.clause+" · "+p.title),node("p",sourceLabel(p),"meta"),node("p",meta(p),"meta"),node("p",p.text));
   return a;
  }));
 }
 function show(q){
  const opts={date:$("#date").value,region:$("#region").value};
  const out=$("#result");
  let result;
  try{result=queryPolicy(pack,q,opts);}catch(e){out.replaceChildren(node("p",e.message));$("#trace").hidden=true;return;}
  const labels={answer:"SUPPORTED BY POLICY",clarify:"NEEDS DETAIL",decline:"NOT COVERED",conflict:"CONFLICT · NO ANSWER"};
  out.className="result "+result.mode;
  out.replaceChildren(node("span",labels[result.mode],"badge "+result.mode),node("p",result.message));
  if(result.citations?.length){
   const links=node("ul","","citations");
   for(const p of result.citations){
    const l=node("a",sourceLabel(p),"citation");l.href="#clause-"+p.id;
    l.addEventListener("click",()=>{$("#policies").open=true;});
    const li=node("li");li.append(l);
    if(result.mode==="conflict")li.append(node("span","  →  "+p.value,"claim"));
    links.append(li);
   }
   out.append(links);
  }
  if(result.options?.length){
   const d=node("div","","examples");
   for(const text of result.options)d.append(btn(text,()=>{$("#question").value=text;show(text);}));
   out.append(d);
  }
  const audit=$("#trace-list");
  audit.replaceChildren();
  if(result.evidence?.length){
   for(const {p,state,status} of result.evidence){
    const li=node("li");
    li.append(node("strong",(status||state).toUpperCase()+": ","flag "+(status||state).replace(" ","-")),node("span",sourceLabel(p)+" — "+p.value),node("small",meta(p),"meta"));
    audit.append(li);
   }
  }else if(result.trace?.length){
   for(const {p,score,matched,state} of result.trace.slice(0,5))audit.append(node("li",sourceLabel(p)+" — "+state+" · "+score+" pts · "+matched.join(", ")));
  }else audit.append(node("li","No overlapping terms were found."));
  $("#trace").hidden=false;
 }
 for(const s of scenes){
  const b=btn("",()=>{
   if($("#scenes").querySelectorAll) for(const other of $("#scenes").querySelectorAll("button"))other.setAttribute("aria-pressed",other===b?"true":"false");
   ++loadSequence;
   if(pack!==defaultPack){pack=defaultPack;renderPack();$("#import-status").textContent="Sample pack restored for this scenario.";}
   $("#question").value=s.q;$("#date").value=s.date;$("#region").value=s.region;show(s.q);
  },"scene");
  b.setAttribute("aria-pressed","false");
  b.append(node("strong",s.label),node("small",s.note));$("#scenes").append(b);
 }
 const defaultPack=pack;
 $("#ask").addEventListener("submit",e=>{e.preventDefault();const q=$("#question").value.trim();if(q)show(q);});
 for(const selector of ["#date","#region"]){$(selector).addEventListener("change",()=>{const q=$("#question").value.trim();if(q&&dateOK($("#date").value))show(q);});}
 $("#pack-input").addEventListener("change",async e=>{
  const file=e.target.files?.[0];if(!file)return;
  const request=++loadSequence;
  try{
   if(file.size>300000)throw Error("Choose a JSON file smaller than 300 KB.");
   const candidate=validatePack(JSON.parse(await file.text()));
   if(request!==loadSequence)return;
   pack=candidate;
   $("#import-status").textContent="Loaded locally: "+pack.name+".";
   renderPack();
   const q=$("#question").value.trim();if(q)show(q);
  }catch(err){
   if(request!==loadSequence)return;
   $("#import-status").textContent="Pack not loaded. "+(err instanceof SyntaxError?"Choose a valid JSON policy pack.":err.message);
  }finally{e.target.value="";}
 });
 $("#reset-pack").addEventListener("click",()=>{
  ++loadSequence;pack=defaultPack;renderPack();$("#import-status").textContent="Sample pack restored.";
  const q=$("#question").value.trim();if(q)show(q);
 });
 renderPack();
 if(/^#clause-[a-z0-9-]+$/.test(location.hash))$("#policies").open=true;
}
