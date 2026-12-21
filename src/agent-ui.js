const $ = (id) => document.getElementById(id),
  fmt = (n) => n.toLocaleString("en-US"),
  tag = (s) =>
    '<span class="tag ' +
    s +
    '">' +
    (s === "Confirmed" ? "One receipt" : s) +
    "</span>",
  labels = { book: "Booking", email: "Email", charge: "Charge" },
  states = ["Confirmed", "Review", "Unverified", "Multiple"];
let mask = false,
  data = events,
  all = audit(events),
  index = 0,
  selected = "",
  shown = [],
  page = 0,
  active = "lab";
function save(name, data) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function timeline(r) {
  return r.rows
    .map(
      (e) =>
        '<div class="flow"><div class="row"><code>' +
        e.attempt +
        "</code><b>" +
        e.outcome +
        "</b></div><p>" +
        labels[e.action] +
        " · " +
        e.target +
        "</p>Provider ID &nbsp; <code>" +
        (e.receipt || "Unknown") +
        "</code></div>",
    )
    .join("");
}
function explain(r) {
  let unresolved = r.rows.some((e) => !e.receipt);
  return (
    '<div class="note">' +
    {
      Multiple:
        "Distinct receipts exist. Verify whether multiple actions were intended. Do not repeat automatically.",
      Unverified:
        "No receipt supplied. Check the provider before making any decision.",
      Confirmed: unresolved
        ? "One recorded ID. Another attempt has no receipt and may have completed. Review the provider history."
        : "One distinct recorded ID for this intent. Verify the target and service status.",
      Review:
        "Conflicting evidence. Resolve the identity of the action and each attempt manually.",
    }[r.status] +
    "</div>"
  );
}
function incomplete(r) {
  return r.status === "Confirmed" && r.rows.some(e => !e.receipt);
}
function trace(m, r) {
  const branches = r.rows.map((e, i) => {
    const y = r.rows.length === 1 ? 88 : 49 + i * 78;
    const label = e.receipt || "Unknown";
    const color = e.receipt ? "#5039c6" : "#95570a";
    return `<path d="M105 88 H120 Q130 88 130 ${i ? 98 : 78} V${y} H154" stroke="#8475bd" fill="none"/>
      <rect x="154" y="${y-26}" width="128" height="52" rx="6" fill="white" stroke="#d4cfe9"/>
      <text x="218" y="${y-4}">${e.attempt}</text>
      <text x="218" y="${y+15}" style="fill:${e.outcome === "ok" ? "#147053" : "#95570a"}">${e.outcome}</text>
      <path d="M282 ${y} H349" fill="none" stroke="${color}" stroke-dasharray="${e.receipt ? "0" : "4 4"}"/>
      <path d="M342 ${y-4}l6 4-6 4" fill="none" stroke="${color}"/>
      <rect x="350" y="${y-18}" width="108" height="36" rx="4" stroke="${color}" fill="white"/>
      <text x="404" y="${y+5}" style="fill:${color}">${label}</text>`;
  }).join("");
  return `<div class="trace"><svg viewBox="0 0 468 171" text-anchor="middle" role="img" aria-label="Booking attempts and visible receipts for ${m.effects} simulated bookings">
    <rect x="5" y="69" width="100" height="38" rx="5" fill="#eae6ff" stroke="#bfb6eb"/>
    <text class="key" x="55" y="93">book-1</text>${branches}</svg></div>`;
}
function lab() {
  let m = matrix[index],
    r = audit(
      m.events.map((e) =>
        mask && e.outcome !== "ok" ? { ...e, receipt: "" } : e,
      ),
    )[0];
  $("sim").innerHTML =
    `<div class="hero"><div class="instrument"><div class="copy">
      <div class="eyebrow">LangGraph 1.3.5 &nbsp; / &nbsp; Simulated ledger</div>
      <h2>${["One request, two bookings","One booking, no reply","One request, one booking"][index]}</h2>
      <p>The service reserved a seat before the first call timed out. Switch the retry policy to see which receipts the reviewer can verify.</p>
    </div>${trace(m, r)}</div><div class="actions policy"><span class="stamp">Retry policy</span>` +
    [
      [0, "Retry with new key"],
      [2, "Reuse enforced key"],
      [1, "Stop on timeout"],
    ]
      .map(
        ([i, text]) =>
          '<button data-case="' +
          i +
          '" aria-pressed="' + (index === i) + '" class="' +
          (index === i ? "on" : "") +
          '">' +
          text +
          "</button>",
      )
      .join("") +
    `<span class="count">Bookings recorded &nbsp; <b>${m.effects}</b></span>` +
    '</div></div><div class="split"><div class="card pad"><div class="eyebrow">01 &nbsp; / &nbsp; Agent view</div><h2>' +
    (m.result ? "Reported success" : "Timed out") +
    "</h2><p>Only responses received by the workflow appear here.</p>" +
    m.events
      .map(
        (e) =>
          '<div class="flow"><b>' +
          e.attempt +
          " · " +
          e.outcome +
          "</b><code>" +
          (e.outcome === "ok" ? e.receipt : "No reply") +
          "</code></div>",
      )
      .join("") +
    "<p>Final response &nbsp; <b>" +
    (m.result || "Unknown") +
    '</b></p></div><div class="card pad"><div class="eyebrow">02 &nbsp; / &nbsp; Provider evidence</div><div class="row"><h2>' +
    (incomplete(r) ? "Another attempt is unresolved" : r.reason) +
    "</h2>" +
    (incomplete(r) ? '<span class="tag Review">1 receipt · partial</span>' : tag(r.status)) +
    '</div><button class="link" id="mask">' +
    (mask ? "Restore provider records" : "Hide receipts for lost replies") +
    "</button>" +
    timeline(r) +
    explain(r) +
    "</div></div>";
  $("mask").onclick = () => {
    mask = !mask;
    lab();
  };
  document.querySelectorAll("[data-case]").forEach(
    (b) =>
      (b.onclick = () => {
        index = Number(b.dataset.case);
        lab();
      }),
  );
}
$("bench").innerHTML =
  '<div class="card pad"><div class="eyebrow">Deterministic booking tests · No model calls</div><h2>Five repeat bookings were invisible in the final response</h2><p>Across 39 constructed scenarios, the agent returned success 29 times, including five runs with two bookings. Provider receipts exposed all five. With the lost receipts removed, none was identifiable as multiple. This tests evidence availability, not failure rates.</p><p>LangGraph executes a workflow node. Tenacity retries a callable. urllib3 uses its retry policy with a local driver. All use fictional services. Stable means the provider honored the key. Ignored means it did not.</p><div class="scroll"><table><thead><tr><th>Tool</th><th>Policy</th><th>Timeout</th><th>Key</th><th>Reply</th><th>Bookings</th><th>With receipts</th></tr></thead><tbody>' +
  matrix
    .map(
      (m) =>
        "<tr><td>" +
        m.tool +
        "</td><td>" +
        m.mode +
        "</td><td>" +
        {
          after_commit: "After write",
          before_commit: "Before write",
          no_fault: "None",
        }[m.fault] +
        "</td><td>" +
        m.key +
        "</td><td>" +
        (m.result || "No reply") +
        "</td><td>" +
        m.effects +
        "</td><td>" +
        (m.partial ? '<span class="tag Review">Partial evidence</span>' : tag(m.status)) +
        "</td></tr>",
    )
    .join("") +
  "</tbody></table></div></div>";

