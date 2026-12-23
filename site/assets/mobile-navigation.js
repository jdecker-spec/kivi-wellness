
// Inquiry submission feedback is functional, not analytics, and runs regardless of consent.
// Native POST and FormSubmit's spam verification remain intact.
(function(){
 'use strict';
 document.querySelectorAll('form[action^="https://formsubmit.co/"]').forEach(form=>{
  if(form.dataset.kiviInquiryReady)return;
  const button=form.querySelector('button[type="submit"]');
  if(!button)return;
  form.dataset.kiviInquiryReady='true';
  const original=button.innerHTML;
  const originalOpacity=button.style.opacity;
  const originalCursor=button.style.cursor;
  const hint=document.createElement('p');
  hint.className='notice';
  hint.style.fontSize='14px';
  hint.style.margin='0';
  hint.style.lineHeight='1.6';
  hint.textContent='After you submit, a spam verification page may open. Please complete the verification and wait for the Kivi thank-you page.';
  button.before(hint);
  let status=form.querySelector('[role="status"]');
  if(!status){status=document.createElement('p');button.after(status);}
  status.setAttribute('role','status');
  status.setAttribute('aria-live','polite');
  status.setAttribute('aria-atomic','true');
  status.style.margin='0';
  status.style.fontSize='14px';
  status.style.lineHeight='1.6';
  let pending=false,timer;
  function message(text,showEmail){
   status.textContent=text;
   if(showEmail){
    status.appendChild(document.createTextNode(' You can also email '));
    const link=document.createElement('a');
    link.href='mailto:justin@kiviwellness.com';
    link.textContent='justin@kiviwellness.com';
    link.style.textDecoration='underline';
    status.appendChild(link);
    status.appendChild(document.createTextNode(' directly.'));
   }
  }
  function reset(){
   clearTimeout(timer);
   pending=false;
   button.disabled=false;
   button.innerHTML=original;
   button.style.opacity=originalOpacity;
   button.style.cursor=originalCursor;
   status.textContent='';
  }
  window.addEventListener('pageshow',reset);
  form.addEventListener('submit',event=>{
   if(event.defaultPrevented)return;
   if(pending){event.preventDefault();return;}
   if(navigator.onLine===false){
    event.preventDefault();
    message('You appear to be offline. Reconnect and try again; your details are still here.',true);
    return;
   }
   pending=true;
   button.disabled=true;
   button.textContent='Opening verification…';
   button.style.opacity='.75';
   button.style.cursor='wait';
   message('Please wait. Complete the spam verification if prompted. Your inquiry is not confirmed until you see the thank-you page.',false);
   timer=setTimeout(()=>{
    message('Still waiting for the verification page. If it does not open, your inquiry may not have been sent.',true);
   },12000);
   // Do not intercept or retry the native form submission.
  },true);
 });
})();

(function(){
 const header=document.querySelector('header.nav'),menu=header&&header.querySelector('.links'),toggle=header&&header.querySelector('.mobile-menu-toggle');
 if(!header||!menu||!toggle)return;
 const mobile=window.matchMedia('(max-width:1050px)');let previousOverflow='';
 const groups=[...menu.querySelectorAll('.nav-group')];
 const page=[...document.querySelectorAll('body>main,body>footer')];
 function closeGroups(){groups.forEach(g=>{g.classList.remove('is-open');g.querySelector('.nav-toggle').setAttribute('aria-expanded','false')})}
 function setOpen(open,restore){
  header.classList.toggle('menu-open',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Close menu':'Open menu');
  if(open){header.style.setProperty('--mobile-nav-top',Math.ceil(header.getBoundingClientRect().bottom)+'px');previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';page.forEach(el=>el.inert=true)}
  else{document.body.style.overflow=previousOverflow;page.forEach(el=>el.inert=false);closeGroups();if(restore)toggle.focus()}
 }
 toggle.addEventListener('click',()=>setOpen(!header.classList.contains('menu-open'),false));
 groups.forEach(g=>{const btn=g.querySelector('.nav-toggle');btn.addEventListener('click',()=>{const open=!g.classList.contains('is-open');closeGroups();g.classList.toggle('is-open',open);btn.setAttribute('aria-expanded',String(open))})});
 menu.addEventListener('click',e=>{if(mobile.matches&&e.target.closest('a'))setOpen(false,false)});
 document.addEventListener('click',e=>{if(!header.contains(e.target)&&!mobile.matches)closeGroups()});
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(header.classList.contains('menu-open'))setOpen(false,true);else closeGroups()}
  if(e.key==='Tab'&&header.classList.contains('menu-open')){
   const focus=[...header.querySelectorAll('a[href],button')].filter(el=>el.getClientRects().length&&!el.disabled);
   const first=focus[0],last=focus[focus.length-1];
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
 });
 mobile.addEventListener('change',()=>{if(header.classList.contains('menu-open'))setOpen(false,false);else closeGroups()});
 window.addEventListener('resize',()=>{if(header.classList.contains('menu-open'))header.style.setProperty('--mobile-nav-top',Math.ceil(header.getBoundingClientRect().bottom)+'px')});
})();
// Keep download destinations available on all pages, including the journal.
(() => {
  const overview = document.querySelector('.nav-dropdown a[href="/kivi-wellness-app/"]');
  overview?.insertAdjacentHTML('afterend', '<a href="https://apps.apple.com/us/app/kiviwellness/id6788135329">Download on the App Store</a><a href="https://play.google.com/store/apps/details?id=com.kiviwellness.app">Get it on Google Play</a>');
  document.querySelector('footer .footer-top > div')?.insertAdjacentHTML('beforeend', '<div class="store-links" role="group" aria-label="Download Kivi Wellness"><a href="https://apps.apple.com/us/app/kiviwellness/id6788135329"><small>Download on the</small>App Store</a><a href="https://play.google.com/store/apps/details?id=com.kiviwellness.app"><small>Get it on</small>Google Play</a></div>');
})();

// Keep the mobile download action within reach while reading trainer plans.
if (document.querySelector('main.coaching')) {
  const action = document.querySelector('.mobile-connect');
  const stores = document.querySelector('.buyer-hero .store-links');
  if (action && stores) {
    stores.id = 'download';
    action.href = '#download';
    action.textContent = 'Get app';
  }
}
