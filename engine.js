// Game rules. No screens or network in here, so it can be tested on its own.
(function(root){
var STOP={a:1,an:1,the:1,some:1,your:1,my:1,their:1,his:1,her:1,of:1,to:1,and:1,or:1};
function norm(s){return String(s||'').toLowerCase().replace(/['’*.]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim()}
function stem(w){ if(/^\d+$/.test(w)||w.length<4)return w; w=w.replace(/ies$/,'y').replace(/(ch|sh|x|ss)es$/,'$1'); return /ss$/.test(w)?w:w.replace(/s$/,'')}
function toks(s){var t=norm(s).split(' ').filter(Boolean),u=t.filter(function(w){return !STOP[w]});return (u.length?u:t).map(stem)}
function lev(a,b){var p=[],i,j;for(j=0;j<=b.length;j++)p[j]=j;for(i=1;i<=a.length;i++){var l=p[0];p[0]=i;for(j=1;j<=b.length;j++){var t=p[j];p[j]=Math.min(p[j]+1,p[j-1]+1,l+(a[i-1]===b[j-1]?0:1));l=t}}return p[b.length]}
function near(a,b){if(a===b)return true;var n=Math.min(a.length,b.length);if(n<4||/\d/.test(a+b)||a[0]!==b[0])return false;return lev(a,b)<=(n>=7?2:n>=5?1:0)}
// Score of the best match: whole alias must appear in the guess. Exact beats longer beats fuzzy.
function match(guess,answers){
  var g=toks(guess),gj=g.join(''),best=-1,bs=0;if(!gj)return -1;
  answers.forEach(function(a,i){[a[0]].concat(a[2]||[]).forEach(function(al){
    var t=toks(al),tj=t.join(''),s=0;if(!tj)return;
    if(g.join(' ')===t.join(' ')||gj===tj)s=1000;
    else if(near(gj,tj))s=800;
    else for(var k=0;k+t.length<=g.length;k++){var ok=1,ex=1;for(var m=0;m<t.length;m++){if(g[k+m]!==t[m])ex=0;if(!near(g[k+m],t[m])){ok=0;break}}if(ok)s=Math.max(s,(ex?100:50)+tj.length)}
    if(s>bs){bs=s;best=i}
  })});return best}
// Misspelled too badly to accept, but close enough to ask the player to check it.
function close(guess,answers,up){var g=toks(guess).join('');if(g.length<4||/\d/.test(g))return false;
  return answers.some(function(a,i){return !up[i]&&[a[0]].concat(a[2]||[]).some(function(al){var t=toks(al).join(''),n=Math.max(g.length,t.length);return t.length>=4&&lev(g,t)<=Math.max(1,Math.floor(n*.4))})})}
function live(L){return L.map(function(_,i){return i}).filter(function(i){return !L[i].off})}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}

var T={buzz:60000,face:25000,choice:25000,play:45000,steal:60000,fm1:75000,fm2:85000};
var MULT=[1,1,2,3],TEAMS=['Naughty','Nice'],GOAL=200;

function Engine(Q,opt){opt=opt||{};
  // answers plus their Spanish wording as extra ways to say them
  function aw(k,i){var L=(k==='M'?Q.MAIN:Q.FAST)[i].a,E=Q.ES&&Q.ES[k+i];if(!E)return L;return L.map(function(a,j){return [a[0],a[1],(a[2]||[]).concat(E.a[j]?E.a[j].split(' / '):[])]})}
  var now=opt.now||function(){return Date.now()},emit=opt.emit||function(){};
  var S=opt.saved||{phase:'lobby',players:[],scores:[0,0],used:opt.used||[],usedF:opt.usedF||[],seq:0};
  function P(id){for(var i=0;i<S.players.length;i++)if(S.players[i].id===id)return S.players[i];return null}
  function team(t){return S.players.filter(function(p){return p.team===t})}
  function ev(n,d){emit(n,d||{})}
  function time(ms){S.nudged=0;if(S.host&&!/^fm/.test(S.phase))ms=0;S.deadline=ms?now()+ms:0}
  function beat(ms,to){S.beat={until:now()+ms,to:to};S.deadline=0}
  function q(){return Q.MAIN[S.qi]}
  function nextUp(t){var m=team(t);if(!m.length)return null;S.turn[t]=(S.turn[t]+1)%m.length;return m[S.turn[t]].id}
  function pickQ(){
    var xm=S.round%2===0,pool=live(Q.MAIN);
    function free(f){return pool.filter(function(i){return S.used.indexOf(i)<0&&(!f||!!Q.MAIN[i].x===xm)})}
    var c=free(true);if(!c.length)c=free(false);if(!c.length){S.used=[];c=pool}
    S.qi=shuffle(c)[0];S.used.push(S.qi)}
  function startRound(){pickQ();S.revealed=q().a.map(function(){return false});S.strikes=0;S.bank=0;S.control=-1;S.active=null;S.fo=null;S.last=null;S.pairs=0;S.misses=[];
    S.mult=MULT[Math.min(S.round,MULT.length-1)];S.snap=null;S.phase='intro';beat(3500,'faceoff');ev('round')}
  function clearLast(){S.last=null}
  var to={
    faceoff:function(){S.phase='faceoff';S.pair=[nextUp(0),nextUp(1)];S.fo=null;S.active=null;S.pairs++;clearLast();time(T.buzz);if(S.pairs===1)ev('read',{q:q().q})},
    fo2:function(){var f=S.fo;f.second=true;S.phase='fo_answer';S.active=S.pair[1-f.team];clearLast();time(T.face);ev('turn')},
    choice:function(){S.phase='choice';S.active=S.pair[S.control];clearLast();time(T.choice);ev('turn')},
    play:function(){S.phase='play';S.active=nextUp(S.control);clearLast();time(T.play);ev('turn')},
    steal:function(){S.phase='steal';S.active=nextUp(1-S.control);clearLast();time(T.steal);ev('steal')},
    award0:function(){award(S.control)},awardS:function(){award(1-S.control)},
    fmreveal:function(){fmStep()},
    final:function(){S.phase='final';var w=S.fm.total>=GOAL;ev(w?'bigwin':'gameover')}
  };
  function award(t){S.phase='roundend';S.active=null;S.deadline=0;S.last=null;S.won={team:t,pts:S.bank*S.mult};S.scores[t]+=S.won.pts;ev('award')}
  function hit(i){S.revealed[i]=true;S.bank+=q().a[i][1];ev('ding')}
  function allUp(){return S.revealed.every(Boolean)}
  function submit(id,text){
    var t=S.phase,me=P(id),timeout=text===null;
    if(S.beat||S.paused||id!==S.active||!me)return;
    if(t!=='fo_answer'&&t!=='play'&&t!=='steal')return;
    text=timeout?'':String(text).slice(0,60).trim();if(!timeout&&!text)return;
    var i=timeout?-1:match(text,aw('M',S.qi));
    if(i>=0&&S.revealed[i]){S.note={to:id,text:'"'+text+'" is already up. Try again.',n:++S.seq};ev('dup');return}
    if(i<0&&!timeout&&!S.nudged&&close(text,q().a,S.revealed)){S.nudged=1;S.deadline=Math.max(S.deadline,now()+20000);S.note={to:id,text:'Check the spelling of "'+text+'" and send it again. No strike yet.',n:++S.seq};ev('dup');return}
    if(i<0&&!timeout)S.misses.push({name:me.name,text:text});
    settle(me,i,timeout?"Time's up":text)}
  // One ruling on one answer, from the matcher or from the host.
  function settle(me,i,text){var t=S.phase;
    S.last={name:me.name,team:me.team,text:text,hit:i};
    if(i>=0)hit(i);else ev('strike',{n:t==='play'?S.strikes+1:1});
    if(t==='fo_answer'){var f=S.fo;
      if(!f.second){f.first=i;if(i===0){S.control=me.team;beat(2600,'choice')}else beat(i<0?3500:2600,'fo2')}
      else{var a=f.first,win=-1;
        if(i>=0&&(a<0||i<a))win=me.team;else if(a>=0)win=1-me.team;
        if(win<0&&S.pairs>=3)win=f.team;
        if(win<0)beat(3500,'faceoff');else{S.control=win;beat(3000,'choice')}}
    }else if(t==='play'){
      if(i<0){S.strikes++;beat(S.strikes>=3?3800:3000,S.strikes>=3?'steal':'play')}
      else beat(allUp()?2600:1900,allUp()?'award0':'play')
    }else beat(i<0?7000:3000,i<0?'award0':'awardS')
  }
  var KEEP=['phase','active','revealed','strikes','bank','control','fo','pair','turn','pairs','scores'];
  function rule(i){
    if(S.beat||S.paused)return;
    if(S.phase==='fm_play'){fmPut(i>=0?Q.FAST[S.fm.qs[S.fm.at]].a[i][0]:'Not on the list',i);return}
    if(!/^(fo_answer|play|steal)$/.test(S.phase)||S.revealed[i])return;
    var o={};KEEP.forEach(function(k){o[k]=S[k]});S.snap=JSON.stringify(o);settle(P(S.active),i,'')}
  function undo(){if(!S.snap||S.paused||!/^(fo_answer|play|steal|choice|faceoff|roundend)$/.test(S.phase))return;
    var o=JSON.parse(S.snap);KEEP.forEach(function(k){S[k]=o[k]});S.snap=null;S.beat=null;S.last=null;S.deadline=0}
  function canSwap(){if(S.beat||S.paused)return false;if(S.phase==='fm_play')return S.fm.who===0&&!S.fm.ans[0][S.fm.at];return /^(faceoff|fo_answer|choice|play)$/.test(S.phase)&&!S.bank&&!S.strikes&&!S.revealed.some(Boolean)}
  function next(){
    if(S.phase==='roundend'){S.round++;if(S.round>=MULT.length&&S.scores[0]!==S.scores[1]){S.phase='winner';S.champ=S.scores[0]>S.scores[1]?0:1;ev('gamewin')}else startRound();return}
    if(S.phase==='winner'){if(S.champ<0)lobby();else fmStart();return}
    if(S.phase==='final')lobby()}
  function lobby(){S.phase='lobby';S.scores=[0,0];S.beat=null;S.paused=0;S.deadline=0;S.active=null;S.fm=null;S.last=null;S.snap=null}
  function fmStart(){
    var free=live(Q.FAST).filter(function(i){return S.usedF.indexOf(i)<0});
    if(free.length<5){S.usedF=[];free=live(Q.FAST)}
    var qs=shuffle(free).slice(0,5);S.usedF=S.usedF.concat(qs);
    var m=team(S.champ),a=nextUp(S.champ),b=m.length>1?nextUp(S.champ):a;
    S.fm={qs:qs,ids:[a,b],who:0,at:0,ans:[[null,null,null,null,null],[null,null,null,null,null]],step:-1,total:0};
    S.phase='fm_ready';S.active=a;S.deadline=0}
  function fmOpen(){var f=S.fm,k;for(k=1;k<=5;k++){var j=(f.at+k)%5;if(f.ans[f.who][j]===null)return j}return -1}
  function fmDone(){var f=S.fm;S.deadline=0;if(f.who===0){f.who=1;f.at=0;S.phase='fm_ready';S.active=f.ids[1];ev('turn')}else{S.phase='fm_reveal';S.active=null;f.step=-1;beat(2000,'fmreveal')}}
  function fmAnswer(id,text,pass){var f=S.fm;if(S.phase!=='fm_play'||S.paused||id!==S.active)return;
    if(!pass){text=String(text||'').slice(0,40).trim();if(!text)return;
      var i=match(text,aw('F',f.qs[f.at]));fmPut(text,i);return}
    var n=fmOpen();if(n<0)fmDone();else f.at=n}
  function fmPut(text,i){var f=S.fm,A=Q.FAST[f.qs[f.at]].a,id=S.host||S.active;
      if(f.who===1){var o=f.ans[0][f.at];if(o&&((i>=0&&o.i===i)||(!S.host&&norm(o.t)===norm(text)))){S.note={to:id,text:'Already taken. Say something else!',n:++S.seq};ev('dup');return}}
      f.ans[f.who][f.at]={t:text,i:i,p:i>=0?A[i][1]:0};ev('tap');
    var n=fmOpen();if(n<0)fmDone();else f.at=n}
  function fmStep(){var f=S.fm;f.step++;if(f.step>=10){beat(1500,'final');return}
    var a=f.ans[f.step<5?0:1][f.step%5];if(a)f.total+=a.p;ev(a&&a.i===0?'top':a&&a.p?'ding':'thud');beat(f.step===4?2600:1700,'fmreveal')}
  return {S:S,match:match,
    join:function(id,name,t){name=String(name||'').trim().slice(0,12)||'Player';var p=P(id);
      if(!p){if(S.players.length>=16)return;if(t!==0&&t!==1)t=team(0).length<=team(1).length?0:1;S.players.push({id:id,name:name,team:t});ev('join')}
      else{p.name=name;if(S.phase==='lobby'&&S.host!==id&&(t===0||t===1))p.team=t}},
    act:function(id,m,by){var p=P(id);if(!p)return;
      var H=S.host===id;
      if(m.k==='lang'&&(H||!S.host)){S.es=!S.es;return}
      if(m.k==='host'&&S.phase==='lobby'){if(H){S.host=null;p.team=team(0).length<=team(1).length?0:1}else{var old=P(S.host);S.host=id;p.team=-1;if(old)old.team=team(0).length<=team(1).length?0:1}}
      else if(H&&m.k==='rule')rule(m.v);
      else if(H&&m.k==='undo')undo();
      else if(H&&m.k==='swap'&&canSwap()){if(/^fm/.test(S.phase)){var f=S.fm,fr=live(Q.FAST).filter(function(i){return S.usedF.indexOf(i)<0&&f.qs.indexOf(i)<0});if(!fr.length)fr=live(Q.FAST).filter(function(i){return f.qs.indexOf(i)<0});var n=shuffle(fr)[0];f.qs[f.at]=n;S.usedF.push(n)}else{pickQ();S.revealed=q().a.map(function(){return false});S.fo=null;S.control=-1;S.active=null;S.last=null;S.misses=[];S.snap=null;S.beat=null;S.phase='faceoff';ev('read',{q:q().q})}}
      else if(H&&m.k==='skip'&&S.phase==='faceoff'&&!S.beat&&!S.paused)to.faceoff();
      else if(H&&m.k==='buzzfor'&&S.phase==='faceoff')this.act(m.v,{k:'buzz'});
      else if(H&&(m.k==='choice'||m.k==='ready'||m.k==='pass')&&S.active&&S.active!==id)this.act(S.active,{k:m.k,v:m.v},true);
      else if(S.host&&!H&&/^(ans|pass|ready|next|flip|pause|quit|choice|start|end)$/.test(m.k)&&!by)return;
      else if(m.k==='start'&&S.phase==='lobby'&&team(0).length&&team(1).length){S.round=0;S.scores=[0,0];S.turn=[-1,-1];startRound()}
      else if(m.k==='team'&&S.phase==='lobby'){p.team=m.v?1:0;if(H)S.host=null}
      else if(m.k==='buzz'&&S.phase==='faceoff'&&!S.beat&&!S.paused&&S.pair.indexOf(id)>=0){S.fo={team:p.team,first:-1,second:false};S.phase='fo_answer';S.active=id;time(T.face);ev('buzz')}
      else if(m.k==='ans')S.phase==='fm_play'?fmAnswer(id,m.v):submit(id,String(m.v||''));
      else if(m.k==='pass')fmAnswer(id,'',true);
      else if(m.k==='choice'&&S.phase==='choice'&&id===S.active&&!S.beat&&!S.paused)choose(m.v);
      else if(m.k==='flip'&&S.phase==='roundend'){var w=S.won;S.scores[w.team]-=w.pts;w.team=1-w.team;S.scores[w.team]+=w.pts;ev('award')}
      else if(m.k==='next')next();
      else if(m.k==='ready'&&S.phase==='fm_ready'&&id===S.active&&!S.paused){S.phase='fm_play';S.fm.at=0;time(S.host?(S.fm.who?55000:45000):S.fm.who?T.fm2:T.fm1);ev('go')}
      else if(m.k==='pause'&&S.phase!=='lobby'){if(S.paused){var d=now()-S.paused;if(S.deadline)S.deadline+=d;if(S.beat)S.beat.until+=d;S.paused=0}else S.paused=now()}
      else if(m.k==='quit')lobby();
      else if(m.k==='end'&&/^(intro|faceoff|fo_answer|choice|play|steal|roundend)$/.test(S.phase)){S.beat=null;S.deadline=0;S.active=null;S.last=null;S.paused=0;S.snap=null;S.champ=S.scores[0]===S.scores[1]?-1:S.scores[0]>S.scores[1]?0:1;S.phase='winner';ev(S.champ<0?'gameover':'gamewin')}
      else if(m.k==='kick'&&S.phase==='lobby')S.players=S.players.filter(function(x){return x.id!==m.v});
    },
    tick:function(){if(S.paused)return false;var n=now();
      if(S.beat){if(n>=S.beat.until){var b=S.beat.to;S.beat=null;to[b]();return true}return false}
      if(S.deadline&&n>=S.deadline){S.deadline=0;
        if(S.phase==='faceoff')to.faceoff();
        else if(S.phase==='choice')choose('play');
        else if(S.phase==='fm_play')fmDone();
        else submit(S.active,null);
        return true}
      return false},
    // What phones are allowed to know. Hidden answers never leave the TV.
    view:function(){var f=S.fm,v={phase:S.phase,players:S.players,scores:S.scores,active:S.active,pair:S.pair,control:S.control,strikes:S.strikes,bank:S.bank,mult:S.mult,round:S.round,last:S.last,misses:S.phase==='roundend'?S.misses:null,note:S.note,es:!!S.es,host:S.host||null,undo:!!S.snap,swap:canSwap(),won:S.won,champ:S.champ,beat:!!S.beat,paused:!!S.paused,left:S.deadline?Math.max(0,S.deadline-(S.paused||now())):0};
      if(S.phase!=='lobby'&&S.phase!=='intro'&&!/^(fm|final|winner)/.test(S.phase)&&q())v.q=q().q;
      if(f){v.fm={ids:f.ids,who:f.who,total:f.total,done:f.ans[f.who].filter(Boolean).length};if(S.phase==='fm_play')v.fm.q=Q.FAST[f.qs[f.at]].q,v.fm.at=f.at}
      // The host's phone gets the answers. Player phones ignore this part.
      var E=Q.ES||{};if(v.q&&S.es&&E['M'+S.qi])v.qs=E['M'+S.qi].q;
      if(S.host&&v.q)v.h=q().a.map(function(a,i){var e=E['M'+S.qi];return [a[0],a[1],S.revealed[i],S.es&&e?e.a[i]:'']});
      if(S.host&&S.phase==='fm_play'){var o=f.who?f.ans[0][f.at]:null;var fe=E['F'+f.qs[f.at]];v.h=Q.FAST[f.qs[f.at]].a.map(function(a,i){return [a[0],a[1],!!(o&&o.i===i),S.es&&fe?fe.a[i]:'']})}
      if(f&&S.phase==='fm_play'&&S.es){var fe2=E['F'+f.qs[f.at]];if(fe2)v.fm.qs=fe2.q}
      return v}
  };
  function choose(v){if(v==='pass')S.control=1-S.control;S.last=null;if(allUp())award(S.control);else to.play()}
}
var api={Engine:Engine,match:match,close:close,TEAMS:TEAMS,GOAL:GOAL,T:T};
if(typeof module!=='undefined')module.exports=api;else root.Feud=api;
})(this);
