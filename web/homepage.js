// Public presentation only. Assets are captures of existing views with fictional local data.
const homeProductViews={
 profile:{label:'Profile',title:'Show your work.',copy:'Build a professional profile that puts your skills, projects and experience in front of the right people.',detail:'Your roles. Your original work. Your confirmed credits.',image:'profile',width:760,height:740,alt:'Example professional profile showing roles, work history and a credited live session.',href:'/signup',action:'Build my profile'},
 discover:{label:'Discover',title:'Find your people.',copy:'Discover talent, creatives, professionals and businesses across the industry. Find the right people for your next project.',detail:'Search by role, location, work type and category.',image:'discover',width:850,height:720,alt:'TAPPED IN Discover with role and location filters and example member cards.',href:'/feed#discover',action:'Discover the industry'},
 workspace:{label:'Workspace',title:'Handle business.',copy:'Keep your projects, bookings, files and collaborations organised in one workspace.',detail:'Tasks, documents, assets and team messages. Together.',image:'workspace',width:662,height:680,alt:'Example Office project with an itemized budget, assigned items, recorded income and spending.',href:'/signup',action:'Make room for your next project'},
 opportunities:{label:'Opportunities',title:'Make moves.',copy:'Find briefs, gigs and collaborations. Apply for a role, invite the right people and build the team for what comes next.',detail:'Opportunities connect to real people. Project invitations bring them into the work.',image:'team',width:850,height:600,alt:'Example project team showing its owner, an accepted collaborator and workspace tabs for meetings and budgets.',href:'/feed#opportunities',action:'Explore opportunities'}
};
let homeProductView='profile';
function homeImage(name,alt,width,height,{eager=false,className=''}={}){
 const captureSizes=typeof homeAssetDimensions==='undefined'?{}:homeAssetDimensions;const captured=captureSizes[name];if(captured){width=captured.width;height=captured.height}
 const mobileSizes={profile:[390,740],discover:[390,1000],workspace:[390,750],credits:[352,800],team:[390,650],support:[390,943]};
 const image=`<img class="${className}" src="/homepage/${name}.webp" alt="${alt}" width="${width}" height="${height}" loading="${eager?'eager':'lazy'}" decoding="async"${eager?' fetchpriority="high"':''}>`;
 const mobile=captureSizes[name+'-mobile']?[captureSizes[name+'-mobile'].width,captureSizes[name+'-mobile'].height]:mobileSizes[name];
 return mobile?`<picture><source media="(max-width: 780px)" srcset="/homepage/${name}-mobile.webp" width="${mobile[0]}" height="${mobile[1]}">${image}</picture>`:image;
}
function homeArtistJourney(){
 const stages=[
  ['The song','An artist releases a single. They add the Spotify link to their TAPPED IN profile and credit the producer.'],
  ['The music video','They add the YouTube video and credit the director, camera crew and stylist for their roles.'],
  ['The next connection','Someone discovers the video, opens its credits, finds the stylist’s profile and reaches out about their next shoot.']
 ];
 return `<section class="home-section home-examples" aria-labelledby="home-examples-title"><div class="eyebrow">ONE ARTIST’S JOURNEY · ILLUSTRATIVE EXAMPLE</div><h2 id="home-examples-title">FROM ONE SONG TO THE NEXT OPPORTUNITY.</h2><ol class="home-journey">${stages.map(([title,copy],i)=>`<li><span class="eyebrow">0${i+1}</span><h3>${title}</h3><p>${copy}</p></li>`).join('')}</ol><a class="text-btn home-journey-link" href="/feed">Explore the real work</a></section>`;
}
function homeProductPanel(key){const p=homeProductViews[key];return `<div class="home-feature-copy"><div class="eyebrow">${p.label.toUpperCase()} / TAPPED IN</div><h3>${p.title}</h3><p>${p.copy}</p><p class="home-detail">${p.detail}</p><a class="text-btn" href="${p.href}">${p.action}</a></div><figure class="home-screen">${homeImage(p.image,p.alt,p.width,p.height)}<figcaption>Actual ${p.label.toLowerCase()==='opportunities'?'project team':p.label.toLowerCase()} interface · illustrative sample content</figcaption></figure>`}
function setHomeProductView(key,focus=false){if(!homeProductViews[key])return;homeProductView=key;const panel=document.getElementById('home-product-panel');if(!panel)return;panel.innerHTML=homeProductPanel(key);panel.setAttribute('aria-labelledby','home-tab-'+key);document.querySelectorAll('.home-product-tabs [role="tab"]').forEach(t=>{const selected=t.id==='home-tab-'+key;t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1});const pos=document.getElementById('home-product-position');if(pos){const keys=Object.keys(homeProductViews);pos.textContent=(keys.indexOf(key)+1)+' / '+keys.length+' · '+homeProductViews[key].label}if(focus)document.getElementById('home-tab-'+key).focus()}
function stepHomeProduct(direction){const keys=Object.keys(homeProductViews),index=keys.indexOf(homeProductView);setHomeProductView(keys[(index+direction+keys.length)%keys.length]);}
function homeProductKey(event){const keys=Object.keys(homeProductViews),i=keys.indexOf(homeProductView);let next;if(event.key==='ArrowRight')next=keys[(i+1)%keys.length];else if(event.key==='ArrowLeft')next=keys[(i-1+keys.length)%keys.length];else if(event.key==='Home')next=keys[0];else if(event.key==='End')next=keys.at(-1);else return;event.preventDefault();setHomeProductView(next,true)}
renderLanding=function(){
 return `${siteTop()}<main class="home-page" id="home-content">
 <section class="home-hero" aria-labelledby="home-title"><div class="home-hero-copy"><h1 id="home-title">WHO WORKED<br><span class="red">ON THAT?</span></h1><p>TAPPED IN helps you discover work, see who made it and connect with the people behind it.</p><div class="hero-actions"><a class="btn primary" href="/feed">Explore the work</a></div></div></section>
 <section class="home-section home-how" id="how-it-works" aria-labelledby="home-how-title"><h2 id="home-how-title">HOW IT WORKS.</h2><ol>${[['Add your work','Start with a link to a project you’ve already shared. Add your role and credit the people who worked with you.'],['Discover the work','Browse releases, shoots, campaigns and other projects people have shared.'],['See who made it','Open a project and view its credits to see who did what.'],['Connect','Open a contributor’s profile to see more of their work and connect about your next project.']].map(([title,copy],i)=>`<li><span class="home-step-number">0${i+1}</span><h3>${title}</h3><p>${copy}</p></li>`).join('')}</ol></section>
 ${homeArtistJourney()}
 <section class="home-intro home-section" aria-labelledby="home-industry"><div class="eyebrow">DIFFERENT ROLES. ONE INDUSTRY. ONE PLATFORM.</div><h2 id="home-industry">THE INDUSTRY MOVES<br>THROUGH PEOPLE.</h2><p>Every show, song, campaign, game and production takes a team.</p><div class="home-role-line" aria-label="People behind the work">${['Artists','Athletes','Creators','Managers','Producers','Photographers','Promoters','Brands','Crew'].map(r=>`<span>${r}</span>`).join('')}</div><p>TAPPED IN brings the people, the work and the opportunities together.</p></section>
 <section class="home-section home-product" id="platform" aria-labelledby="home-product-title"><div class="home-section-heading"><div class="eyebrow">SEE WHAT’S INSIDE</div><h2 id="home-product-title">MORE THAN A PROFILE.</h2><p class="home-subhead">YOUR WORK. YOUR PEOPLE. YOUR NEXT MOVE.</p><p class="home-showcase-message"><b>Your team. Your permissions.</b><br>Your people. Your business. Your next move.</p></div><div class="home-carousel-controls" aria-label="Browse the showcase"><button type="button" class="btn" onclick="stepHomeProduct(-1)" aria-label="Previous showcase view">← Previous</button><span id="home-product-position" aria-live="polite" aria-atomic="true">${Object.keys(homeProductViews).indexOf(homeProductView)+1} / ${Object.keys(homeProductViews).length} · ${homeProductViews[homeProductView].label}</span><button type="button" class="btn" onclick="stepHomeProduct(1)" aria-label="Next showcase view">Next →</button></div><div class="home-product-tabs" role="tablist" aria-label="Explore platform views" onkeydown="homeProductKey(event)">${Object.entries(homeProductViews).map(([key,p])=>`<button type="button" role="tab" id="home-tab-${key}" aria-controls="home-product-panel" aria-selected="${homeProductView===key}" tabindex="${homeProductView===key?0:-1}" onclick="setHomeProductView('${key}')">${p.label}</button>`).join('')}</div><div class="home-product-panel" id="home-product-panel" role="tabpanel" aria-labelledby="home-tab-${homeProductView}" tabindex="0">${homeProductPanel(homeProductView)}</div></section>
 <section class="home-section home-start" aria-labelledby="home-start-title"><h2 id="home-start-title">ADD YOUR FIRST PROJECT.</h2><p>Start with work you’ve already shared, then add your role and credit the people who made it with you.</p><form class="first-work" onsubmit="beginFirstWork(event)"><label for="first-source">Add a link to your work</label><input id="first-source" type="url" maxlength="2000" placeholder="Paste a link" aria-describedby="first-source-hint"><p id="first-source-hint">You can use a link from Instagram, YouTube, Spotify or another site.</p><div class="hero-actions"><button class="btn primary" type="submit">Add my first project</button></div></form></section>
 <section class="home-section home-credit-feature" aria-labelledby="home-credits-title"><figure class="home-screen">${homeImage('credits','Actual work-credit view listing an artist, a venue and their contributions to a sample live session.',710,760)}<figcaption>Work credits · illustrative sample content</figcaption></figure><div class="home-feature-copy"><div class="eyebrow">EVERY CONTRIBUTION COUNTS</div><h2 id="home-credits-title">GET CREDITED.</h2><p>Your work deserves recognition. Build a record of the projects you’ve worked on and the people you’ve worked with.</p><p class="home-detail">Link the original work. Name the contributors. Confirm the credit.</p><a class="text-btn" href="/signup">Put your part in the story</a></div></section>
 <section class="home-section home-office-feature" aria-labelledby="home-office-title"><div class="home-office-heading"><div><div class="eyebrow">THE WORK BEHIND THE WORK</div><h2 id="home-office-title">ONE WORKSPACE.<br>KEEP IT MOVING.</h2></div><p>Bring the team, the tasks and the conversation together. Keep the files and the finished work close.</p></div><figure class="home-screen home-wide-screen"><picture><source media="(max-width: 780px)" srcset="/homepage/workspace-mobile.webp" width="${typeof homeAssetDimensions==='undefined'?390:homeAssetDimensions['workspace-mobile'].width}" height="${typeof homeAssetDimensions==='undefined'?750:homeAssetDimensions['workspace-mobile'].height}">${homeImage('workspace-wide','Actual desktop Office workspace with navigation, a project task list and collaborator suggestions.',1280,900)}</picture><figcaption>Office / project tasks · illustrative sample content</figcaption></figure><div class="home-tool-line"><span>${icon('brief')}Projects & teams</span><span>${icon('calendar')}Tasks & bookings</span><span>${icon('link')}Documents & files</span><span>${icon('mail')}Private conversations</span></div></section>
 <section class="home-section home-support-feature" aria-labelledby="home-support-title"><div class="home-feature-copy"><div class="eyebrow">HERE FOR THE CULTURE</div><h2 id="home-support-title">BUILD YOUR SUPPORT.</h2><p>Give your supporters a way to follow your journey and take part in the work.</p><p class="home-detail">Fans can follow, save, repost, share appreciation and add their own contributions. One story, more perspectives.</p><a class="text-btn" href="/signup?kind=fan">Tap in as a fan</a></div><figure class="home-screen">${homeImage('support','Actual fan-contribution feed showing appreciation linked to a sample original performance.',850,740)}<figcaption>Fan contributions · illustrative sample content</figcaption></figure></section>
 <section class="home-section home-audience" id="who-for" aria-labelledby="home-audience-title"><div class="eyebrow">YOUR PLACE IN THE INDUSTRY</div><h2 id="home-audience-title">IF YOU’RE PART OF THE INDUSTRY,<br>YOU BELONG HERE.</h2><div class="home-audience-grid">${[
 ['01','TALENT & CREATORS','Artists, DJs, athletes, influencers, content creators, performers and personalities.','user'],
 ['02','THE PEOPLE BEHIND THE SCENES','Producers, photographers, videographers, stylists, designers, editors, engineers and crew.','play'],
 ['03','THE PEOPLE MAKING MOVES','Managers, agents, promoters, event organisers, venues and production teams.','brief'],
 ['04','THE PEOPLE MAKING THINGS HAPPEN','Brands, sponsors, agencies, media companies and industry businesses.','link']
 ].map(([n,title,copy,i])=>`<article><div class="home-audience-number"><span>${n}</span>${icon(i)}</div><h3>${title}</h3><p>${copy}</p></article>`).join('')}</div><p class="home-subhead">Whatever your role, there’s a place for you.</p></section>
 <section class="home-section home-belief" aria-labelledby="home-belief-title"><div class="eyebrow">EVERY ROLE HAS A PART IN THE STORY</div><h2 id="home-belief-title">THE INDUSTRY IS BIGGER<br>THAN THE SPOTLIGHT.</h2><p>Behind every big moment are people whose work makes it possible.</p><p>Everyone who contributes deserves to be seen, connected and credited.</p><p class="home-subhead">That’s why we’re building TAPPED IN.</p><p>One place for the people, the work and everything that comes next.</p></section>
 <section class="home-section home-final" aria-labelledby="home-final-title"><div class="eyebrow">YOUR NEXT MOVE STARTS WITH YOUR PEOPLE</div><h2 id="home-final-title">YOU’RE IN THE INDUSTRY.<br>NOW GET TAPPED IN.</h2><p>Start with the project you want someone to find when they look you up.</p><a class="btn primary" href="/signup">Build my profile</a><p class="home-detail">Your people. Your work. Your next move.</p></section></main><footer class="site-footer"><span>TAPPED IN © 2026</span><span>The people behind the work.</span><span class="footer-credit">Built by <a href="https://thebiggest.co.za/">The Biggest</a></span><a href="/login">Log in</a></footer>`;
};

