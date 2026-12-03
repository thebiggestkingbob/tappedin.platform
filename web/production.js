let authEmail='',authPending=false,authMode='account';
const launchLanding=renderLanding;
renderLanding=function(){let html=launchLanding();html=html.replace(/<a[^>]*href="\/demo[^\"]*"[^>]*>.*?<\/a>/g,'');return html};
renderAuth=function(){
 const signup=route==='signup',recover=!signup&&authMode==='recover';
 const showGoogle=!account.signedIn&&!recover&&!authPending;
 if(showGoogle)queueMicrotask(()=>mountGoogleChoice(document.getElementById('google-choice')));
 const googleError=showGoogle&&new URLSearchParams(location.search).get('oauth')==='failed'?'<p class="notice" role="alert">Google sign-in wasn’t completed. Try again or continue with your email and password.</p>':'';
 return `${siteTop()}<section class="onboard"><div class="eyebrow">${signup?'FIND YOUR PLACE IN THE INDUSTRY':'WELCOME BACK'}</div><h2>${signup?'Get tapped in.':recover?'Reset your password.':'Log in.'}</h2>${googleError}${account.signedIn?`<p>You are already signed in.</p><a class="btn primary" href="${account.profile?'/app':'/join'}">${account.profile?'Open feed':'Complete your profile'}</a><a class="text-btn" href="/auth/logout">Log out</a>`:`<form onsubmit="event.preventDefault();submitAccount()">${signup?`<label for="account-kind">Account type</label><select id="account-kind" onchange="signupKind=this.value"><option value="industry" ${signupKind==='industry'?'selected':''}>Industry member</option><option value="fan" ${signupKind==='fan'?'selected':''}>Fan</option></select>`:''}<p>${authPending?(signup?'Enter the confirmation code from your email. Then sign in with your password.':'Enter your reset code and choose a new password.'):signup?'Create your account with an email and password.':recover?'We will email you a password reset code.':'Sign in with your account email and password.'}</p><label for="auth-email">Email address</label><input id="auth-email" type="email" autocomplete="email" maxlength="254" required value="${esc(authEmail)}" ${authPending?'readonly':''}>${authPending?'<label for="auth-code">Email code</label><input id="auth-code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" maxlength="10" required>':''}${(!recover&&!authPending)||(recover&&authPending)?`<label for="auth-password">${recover?'New password':'Password'}</label><input id="auth-password" type="password" autocomplete="${signup||recover?'new-password':'current-password'}" ${signup||recover?'minlength="10"':''} maxlength="1024" required>${signup||recover?'<p>Use at least 10 characters.</p><label for="auth-password-confirm">Confirm password</label><input id="auth-password-confirm" type="password" autocomplete="new-password" minlength="10" maxlength="1024" required>':''}`:''}<div id="form-error" class="error" role="alert"></div><button class="btn primary" id="auth-submit" type="submit">${authPending?(signup?'Confirm email':'Save new password'):signup?'Create account':recover?'Send reset code':'Log in'}</button></form>${showGoogle?`<div id="google-choice" data-google-intent="${signup?'signup':'login'}"></div>`:''}${authPending?'<button class="text-btn" onclick="authPending=false;render()">Request another code / change email</button>':''}<p>${signup?'Already have an account? <a href="/login">Log in</a>':recover?'<button class="text-btn" onclick="setAccountMode(\'account\')">Back to login</button>':'<button class="text-btn" onclick="setAccountMode(\'recover\')">Forgot password?</button><br>New here? <a href="/signup">Create an account</a>'}</p>`}</section>`;
};
let googleChoices;

