// Execute the built application against a minimal DOM stub to catch startup and routing errors.
const vm=require('node:vm'), assert=require('node:assert/strict'),fs=require('node:fs')
const page=fs.readFileSync(__dirname+'/../index.html','utf8')
const shadow=page.split('<template id="payment-ui">')[1].split('</template>')[0]
function scope(html){
 const fields={}
 for(const [,name] of html.matchAll(/ id="([^"]+)"/g)){
  fields[name]={value:'',style:{},innerHTML:'',content:{cloneNode(){}},focus(){},querySelector(){return {focus(){}}},attachShadow(){return payment}}
 }
 return {getElementById:id=>fields[id]||null,append(){},querySelectorAll:()=>[]}
}
const document=scope(page.replace(shadow,'')),payment=scope(shadow)
const script=page.split('<script>')[1].split('</script>')[0]
const ctx=vm.createContext({document,assert,console})
const run=code=>vm.runInContext(code,ctx)
run(script)
run(`
for(const id of Object.keys(modes)){
 mode(id)
 assert.equal($(id==='lab'?'sim':id).hidden,false)
}
mode('inbox')
assert.equal(all.length,1000)
assert.equal(matrix.filter(m=>m.partial).length,8)
assert.equal($('bench').innerHTML.split('Partial evidence').length-1,8)
$('search').value='outcome';refresh(true);assert.equal(shown.length,0)
$('search').value='ok';refresh(true);assert(shown.every(r=>r.rows.some(e=>e.outcome==='ok')))
start(1);hiddenReceipts=true
assert.equal(viewed().state,1);assert.equal(all[0].state,0)
done.add(0);start(0);start(1);assert(done.has(0))
const e={...data[0]}
groups[2]=[e,{...e,receipt:'other'},{...e,account:'second'}]
start(2)
assert.equal(all.length,2)
assert($('list').innerHTML.includes('second'))
assert.equal(all[0].state,3);assert(!$( 'inspection' ).innerHTML.includes('id="hide"'))
hiddenReceipts=true;assert.equal(viewed().rows.length,2)
`)
assert.equal(payment.getElementById('label').textContent,'300 orders')
console.log('Workspace startup, four routes, payment mount, scenario labels, search, accounts, masking and review marks passed')