const icons={
 inbox:'M3 14 6 5h12l3 9v5H3z M3 14h6l1 2h4l1-2h6',
 lab:'M8 3h8m-6 0v7L4 20h16L14 10V3M7 15h10',
 bench:'M4 19V9m7 10V4m7 15v-7',
 payments:'M3 5h18v14H3zM3 10h18M7 15h3',
 book:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-11 5 2 2 4-4',
 charge:'M3 5h18v14H3zM3 10h18M7 15h3',
 email:'M3 5h18v14H3zM3 6l9 7 9-7',
 check:'M4 12l5 5L20 6',wave:'M2 12h5l3-9 4 18 3-9h5'
}
function icon(k){return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'}
const modes={inbox:'Intent inbox',lab:'Booking replay',bench:'Retry scenarios',payments:'Payments'}
const names=['Multiple IDs','Partial evidence','No receipt','Conflicts','One ID']
const symbols=['Ⅱ','◐','○','!','✓']
const headings=['Distinct receipts','Unresolved call','No receipt recorded','Conflicting records','One recorded ID']
function category(r){
 return r.status==='Review'?3:r.status==='Multiple'?0:r.status==='Unverified'?2:incomplete(r)?1:4
}
const groups=[events,...pilots],marks=[new Set(),new Set(),new Set()]
let done=marks[0]
let focusId=-1,step=0,hiddenReceipts=false,visible,source=0,filter=-1
function describe(r){
 const i=category(r)
 return [
 'Different receipt IDs appear under one intent. Check whether each action was intended.',
 'At least one call has no receipt. It may have completed even if the agent received no reply.',
 'The file supplies no receipt for this intent. An error or timeout alone cannot establish the outcome.',
 r.reason+'. Check the source records before interpreting the receipt count.',
 'All recorded calls point to one receipt ID. The file alone cannot establish final settlement.'
 ][i]
}
function prepare(rows){
 const counts=new Map(),owners=new Map()
 for(const e of rows){
  const key=JSON.stringify([e.account,e.intent])
  counts.set(key,(counts.get(key)||0)+1)
 }
 const records=audit(rows)
 records.forEach((r,i)=>{
  r.id=i;r.state=category(r)
  r.count=counts.get(JSON.stringify([r.account,r.intent]))
  r.search=r.rows.map(e=>Object.values(e).join(' ')).join(' ').toLowerCase()
  r.outcomes=r.rows.map(e=>e.outcome)
  for(const receipt of r.receipts){
   const key=JSON.stringify([r.account,receipt])
   if(!owners.has(key))owners.set(key,[])
   owners.get(key).push(i)
  }
 })
 return {records,owners}
}
function start(n){
 source=n;data=groups[n]
 visible=prepare(data);all=visible.records
 done=marks[n];filter=-1;focusId=-1
 $('set').value=String(n);$('kind').value='';$('search').value=''
 refresh(true)
}
function mode(id){
 active=id
 $('modes').innerHTML=Object.entries(modes).map(([key,name])=>'<button data-mode="'+key+'" aria-pressed="'+(key===active)+'">'+icon(key)+name+'</button>').join('')
 for(const key of Object.keys(modes))$(key==='lab'?'sim':key).hidden=key!==id
 $('bar').hidden=id==='payments';$('export').disabled=false
 $('title').textContent=modes[id]
 $('filters').hidden=id!=='inbox'
 $('export').textContent=id==='inbox'?'↓ Export filtered':id==='lab'?'↓ Export case':'↓ Export tests'
 $('meta').textContent=id==='lab'?'Simulated seat reservations · LangGraph':id==='bench'?'39 offline experiments · Three retry libraries':''
 if(id==='inbox')refresh()
 if(id==='lab')lab()
}
$('modes').onclick=e=>{const b=e.target.closest('button');if(b){mode(b.dataset.mode);$('modes').querySelector('[aria-pressed=true]').focus()}}
function refresh(reset=false){
 const q=$('search').value.toLowerCase().trim(),k=$('kind').value
 const rows=all.filter(r=>(!k||r.rows.some(e=>e.action===k))&&(['ok','timeout','error'].includes(q)?r.outcomes.includes(q):r.search.includes(q)))
 const counts=names.map((_,i)=>rows.filter(r=>r.state===i).length)
 $('filters').innerHTML='<div class="cap">Evidence</div>'+['All intents',...names,'Reviewed'].map((name,i)=>'<button data-filter="'+(i-1)+'" aria-pressed="'+(filter===i-1)+'"><span class="symbol s'+(i-1)+'">'+['≡',...symbols,'✓'][i]+'</span>'+name+'<small>'+fmt([rows.length,...counts,rows.filter(r=>done.has(r.id)).length][i])+'</small></button>').join('')
 shown=rows.filter(r=>filter===-1||(filter===5?done.has(r.id):r.state===filter)).sort((a,b)=>a.state-b.state)
 $('meta').textContent=(source===2?'Imported file':'Fictional sample')+' · '+fmt(data.length)+' rows · '+fmt(all.length)+(all.length===1?' intent':' intents')
 let pos=reset?-1:shown.findIndex(r=>r.id===focusId)
 if(pos<0){focusId=shown[0]?.id??-1;step=0;hiddenReceipts=false;pos=0}
 page=Math.floor(pos/7);draw();inspect()
}
$('filters').onclick=e=>{let b=e.target.closest('button');if(b){filter=+b.dataset.filter;refresh(true);$('filters').querySelector('[aria-pressed=true]').focus()}}
function draw(){
 const a=page*7
 $('range').textContent=shown.length?(a+1)+'–'+Math.min(shown.length,a+7)+' of '+fmt(shown.length):'No matches'
 $('export').disabled=active==='inbox'&&!shown.length
 $('prev').disabled=page===0;$('next').disabled=a+7>=shown.length
 $('list').innerHTML=shown.slice(a,a+7).map(r=>'<button data-id="'+r.id+'" aria-pressed="'+(r.id===focusId)+'"><span class="actionIcon">'+icon(r.action)+'</span><span><b>'+labels[r.action]+(done.has(r.id)?' ✓':'')+'</b><span class="number">'+r.intent+'</span><span class="accountLabel">'+r.account+'</span><span class="finding s'+r.state+'">'+symbols[r.state]+' &nbsp;'+names[r.state]+'</span></span></button>').join('')
}
function openId(id){
 if(id==null)return
 focusId=id;step=0;hiddenReceipts=false;refresh()
 $('list').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
}
$('list').onclick=e=>{const b=e.target.closest('button');if(b){openId(+b.dataset.id);if(innerWidth<=860)$('inspection').scrollIntoView({block:'start'})}}
$('list').onkeydown=e=>{
 if(['ArrowUp','ArrowDown'].includes(e.key)){
  e.preventDefault()
  openId(shown[shown.findIndex(r=>r.id===focusId)+(e.key==='ArrowDown'?1:-1)]?.id)
 }
}
$('prev').onclick=()=>openId(shown[(page-1)*7]?.id)
$('next').onclick=()=>openId(shown[(page+1)*7]?.id)
$('kind').onchange=$('search').oninput=()=>refresh(true)
$('set').onchange=()=>start(+$('set').value)
function viewed(){
 const base=all[focusId]
 if(!hiddenReceipts||base.state===3)return base
 const masked=audit(base.rows.map(e=>e.outcome!=='ok'?{...e,receipt:''}:e))[0]
 return {...masked,id:base.id,state:category(masked)}
}
function related(r){
 const ids=new Set(),lookup=visible
 for(const x of r.receipts)for(const i of lookup.owners.get(JSON.stringify([r.account,x])))if(i!==r.id)ids.add(i)
 return [...ids]
}
function inspect(){
 const el=$('inspection')
 if(focusId<0){el.innerHTML='<h2>No results</h2><p>Try another filter or search term.</p><button id="clear">Clear filters</button>';$('clear').onclick=()=>{filter=-1;$('kind').value=$('search').value='';refresh(true)};return}
 const base=all[focusId],r=viewed(),n=r.rows.length
 step=Math.min(step,n-1)
 const linked=related(r),hasTimeout=base.state!==3&&base.rows.some(e=>e.outcome!=='ok'&&e.receipt)
 const offset=Math.max(0,Math.min(n-3,step-1))
 const cells=r.rows.slice(offset,offset+3).map((e,i)=>{
  const j=offset+i
  return '<button class="lane" data-row="'+j+'" aria-label="Inspect '+e.attempt+'" aria-pressed="'+(j===step)+'"><span>'+e.attempt+'</span><span class="'+(e.outcome==='ok'?'':'lost')+'">'+e.outcome+'</span><span class="'+(!e.receipt?'gap':'')+'">'+(e.receipt||'Missing')+'</span></button>'
 }).join('')
 const selectedRow=r.rows[step]
 el.innerHTML='<button class="mobileBack" id="toList">↑ Inbox</button><div class="spread"><div class="lineId">'+base.account+' / '+base.intent+'</div><button id="review" aria-pressed="'+done.has(base.id)+'">'+icon('check')+(done.has(base.id)?'Reviewed · undo':'Mark reviewed')+'</button></div>'+
 '<div aria-live="polite"><h2 class="findingTitle">'+(r.state===1&&r.rows.length>2?'Incomplete evidence':headings[r.state])+'</h2><p class="desc">'+describe(r)+'</p></div>'+
 '<div class="scope"><div class="spread"><b>'+icon('wave')+' Signal</b><span class="traceCaption">'+(hiddenReceipts?'SIMULATION · LOST REPLIES':'SOURCE ORDER · NO TIMESTAMPS')+'</span></div>'+
 '<div class="wave"><div class="keys"><span>Request</span><span>Reply</span><span>Receipt</span></div>'+cells+'</div>'+
 '<div class="transport"><button id="back" aria-label="Previous call" '+(step===0?'disabled':'')+'>◀</button><input type="range" aria-label="Selected call" min="1" max="'+n+'" value="'+(step+1)+'" '+(n===1?'disabled':'')+'><button id="forward" aria-label="Next call" '+(step===n-1?'disabled':'')+'>▶</button><span>'+(step+1)+' / '+n+'</span></div></div>'+
 '<div class="spread call"><span class="number">'+selectedRow.attempt+' → '+selectedRow.target+'</span>'+(hasTimeout?'<label><input type="checkbox" id="hide" '+(hiddenReceipts?'checked':'')+'> Hide receipts for lost replies</label>':'')+'</div>'+
 (hiddenReceipts?'<p class="note">Simulation only. Inbox counts and exports retain the original evidence.</p>':'')+
 '<div class="spread"><h2 class="rowsTitle">'+(hiddenReceipts?'Simulated':'Recorded')+' calls</h2><small>'+base.count+(base.count===1?' source row':' source rows')+' · '+n+(n===1?' unique call':' unique calls')+'</small></div>'+
 '<div class="records">'+r.rows.map((e,i)=>'<button data-row="'+i+'" aria-pressed="'+(step===i)+'"><span>'+e.attempt+'</span><span>'+e.action+' · '+e.target+'</span><span>'+e.outcome+'</span><span>'+(e.receipt||'Missing')+'</span></button>').join('')+'</div>'+
 (linked.length?'<div class="links">Shared receipt with '+linked.map(i=>'<button class="link" data-link="'+i+'">'+all[i].intent+' ↗</button>').join(' ')+'</div>':'')+
 '<div class="spread end"><small>Receipt IDs alone cannot prove settlement.</small><button id="advance" '+(shown.length<2?'disabled':'')+'>Next intent →</button></div>'
 el.querySelector('input[type=range]').onchange=e=>{step=+e.target.value-1;inspect();el.querySelector('input[type=range]').focus({preventScroll:true})}
 if($('hide'))$('hide').onchange=e=>{hiddenReceipts=e.target.checked;step=0;inspect();$('hide').focus({preventScroll:true})}
}
$('inspection').onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.id==='toList'){$('inbox').scrollIntoView();return}
 if(b.dataset.link){filter=-1;$('kind').value=$('search').value='';openId(+b.dataset.link);return}
 if(b.id==='review'){if(done.has(focusId))done.delete(focusId);else done.add(focusId);refresh();$('review')?.focus({preventScroll:true});return}
 if(b.id==='advance'){openId(shown[(shown.findIndex(r=>r.id===focusId)+1)%shown.length].id);return}
 if(b.dataset.row!=null)step=+b.dataset.row
 else if(b.id==='back')step--
 else if(b.id==='forward')step++
 else return
 step=Math.max(0,step);inspect()
 const focus=b.id?$(b.id):$('inspection').querySelector((b.classList.contains('lane')?'.lane':'.records button')+'[data-row="'+step+'"]')
 focus?.focus({preventScroll:true})
}
$('reset').onclick=()=>{mask=false;index=0;marks.forEach(m=>m.clear());start(0);mode('inbox')}
$('sample').onclick=()=>save('fictional-events',events)
$('load').onclick=()=>{$('msg').textContent='';$('file').value='';$('modal').showModal()}
$('close').onclick=()=>$('modal').close()
$('go').onclick=async()=>{
 try{
  const f=$('file').files[0]
  if(!f||f.size>6000000)throw Error('Choose a JSON file under 6 MB.')
  const d=JSON.parse(await f.text())
  if(!audit(d).length)throw Error('File contains no events.')
  groups[2]=d;marks[2].clear()
  if($('set').options.length===2)$('set').add(new Option('Imported JSON','2'))
  start(2);mode('inbox');$('modal').close()
 }catch(e){$('msg').textContent=e instanceof SyntaxError?'Invalid JSON. Check the sample format.':e.message}
}
$('export').onclick=()=>save('review-'+active,active==='lab'?{groundTruth:matrix[index],maskLostReplies:mask}:active==='bench'?matrix:shown.map(({search,outcomes,id,state,count,...r})=>({...r,finding:names[state],sourceRows:count,reviewed:done.has(id)})))
start(0);mode('inbox')
