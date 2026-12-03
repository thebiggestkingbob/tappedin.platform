import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {handle} from '../server/handler.mjs';

const app='https://www.tappedin.co.za', supabase='https://production-project.supabase.co';
const oauthEnv={TAPPEDIN_GOOGLE_OAUTH_ENABLED:'true', APP_URL:app,SUPABASE_URL:supabase,SUPABASE_PUBLISHABLE_KEY:'test-public-key'};
const never=()=>assert.fail('provider called before application flow validation');
async function begin(fields={},options={}) {
 const origin=options.origin??app;
 return handle(new Request(app+'/auth/oauth/google',{method:'POST',headers:{origin,'content-type':'application/x-www-form-urlencoded',...(options.headers||{})},body:new URLSearchParams(fields)}),{oauthEnv:options.env??oauthEnv,authCall:never});
}
async function responseDetails(result) {
 const authorization=new URL((await result.json()).authorizeUrl);
 const callback=new URL(authorization.searchParams.get('redirect_to'));
 const set=result.headers.getSetCookie()[0];
 const value=set.split(';')[0];
 const flow=JSON.parse(Buffer.from(value.split('=')[1],'base64url'));
 return {authorization,callback,set,value,flow};
}
const requestCallback=(url, cookie, authCall=never)=>handle(new Request(url,{headers:cookie?{cookie}:{}}),{oauthEnv,authCall});
const valid={ok:true,body:{user:{id:'unchanged-supabase-identity'},access_token:'test-access',refresh_token:'test-refresh',provider_token:'upstream-token-never-set',provider_refresh_token:'upstream-refresh-never-set',expires_in:3600}};
test('Google starts disabled and provider availability requires a canonical HTTPS origin',async()=>{
 for(const config of [{},{...oauthEnv,TAPPEDIN_GOOGLE_OAUTH_ENABLED:'false'},{...oauthEnv,APP_URL:'https://different.example'},{...oauthEnv,SUPABASE_URL:'http://danger.test'}]){
  const providers=await handle(new Request(app+'/api/auth/providers'),{oauthEnv:config});
  assert.deepEqual(await providers.json(),{google:false});
  assert.equal((await begin({}, {env:config})).status,404);
 }
 const providers=await handle(new Request(app+'/api/auth/providers'),{oauthEnv});
 assert.deepEqual(await providers.json(),{google:true});
 assert.equal((await begin({}, {origin:'https://other.example'})).status,403);
 assert.equal((await begin({}, {headers:{'sec-fetch-site':'cross-site'}})).status,403);
});
test('OAuth starts only Google, with S256 challenge and a host-only transaction cookie',async()=>{
 const response=await begin({provider:'apple',redirect_to:'https://outside.example',return_to:'//outside.example'});
 assert.equal(response.status,200);
 const {authorization,callback,set,flow}=await responseDetails(response);
 assert.equal(authorization.origin,supabase);
 assert.equal(authorization.pathname,'/auth/v1/authorize');
 assert.equal(authorization.searchParams.get('provider'),'google');
 assert.equal(authorization.searchParams.get('code_challenge_method'),'s256');
 assert.equal(authorization.searchParams.get('code_challenge'),createHash('sha256').update(flow.verifier).digest('base64url'));
 assert.equal(callback.origin,app);assert.equal(callback.pathname,'/auth/oauth/callback');
 assert.equal(callback.search,'');
 assert.equal(flow.next,'/app');
 assert.match(set,/^__Host-ti-google-flow=.*; Path=\/; Max-Age=600; HttpOnly; Secure; SameSite=Lax$/);
 assert.ok(!authorization.href.includes(flow.verifier));
 assert.equal(response.headers.get('cache-control'),'no-store');
});
test('server accepts only a callback matching this browser and consumes verifier without returning provider tokens',async()=>{
 const {callback,value,flow}=await responseDetails(await begin({intent:'signup',kind:'fan',return_to:'/join?kind=industry'}));
 callback.searchParams.set('code','test-auth-code');
 assert.equal((await requestCallback(callback,'')).headers.get('location'),app+'/login?oauth=failed');
 const otherFlow=await responseDetails(await begin());
 const wrongBrowser=await requestCallback(callback,otherFlow.value,async(_path,body)=>{
  assert.notEqual(body.code_verifier,flow.verifier);
  return {ok:false,body:{error:'wrong verifier'}};
 });
 assert.equal(wrongBrowser.headers.getSetCookie().length,1);
 const response=await requestCallback(callback,value,async(path,body)=>{
  assert.equal(path,'token?grant_type=pkce');
  assert.deepEqual(body,{auth_code:'test-auth-code',code_verifier:flow.verifier});
  return valid;
 });
 assert.equal(response.status,303);assert.equal(response.headers.get('location'),app+'/join?kind=fan');
 const cookies=response.headers.getSetCookie();
 assert.equal(cookies.length,3);
 assert.match(cookies[0],/Max-Age=0/);
 assert.ok(cookies.slice(1).every(c=>c.includes('HttpOnly')&&c.includes('Secure')&&c.includes('SameSite=Lax')));
 assert.ok(!cookies.join(';').includes('upstream-'));
 assert.equal(await response.text(),'');
});
test('cancelled, rejected and malformed flows do not set login cookies; return URL is restricted',async()=>{
 const {callback,value}=await responseDetails(await begin({return_to:'/stakeholder/invite_2?redirect_to=https://outside.example'}));
 const canceled=new URL(callback);canceled.searchParams.set('error','access_denied');
 const response=await requestCallback(canceled,value);
 const failed=new URL(response.headers.get('location'));
 assert.equal(failed.origin,app);assert.equal(failed.searchParams.get('return_to'),'/stakeholder/invite_2');
 assert.equal(response.headers.getSetCookie().length,1);
 callback.searchParams.set('code','test-auth-code');
 const invalid=await requestCallback(callback,value,async()=>({ok:false,status:400,body:{error:'invalid_grant'}}));
 assert.equal(invalid.headers.getSetCookie().length,1);
 callback.searchParams.append('code','other-code');
 assert.equal((await requestCallback(callback,value)).headers.getSetCookie().length,1);
});
