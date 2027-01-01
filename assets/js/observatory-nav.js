/* FUNDANICS Observatory Navigation — animated 3D destination marks. */
(()=> {
 "use strict";
 if(window.__FUNDANICS_OBSERVATORY_NAV__)return;
 window.__FUNDANICS_OBSERVATORY_NAV__=true;
 const shapes={
  home:'<circle cx="16" cy="16" r="4" fill="currentColor"/><circle cx="16" cy="16" r="12.2" opacity=".5"/><g class="obs-rotor"><ellipse class="obs-orbit" cx="16" cy="16" rx="14" ry="5.5" transform="rotate(-28 16 16)"/><ellipse cx="16" cy="16" rx="7" ry="13" transform="rotate(28 16 16)" opacity=".72"/></g>',
  research:'<circle cx="16" cy="16" r="3.1" fill="currentColor"/><g class="obs-rotor"><ellipse cx="16" cy="16" rx="13" ry="5.2" transform="rotate(-32 16 16)"/><ellipse cx="16" cy="16" rx="13" ry="5.2" transform="rotate(32 16 16)"/><ellipse cx="16" cy="16" rx="4.8" ry="13" opacity=".8"/></g>',
  investigations:'<circle cx="14" cy="14" r="8.4"/><path d="m20.2 20.2 6.4 6.4"/><g class="obs-pulse"><circle cx="14" cy="14" r="3" fill="currentColor"/></g><path d="M14 2v4M14 22v4M2 14h4M22 14h4" opacity=".55"/>',
  publications:'<path d="M3.5 6.5c4.7-1.7 8.8-.9 12.5 2.2 3.7-3.1 7.8-3.9 12.5-2.2v18c-4.7-1.7-8.8-.9-12.5 2.2-3.7-3.1-7.8-3.9-12.5-2.2z"/><path d="M16 8.8v17.7M7 11l5 1M7 15l5 1M20 12l5-1M20 16l5-1" opacity=".78"/>',
  domains:'<circle cx="16" cy="16" r="12.4"/><path d="M3.8 16h24.4M16 3.6c4 3.8 5.7 7.9 5.7 12.4S20 24.6 16 28.4C12 24.6 10.3 20.5 10.3 16S12 7.4 16 3.6z"/><ellipse cx="16" cy="16" rx="12.4" ry="5.4" opacity=".65"/>',
  laboratory:'<path d="M11 3.5h10M14 3.5v8.1L6.2 24.1a2.8 2.8 0 0 0 2.4 4.2h14.8a2.8 2.8 0 0 0 2.4-4.2L18 11.6V3.5"/><path d="M9.1 20h13.8M12.5 15.4h7" opacity=".8"/>',
  about:'<path d="m16 2.8 11.2 6.5v13L16 28.8 4.8 22.3v-13z"/><path d="m4.8 9.3 11.2 6.5 11.2-6.5M16 15.8v13"/><g class="obs-pulse"><path d="m16 6.7 2.3 4.1 4.7.8-3.4 3.3.8 4.7-4.4-2.2-4.4 2.2.8-4.7-3.4-3.3 4.7-.8z" fill="currentColor" stroke="none" opacity=".78"/></g>',
  contact:'<circle cx="16" cy="16" r="2.7" fill="currentColor"/><g class="obs-pulse"><path d="M10 10a8.5 8.5 0 0 0 0 12M22 10a8.5 8.5 0 0 1 0 12" opacity=".9"/></g><path d="M6.2 6.2a13.8 13.8 0 0 0 0 19.6M25.8 6.2a13.8 13.8 0 0 1 0 19.6" opacity=".55"/>',
  method:'<rect x="4" y="4" width="24" height="24" rx="2"/><path d="M12 4v24M20 4v24M4 12h24M4 20h24" opacity=".68"/><path d="m7 17 4-4 4 2 6-7 3 2" stroke-width="1.8"/>'
 };
 function typeFor(href){
  if(!href)return null;let u;try{u=new URL(href,location.href)}catch(e){return null}
  if(u.origin!==location.origin)return null;
  const p=u.pathname.replace(/\/+$/,'')||'/';
  if(p==='/'||p==='/index.html')return 'home';
  if(/\/investigations(?:\/|$)/.test(p))return 'investigations';
  if(/\/publications(?:\/|$)/.test(p))return 'publications';
  if(/\/domains(?:\/|$)/.test(p))return 'domains';
  if(/\/laboratory(?:\/|$)/.test(p))return 'laboratory';
  if(/\/about(?:\/|$)/.test(p)||/\/admin(?:\/|$)/.test(p))return 'about';
  if(/\/contact(?:\/|$)/.test(p))return 'contact';
  if(/\/method(?:\/|$)/.test(p))return 'method';
  if(/\/research(?:\/|$)/.test(p)||/\/hypothesis\//.test(p)||/\/record\.html$/.test(p))return 'research';
  return null;
 }
 function mark(type,brand){
  const el=document.createElement('span');
  el.className=brand?'obs-brand-emblem':'obs-nav-3d obs-nav-3d--'+type;
  el.setAttribute('aria-hidden','true');
  el.innerHTML='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" focusable="false">'+(brand?shapes.home:shapes[type]||shapes.home)+'</svg>';
  return el;
 }
 function link(a){
  if(!(a instanceof HTMLAnchorElement)||a.dataset.obs3dDone)return;
  const type=typeFor(a.getAttribute('href'));if(!type)return;
  a.dataset.obs3dDone='1';a.classList.add('obs-nav-option');a.insertBefore(mark(type,false),a.firstChild);
 }
 function brand(a){
  if(!(a instanceof HTMLAnchorElement)||a.dataset.obsBrandDone)return;
  a.dataset.obsBrandDone='1';
  if(!a.querySelector('.brand-mark,.obs-brand-emblem'))a.insertBefore(mark('home',true),a.firstChild);
 }
 function decorate(root){
  if(!root||(root.nodeType!==1&&root!==document))return;
  if(root.matches&&root.matches('a[href]'))link(root);
  if(root.matches&&root.matches('.brand,.top-brand'))brand(root);
  root.querySelectorAll?.('.brand,.top-brand').forEach(brand);
  root.querySelectorAll?.('nav a[href],.page-list a[href],.sun-links a[href],.site-footer a[href],.menu-nav-col a[href]').forEach(link);
 }
 function start(){
  decorate(document);
  if(!document.body)return;
  const mo=new MutationObserver(rs=>rs.forEach(r=>r.addedNodes.forEach(n=>{if(n.nodeType===1)decorate(n)})));
  mo.observe(document.body,{childList:true,subtree:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();

 // Best-effort casual-copy deterrents. Public client-side content cannot be made impossible to inspect.
 const cancel=(event)=>{event.preventDefault();event.stopPropagation();};
 ['copy','cut','paste','beforecopy','beforecut','beforepaste'].forEach(type=>{
  document.addEventListener(type,cancel,true);
 });
 document.addEventListener('contextmenu',cancel,true);
 document.addEventListener('dragstart',event=>{
  if(event.target && event.target.closest('img,video,canvas,a,[draggable="true"]')) cancel(event);
 },true);
 document.addEventListener('selectstart',event=>{
  if(!event.target || !event.target.closest('input,textarea,select,[contenteditable="true"],[role="textbox"]')) cancel(event);
 },true);
 document.addEventListener('keydown',event=>{
  const key=(event.key||'').toLowerCase();
  const mod=event.ctrlKey||event.metaKey;
  const clipboardKey=mod && ['c','x','v'].includes(key);
  const fileKey=mod && ['s','u','p'].includes(key);
  const devtoolsKey=event.key==='F12' || (mod && event.shiftKey && ['i','j','c'].includes(key));
  const insertPaste=event.shiftKey && event.key==='Insert';
  if(clipboardKey||fileKey||devtoolsKey||insertPaste) cancel(event);
 },true);
})();