function mountGoogleChoice(holder) {
 if (!holder) return;
 googleChoices ||= api('/api/auth/providers').then(data=>data.google===true).catch(()=>false);
 googleChoices.then(available=>{
  if (!available || !holder.isConnected) return;
  const signup=holder.dataset.googleIntent==='signup';
  holder.innerHTML='<div class="muted" aria-hidden="true" style="margin:18px 0 8px">or</div><form method="post" action="/auth/oauth/google" aria-label="Google sign-in"><input type="hidden" name="intent"><input type="hidden" name="kind"><input type="hidden" name="return_to"><button type="submit" class="btn">Continue with Google</button></form>';
  const form=holder.querySelector('form');
  form.elements.namedItem('intent').value=signup?'signup':'login';
  form.elements.namedItem('return_to').value=new URLSearchParams(location.search).get('return_to')||'';
  const setKind=()=>{form.elements.namedItem('kind').value=document.getElementById('account-kind')?.value||'industry'};
  setKind();
  form.addEventListener('submit',async event=>{
   event.preventDefault();
   setKind();
   const button=form.querySelector('button');
   if(button.disabled)return;
   button.disabled=true;
   try{
    const response=await fetch(form.action,{method:'POST',body:new URLSearchParams(new FormData(form)),credentials:'same-origin',redirect:'error'});
    if(!response.ok)throw new Error();
    const {authorizeUrl}=await response.json();
    const target=new URL(authorizeUrl);
    if(target.protocol!=='https:'||target.username||target.password||target.pathname!=='/auth/v1/authorize')throw new Error();
    location.assign(target.href);
   }catch{
    button.disabled=false;
    const message=document.getElementById('form-error');
    if(message)message.textContent='Google sign-in is unavailable right now. Try again or use email and password.';
   }
  });
 });
}

function setAccountMode(mode){authEmail=document.getElementById('auth-email')?.value.trim()||authEmail;authPending=false;authMode=mode;render()}
async function submitAccount(){
 const signup=route==='signup',recover=!signup&&authMode==='recover';
 if(!signup&&!recover)return signInPassword();
 const email=document.getElementById('auth-email').value.trim(),password=document.getElementById('auth-password')?.value,confirm=document.getElementById('auth-password-confirm')?.value,token=document.getElementById('auth-code')?.value.trim();
 if(password!==undefined&&(password.length<10||password!==confirm))return error('Use at least 10 characters and enter the same password twice.');
 const button=document.getElementById('auth-submit');button.disabled=true;
 try{
  const path=signup?(authPending?'confirm':'signup'):(authPending?'reset':'recover');
  const result=await api('/api/auth/'+path,'POST',{email,...(password!==undefined?{password}:{}),...(token?{token}:{})});
  authEmail=email;
  if(authPending||signup&&result.confirmationRequired===false){authPending=false;authMode='account';route='login';const params=new URLSearchParams(location.search);if(signup&&!params.has('return_to'))params.set('return_to','/join?kind='+signupKind);history.replaceState(null,'','/login'+(params.size?'?'+params.toString():''));render();toast(recover?'Password updated. Sign in with your new password.':'Account confirmed. Sign in with your password.');}
  else{authPending=true;render();toast(signup?'Check your email for your confirmation code.':'If this account exists, a reset code will arrive by email.');}
 }catch(e){button.disabled=false;error(e.message)}
}
async function signInPassword(){const email=document.getElementById('auth-email').value.trim(),password=document.getElementById('auth-password').value;if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!password)return error('Enter your email and password.');const button=document.getElementById('auth-submit');button.disabled=true;try{await api('/api/auth/password','POST',{email,password});document.getElementById('auth-password').value='';const session=await api('/api/auth/session');if(!session.signedIn)throw new Error('Your browser didn’t retain the sign-in. Enable cookies for this site and try again.');const ret=new URLSearchParams(location.search).get('return_to');location.assign(ret&&ret.startsWith('/')&&!ret.startsWith('//')&&!ret.includes('\\')?ret:'/app')}catch(e){button.disabled=false;error(e.message)}}

const liveOfficeUpload=uploadOfficeFile;
uploadOfficeFile=async function(){const file=document.getElementById('office-upload').files[0];if(!file)return error('Choose a media file.');if(file.size>25000000)return error('Use a file under 25 MB.');const button=document.getElementById('office-upload-submit'),progress=document.getElementById('upload-progress');button.disabled=true;progress.textContent='Preparing upload…';try{const ticket=await api('/api/storage/ticket','POST',{project:officeProject.id});progress.textContent='Uploading…';const direct=await fetch(ticket.url,{method:'PUT',headers:{'content-type':file.type||fileMime(file.name)},body:file});if(!direct.ok)throw new Error('Upload failed. Try again.');progress.textContent='Saving media to project…';const r=await api('/api/storage/complete','POST',{ticket:ticket.id,project:officeProject.id,version:officeProject.version,filename:file.name,type:file.type||fileMime(file.name)});officeProject=r.project;const ix=officeProjects.findIndex(p=>p.id===officeProject.id);if(ix>=0)officeProjects[ix]=officeProject;officeTab='assets';closeModal();render();toast('Media uploaded and saved.')}catch(e){button.disabled=false;progress.textContent='Upload not saved.';error(e.message)}};
