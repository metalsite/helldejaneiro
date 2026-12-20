"use strict";
window.addEventListener("error",function(e){
  var d=document.getElementById("erro"); d.style.display="block";
  d.textContent="Erro: "+(e.message||e.type)+" (linha "+(e.lineno||"?")+")";
});
/* ================================================================
   HELL DE JANEIRO - SIMULATOR — FPS em Three.js + Web Audio
   Módulos: Util · Áudio · Cidade · Personagens · Armas · IA ·
   Pertences · Missões · HUD · Loop principal
   ================================================================ */
var $=function(id){return document.getElementById(id)};
/* geometrias idênticas compartilham o mesmo buffer (menos memória e upload) */
(function cacheGeometrias(){
  var cache={};
  ["BoxGeometry","SphereGeometry","CylinderGeometry","ConeGeometry","TorusGeometry",
   "CircleGeometry","PlaneGeometry","CapsuleGeometry","RoundedBoxGeometry",
   "IcosahedronGeometry","RingGeometry","OctahedronGeometry"].forEach(function(nome){
    var Orig=THREE[nome];
    if(!Orig)return;
    THREE[nome]=function(){
      var args=Array.prototype.slice.call(arguments);
      var chave=nome+":"+args.map(function(a){return typeof a==="number"?Math.round(a*1000)/1000:a;}).join(",");
      if(!cache[chave])cache[chave]=Reflect.construct(Orig,args);
      return cache[chave];
    };
    THREE[nome].prototype=Orig.prototype;
  });
})();
function clamp(v,a,b){return v<a?a:(v>b?b:v)}
function lerp(a,b,t){return a+(b-a)*t}
function rand(a,b){return a+Math.random()*(b-a)}
function randi(a,b){return Math.floor(rand(a,b+1))}
function pick(arr){return arr[Math.floor(Math.random()*arr.length)]}
function dist2d(ax,az,bx,bz){var dx=ax-bx,dz=az-bz;return Math.sqrt(dx*dx+dz*dz)}
function angLerp(a,b,t){var d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return a+d*t}

