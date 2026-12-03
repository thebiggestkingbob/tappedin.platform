import {createHash, randomBytes} from 'node:crypto';
import {cookieValues, sessionCookies} from './supabase.mjs';

const COOKIE = '__Host-ti-google-flow';
const MAX_AGE = 600;
const CALLBACK_PATH = '/auth/oauth/callback';
const BASE64URL = /^[A-Za-z0-9_-]+$/;
const COMMON_HEADERS = {'cache-control':'no-store', 'referrer-policy':'no-referrer'};

function httpsOrigin(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && url.href === url.origin + '/' ? url.origin : '';
  } catch { return ''; }
}

export function googleOAuthConfig(env, origin) {
  if (env.TAPPEDIN_GOOGLE_OAUTH_ENABLED !== 'true') return null;
  const app = httpsOrigin(env.APP_URL), supabase = httpsOrigin(env.SUPABASE_URL);
  if (!app || !supabase || app !== origin || !(env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY)) return null;
  return {app,supabase};
}

function backToApp(value, origin) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || value.length > 512) return null;
  try {
    const url = new URL(value,origin);
    if (url.origin !== origin || !/^(?:\/(?:app|join|feed)|\/(?:claim|stakeholder|invite|project-invite)\/[A-Za-z0-9_-]{1,120})$/.test(url.pathname)) return null;
    // The destination paths never forward raw external targets. Keep only current journey parameters.
    const search = new URLSearchParams();
    if (url.pathname === '/join' && ['industry','fan'].includes(url.searchParams.get('kind'))) search.set('kind',url.searchParams.get('kind'));
    if (['/app','/feed'].includes(url.pathname) && /^[A-Za-z0-9_-]{1,120}$/.test(url.searchParams.get('work') || '')) search.set('work',url.searchParams.get('work'));
    const hash = ['#feed','#discover','#profile','#inbox','#office','#settings'].includes(url.hash) ? url.hash : '';
    return url.pathname + (search.size ? '?' + search : '') + hash;
  } catch { return null; }
}
function errorResponse(message,status) {
  return new Response(message,{status,headers:{...COMMON_HEADERS,'content-type':'text/plain; charset=utf-8'}});
}
function cookie(data,age=MAX_AGE) {
  return COOKIE+'='+data+'; Path=/; Max-Age='+age+'; HttpOnly; Secure; SameSite=Lax';
}
function redirect(to,cookies=[]) {
  const headers=new Headers({...COMMON_HEADERS,location:to});
  for (const value of cookies) headers.append('set-cookie',value);
  return new Response(null,{status:303,headers});
}
function flowCookie(request) {
  try {
    const value=cookieValues(request)[COOKIE];
    if (!value || value.length>1800 || !BASE64URL.test(value)) return null;
    const data=JSON.parse(Buffer.from(value,'base64url').toString('utf8'));
    return typeof data.verifier==='string' && data.verifier.length===43 && BASE64URL.test(data.verifier) &&
      Number.isSafeInteger(data.issued) && data.issued<=Date.now() && Date.now()-data.issued<=MAX_AGE*1000 ? data : null;
  } catch { return null; }
}

export async function beginGoogleOAuth(request, config) {
  if (!config) return errorResponse('Google sign-in is not available.',404);
  if (request.headers.get('origin')!==config.app || request.headers.get('sec-fetch-site')==='cross-site') return errorResponse('Return to the sign-in page and try again.',403);
  if (request.headers.get('content-type')?.split(';')[0]!=='application/x-www-form-urlencoded' || Number(request.headers.get('content-length')||0)>2048) return errorResponse('Invalid sign-in request.',400);
  const raw=await request.text();
  if (raw.length>2048) return errorResponse('Invalid sign-in request.',400);
  const fields=new URLSearchParams(raw), signup=fields.get('intent')==='signup', kind=fields.get('kind')==='fan'?'fan':'industry';
  const fallback=signup ? '/join?kind='+kind : '/app';
  const input=backToApp(fields.get('return_to'),config.app);
  const next=signup && input?.startsWith('/join') ? fallback : input || fallback;
  const verifier=randomBytes(32).toString('base64url');
  const callback=new URL(CALLBACK_PATH,config.app);
  const authorize=new URL('/auth/v1/authorize',config.supabase);
  authorize.search=new URLSearchParams({provider:'google',redirect_to:callback.href,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'s256'});
  const encoded=Buffer.from(JSON.stringify({verifier,next,signup,kind,issued:Date.now()})).toString('base64url');
  return new Response(JSON.stringify({authorizeUrl:authorize.href}),{status:200,headers:{...COMMON_HEADERS,'content-type':'application/json','set-cookie':cookie(encoded)}});
}

export async function completeGoogleOAuth(request, config, authCall) {
  if (!config) return errorResponse('Google sign-in is not available.',404);
  const url=new URL(request.url), flow=flowCookie(request);
  const destination=request.headers.get('sec-fetch-dest');
  if (destination && destination!=='document') return errorResponse('Open this page in your browser to finish signing in.',400);
  if (!flow) return redirect(new URL('/login?oauth=failed',config.app).href);
  const clear=cookie('',0);
  const next=backToApp(flow.next,config.app) || (flow.signup ? '/join?kind='+(flow.kind==='fan'?'fan':'industry') : '/app');
  const errorURL=new URL(flow.signup?'/signup':'/login',config.app);
  errorURL.searchParams.set('oauth','failed');
  if (flow.signup) errorURL.searchParams.set('kind',flow.kind==='fan'?'fan':'industry');
  if (next!=='/app') errorURL.searchParams.set('return_to',next);
  const failure=()=>redirect(errorURL.href,[clear]);
  const codes=url.searchParams.getAll('code'), code=codes[0];
  if (url.searchParams.has('error') || codes.length!==1 || code.length<8 || code.length>512 || !BASE64URL.test(code)) return failure();
  try {
    // Supabase validates provider OAuth state and only exchanges this code with its
    // matching PKCE verifier, which exists only in the initiating browser cookie.
    const result=await authCall('token?grant_type=pkce',{auth_code:code,code_verifier:flow.verifier});
    if (!result.ok || !result.body?.user?.id || !result.body.access_token || !result.body.refresh_token) return failure();
    return redirect(new URL(next,config.app).href,[clear,...sessionCookies(result.body,true)]);
  } catch { return failure(); }
}
