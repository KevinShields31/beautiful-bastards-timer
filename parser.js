// Turns workout text (typed, or read off a screenshot) into timed workouts.
// Workout: {title, steps:[{type:"work"|"rest", name, dur}], rounds, between, limit?, note}
//   between = rest after each round, limit = stop after this many work steps
(function(root){
  "use strict";
  const NUM="(\\d+(?:\\.\\d+)?)";
  const SEC="(?:seconds?|secs?|s|\")(?![a-z])", MIN="(?:minutes?|mins?|m|')(?![a-z])";
  const DUR=`(?:(\\d+):(\\d\\d)|${NUM}\\s*-?\\s*(${MIN}|${SEC}))`;
  const rx=(s,f="i")=>new RegExp(s,f);

  function secs(m,i=1){ // read a DUR match starting at group i
    if(m[i]!==undefined) return +m[i]*60+ +m[i+1];
    return Math.round(+m[i+2]*(/^(m|')/i.test(m[i+3])?60:1));
  }
  const findDur=s=>{ const m=s.match(rx(DUR)); return m?secs(m):0; };

  // app buttons, dates and status bar text that show up in screenshots
  const NOISE=/exercise history|add results|^(instructions?|week \d+|\d+ exercises?|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{1,2},? \d{4}|.{0,3}\b\d{1,2}:\d\d\b.{0,6}|[^a-z0-9]*)$/i;
  const HEADER=/^\W*(circuit|superset|strength|block|part|section)\b[^\d]{0,9}\d?\W*$|^\W*[A-H]\W*$/i;

  function clean(s){
    return s.replace(/^[\s•·*▪●○\-–—]+/,"")
            .replace(/^(?:min(?:ute)?s?\s*\d+|odd(?:\s*min\w*)?|even(?:\s*min\w*)?|station\s*\d+)\s*[:.)\-–]\s*/i,"")
            .replace(/^(?:\d+[.)]|[A-H]\d?[.):])\s+/,"")
            .replace(/\s+/g," ").replace(/[\s,;:.\-–]+$/,"").trim();
  }
  const NUMBERED=/^\W*(min(ute)?s?\s*\d+|odd|even|station\s*\d+)\b\s*(min\w*)?\s*[:.)\-–]/i;

  function split(text){
    let t=text.replace(/\r/g,"").replace(/[’‘]/g,"'").replace(/[“”]/g,'"');
    const blocks=[]; let cur=[];
    t.split("\n").forEach(raw=>{
      const l=raw.trim();
      if(HEADER.test(l)){ if(cur.length) blocks.push(cur); cur=[]; return; }
      if(!l||NOISE.test(l)) return;
      // a second format line starts a new block
      if(cur.length&&FORMAT.test(l)&&cur.some(x=>FORMAT.test(x))){
        blocks.push(cur); cur=[];
      }
      cur.push(l);
    });
    if(cur.length) blocks.push(cur);
    return blocks;
  }
  const FORMAT=/\b(e\d?mom|tabata|amrap|for time|every\s+\d)/i;

  function roundsIn(s){
    const m=s.match(/(\d+)\s*(?:rounds?|rds?|sets?|times)\b/i)||s.match(/\b(?:rounds?|sets?)\s*[:x]?\s*(\d+)/i)||s.match(/(?:^|\s)[x×]\s*(\d+)\b/i)||s.match(/(\d+)\s*[x×](?=\s|$)/i);
    return m?+m[1]:0;
  }
  function workRest(s){
    let m=s.match(rx(`${DUR}\\s*(?:of\\s*)?(?:work|on|hard|go)\\b[^\\d]*${DUR}?`));
    if(m){ const r=(m[5]!==undefined||m[7]!==undefined)?secs(m,5):0;
      if(r) return [secs(m),r];
      const o=s.match(/(?:work|on|hard|go)\b\D*(\d+)\s*(?:rest|off|easy)/i); return [secs(m),o?+o[1]:0]; }
    m=s.match(/(\d+)\s*(?:on|work)\W+(\d+)\s*(?:off|rest)/i); if(m) return [+m[1],+m[2]];
    m=s.match(/\bwork\W+(\d+)\D+rest\W+(\d+)/i); if(m) return [+m[1],+m[2]];
    m=s.match(/(?:^|[^\d\/])(\d{2,3})\s*(?:s|sec)?\s*[\/:]\s*(\d{1,3})(?!\s*\/|\d)/i);
    if(m&&!/\d:\d\d/.test(m[0])&&+m[1]%5===0&&+m[2]%5===0&&+m[1]<=300) return [+m[1],+m[2]];
    return null;
  }

  function readBlock(lines){
    // one-line descriptions: "16 min EMOM: 10 bench, 10 pull-ups"
    if(lines.length===1){
      const m=lines[0].match(/^([^:]*(?::\d\d[^:]*)*):(?!\d)\s*(.+)$/)||lines[0].match(/^(.*?)\s+(?:of|with)\s+(?!\d+\s*(?:s|sec|seconds?|m|min|minutes?)\b)(.+)$/i);
      if(m&&/\d|tabata|emom/i.test(m[1])) lines=[m[1],...m[2].split(/\s*(?:,|;|\bthen\b|\+)\s*/i)];
      else if(/,|;|\bthen\b/.test(lines[0])) lines=lines[0].split(/\s*(?:,|;|\bthen\b)\s*/i);
      lines=lines.filter(Boolean);
    }
    const all=lines.join("\n");
    let title="", between=0;
    const fi=lines.findIndex(l=>FORMAT.test(l)||workRest(l));
    if(fi>0&&!/\d/.test(lines[fi-1])) title=clean(lines[fi-1]);
    const items=lines.filter((l,i)=>i!==fi&&!(title&&i===fi-1));

    // "rest 1 min between rounds"
    const rest=[], moves=[];
    items.forEach(l=>{
      if(/between|after each|per round/i.test(l)&&/rest/i.test(l)&&findDur(l)) between=findDur(l);
      else if(/^\W*\d+\s*(rounds?|rds?|sets?)\W*$/i.test(l)||/^\W*(rounds?|sets?)\W*\d+\W*$/i.test(l)||/^\W*[x×]\s*\d+\W*$/i.test(l)) rest.push(l);
      else moves.push(l);
    });
    const head=fi>=0?lines[fi]:"";
    const names=moves.map(clean).filter(n=>/[a-z]{2}/i.test(n));
    const rounds=roundsIn(head)||roundsIn(rest.join("\n"));
    const work=(name,dur)=>({type:"work",name,dur}), off=dur=>({type:"rest",name:"Rest",dur});

    let m;
    if(/e\d?mom|\bevery\b/i.test(head)){
      let each=60;
      if((m=head.match(/e(\d)mom/i))) each=60*m[1];
      else if((m=head.match(rx("every\\s+"+DUR)))) each=secs(m);
      const span=head.replace(rx("every\\s+(?:"+DUR+"|minute)"),"").replace(/on the min\w*/i,"");
      const total=findDur(span)||((m=span.match(/e\d?mom\W*(?:for|x|of)?\W*(\d+)/i)||span.match(/(\d+)\W*e\d?mom/i))?+m[1]*60:0);
      let list=names;
      const numbered=moves.some(l=>NUMBERED.test(l));
      if(numbered) list=moves.filter(l=>NUMBERED.test(l)).map(clean).filter(Boolean); // anything else is not part of it
      if(names.length>1&&!numbered) list=[names.join(" + ")];
      if(!list.length) list=["Work"];
      const count=total?Math.max(1,Math.round(total/each)):(rounds||10)*list.length;
      return {title:title||"EMOM",steps:list.map(n=>work(n,each)),rounds:Math.ceil(count/list.length),between:0,limit:count,
        note:!total&&!rounds?"I didn't see a length, so I used 10 rounds.":names.length>1&&!numbered?"All the moves go in every interval. To alternate them, number them like \"Min 1: ...\".":""};
    }
    if(/amrap|for time/i.test(head)){
      const cap=findDur(all.match(/(?:cap|limit)[^\n]*/i)?.[0]||"")||findDur(head)||((m=head.match(/amrap\W*(\d+)/i))?+m[1]*60:0);
      if(!cap) return {untimed:title||(/amrap/i.test(head)?"The AMRAP":"The for-time piece")};
      const label=/amrap/i.test(head)?"AMRAP":"For time";
      return {title:title||label,steps:[work(names.filter(n=>!/^(time )?cap\b/i.test(n)).join(" + ")||label,cap)],rounds:/amrap/i.test(head)&&rounds?rounds:1,between,note:""};
    }
    const wr=/tabata/i.test(head)&&!workRest(head)?[20,10]:head&&workRest(head);
    if(wr){
      const list=names.length?names:["Work"], tab=/tabata/i.test(head);
      const steps=[]; list.forEach(n=>{ steps.push(work(n,wr[0])); if(wr[1]) steps.push(off(wr[1])); });
      if(tab&&!rounds) return {title:title||"Tabata",steps,rounds:Math.ceil(8/list.length),between,limit:Math.max(8,list.length),note:""};
      return {title:title||(tab?"Tabata":`${wr[0]}/${wr[1]} intervals`),steps,rounds:rounds||(names.length>1?1:8),between,
        note:rounds?"":`I didn't see a round count, so I used ${names.length>1?1:8}.`};
    }
    // moves that each carry their own time: "1 min plank", "Rest 30 sec"
    const steps=[];
    let untimed=0;
    const named=[];
    moves.forEach(l=>{
      const c=clean(l), d=findDur(c);
      if(!d){ if(/\d/.test(c)) untimed++; else if(!steps.length) named.push(c); return; }
      const n=clean(c.replace(rx(DUR+"\\s*(?:of\\s+)?"),"").replace(/\(\s*\)/g,"").replace(/\b(\d+)\s*(rounds?|sets?)\b(\s*of)?/i,"").replace(/[x×]\s*\d+\s*$/i,""));
      if(/\b(rest|recover\w*|off)\b/i.test(c)) steps.push(off(d)); else steps.push(work(n||"Work",d));
    });
    if(steps.some(s=>s.type==="work")&&!untimed)
      return {title:named.filter(n=>!/rounds?|sets?/i.test(n)).pop()||"Workout",steps,rounds:rounds||roundsIn(all)||1,between,note:""};
    if(untimed||/\breps?\b/i.test(all)) {
      const l=all.split("\n"); // quote the line that gives the reps, not stray text above it
      return {untimed:l.find(x=>/\d+\s*(reps?|sets?|rounds?|[x×])\b/i.test(x))||l.find(x=>/\d/.test(x))||"One part"};
    }
    return null;
  }

  function parse(text,photo){
    const workouts=[], untimed=[];
    // the phone's own clock and signal icons, at the top of a screenshot
    if(photo) text=text.split("\n").filter(l=>l.trim()).filter((l,i)=>i>1||!/^\W*\d{1,2}:\d\d\b/.test(l)).join("\n");
    split(text||"").forEach(b=>{
      const r=readBlock(b); if(!r) return;
      if(r.untimed) untimed.push(r.untimed);
      else{
        r.rounds=Math.min(99,Math.max(1,r.rounds));
        r.steps=r.steps.slice(0,60).map(s=>({type:s.type,name:s.name.slice(0,140),dur:Math.min(5400,Math.max(1,s.dur))}));
        if(!r.limit) delete r.limit;
        r.title=r.title.slice(0,60);
        workouts.push(r);
      }
    });
    return {workouts,untimed};
  }

  // Follow-ups such as "make it 20 minutes", "5 rounds", "add 15 sec rest", "no rest"
  function tweak(w,text){
    const n=JSON.parse(JSON.stringify(w)), s=text.toLowerCase(), d=findDur(s); let m;
    const works=n.steps.filter(x=>x.type==="work");
    n.note="";
    if(/\bno rest|remove (the )?rest|without rest/.test(s)){ n.steps=works; n.between=0; }
    else if(/rest/.test(s)&&d){
      if(/between rounds|after each round|between sets/.test(s)) n.between=d;
      else n.steps=works.flatMap(x=>[x,{type:"rest",name:"Rest",dur:d}]);
    }
    else if((m=s.match(/(\d+)\s*(?:rounds?|sets?|times)/))){ n.rounds=Math.min(99,Math.max(1,+m[1])); delete n.limit; }
    else if(d&&/work|each|interval|per move/.test(s)) works.forEach(x=>x.dur=d);
    else if(d&&/make|total|long|change|instead|do|for/.test(s)){
      const per=n.steps.reduce((a,x)=>a+x.dur,0)/works.length;
      n.limit=Math.max(1,Math.round(d/per)); n.rounds=Math.ceil(n.limit/works.length);
    }
    else return null;
    return n;
  }

  // -> [{type,name,dur,round}]
  function expand(w){
    const out=[]; let done=0;
    for(let r=1;r<=w.rounds;r++){
      for(const s of w.steps){
        if(s.type==="work"){ if(w.limit&&done>=w.limit) break; done++; }
        out.push({...s,round:r});
      }
      if(w.limit&&done>=w.limit) break;
      if(w.between&&r<w.rounds) out.push({type:"setrest",name:"Rest",dur:w.between,round:r});
    }
    while(out.length&&out[out.length-1].type!=="work") out.pop();
    return out;
  }
  const api={parse,tweak,expand};
  if(typeof module!=="undefined") module.exports=api; else root.WorkoutParser=api;
})(this);