/* --------- ÁUDIO (sintetizado; a intro do menu é MP3: INTRO-SUNO-V1) --------- */
var AU={ctx:null,master:null,muted:false,noiseBuf:null,funkNext:0,funkStep:0,
  init:function(){
    if(this.ctx){ if(this.ctx.state==="suspended")this.ctx.resume(); return; }
    var C=window.AudioContext||window.webkitAudioContext; if(!C)return;
    this.ctx=new C();
    this.master=this.ctx.createGain(); this.master.gain.value=0.85;
    var comp=this.ctx.createDynamicsCompressor();
    comp.threshold.value=-16;comp.ratio.value=7;comp.attack.value=0.004;comp.release.value=0.24;
    this.master.connect(comp); comp.connect(this.ctx.destination);
    /* reverberação urbana: impulso gerado com reflexões de fachadas */
    var durImp=Math.floor(this.ctx.sampleRate*1.9);
    var imp=this.ctx.createBuffer(2,durImp,this.ctx.sampleRate);
    for(var canal=0;canal<2;canal++){
      var dados=imp.getChannelData(canal);
      for(var ii=0;ii<durImp;ii++){
        var tt=ii/durImp;
        dados[ii]=(Math.random()*2-1)*Math.pow(1-tt,2.7)*0.5;
        if(ii%Math.floor(this.ctx.sampleRate*0.11)<90)dados[ii]*=1.7;
      }
    }
    this.reverb=this.ctx.createConvolver();this.reverb.buffer=imp;
    this.reverbGain=this.ctx.createGain();this.reverbGain.gain.value=0.5;
    this.reverb.connect(this.reverbGain);this.reverbGain.connect(this.master);
    this.ecoBus=this.ctx.createGain();this.ecoBus.gain.value=1;
    this.ecoBus.connect(this.reverb);
    var len=Math.floor(this.ctx.sampleRate*1.2), buf=this.ctx.createBuffer(1,len,this.ctx.sampleRate), d=buf.getChannelData(0);
    for(var i=0;i<len;i++)d[i]=Math.random()*2-1;
    this.noiseBuf=buf;
    this.ambiente();
  },
  agora:function(){return this.ctx?this.ctx.currentTime:0},
  fontesAtivas:0,tetoFontes:24, /* teto de fontes simultâneas (BAIXA: 12) */
  ruido:function(dur,freq,tipo,vol,pan,quando){
    if(!this.ctx||this.muted||this.fontesAtivas>=this.tetoFontes)return;
    this.fontesAtivas++;
    var t=quando||this.agora(), src=this.ctx.createBufferSource(); src.buffer=this.noiseBuf; src.loop=true;
    var f=this.ctx.createBiquadFilter(); f.type=tipo||"lowpass"; f.frequency.value=freq||1000;
    var g=this.ctx.createGain(); g.gain.setValueAtTime(vol||0.3,t);
    g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    src.connect(f); f.connect(g);
    if(pan!==undefined&&this.ctx.createStereoPanner){var p=this.ctx.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(this.master);}
    else g.connect(this.master);
    var selfR=this; src.onended=function(){selfR.fontesAtivas=Math.max(0,selfR.fontesAtivas-1);};
    src.start(t); src.stop(t+dur+0.05);
  },
  tom:function(freq0,freq1,dur,tipo,vol,pan,quando){
    if(!this.ctx||this.muted||this.fontesAtivas>=this.tetoFontes)return;
    this.fontesAtivas++;
    var t=quando||this.agora(), o=this.ctx.createOscillator(), g=this.ctx.createGain();
    o.type=tipo||"sine"; o.frequency.setValueAtTime(freq0,t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20,freq1),t+dur);
    g.gain.setValueAtTime(vol||0.2,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    o.connect(g);
    if(pan!==undefined&&this.ctx.createStereoPanner){var p=this.ctx.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(this.master);}
    else g.connect(this.master);
    var selfT=this; o.onended=function(){selfT.fontesAtivas=Math.max(0,selfT.fontesAtivas-1);};
    o.start(t); o.stop(t+dur+0.05);
  },
  ecoRuido:function(dur,freq,vol,atraso){
    if(!this.ctx||this.muted)return;
    var t=this.agora()+(atraso||0.02);
    var src=this.ctx.createBufferSource();src.buffer=this.noiseBuf;src.loop=true;
    var f=this.ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=freq;
    var g=this.ctx.createGain();g.gain.setValueAtTime(vol,t);
    g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    src.connect(f);f.connect(g);g.connect(this.ecoBus);
    src.start(t);src.stop(t+dur+0.05);
  },
  tiro:function(tipo){
    if(tipo==="espingarda"){this.ruido(0.34,900,"lowpass",0.85);this.ruido(0.12,3200,"highpass",0.4);this.tom(120,38,0.3,"sine",0.7);this.ecoRuido(0.55,1100,0.34,0.03);}
    else if(tipo==="revolver"){this.ruido(0.22,1400,"lowpass",0.7);this.tom(150,45,0.2,"sine",0.55);this.ecoRuido(0.42,1300,0.26,0.025);}
    else if(tipo==="smg"){this.ruido(0.09,2400,"bandpass",0.42);this.tom(190,70,0.08,"square",0.12);this.ecoRuido(0.2,1600,0.13,0.02);}
    else{this.ruido(0.14,2000,"lowpass",0.55);this.tom(170,55,0.12,"sine",0.4);this.ecoRuido(0.34,1400,0.2,0.02);}
  },
  clique:function(){this.ruido(0.05,3000,"highpass",0.18)},
  recarga:function(){var t=this.agora();this.ruido(0.05,1800,"bandpass",0.25,0,t);this.ruido(0.05,1200,"bandpass",0.3,0,t+0.14);this.ruido(0.07,2400,"bandpass",0.35,0,t+0.3);},
  corte:function(){this.ruido(0.13,2600,"bandpass",0.22)},
  pancada:function(pan,vol){this.tom(95,42,0.14,"sine",vol||0.5,pan);this.ruido(0.08,700,"lowpass",0.3,pan);},
  explosao:function(pan,vol){
    vol=vol===undefined?1:vol;
    this.ruido(0.95,320,"lowpass",0.95*vol,pan); this.ruido(0.25,1800,"bandpass",0.5*vol,pan);
    this.tom(92,24,0.9,"sine",0.95*vol,pan);
    this.ecoRuido(1.15,620,0.42*vol,0.05);
    var t=this.agora();
    for(var i=0;i<7;i++)
      this.ruido(0.07,rand(900,3400),"bandpass",0.13*vol,pan,t+rand(0.18,0.85));
  },
  passo:function(correndo,superficie,agachado){
    var vol=(correndo?0.14:0.085)*(agachado?0.45:1);
    var pan=rand(-0.16,0.16);
    if(superficie==="areia"){
      this.ruido(0.13,760,"bandpass",vol*0.85,pan);
      this.ruido(0.08,2400,"highpass",vol*0.3,pan);
    }else if(superficie==="grama"){
      this.ruido(0.11,1100,"bandpass",vol*0.75,pan);
    }else if(superficie==="calcadao"||superficie==="pedra"){
      this.ruido(0.055,1900,"bandpass",vol*0.9,pan);
      this.tom(correndo?118:96,58,0.07,"sine",vol*0.75,pan);
    }else{
      this.ruido(0.065,correndo?620:500,"lowpass",vol,pan);
      this.tom(correndo?104:88,52,0.08,"sine",vol*0.8,pan);
    }
    if(typeof CLIMA!=="undefined"&&CLIMA.molhado>0.42&&superficie!=="areia")
      this.ruido(0.09,3400,"highpass",vol*0.55,pan);
  },
  pulo:function(){this.ruido(0.1,600,"lowpass",0.12);this.tom(210,320,0.1,"sine",0.045);},
  pouso:function(impacto){
    impacto=impacto===undefined?0.5:impacto;
    this.tom(84,38,0.16,"sine",0.16+impacto*0.34);
    this.ruido(0.12,520,"lowpass",0.1+impacto*0.24);
  },
  dano:function(){this.tom(220,90,0.18,"sawtooth",0.22)},
  roubo:function(){var t=this.agora();this.tom(880,880,0.11,"square",0.16,0,t);this.tom(660,660,0.14,"square",0.16,0,t+0.13);},
  pega:function(){var t=this.agora();this.tom(660,660,0.09,"sine",0.22,0,t);this.tom(990,990,0.14,"sine",0.22,0,t+0.09);},
  missao:function(){var t=this.agora(),n=[523,659,784,1047];for(var i=0;i<4;i++)this.tom(n[i],n[i],0.22,"triangle",0.24,0,t+i*0.13);},
  /* fanfarra triunfal e exagerada ao derrubar o NINE (sintetizada,
     respeita o mudo e o volume geral do jogo) */
  fanfarraNine:function(){
    if(!this.ctx||this.muted)return;
    var ctx=this.ctx,t0=this.agora()+0.02,self=this;
    function nota(freq,quando,dur,vol,tipo){
      var o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();
      o.type=tipo||"sawtooth";o.frequency.setValueAtTime(freq,t0+quando);
      f.type="lowpass";f.frequency.value=2600;
      g.gain.setValueAtTime(0.0001,t0+quando);
      g.gain.exponentialRampToValueAtTime(vol,t0+quando+0.03);
      g.gain.setValueAtTime(vol,t0+quando+dur*0.65);
      g.gain.exponentialRampToValueAtTime(0.0001,t0+quando+dur);
      o.connect(f);f.connect(g);g.connect(self.master);
      o.start(t0+quando);o.stop(t0+quando+dur+0.05);
    }
    var seq=[[523.25,0,0.34],[659.25,0.16,0.34],[783.99,0.32,0.4],
             [1046.5,0.5,0.62],[783.99,1.08,0.3],[1046.5,1.24,0.9]];
    seq.forEach(function(n){nota(n[0],n[1],n[2],0.16);nota(n[0]/2,n[1],n[2],0.1,"square");});
    [523.25,659.25,783.99,1046.5,1318.5].forEach(function(fr){nota(fr,1.24,1.15,0.085,"triangle");});
    nota(1567.98,1.55,0.7,0.07,"triangle");nota(2093,1.8,0.85,0.055,"sine");
    this.ruido(0.5,5200,"highpass",0.1,0,t0+0.5);
    this.ruido(0.8,6400,"highpass",0.08,0,t0+1.24);
  },
  grito:function(pan,vol){
    var base=rand(300,520);
    this.tom(base,base*rand(1.25,1.6),0.16,"sawtooth",0.10*vol,pan);
    this.tom(base*1.5,base*0.9,0.2,"sawtooth",0.08*vol,pan,this.agora()+0.15);
  },
  buzina:function(pan,vol){
    var t=this.agora(),f=pick([370,415,440,494]);
    this.tom(f,f,rand(0.25,0.6),"square",0.05*vol,pan,t);
    this.tom(f*1.26,f*1.26,rand(0.25,0.6),"square",0.035*vol,pan,t);
  },
  /* motor ambiente (trânsito): oscilador grave + ruído filtrado. */
  motorNos:null,
  motorIniciar:function(moto){
    if(!this.ctx)return;
    this.motorParar();
    var ctx=this.ctx;
    var osc=ctx.createOscillator();osc.type="sawtooth";
    osc.frequency.value=moto?72:54;
    var sub=ctx.createOscillator();sub.type="square";
    sub.frequency.value=moto?36:27;
    var filtro=ctx.createBiquadFilter();filtro.type="lowpass";
    filtro.frequency.value=moto?640:420;filtro.Q.value=2.2;
    var ruidoSrc=ctx.createBufferSource();ruidoSrc.buffer=this.noiseBuf;
    ruidoSrc.loop=true;
    var ruidoFiltro=ctx.createBiquadFilter();ruidoFiltro.type="bandpass";
    ruidoFiltro.frequency.value=moto?900:560;ruidoFiltro.Q.value=0.7;
    var ganho=ctx.createGain();ganho.gain.value=0;
    var ganhoRuido=ctx.createGain();ganhoRuido.gain.value=0;
    osc.connect(filtro);sub.connect(filtro);filtro.connect(ganho);
    ruidoSrc.connect(ruidoFiltro);ruidoFiltro.connect(ganhoRuido);
    ganho.connect(this.master);ganhoRuido.connect(this.master);
    osc.start();sub.start();ruidoSrc.start();
    this.motorNos={osc:osc,sub:sub,filtro:filtro,ruidoSrc:ruidoSrc,
      ruidoFiltro:ruidoFiltro,ganho:ganho,ganhoRuido:ganhoRuido,moto:!!moto};
  },
  motorAtualizar:function(velAbs,acelerando){
    var n=this.motorNos;if(!n||!this.ctx)return;
    var t=this.ctx.currentTime;
    var giro=clamp(velAbs/30,0,1); /* 0 parado .. 1 velocidade máxima */
    var base=n.moto?72:54, topo=n.moto?330:238;
    var freq=base+(topo-base)*giro+(acelerando>0?26*acelerando:0);
    n.osc.frequency.setTargetAtTime(freq,t,0.09);
    n.sub.frequency.setTargetAtTime(freq/2,t,0.09);
    n.filtro.frequency.setTargetAtTime((n.moto?640:420)+giro*1500,t,0.12);
    n.ruidoFiltro.frequency.setTargetAtTime((n.moto?900:560)+giro*1300,t,0.12);
    var vol=this.muted?0:(0.028+giro*0.075+(acelerando>0?0.02:0));
    n.ganho.gain.setTargetAtTime(vol,t,0.1);
    n.ganhoRuido.gain.setTargetAtTime(this.muted?0:0.006+giro*0.03,t,0.12);
  },
  motorParar:function(){
    var n=this.motorNos;if(!n)return;
    this.motorNos=null;
    try{
      var t=this.ctx?this.ctx.currentTime:0;
      n.ganho.gain.setTargetAtTime(0,t,0.05);
      n.ganhoRuido.gain.setTargetAtTime(0,t,0.05);
      n.osc.stop(t+0.25);n.sub.stop(t+0.25);n.ruidoSrc.stop(t+0.25);
    }catch(e){}
  },
  /* sons de animais : latido curto e miado sintetizados, espaciais
     via tomPos/ruidoPos, raros e só de perto (quem chama controla a chance) */
  latido:function(x,y,z){
    if(!this.ctx||this.muted)return;
    var t=this.agora(),base=rand(320,460);
    this.tomPos(x,y,z,base,base*0.55,0.13,"square",0.11,t);
    this.ruidoPos(x,y,z,0.09,1400,"bandpass",0.07,t);
    if(Math.random()<0.55){
      this.tomPos(x,y,z,base*1.06,base*0.6,0.12,"square",0.09,t+0.19);
      this.ruidoPos(x,y,z,0.08,1500,"bandpass",0.05,t+0.19);
    }
  },
  miado:function(x,y,z){
    if(!this.ctx||this.muted)return;
    var t=this.agora(),base=rand(620,820);
    this.tomPos(x,y,z,base,base*1.45,0.22,"sine",0.075,t);
    this.tomPos(x,y,z,base*1.45,base*0.8,0.3,"sine",0.065,t+0.2);
    this.tomPos(x,y,z,base*2.02,base*1.6,0.34,"triangle",0.022,t+0.18);
  },
  ambiente:function(){
    var ctx=this.ctx, self=this;
    function loop(freq,vol){
      var src=ctx.createBufferSource(); src.buffer=self.noiseBuf; src.loop=true;
      var f=ctx.createBiquadFilter(); f.type="lowpass"; f.frequency.value=freq;
      var g=ctx.createGain(); g.gain.value=vol;
      src.connect(f); f.connect(g); g.connect(self.master); src.start();
      return g;
    }
    this.marGain=loop(480,0.05);
    this.ruaGain=loop(240,0.026);
    var lfo=ctx.createOscillator(), lg=ctx.createGain();
    lfo.frequency.value=0.09; lg.gain.value=0.028;
    lfo.connect(lg); lg.connect(this.marGain.gain); lfo.start();
    function loopFiltro(tipo,freq,vol,q){
      var src=ctx.createBufferSource();src.buffer=self.noiseBuf;src.loop=true;
      var f=ctx.createBiquadFilter();f.type=tipo;f.frequency.value=freq;f.Q.value=q||0.7;
      var g=ctx.createGain();g.gain.value=vol;
      src.connect(f);f.connect(g);g.connect(self.master);src.start();
      return {gain:g,filtro:f};
    }
    var vento=loopFiltro("bandpass",520,0.012,0.55);
    this.ventoGain=vento.gain;
    var lfoVento=ctx.createOscillator(),lgVento=ctx.createGain();
    lfoVento.frequency.value=0.14;lgVento.gain.value=190;
    lfoVento.connect(lgVento);lgVento.connect(vento.filtro.frequency);lfoVento.start();
    var chuva=loopFiltro("highpass",2600,0,0.5);
    this.chuvaGain=chuva.gain;
    var chuvaBaixa=loopFiltro("lowpass",900,0,0.6);
    this.chuvaGainBaixa=chuvaBaixa.gain;
    /* grilos noturnos */
    this.griloGain=ctx.createGain();this.griloGain.gain.value=0;
    this.griloGain.connect(this.master);
    var oscGrilo=ctx.createOscillator();oscGrilo.type="sine";oscGrilo.frequency.value=4300;
    var amGrilo=ctx.createGain();amGrilo.gain.value=0.5;
    var lfoGrilo=ctx.createOscillator();lfoGrilo.frequency.value=17;
    var lgGrilo=ctx.createGain();lgGrilo.gain.value=0.5;
    lfoGrilo.connect(lgGrilo);lgGrilo.connect(amGrilo.gain);
    oscGrilo.connect(amGrilo);amGrilo.connect(this.griloGain);
    oscGrilo.start();lfoGrilo.start();
  },
  ouvinte:function(pos,yaw,pitch){
    if(!this.ctx)return;
    var l=this.ctx.listener;
    var fx=-Math.sin(yaw)*Math.cos(pitch),fy=Math.sin(pitch),fz=-Math.cos(yaw)*Math.cos(pitch);
    if(l.positionX){
      var t=this.ctx.currentTime;
      l.positionX.setTargetAtTime(pos.x,t,0.03);
      l.positionY.setTargetAtTime(pos.y+1.62,t,0.03);
      l.positionZ.setTargetAtTime(pos.z,t,0.03);
      l.forwardX.setTargetAtTime(fx,t,0.03);
      l.forwardY.setTargetAtTime(fy,t,0.03);
      l.forwardZ.setTargetAtTime(fz,t,0.03);
      l.upX.value=0;l.upY.value=1;l.upZ.value=0;
    }else if(l.setPosition){
      l.setPosition(pos.x,pos.y+1.62,pos.z);
      l.setOrientation(fx,fy,fz,0,1,0);
    }
  },
  pannerEm:function(x,y,z,alcance){
    var p=this.ctx.createPanner();
    p.panningModel="HRTF";p.distanceModel="inverse";
    p.refDistance=4.2;p.maxDistance=alcance||130;p.rolloffFactor=1.15;
    if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z;}
    else p.setPosition(x,y,z);
    p.connect(this.master);
    var envio=this.ctx.createGain();envio.gain.value=0.22;
    p.connect(envio);envio.connect(this.ecoBus);
    return p;
  },
  ruidoPos:function(x,y,z,dur,freq,tipo,vol,quando){
    if(!this.ctx||this.muted)return;
    var t=quando||this.agora();
    var src=this.ctx.createBufferSource();src.buffer=this.noiseBuf;src.loop=true;
    var f=this.ctx.createBiquadFilter();f.type=tipo||"lowpass";f.frequency.value=freq||1000;
    var g=this.ctx.createGain();g.gain.setValueAtTime(vol||0.3,t);
    g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    src.connect(f);f.connect(g);g.connect(this.pannerEm(x,y,z));
    src.start(t);src.stop(t+dur+0.05);
  },
  tomPos:function(x,y,z,freq0,freq1,dur,tipo,vol,quando){
    if(!this.ctx||this.muted)return;
    var t=quando||this.agora();
    var o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=tipo||"sine";o.frequency.setValueAtTime(freq0,t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20,freq1),t+dur);
    g.gain.setValueAtTime(vol||0.2,t);
    g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    o.connect(g);g.connect(this.pannerEm(x,y,z));
    o.start(t);o.stop(t+dur+0.05);
  },
  trovao:function(){
    if(!this.ctx||this.muted)return;
    var t=this.agora();
    this.ruido(2.6,150,"lowpass",0.62,rand(-0.4,0.4),t);
    this.ruido(1.5,420,"lowpass",0.3,rand(-0.4,0.4),t+0.14);
    this.tom(58,30,2.2,"sine",0.5,0,t);
    this.ecoRuido(2.2,300,0.3,0.1);
  },
  passaro:function(x,z){
    var y=rand(3.5,7),t=this.agora(),base=rand(2300,3400);
    var n=randi(2,4);
    for(var i=0;i<n;i++)
      this.tomPos(x,y,z,base*rand(0.9,1.15),base*rand(1.2,1.5),0.11,"sine",0.055,t+i*rand(0.15,0.24));
  },
  conversa:function(x,z){
    var t=this.agora();
    for(var i=0;i<5;i++){
      var tt=t+i*rand(0.14,0.3);
      this.ruidoPos(x,1.55,z,0.12,rand(650,1250),"bandpass",0.075,tt);
      this.tomPos(x,1.55,z,rand(120,210),rand(95,170),0.11,"sawtooth",0.018,tt);
    }
    if(Math.random()<0.3)this.tomPos(x,1.55,z,520,760,0.16,"triangle",0.035,t+0.75);
  },
  obra:function(x,z){
    var t=this.agora();
    this.tomPos(x,2.4,z,rand(1500,2300),rand(900,1300),0.22,"square",0.045,t);
    this.ruidoPos(x,1.2,z,0.16,700,"lowpass",0.16,t+0.05);
    this.ruidoPos(x,1.2,z,0.3,2400,"bandpass",0.07,t+rand(0.35,0.7));
  },
  motoPassa:function(c){
    if(!this.ctx||this.muted)return;
    var t=this.agora();
    var o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type="sawtooth";
    o.frequency.setValueAtTime(78,t);
    o.frequency.exponentialRampToValueAtTime(196,t+0.75);
    o.frequency.exponentialRampToValueAtTime(84,t+1.7);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(0.085,t+0.7);
    g.gain.exponentialRampToValueAtTime(0.0001,t+1.75);
    var f=this.ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=1250;
    o.connect(f);f.connect(g);g.connect(this.pannerEm(c.x,0.85,c.z,95));
    o.start(t);o.stop(t+1.85);
  },
  freioOnibus:function(c){
    this.ruidoPos(c.x,1.1,c.z,0.75,4300,"highpass",0.11);
    this.tomPos(c.x,1.4,c.z,190,120,0.5,"sawtooth",0.028);
  },
  /* Funk das caixas de som: batida sintetizada, volume/pan pela posição do portador */
  /* ----- MÚSICA DE INTRODUÇÃO — INTRO-SUNO-V1 -----
     "HELL DE JANEIRO - INTRO INSTRUMENTAL" (Intro 1, 3:23): samba-funk
     carioca instrumental, sem metal e sem vocal, gerada no Suno e escolhida
     pelo Thyago. O MP3 só é baixado no primeiro toque/clique/tecla do menu
     ou no botão ♪ (preload="none": não pesa o carregamento inicial no
     celular), toca em loop com fade-in e para com fade-out ao entrar no
     jogo (iniciarJogo chama introParar). Pausa manual pelo botão é
     respeitada por G.musicaIntro em 06-jogo.js. */
  introOn:false,introAudio:null,introFadeTimer:null,introToken:0,
  introCarregando:false,introPausadaOculta:false,
  introAvisarBtn:function(){
    if(typeof atualizarBtnIntro==="function")atualizarBtnIntro();
  },
  introFadePara:function(alvo,ms,aoTerminar){
    var self=this,audio=this.introAudio;
    if(!audio)return;
    if(this.introFadeTimer){clearInterval(this.introFadeTimer);this.introFadeTimer=null;}
    var inicio=audio.volume,passos=Math.max(1,Math.round(ms/50)),passo=0;
    this.introFadeTimer=setInterval(function(){
      passo++;
      audio.volume=Math.max(0,Math.min(1,inicio+(alvo-inicio)*(passo/passos)));
      if(passo>=passos){
        clearInterval(self.introFadeTimer);self.introFadeTimer=null;
        if(aoTerminar)aoTerminar();
      }
    },50);
  },
  introIniciar:function(){
    this.init();
    if(this.muted||this.introOn)return;
    var self=this;
    if(!this.introAudio){
      var audio=new Audio();
      audio.preload="none"; /* só baixa quando tocar de verdade */
      audio.loop=true;
      audio.volume=0;
      /* intro Suno em partes base64 (limite de upload): monta blob ao tocar */
      (function(){var partes=[1,2,3,4,5].map(function(n){return fetch("assets/intro-"+n+".txt").then(function(r){return r.text();});});
      Promise.all(partes).then(function(ts){var bin=atob(ts.join(""));var bytes=new Uint8Array(bin.length);
      for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
      audio.src=URL.createObjectURL(new Blob([bytes],{type:"audio/mpeg"}));}).catch(function(){});})();
      audio.addEventListener("playing",function(){
        /* play pendente que só começou depois da pausa/entrada no jogo:
           para na hora, nunca toca com o botão em TOCAR nem dentro do jogo */
        if(!self.introOn){audio.pause();return;}
        self.introCarregando=false;self.introAvisarBtn();
      });
      audio.addEventListener("waiting",function(){
        if(self.introOn){self.introCarregando=true;self.introAvisarBtn();}
      });
      audio.addEventListener("error",function(){
        self.introOn=false;self.introCarregando=false;self.introAvisarBtn();
      });
      this.introAudio=audio;
    }
    this.introOn=true;this.introPausadaOculta=false;
    this.introCarregando=this.introAudio.paused;
    var token=++this.introToken;
    var promessa=this.introAudio.play();
    if(promessa&&promessa.then)promessa.then(function(){
      /* carregamento lento: se pausou/entrou no jogo enquanto o play()
         estava pendente, ele não pode começar a tocar depois */
      if(!self.introOn)self.introAudio.pause();
    },function(){
      if(self.introToken!==token)return; /* pausa/entrada no jogo no meio */
      self.introOn=false;self.introCarregando=false;self.introAvisarBtn();
    });
    this.introFadePara(0.72,900,null); /* volume confortável de menu */
  },
  introParar:function(){
    if(!this.introOn)return;
    this.introOn=false;this.introCarregando=false;this.introPausadaOculta=false;
    var token=++this.introToken,self=this;
    if(this.introAudio&&!this.introAudio.paused){
      this.introFadePara(0,550,function(){
        if(self.introToken===token&&!self.introOn)self.introAudio.pause();
      });
    }else if(this.introAudio){
      /* ainda carregando (paused=true com play() pendente): pause()
         incondicional cancela a reprodução pendente — sem isto a intro
         começava a tocar em loop depois da pausa/entrada no jogo.
         Volume 0 e fade cancelado para nenhum resíduo soar. */
      if(this.introFadeTimer){clearInterval(this.introFadeTimer);this.introFadeTimer=null;}
      this.introAudio.volume=0;
      this.introAudio.pause();
    }
  },
  funk:function(portadores,ouvinte){
    if(!this.ctx||this.muted||!portadores.length)return;
    var agora=this.agora();
    if(this.funkNext<agora)this.funkNext=agora+0.03;
    var spb=60/150/2;
    while(this.funkNext<agora+0.14){
      var t=this.funkNext, s=this.funkStep%16;
      for(var i=0;i<Math.min(3,portadores.length);i++){
        var p=portadores[i], dx=p.x-ouvinte.x, dz=p.z-ouvinte.z;
        var d=Math.sqrt(dx*dx+dz*dz); if(d>62)continue;
        var vol=clamp(1.15-d/62,0,1); vol=vol*vol*0.5;
        var ang=Math.atan2(dx,-dz)-ouvinte.yaw;
        var pan=clamp(Math.sin(ang),-1,1)*0.85;
        var ganho=clamp(vol*2.6,0,1.25);
        if(s%4===0)this.tomPos(p.x,1.05,p.z,150,44,0.16,"sine",0.85*ganho,t);
        if(s===4||s===12)this.ruidoPos(p.x,1.05,p.z,0.09,1900,"bandpass",0.4*ganho,t);
        if(s%2===1)this.ruidoPos(p.x,1.05,p.z,0.035,7500,"highpass",0.16*ganho,t);
        var baixo=[0,-1,0,-1,3,-1,0,-1,5,-1,3,-1,0,-1,10,7][s];
        if(baixo>=0){var bf=55*Math.pow(2,baixo/12);this.tomPos(p.x,1.05,p.z,bf,bf,0.13,"triangle",0.55*ganho,t);}
        if(s===0||s===7||s===10)this.tomPos(p.x,1.05,p.z,880*Math.pow(2,[0,3,5][s===0?0:(s===7?1:2)]/12),700,0.09,"square",0.07*ganho,t);
      }
      this.funkStep++; this.funkNext+=spb;
    }
  }
};

