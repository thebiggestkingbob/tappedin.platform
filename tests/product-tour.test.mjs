import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../web/product-tour.js',import.meta.url),'utf8');
function harness({kind='industry', id='p1', route='app', view='feed', storage=new Map(), path='/app', search='', blocked=false}={}) {
  function element() {
    const classes=new Set();
    return {classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)},
      classes,focus(){document.activeElement=this},scrollIntoView(){this.scrolled=true},
      matches:()=>true,click(){this.clicks=(this.clicks||0)+1},
      contains:el=>Object.values(nodes).includes(el),
      remove(){this.removed=true},setAttribute(){},addEventListener(name,fn){this['on'+name]=fn}};
  }
  const nodes={}, panel={...element(),querySelector:s=>nodes[s]??=element()};
  const target=element(), main=element(), replay=element(), jobs=new Map(), navigations=[];
  const document={body:{...element(),append(){}},createElement:()=>panel,querySelector:s=>
    s==='#main'?main:s.startsWith('#main ')?target:s==='dialog[open]'?blocked:s==='[data-product-tour-replay]'?replay:null};
  const account={signedIn:true,profile:{id,kind}};
  let job=0;
  const context=vm.createContext({
    account,route,view,officeDesk:'teams',activeProfile:null,URLSearchParams,document,
    location:{pathname:path,search},renderSettings:()=>'<section>Settings</section>',render:()=>{},
    nav(v){navigations.push(v);context.view=v;context.render()},
    openProfile(v){navigations.push(v);context.activeProfile=v;context.view='profile';context.render()},
    setOfficeDesk(v){navigations.push(v);context.officeDesk=v;context.view='office';context.render()},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    setTimeout(fn){jobs.set(++job,fn);return job},clearTimeout:n=>jobs.delete(n)
  });
  vm.runInContext(source,context);
  return {context,nodes,panel,target,main,replay,navigations,storage,
    next:()=>nodes['[data-tour-next]'].onclick(),show:()=>nodes['[data-tour-show]'].onclick(),
    draw(){context.render();for(const [key,fn] of jobs){jobs.delete(key);fn()}}};
}

test('first-login tour uses the actual tools and navigates from Feed to profile',()=>{
  const h=harness();h.draw();
  assert.equal(h.nodes.h2.textContent,'Feed');
  assert.ok(h.target.classes.has('product-tour-highlight'));
  h.show();assert.equal(h.target.clicks,1);
  h.next();assert.equal(h.context.view,'discover');
  h.show();assert.equal(h.target.scrolled,true);assert.equal(h.target.clicks,1);
  h.next();h.show();assert.equal(h.target.clicks,2);
  h.next();assert.equal(h.context.officeDesk,'projects');
  h.next();assert.equal(h.context.activeProfile,'me');
  h.next();assert.ok(h.panel.removed);assert.equal(h.target.classes.size,0);
  const reload=harness({storage:h.storage});reload.draw();assert.equal(reload.nodes.h2,undefined);
  assert.match(reload.context.renderSettings(),/Replay platform tour/);
  reload.context.view='settings';reload.draw();reload.replay.onclick();
  assert.equal(reload.context.view,'feed');
});
test('fan route skips Office; Back and return go to real screens',()=>{
  const h=harness({kind:'fan'});h.draw();h.next();h.next();h.next();
  assert.equal(h.nodes.h2.textContent,'My profile');
  h.nodes['[data-tour-back]'].onclick();assert.equal(h.context.view,'inbox');
  h.context.nav('settings');assert.match(h.nodes['[data-tour-show]'].textContent,/Return to Inbox/);
  h.show();assert.equal(h.context.view,'inbox');
  h.nodes['[data-tour-skip]'].onclick();assert.ok(h.panel.removed);
});
test('first-run tour respects deep links, dialogs, prior skip, and account boundaries',()=>{
  for(const opts of [{search:'?work=w1'},{path:'/project-invite/id'},{blocked:true},{route:'join'},{view:'discover'}]){
    const h=harness(opts);h.draw();assert.equal(h.nodes.h2,undefined);
  }
  const old=harness({id:'p2',storage:new Map([['tappedin.product-tour.v1:p1','seen']])});
  old.draw();assert.equal(old.nodes.h2.textContent,'Feed');
  old.context.account.signedIn=false;old.draw();
  assert.ok(old.panel.removed);assert.equal(old.storage.size,1);
});
