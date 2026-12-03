import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../web/product-tour.js', import.meta.url),'utf8');
function harness({kind='industry', signedIn=true, id='p1', route='app', view='feed', path='/app', search='', storage=new Map()}={}) {
 const nodes={};
 const jobs=[];
 const location={pathname:path,search};
 const button=()=>({focus(){},addEventListener(_name,fn){this.onclick=fn}});
 const replay=button();
 const openDialogs={other:false};
 const dialog={
  listeners:{},
  querySelector(selector){return nodes[selector]??=button()},
  setAttribute(){},
  addEventListener(name,cb){this.listeners[name]=cb},
  showModal(){this.open=true},
  close(){this.open=false;this.listeners.close?.()},
  remove(){this.removed=true}
 };
 const account={signedIn, profile:id?{id,kind}:null};
 const navigations=[];
 const context=vm.createContext({
  account, route, view, location, URLSearchParams,
  renderSettings:()=>'<section>Settings</section>',
  render:()=>{},
  nav:v=>navigations.push(v),
  openProfile:v=>navigations.push(v),
  document:{
   activeElement:null,
   body:{append(){}},
   createElement:()=>dialog,
   querySelector:s=>s==='[data-product-tour-replay]'?replay:s.startsWith('dialog')&&openDialogs.other?{}:null
  },
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  setTimeout(job){return jobs.push(job)},
  clearTimeout(n){if(n)jobs[n-1]=null}
 });
 vm.runInContext(source,context);
 return {context,dialog,nodes,account,location,openDialogs,replay,navigations,storage,draw(){context.render();while(jobs.length)jobs.shift()?.()}};
}
test('first eligible landing starts the guide, advances, finishes, restores no auto-tour on reload, and offers replay',()=>{
 const h=harness();
 h.draw();
 assert.equal(h.dialog.open,true); assert.equal(h.nodes.h2.textContent,'Feed');
 for(const title of ['Discover','Inbox','Office','My profile']){
  h.nodes['[data-tour-next]'].onclick(); assert.equal(h.nodes.h2.textContent,title);
 }
 assert.equal(h.nodes['[data-tour-next]'].textContent,'Finish tour');
 h.nodes['[data-tour-next]'].onclick();assert.equal(h.dialog.open,false);
 const reloaded=harness({storage:h.storage});reloaded.draw();assert.ok(!reloaded.dialog.open);
 assert.match(reloaded.context.renderSettings(),/Replay platform tour/);
 reloaded.replay.onclick();assert.equal(reloaded.dialog.open,true);
});
test('gates automatic tour on auth, onboarding, ordinary home feed and any open dialogs',()=>{
 for(const options of [{signedIn:false},{id:null},{route:'join'},{route:'login'},{route:'signup'},{view:'inbox'},{path:'/invite/123'},{search:'?work=123'}]){
  const h=harness(options);h.draw();assert.ok(!h.dialog.open,JSON.stringify(options));
 }
 const p=harness();p.openDialogs.other=true;p.draw();assert.ok(!p.dialog.open);
 p.openDialogs.other=false;p.draw();assert.equal(p.dialog.open,true);
});
test('fan steps omit Office, open destinations, and do not mark another account',()=>{
 const h=harness({kind:'fan'});h.draw();
 assert.match(h.nodes['[data-tour-progress]'].textContent,/1 \/ 4/);
 h.nodes['[data-tour-next]'].onclick();
 h.nodes['[data-tour-open]'].onclick();
 assert.deepEqual(h.navigations,['discover']);assert.equal(h.dialog.open,false);
 const other=harness({id:'p2',storage:h.storage});other.draw();assert.equal(other.dialog.open,true);
 let prevented=false;other.dialog.listeners.cancel({preventDefault(){prevented=true}});
 assert.equal(prevented,true);assert.equal(other.dialog.open,false);
});