/* ---------------- ESTADO DO JOGO ---------------- */
var DIFIC=[
  {nome:"Turista", hp:0.75, dano:0.6, vel:0.9, roubo:0.7, densidade:0.65, agressividade:0.8},
  {nome:"Carioca", hp:1.0,  dano:1.0, vel:1.0, roubo:1.0, densidade:1.0,  agressividade:1.0},
  {nome:"Lenda",   hp:1.35, dano:1.45,vel:1.12,roubo:1.4, densidade:1.45, agressividade:1.3}
];
/* ===== VOO DESBLOQUEÁVEL =====
   O modo voo é recompensa permanente da partida: libera com 5 abates no
   total, somando os do jogador, os do aliado BOLSONABO e os dos
   policiais. Fôlego e munição de reserva são finitos.                */
var VOO={meta:5,desbloqueado:false};
var G={
  modo:"menu", /* menu | jogando | pausa | fim */
  dif:1, tempo:0, hora:9.2, /* relógio do jogo (9h12) */
  pontos:0, abates:0, abatesBolsonaro:0, abatesPolicia:0, tiros:0, acertos:0, recuperados:0, roubos:0, missoesFeitas:0,
  livre:false, shake:0, hitT:0, msgT:0, toastT:0, ambienteT:4, buzinaT:6
};
var P={ /* jogador */
  pos:null, vel:null, yaw:Math.PI, pitch:0, hp:100, folego:100,
  noChao:true, agachado:false, correndo:false, alturaOlho:1.62,
  arma:-1, livretos:0, cooldown:0, recarregando:0, recarregandoArma:-1,
  passoAcc:0, bobFase:0, ultimoDano:-9,
  impactoT:0,coyote:0,puloBuffer:0,espacoAntes:false,deslizando:0,deslizeCd:0,
  deslizeDirX:0,deslizeDirZ:0,pousoDip:0,pousoVel:0,exaurido:false,semCorrerT:0,
  yawAntes:0,inclinacao:0,velMaxSuave:5.3,voando:false,veiculo:null /* sempre null: veículos são cenário/trânsito */ /* voo (V), após desbloquear aos 5 abates */
};
var PERT=[
  {id:"celular", nome:"CELULAR", integ:100, roubado:false, valor:0},
  {id:"carteira",nome:"CARTEIRA",integ:100, roubado:false, valor:0},
  {id:"mochila", nome:"MOCHILA", integ:100, roubado:false, valor:0},
  {id:"dinheiro",nome:"DINHEIRO",integ:100, roubado:false, valor:350}
];
var ARMAS=[
  {id:"faca",      nome:"Faca",           tipo:"melee", dano:36, alcance:2.3, cadencia:0.36, knock:2.2},
  {id:"bastao",    nome:"Bastão/cassetete",tipo:"melee",dano:27, alcance:2.5, cadencia:0.48, knock:4.2},
  {id:"taco",      nome:"Taco de beisebol",tipo:"melee",dano:44, alcance:2.6, cadencia:0.64, knock:6.0},
  {id:"pistola",   nome:"Pistola",        tipo:"tiro",  dano:27, mag:12, reserva:72,  cadencia:0.23, auto:false, spread:0.011, recarga:0.62},
  {id:"revolver",  nome:"Revólver",       tipo:"tiro",  dano:58, mag:6,  reserva:36,  cadencia:0.55, auto:false, spread:0.006, recarga:0.82},
  {id:"smg",       nome:"Submetralhadora",tipo:"tiro",  dano:16, mag:32, reserva:128, cadencia:0.085,auto:true,  spread:0.03,  recarga:0.72},
  {id:"espingarda",nome:"Escopeta",       tipo:"tiro",  dano:12, mag:6,  reserva:30,  cadencia:0.92, auto:false, spread:0.055, pellets:9, recarga:0.9},
  {id:"livreto",   nome:"CTPS explosiva", tipo:"livreto",dano:88, cadencia:0.7, raioExplosao:7}
];
ARMAS.forEach(function(a){a.noPente=a.mag||0;a.reservaIni=a.reserva||0});