const firstWorkKey='tappedin:first-work';
function beginFirstWork(event) {
 event.preventDefault();
 const input=document.getElementById('first-source');
 const source=input.value.trim();
 if(source&&!safeUrl(source)) {
   input.setCustomValidity('Enter a link that starts with https://.');
   input.reportValidity();
   input.setCustomValidity('');
   return;
 }
 if(account.profile&&fan()) return toast('An industry profile is needed to publish work.');
 try { sessionStorage.setItem(firstWorkKey,source); }
 catch { return toast('Allow storage in this tab to continue with your draft.'); }
 if(account.profile) { nav('feed'); resumeFirstWork(); }
 else location.assign(account.signedIn?'/join':'/signup');
}
function resumeFirstWork() {
 if(route!=='app'||!account.profile||fan()) return;
 let url;
 try { url=sessionStorage.getItem(firstWorkKey); } catch { return; }
 if(url===null) return;
 startComposer('work');
 if(url&&safeUrl(url)) {
   const host=new URL(url).hostname.toLowerCase();
   const services={'spotify.com':'Spotify','music.apple.com':'Apple Music','instagram.com':'Instagram','youtube.com':'YouTube','youtu.be':'YouTube','behance.net':'Behance','soundcloud.com':'SoundCloud','kick.com':'Kick'};
   const match=Object.keys(services).find(domain=>host===domain||host.endsWith('.'+domain));
   composerData.links=[{platform:services[match]||'Website',url}];
   drawComposer();
 }
 sessionStorage.removeItem(firstWorkKey);
}
