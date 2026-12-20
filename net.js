// Live link between the TV and the phones. Messages only pass through, nothing is stored.
function Net(code,onMsg,onUp){
  var U='wss://vkwqmnwdzqfmgeelomek.supabase.co/realtime/v1/websocket?apikey=sb_publishable_Q6eMyyhmaQdL9vuozoLlUg_Buc5UAEx&vsn=1.0.0';
  var topic='realtime:xmasfeud-'+code,ws,ref=1,up=false,hb,seen=Date.now(),dead=false,wait=500,retry;
  function tx(t,e,p){if(ws&&ws.readyState===1)ws.send(JSON.stringify({topic:t,event:e,payload:p,ref:String(++ref),join_ref:'1'}))}
  function set(v){if(v!==up){up=v;if(onUp)onUp(v)}}
  function open(){clearTimeout(retry);var me=ws=new WebSocket(U);seen=Date.now();
    me.onopen=function(){me.send(JSON.stringify({topic:topic,event:'phx_join',ref:'1',join_ref:'1',payload:{config:{broadcast:{ack:false,self:false},presence:{key:''},private:false}}}))};
    me.onmessage=function(m){if(me!==ws)return;seen=Date.now();var d;try{d=JSON.parse(m.data)}catch(x){return}
      if(d.event==='phx_reply'&&d.ref==='1'&&d.topic===topic){if(d.payload.status==='ok'){wait=500;set(true)}else me.close()}
      else if(d.event==='broadcast'&&d.topic===topic)onMsg(d.payload.event,d.payload.payload);
      else if((d.event==='phx_error'||d.event==='phx_close')&&d.topic===topic)me.close()};
    me.onclose=function(){if(me!==ws||dead)return;set(false);clearTimeout(retry);retry=setTimeout(open,wait);wait=Math.min(wait*1.7,5000)}}
  hb=setInterval(function(){if(Date.now()-seen>25000){var o=ws;ws=null;set(false);try{o&&o.close()}catch(x){}open()}else tx('phoenix','heartbeat',{})},9000);
  open();
  return {send:function(e,p){if(up)tx(topic,'broadcast',{type:'broadcast',event:e,payload:p})},wake:function(){if(!ws||ws.readyState>1)open()},up:function(){return up}}}
