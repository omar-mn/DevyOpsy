(function(){
var d=document,r=d.documentElement,S=[].slice.call(d.querySelectorAll('.s')),N=S.length,cur=0;
var bar=d.getElementById('bar'),num=d.getElementById('n'),tg=d.getElementById('tg'),nv=d.getElementById('nv'),btns=[];
var rm=matchMedia('(prefers-reduced-motion: reduce)');
var small=matchMedia('(max-width:900px),(orientation:portrait)');
function pad(i){return('0'+(i+1)).slice(-2)}

/* scale the 1280x720 stage to the viewport */
function fit(){r.style.setProperty('--k',Math.min(r.clientWidth/1280,innerHeight/720))}
/* wide diagrams scroll sideways on small screens */
[].forEach.call(d.querySelectorAll('.in>svg.d'),function(s){var w=d.createElement('div');w.className='scroll';s.parentNode.insertBefore(w,s);w.appendChild(s)});

function paint(t){r.setAttribute('data-theme',t);var x=t==='dark'?'Switch to light theme':'Switch to dark theme';tg.setAttribute('aria-label',x);tg.title=x}
function toggle(){var t=r.getAttribute('data-theme')==='dark'?'light':'dark';paint(t);try{localStorage.setItem('devyopsy-theme',t)}catch(e){}}
paint(r.getAttribute('data-theme'));tg.addEventListener('click',toggle);

function goto(i){i=Math.max(0,Math.min(N-1,i));S[i].scrollIntoView({behavior:rm.matches?'auto':'smooth',block:'start'});mark(i)}
function mark(i){cur=i;num.textContent=pad(i)+' / '+N;btns.forEach(function(b,j){if(j===i)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});S[i].classList.add('on')}
S.forEach(function(s,i){
var t=s.getAttribute('aria-label'),b=d.createElement('button');b.type='button';b.setAttribute('aria-label','Go to slide '+(i+1)+': '+t);
b.innerHTML='<span class="bar"></span><span class="tip"></span>';b.lastChild.textContent=pad(i)+' · '+t;
b.addEventListener('click',function(){goto(i)});nv.appendChild(b);btns.push(b)});

var lock=0;
function onScroll(){
var h=r.scrollHeight-innerHeight,p=h>0?Math.min(1,scrollY/h):1;bar.style.transform='scaleX('+p+')';bar.setAttribute('aria-valuenow',Math.round(p*100));
var best=0,mid=innerHeight/2;S.forEach(function(s,i){if(s.getBoundingClientRect().top<=mid)best=i});
clearTimeout(lock);lock=setTimeout(function(){if(best!==cur)mark(best)},60);S[best].classList.add('on')}
addEventListener('scroll',onScroll,{passive:true});
addEventListener('resize',function(){fit();if(!small.matches)S[cur].scrollIntoView()});

function step(dir){
var b=S[cur].getBoundingClientRect();
if(dir>0&&b.bottom>innerHeight+8){scrollBy({top:innerHeight*.85,behavior:rm.matches?'auto':'smooth'});return}
if(dir<0&&b.top<-8){scrollBy({top:-innerHeight*.85,behavior:rm.matches?'auto':'smooth'});return}
goto(cur+dir)}
addEventListener('keydown',function(e){
if(e.altKey||e.ctrlKey||e.metaKey)return;
var k=e.key,t=e.target.tagName;if(k===' '&&t==='BUTTON')return;
if(k==='ArrowDown'||k==='PageDown'||k==='ArrowRight'||(k===' '&&!e.shiftKey)){e.preventDefault();step(1)}
else if(k==='ArrowUp'||k==='PageUp'||k==='ArrowLeft'||(k===' '&&e.shiftKey)){e.preventDefault();step(-1)}
else if(k==='Home'){e.preventDefault();goto(0)}
else if(k==='End'){e.preventDefault();goto(N-1)}
else if(k==='t'||k==='T'){toggle()}
else if(k==='f'||k==='F'){if(d.fullscreenElement)d.exitFullscreen();else if(r.requestFullscreen)r.requestFullscreen()}});

[].forEach.call(d.querySelectorAll('.sticker img'),function(i){if(i.complete){if(i.naturalWidth)i.parentNode.classList.add('ok');else i.hidden=true}});
fit();r.classList.add('js');mark(0);onScroll();
})();
