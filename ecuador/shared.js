function star(x,y,r,c){var p='';for(var i=0;i<10;i++){var a=Math.PI*i/5-Math.PI/2,q=i%2?r*.42:r;p+=(x+q*Math.cos(a)).toFixed(1)+','+(y+q*Math.sin(a)).toFixed(1)+' '}return '<polygon points="'+p+'" fill="'+c+'"/>'}
var Y='#ffdd00',B='#0b4ea2',R='#d8202f';
function bars(a){var y=0;return a.map(function(b){var s='<rect y="'+y+'" width="90" height="'+b[0]+'" fill="'+b[1]+'"/>';y+=b[0];return s}).join('')}
var ARMS='<g transform="translate(45 31)"><path d="M-13 8Q-17-6-8-12L8-12Q17-6 13 8L0 13z" fill="#d8202f"/><path d="M-13 8L-8-12-4-12-6 11z" fill="#ffdd00"/><path d="M13 8L8-12 4-12 6 11z" fill="#0b4ea2"/><ellipse rx="7.5" ry="10.5" fill="#9fd4ef" stroke="#c9982a" stroke-width="1.3"/><circle cy="-6" r="2" fill="#ffcf1a"/><path d="M-7 3L0-5 7 3z" fill="#5d7f8f"/><path d="M-2-2.7L0-5 2-2.7 0-1.8z" fill="#fff"/><path d="M-7.3 3H7.3Q5 10 0 10.4-5 10-7.3 3z" fill="#2f8f5b"/><path d="M0-13Q-8-21-17-16-11-15-9-12-4-13 0-10 4-13 9-12 11-15 17-16 8-21 0-13z" fill="#2a2320"/><circle cy="-15" r="2" fill="#2a2320"/></g>';
var FL={ec:bars([[30,Y],[15,B],[15,R]])+ARMS,co:bars([[30,Y],[15,B],[15,R]]),
 ve:bars([[20,Y],[20,B],[20,R]])+[0,1,2,3,4,5,6,7].map(function(i){var a=Math.PI*(1.08+i*.12);return star(45+15*Math.cos(a),39+15*Math.sin(a),2.6,'#fff')}).join(''),
 bo:bars([[20,'#d52b1e'],[20,'#f9e300'],[20,'#007934']])};
function flag(k){return '<svg class="flag" viewBox="0 0 90 60" role="img" aria-label="flag">'+FL[k]+'</svg>'}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function opt(o,named){if(o.flag)return flag(o.flag)+(named?'<span><b>'+esc(o.es)+'</b></span>':'');return '<span><b>'+esc(o.es)+'</b>'+(o.en!==o.es?'<i>'+esc(o.en)+'</i>':'')+'</span>'}
function confetti(ms){if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)return;var c=document.createElement('canvas'),x=c.getContext('2d'),W=c.width=innerWidth,H=c.height=innerHeight,C=['#d8202f','#2f9e5f','#ffd23f','#fff4dc','#2f6fd0'],P=[],t0=performance.now(),pt=t0;
 c.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50';document.body.appendChild(c);
 var n=Math.min(260,W/5+60);for(var i=0;i<n;i++)P.push({x:Math.random()*W,y:-Math.random()*H*.9-20,v:H*(.28+Math.random()*.3),s:(6+Math.random()*9)*Math.max(1,W/1500),a:Math.random()*6,w:Math.random()*6-3,c:C[i%5]});
 (function f(t){var d=Math.min(.05,(t-pt)/1000);pt=t;x.clearRect(0,0,W,H);P.forEach(function(p){p.y+=p.v*d;p.a+=p.w*d*2;p.x+=Math.sin(p.a)*50*d;if(p.y>H+20&&t-t0<ms)p.y=-20;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.s/2,-p.s/4*Math.abs(Math.cos(p.a*2))-1,p.s,p.s/2*Math.abs(Math.cos(p.a*2))+2);x.restore()});
 if(t-t0<ms+2600)requestAnimationFrame(f);else c.remove()})(t0)}
var TN=[['Equipo Rojo','Red Team'],['Equipo Verde','Green Team']];