/* ---------------- RENDER / CENA ---------------- */
var canvas=$("c");
var renderer;
try{
  renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,powerPreference:"high-performance"});
}catch(e){
  /* sem contexto WebGL a tela ficaria preta: tenta de novo sem antialias e, se não der, avisa */
  try{renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:false});}
  catch(e2){
    var dErro=$("erro"); dErro.style.display="block";
    dErro.textContent="Não foi possível ativar o WebGL neste aparelho, então a cidade em 3D não aparece. "+
      "Feche outras abas/apps, desative a economia de bateria e recarregue a página.";
    throw e2;
  }
}
/* se a GPU perder o contexto (memória cheia no celular), avisa em vez de congelar numa tela preta */
canvas.addEventListener("webglcontextlost",function(e){
  e.preventDefault();
  var d=$("erro"); d.style.display="block";
  d.textContent="A imagem 3D foi interrompida pelo aparelho (memória gráfica cheia). "+
    "Recarregue a página e, na tela inicial, escolha GRÁFICOS: BAIXA.";
});
canvas.addEventListener("webglcontextrestored",function(){
  var d=$("erro"); d.style.display="none";
  if(typeof redimensionar==="function")redimensionar();
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,("ontouchstart" in window)?1.35:1.6));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.08;
var scene=new THREE.Scene();
scene.background=new THREE.Color(0x87c5e8);
scene.fog=new THREE.Fog(0xa8cfe4,180,780);
var camera=new THREE.PerspectiveCamera(74,1,0.08,4200);
scene.add(camera);
var sol=new THREE.DirectionalLight(0xfff2d8,2.6);
sol.castShadow=true;
var sombraTam=("ontouchstart" in window)?1024:2048;
sol.shadow.mapSize.set(sombraTam,sombraTam);
sol.shadow.camera.left=-95;sol.shadow.camera.right=95;sol.shadow.camera.top=95;sol.shadow.camera.bottom=-95;
sol.shadow.camera.near=10;sol.shadow.camera.far=520;sol.shadow.bias=-0.0006;
scene.add(sol); scene.add(sol.target);
var hemi=new THREE.HemisphereLight(0xbfe3ff,0x5c6b52,0.85); scene.add(hemi);
var amb=new THREE.AmbientLight(0xffffff,0.16); scene.add(amb);

function redimensionar(){
  var w=window.innerWidth,h=window.innerHeight;
  renderer.setSize(w,h,false);
  camera.aspect=w/h; camera.updateProjectionMatrix();
  if(typeof composer!=="undefined"&&composer){
    composer.setSize(w,h);
    if(ssaoPass){ssaoPass.uniforms.resolution.value.set(w*PR_ATUAL,h*PR_ATUAL);}
  }
}
window.addEventListener("resize",redimensionar); redimensionar();
