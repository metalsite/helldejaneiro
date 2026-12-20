"use strict";
/* ---------------- JOGADOR ---------------- */
P.pos=new THREE.Vector3(-150,0,104);
P.vel=new THREE.Vector3();
function frenteJogador(){
  return new THREE.Vector3(-Math.sin(P.yaw),0,-Math.cos(P.yaw));
}

/* ---------------- CÂMERA: PRIMEIRA PESSOA (sempre) ----------------
   Só a mão com o item aparece; sem avatar em terceira pessoa e sem
   tecla de câmera. Veículos são trânsito/cenário: não se pilota. */
var CAMERA_JOGO={terceira:false};
function cameraTerceiraAtiva(){return false;}
function alternarCameraJogo(){return false;}
function atualizarProtagonista(dt,velHoriz){
  if(protagonista&&protagonista.h)protagonista.h.grupo.visible=false;
}

/* ---------------- PROGRESSÃO DE ITENS ----------------
   Começa de mãos limpas (só os pertences). A faca espera na calçada
   perto do início; os itens 2–7 caem de inimigos derrotados pelo
   jogador, um de cada vez e nesta ordem. O item 8 (CTPS) é secreto:
   só aparece quando o DATRETA acerta o COWTCHE na perseguição. */
var ITENS_POSSUIDOS=[false,false,false,false,false,false,false,false];
var PROG={itemNoChao:-1,ctpsSecreta:false,acertos:0};
function possuiItem(i){return !!ITENS_POSSUIDOS[i];}
function proximoItemPendente(){
  for(var i=0;i<7;i++)if(!ITENS_POSSUIDOS[i])return i;
  return -1;
}
function spawnItemNoChao(i,x,z){
  var pk=spawnPickup("item",x,z,{item:i,rotulo:ARMAS[i].nome.toUpperCase()});
  PROG.itemNoChao=i;
  return pk;
}
function desbloquearItem(i){
  if(i<0||i>7||ITENS_POSSUIDOS[i])return false;
  ITENS_POSSUIDOS[i]=true;
  if(PROG.itemNoChao===i)PROG.itemNoChao=-1;
  if(i===7){
    PROG.ctpsSecreta=true;
    P.livretos=Math.min(12,P.livretos+5);
  }
  trocarArma(i);
  var prox=proximoItemPendente();
  if(i===0){
    mensagemGrande("FACA NA MÃO!",
      "Derrote inimigos para encontrar o próximo item: "+ARMAS[1].nome);
  }else if(i===7){
    mensagemGrande("ITEM SECRETO: CTPS!",
      "+5 CTPS explosivas · lance com F (ou G), sempre de longe");
  }else if(prox>0){
    mensagemGrande("NOVO ITEM: "+ARMAS[i].nome.toUpperCase(),
      "Derrote inimigos para encontrar o próximo item: "+ARMAS[prox].nome);
  }else{
    mensagemGrande("NOVO ITEM: "+ARMAS[i].nome.toUpperCase(),
      "Falta só o item secreto… fique de olho no DATRETA e no COWTCHE");
  }
  feed("Item obtido: "+ARMAS[i].nome);
  atualizarHUDArma();atualizarHUD();
  return true;
}
function proximaArmaPossuida(dir){
  for(var k=1;k<=ARMAS.length;k++){
    var i=((P.arma+dir*k)%ARMAS.length+ARMAS.length)%ARMAS.length;
    if(ITENS_POSSUIDOS[i])return i;
  }
  return P.arma;
}
function atualizarObjetivoProgressao(){
  if(G.modo!=="jogando")return;
  if(!ITENS_POSSUIDOS[0]){
    var faca=null;
    pickups.forEach(function(pk){
      if(pk.tipo==="item"&&pk.extra.item===0)faca=pk;
    });
    var distFaca=faca?Math.round(dist2d(faca.pos.x,faca.pos.z,P.pos.x,P.pos.z)):0;
    $("objTit").textContent="Pegue a faca no calçadão";
    $("objSub").textContent="Mãos limpas — siga em frente: a faca brilha na calçada"+
      (faca?" · "+distFaca+"m":"");
    return;
  }
  if(PROG.itemNoChao>0){
    $("objTit").textContent="Novo item no chão: "+ARMAS[PROG.itemNoChao].nome;
    $("objSub").textContent="Passe por cima ou aperte E para pegar · marcado no radar";
    return;
  }
  if(MIS.ativa&&MISSOES[MIS.idx])$("objTit").textContent=MISSOES[MIS.idx].tit;
}
/* susto dos neutros ilustrados: turistas fogem; DATRETA/COWTCHE pausam */
function assustarNeutros(x,z,raio,tempo){
  turistas.forEach(function(t){
    if(dist2d(t.pos.x,t.pos.z,x,z)<raio){
      t.fuga=Math.max(t.fuga,tempo||3.2);t.fugaX=x;t.fugaZ=z;t.pausa=0;
    }
  });
  var pc=perseguicaoDatreta;
  if(dist2d(pc.cowtche.pos.x,pc.cowtche.pos.z,x,z)<raio||
     dist2d(pc.datreta.pos.x,pc.datreta.pos.z,x,z)<raio){
    pc.susto=Math.max(pc.susto,tempo||2.6);pc.fugaX=x;pc.fugaZ=z;
  }
}
function atualizarTuristas(dt){
  var distVis=G.qualidade==="baixa"?125:180;
  turistas.forEach(function(t){
    var distP=dist2d(t.pos.x,t.pos.z,P.pos.x,P.pos.z);
    t.h.grupo.visible=distP<distVis;
    var mx=0,mz=0,vel=0;
    if(t.fuga>0){
      t.fuga-=dt;
      var fdx=t.pos.x-t.fugaX,fdz=t.pos.z-t.fugaZ;
      var fd=Math.sqrt(fdx*fdx+fdz*fdz)||1;
      mx=fdx/fd;mz=fdz/fd;vel=4.3;
    }else if(t.pausa>0){
      t.pausa-=dt;
      t.yaw=angLerp(t.yaw,0,Math.min(1,dt*4)); /* olha o mar */
    }else{
      mx=t.dir;mz=clamp((t.zLane-t.pos.z)*0.22,-0.55,0.55);
      var mm=Math.sqrt(mx*mx+mz*mz)||1;mx/=mm;mz/=mm;vel=t.vel;
      if((t.dir>0&&t.pos.x>=t.xMax)||(t.dir<0&&t.pos.x<=t.xMin)){
        t.dir*=-1;t.pausa=rand(2.2,4.4);
      }
    }
    t.pos.x=clamp(t.pos.x+mx*vel*dt+t.velEmpurrao.x*dt,-535,90);
    t.pos.z=clamp(t.pos.z+mz*vel*dt+t.velEmpurrao.z*dt,118,143);
    t.velEmpurrao.multiplyScalar(Math.max(0,1-dt*5.5));
    t.pos.y=alturaChao(t.pos.x,t.pos.z);
    if(vel>0.2){
      t.fase+=dt*vel*Math.PI*2/(t.altura*(0.86+vel*0.27));
      t.yaw=angLerp(t.yaw,Math.atan2(mx,mz),Math.min(1,dt*7));
    }
    t.h.grupo.position.copy(t.pos);
    t.h.grupo.rotation.y=t.yaw;
    atualizarAvatarIlustrado(t.avatar,t.pos,t.yaw,t.fase,vel,t.fuga>0,0);
  });
}
/* ponto e tangente do oval da perseguição na posição de arco s:
   reta do lado do mar (+x), semicírculo leste, reta de volta (-x) e
   semicírculo oeste — pista única, sem cruzamento nas pontas */
function pontoPerseguicao(pc,s){
  var L=pc.meiaReta,r=pc.raio,reta=2*L,curva=Math.PI*r;
  s=((s%pc.perimetro)+pc.perimetro)%pc.perimetro;
  if(s<reta)return{x:pc.cx-L+s,z:pc.cz+r,tx:1,tz:0};
  s-=reta;
  if(s<curva){var a=Math.PI/2-s/r;
    return{x:pc.cx+L+Math.cos(a)*r,z:pc.cz+Math.sin(a)*r,
      tx:Math.sin(a),tz:-Math.cos(a)};}
  s-=curva;
  if(s<reta)return{x:pc.cx+L-s,z:pc.cz-r,tx:-1,tz:0};
  s-=reta;var b=-Math.PI/2-s/r;
  return{x:pc.cx-L+Math.cos(b)*r,z:pc.cz+Math.sin(b)*r,
    tx:Math.sin(b),tz:-Math.cos(b)};
}
function atualizarPerseguicao(dt){
  var pc=perseguicaoDatreta,m=pc.cowtche,d=pc.datreta;
  var distP=dist2d(m.pos.x,m.pos.z,P.pos.x,P.pos.z);
  var visivel=distP<(G.qualidade==="baixa"?125:180);
  m.h.grupo.visible=visivel;d.h.grupo.visible=visivel;
  if(m.rotulo)m.rotulo.visible=distP<95;
  if(d.rotulo)d.rotulo.visible=distP<95;
  var correndo=pc.susto<=0;
  if(pc.susto>0){
    pc.susto-=dt;
    [m,d].forEach(function(o){
      o.yaw=angLerp(o.yaw,Math.atan2(pc.fugaX-o.pos.x,pc.fugaZ-o.pos.z),
        Math.min(1,dt*9));
    });
  }else{
    /* COWTCHE avança pelo oval a 4,55 m/s; o DATRETA ocupa o mesmo
       caminho atrás, a 4,82 m/s — o atraso encolhe 0,27 m/s até ele
       encostar e acertar o COWTCHE com a cadeira. Na primeira vez, o
       COWTCHE deixa cair o item secreto (CTPS) no calçadão, onde fica
       até ser coletado; depois, só recargas raras. Ao acertar, o
       COWTCHE escapa e abre distância, e a perseguição recomeça. */
    pc.s=(pc.s+pc.velCowtche*dt)%pc.perimetro;
    pc.atraso-=(pc.velDatreta-pc.velCowtche)*dt;
    if(pc.atraso<=pc.distAcerto){
      pc.atraso=pc.atrasoPosAcerto;
      if(G.modo==="jogando"){
        PROG.acertos++;
        AU.pancada(clamp((m.pos.x-P.pos.x)/18,-1,1),0.7);
        particulas(m.pos.x,m.pos.y+1.3,m.pos.z,18,0xff8f2e,3,0.6,4);
        assustarNeutros(m.pos.x,m.pos.z,10,1.6);
        if(!PROG.ctpsSecreta&&PROG.itemNoChao!==7){
          spawnItemNoChao(7,m.pos.x,m.pos.z);
          mensagemGrande("DATRETA ACERTOU O COWTCHE!",
            "ITEM SECRETO: CTPS! Pegue a carteira azul brilhante no chão");
          feed("O COWTCHE deixou cair o item secreto: CTPS");
        }else if(PROG.ctpsSecreta&&Math.random()<0.5){
          spawnPickup("livreto",m.pos.x,m.pos.z);
          feed("O COWTCHE deixou cair CTPS de novo!");
        }else{
          feed("DATRETA acertou o COWTCHE com a cadeira!");
        }
      }
    }
  }
  [[m,pc.s,pc.velCowtche],[d,pc.s-pc.atraso,pc.velDatreta]].forEach(function(par){
    var o=par[0],pt=pontoPerseguicao(pc,par[1]),velO=par[2];
    /* empurrão de veículo só desloca de lado (componente normal ao
       caminho, com retorno à pista): a ordem ao longo do oval não muda */
    o.desvioX+=o.velEmpurrao.x*dt;o.desvioZ+=o.velEmpurrao.z*dt;
    o.velEmpurrao.multiplyScalar(Math.max(0,1-dt*5.5));
    var volta=Math.max(0,1-dt*2.2);o.desvioX*=volta;o.desvioZ*=volta;
    var nx=-pt.tz,nz=pt.tx;
    var dn=clamp(o.desvioX*nx+o.desvioZ*nz,-1.6,1.6);
    o.desvioX=nx*dn;o.desvioZ=nz*dn;
    o.pos.x=pt.x+o.desvioX;o.pos.z=pt.z+o.desvioZ;
    o.pos.y=alturaChao(o.pos.x,o.pos.z);
    if(correndo){
      o.yaw=angLerp(o.yaw,Math.atan2(pt.tx,pt.tz),Math.min(1,dt*10));
      o.fase+=dt*velO*2.25;
    }
    o.h.grupo.position.copy(o.pos);
    o.h.grupo.rotation.y=o.yaw;
  });
  atualizarAvatarIlustrado(m.avatar,m.pos,m.yaw,m.fase,correndo?pc.velCowtche:0,correndo,0);
  atualizarAvatarIlustrado(d.avatar,d.pos,d.yaw,d.fase,correndo?pc.velDatreta:0,correndo,0);
}

function superficieEm(x,z){
  if(z>116)return "areia";
  if(z>=98)return "calcadao";
  for(var i=0;i<AVENIDAS.length;i++)if(Math.abs(z-AVENIDAS[i])<7.2)return "asfalto";
  var rx=((x+495)%66+66)%66;
  if(Math.abs(rx-33)>27.5&&z<98&&z>-208)return "asfalto";
  if(x>112&&x<268&&z>26&&z<80)return "grama";
  var dx=(x+335)/112,dz=(z+98)/66;
  if(dx*dx+dz*dz<1.25)return "grama";
  return "pedra";
}

/* ---------------- VEÍCULOS (trânsito e cenário) ----------------
   Não há pilotagem: motos e carros estacionados são cenário e os do
   trânsito só passam. Sem prompt, botão ou tecla de entrar. */
var tempVeiculo=new THREE.Vector3(), empurraoVeiculo=new THREE.Vector3();
var camInicioVeiculo=new THREE.Vector3(), camTransicaoVeiculo=1;
function veiculoPerto(){return null;}
var dicaVeiculoTxt="";
function atualizarDicaVeiculo(){
  var dica=$("dicaVeiculo");
  if(dica&&dicaVeiculoTxt!==""){dicaVeiculoTxt="";dica.textContent="";dica.classList.add("oculto");}
}
function acaoFContextual(){
  if(G.modo!=="jogando")return false;
  lancarLivreto();
  return true;
}
function assustarAnimais(x,z,raio,tempo){
  animais.forEach(function(a){
    if(a.ativo===false)return;
    if(dist2d(a.pos.x,a.pos.z,x,z)<raio){
      a.susto=Math.max(a.susto||0,tempo||2.4);
      a.fugaX=x;a.fugaZ=z;a.estado="fugir";
    }
  });
}
/* cães e gatos: andar / parar / sentar, fugir de tiros, explosões, buzina
   e veículo rápido; longe do jogador somem (visible=false) e fora do teto
   do nível gráfico nem atualizam */
function escolherAlvoAnimal(a){
  a.alvo.set(clamp(a.pos.x+rand(-70,70),-520,520),0,
             pick([99,103,106,27,-53,96.5])+rand(-1.2,1.2));
}
function atualizarAnimais(dt){
  var distVis=G.qualidade==="baixa"?125:170;
  animais.forEach(function(a,idx){
    if(a.ativo===false||idx>=(Q.maxAnimais||8)){a.grupo.visible=false;return;}
    var distP=dist2d(a.pos.x,a.pos.z,P.pos.x,P.pos.z);
    a.grupo.visible=distP<distVis;
    if(!a.grupo.visible)return;
    /* throttling: longe (>80 m) atualiza 1 a cada 3 quadros com o
       dt acumulado — mesmo ritmo de movimento, 1/3 do custo; perto, tempo real */
    a.acumDt=(a.acumDt||0)+dt;
    if(distP>80&&(G.quadroN+idx)%3!==0)return;
    var dta=a.acumDt;a.acumDt=0;
    var mx=0,mz=0,vel=0;
    if(P.veiculo&&Math.abs(P.veiculo.vel)>5.5&&distP<13){
      a.susto=Math.max(a.susto||0,1.2);
      a.fugaX=P.veiculo.x;a.fugaZ=P.veiculo.z;
    }
    if(a.susto>0){
      a.susto-=dta;a.estado="fugir";
      var fdx=a.pos.x-a.fugaX,fdz=a.pos.z-a.fugaZ,fd=Math.sqrt(fdx*fdx+fdz*fdz)||1;
      mx=fdx/fd;mz=fdz/fd;vel=a.vel*2.7;a.espera=0.5;
    }else{
      if(a.estado==="fugir"){a.estado="parado";a.estadoT=rand(0.8,2);}
      a.estadoT-=dta;
      if(a.estado==="andar"){
        var dx=a.alvo.x-a.pos.x,dz=a.alvo.z-a.pos.z,d=Math.sqrt(dx*dx+dz*dz);
        if(d<1.6||a.estadoT<=0){
          var sorte=Math.random();
          if(sorte<0.45){escolherAlvoAnimal(a);a.estadoT=rand(5,10);}
          else if(sorte<0.72){a.estado="parado";a.estadoT=rand(1.2,3.5);}
          else{a.estado="sentado";a.estadoT=rand(2,5);}
        }else{mx=dx/d;mz=dz/d;vel=a.vel;}
      }else if(a.estadoT<=0){
        a.estado="andar";a.estadoT=rand(5,10);escolherAlvoAnimal(a);
      }
    }
    /* sons ocasionais : latido/miado sintetizados e espaciais,
       raros, só de perto e com respiro entre um e outro */
    a.somT=Math.max(0,(a.somT||0)-dta);
    if(G.modo==="jogando"&&distP<27&&a.somT<=0&&AU.ctx&&!AU.muted){
      var chanceSom=a.susto>0?dta*0.55:dta*(a.tipo==="gato"?0.016:0.022);
      if(Math.random()<chanceSom){
        a.somT=rand(6,14);
        if(a.tipo==="gato")AU.miado(a.pos.x,a.pos.y+0.45,a.pos.z);
        else AU.latido(a.pos.x,a.pos.y+0.55,a.pos.z);
      }
    }
    var sentaAlvo=(a.estado==="sentado"&&a.susto<=0)?1:0;
    a.sentaK=(a.sentaK||0)+(sentaAlvo-(a.sentaK||0))*Math.min(1,dta*4.2);
    /* velocidade visual suave: a passada acelera/freia sem tranco,
       com cadência pelo tamanho (pinscher/gato pisam mais rápido) */
    a.velVisual=(a.velVisual||0)+(vel-(a.velVisual||0))*Math.min(1,dta*5.5);
    if(vel>0){
      a.pos.x+=mx*vel*dta;a.pos.z+=mz*vel*dta;
      resolverColisao(a.pos,0.3);
      a.yaw=angLerp(a.yaw,Math.atan2(-mz,mx),Math.min(1,dta*6));
    }
    a.fase+=dta*a.velVisual*(a.freqPassada||7.5);
    a.pos.y=alturaChao(a.pos.x,a.pos.z);
    a.grupo.position.copy(a.pos);
    a.grupo.rotation.y=a.yaw;
    var amp=clamp(a.velVisual/2.2,0,1.25);
    var paradoK=vel===0?1:0,fugindo=a.susto>0?1:0;
    /* pernas em dois segmentos: diagonal sincronizada, joelho dobra
       na fase de balanço; sentado, traseiras dobradas e dianteiras retas */
    a.pernas.forEach(function(perna,i){
      var diag=(i===0||i===3)?0:Math.PI;
      var balanco=Math.sin(a.fase+diag);
      var flexao=Math.max(0,Math.sin(a.fase+diag+0.9));
      perna.quadril.rotation.z=balanco*(a.ampPerna||0.58)*amp*(1-a.sentaK)
        +(perna.frente?-0.28:-0.55)*a.sentaK;
      perna.joelho.rotation.z=(perna.frente?-1:1)*flexao*0.5*amp*(1-a.sentaK)
        +(perna.frente?0.02:1.25)*a.sentaK;
    });
    /* corpo: sobe/desce e balança com a passada, respira parado,
       senta com o peito erguido e o quadril no chão */
    var respira=paradoK*Math.sin(G.tempo*2.1+a.fase*7)*0.012;
    a.corpo.position.y=Math.abs(Math.sin(a.fase))*0.032*amp-a.sentaK*0.04;
    a.corpo.position.x=-a.sentaK*0.05;
    a.corpo.rotation.z=a.sentaK*0.3+Math.sin(a.fase)*0.028*amp;
    a.corpo.rotation.x=Math.sin(a.fase+Math.PI/2)*0.02*amp
      +paradoK*Math.sin(G.tempo*0.5+a.fase)*0.015*(1-a.sentaK);
    a.corpo.scale.set(1,1+respira,1+respira*0.7);
    /* cabeça: olha ao redor parado, fareja o chão, inclina curioso,
       acompanha a passada andando e ergue ao sentar */
    var fareja=paradoK*(1-a.sentaK)
      *Math.pow(Math.max(0,Math.sin(G.tempo*0.32+a.fase*3.1)),6);
    var yawAlvo=paradoK?Math.sin(G.tempo*0.55+a.fase*5)*0.5:0;
    a.cabecaYaw=(a.cabecaYaw||0)
      +(yawAlvo-(a.cabecaYaw||0))*Math.min(1,dta*3.2);
    a.cabeca.rotation.y=a.cabecaYaw;
    a.cabeca.rotation.z=Math.sin(a.fase+0.6)*0.05*amp-fareja*0.55
      +paradoK*Math.sin(G.tempo*0.8+a.fase)*0.05-a.sentaK*0.18;
    a.cabeca.rotation.x=paradoK*Math.sin(G.tempo*0.4+a.fase*2)*0.07
      *(1-a.sentaK);
    a.cabeca.position.y=(a.cabecaY||0.56)+Math.sin(a.fase*2)*0.008*amp
      -fareja*0.05;
    /* orelhas: caídas balançam com atraso; em pé, tremem de vez em
       quando; fugindo, vão para trás */
    if(a.orelhas)a.orelhas.forEach(function(orelha,i){
      var lado=i===0?-1:1;
      if(a.orelhaCaida)
        orelha.rotation.x=orelha.userData.baseX
          +lado*(Math.sin(a.fase-0.7)*0.16*amp
            +paradoK*0.03*Math.sin(G.tempo*1.3+a.fase));
      else
        orelha.rotation.x=orelha.userData.baseX
          +lado*Math.pow(Math.max(0,
            Math.sin(G.tempo*0.9+a.fase*4+i*2.4)),12)*0.3*paradoK;
      orelha.rotation.z=orelha.userData.baseZ-fugindo*0.4
        +Math.sin(a.fase-0.5)*0.05*amp;
    });
    /* rabo: abana (cão) ou ondula (gato), a ponta segue com atraso;
       fugindo abaixa, sentado enrola para o lado */
    var freqRabo=a.tipo==="gato"?2.6:6.5;
    var ampRabo=(a.tipo==="gato"?0.32:0.5)*(vel===0?1.25:0.75)
      *(1-fugindo*0.55)*(1-a.sentaK*0.75);
    a.raboFase=(a.raboFase||0)+dta*freqRabo*(0.7+amp*0.5);
    a.rabo.rotation.y=Math.sin(a.raboFase+a.fase)*ampRabo+a.sentaK*0.85;
    a.rabo.rotation.z=-(a.raboElev||0.5)*(1-a.sentaK*0.75)+fugindo*0.55
      +Math.sin(a.fase)*0.06*amp;
    if(a.raboPonta){
      a.raboPonta.rotation.y=Math.sin(a.raboFase+a.fase-0.85)*ampRabo*0.85;
      a.raboPonta.rotation.z=(a.raboCurl||-0.25)
        +Math.sin(a.fase-0.5)*0.08*amp;
    }
    /* língua ofegante do cão, conforme o esforço */
    if(a.lingua){
      var ofega=clamp(a.velVisual/2.4,0,1)*0.85+paradoK*0.35;
      a.lingua.visible=ofega>0.12;
      var pulso=1+Math.sin(G.tempo*9+a.fase)*0.13*ofega;
      a.lingua.scale.set(pulso*ofega,pulso,pulso);
    }
    /* piscar */
    a.piscaT=(a.piscaT===undefined?rand(1,4):a.piscaT)-dta;
    if(a.piscaT<-0.14)a.piscaT=rand(1.6,4.6);
    var olhoK=a.piscaT<0
      ?1-(1-Math.abs(a.piscaT+0.07)/0.07)*0.92:1;
    if(a.olhos)a.olhos.forEach(function(olho){olho.scale.y=olhoK;});
  });
}

function atualizarJogador(dt){
  var f=frenteJogador(), r=new THREE.Vector3(Math.cos(P.yaw),0,-Math.sin(P.yaw));
  var ix=0,iz=0;
  if(TECLAS["KeyW"]||TECLAS["ArrowUp"])iz+=1;
  if(TECLAS["KeyS"]||TECLAS["ArrowDown"])iz-=1;
  if(TECLAS["KeyD"]||TECLAS["ArrowRight"])ix+=1;
  if(TECLAS["KeyA"]||TECLAS["ArrowLeft"])ix-=1;
  ix+=joyVec.x; iz+=-joyVec.y;
  var mag=Math.sqrt(ix*ix+iz*iz); if(mag>1){ix/=mag;iz/=mag;mag=1;}
  if(isTouch)mirando=mirandoTouch;
  var velHorizAntes=Math.sqrt(P.vel.x*P.vel.x+P.vel.z*P.vel.z);
  var voando=VOO.desbloqueado&&P.voando;
  var querAgachar=!voando&&!!(TECLAS["ControlLeft"]||TECLAS["ControlRight"]||agacharTouch);
  P.deslizeCd=Math.max(0,P.deslizeCd-dt);
  /* deslize: agachar correndo mantém o embalo */
  if(querAgachar&&!P.agachado&&P.noChao&&velHorizAntes>6.1&&P.deslizeCd<=0&&P.deslizando<=0){
    P.deslizando=0.78;P.deslizeCd=1.15;
    var inv=1/Math.max(0.001,velHorizAntes);
    P.deslizeDirX=P.vel.x*inv;P.deslizeDirZ=P.vel.z*inv;
    AU.ruido(0.42,900,"bandpass",0.2);
    fumaca(P.pos.x,P.pos.y+0.22,P.pos.z,7,0xcbbfa4,1.3,0.8,0.8,0.25);
  }
  P.agachado=querAgachar||P.deslizando>0;
  var querCorrer=(TECLAS["ShiftLeft"]||TECLAS["ShiftRight"]||correrTouch)&&iz>0.1&&!P.agachado&&!mirando;
  if(P.folego<=1)P.exaurido=true;
  if(P.exaurido&&P.folego>26)P.exaurido=false;
  P.correndo=!voando&&querCorrer&&!P.exaurido&&P.folego>1;
  if(P.correndo){P.folego=Math.max(0,P.folego-dt*16);P.semCorrerT=0;}
  else{
    P.semCorrerT+=dt;
    if(P.semCorrerT>0.75)P.folego=Math.min(100,P.folego+dt*(mag>0.1?10.5:17));
  }
  var velMaxAlvo=voando?((TECLAS["ShiftLeft"]||TECLAS["ShiftRight"]||correrTouch)?19:11.5)
    :P.deslizando>0?9.4:P.agachado?2.65:P.correndo?8.7:5.3;
  if(mirando)velMaxAlvo*=0.54;
  if(iz<-0.1)velMaxAlvo*=0.78;                       /* andar para trás é mais lento */
  P.velMaxSuave+=(velMaxAlvo-P.velMaxSuave)*Math.min(1,dt*(P.correndo?2.6:5.2));
  var alvoX,alvoZ,alvoY=0;
  if(voando){
    /* WASD voa na direção da câmera; Espaço sobe, Ctrl desce */
    var frente3={x:-Math.sin(P.yaw)*Math.cos(P.pitch),y:Math.sin(P.pitch),
                 z:-Math.cos(P.yaw)*Math.cos(P.pitch)};
    alvoX=(frente3.x*iz+r.x*ix)*P.velMaxSuave;
    alvoZ=(frente3.z*iz+r.z*ix)*P.velMaxSuave;
    alvoY=frente3.y*iz*P.velMaxSuave;
    if(TECLAS["Space"])alvoY+=8.5;
    if(TECLAS["ControlLeft"]||TECLAS["ControlRight"]||agacharTouch)alvoY-=8.5;
  }else if(P.deslizando>0){
    P.deslizando-=dt;
    var velDeslize=lerp(4.6,9.6,clamp(P.deslizando/0.78,0,1));
    alvoX=P.deslizeDirX*velDeslize+r.x*ix*1.5;
    alvoZ=P.deslizeDirZ*velDeslize+r.z*ix*1.5;
    if(Math.random()<dt*22)
      fumaca(P.pos.x,P.pos.y+0.14,P.pos.z,1,0xcbbfa4,0.7,0.55,0.6,0.18);
  }else{
    alvoX=(f.x*iz+r.x*ix)*P.velMaxSuave;
    alvoZ=(f.z*iz+r.z*ix)*P.velMaxSuave;
  }
  /* peso: acelera progressivo, freia firme, no ar quase não corrige */
  var taxa;
  if(voando)taxa=4.4;
  else if(!P.noChao)taxa=1.55;
  else if(mag>0.08)taxa=P.correndo?4.6:7.2;
  else taxa=9.5;
  var mistura=1-Math.exp(-taxa*dt);
  P.vel.x+=(alvoX-P.vel.x)*mistura;
  P.vel.z+=(alvoZ-P.vel.z)*mistura;
  /* pulo com coyote time, buffer e altura variável (suspenso durante o voo) */
  P.coyote=P.noChao?0.13:Math.max(0,P.coyote-dt);
  var espaco=!!TECLAS["Space"];
  if(!voando&&espaco&&!P.espacoAntes)P.puloBuffer=0.14;
  else P.puloBuffer=Math.max(0,P.puloBuffer-dt);
  P.espacoAntes=espaco;
  if(voando){
    P.vel.y+=(alvoY-P.vel.y)*mistura;
    P.noChao=false;P.deslizando=0;
    if(Math.random()<dt*1.6&&velHorizAntes>7)AU.ruido(0.35,900,"bandpass",0.05);
  }
  else if(P.puloBuffer>0&&P.coyote>0){
    P.vel.y=P.agachado&&P.deslizando<=0?6.4:8.55;
    if(P.deslizando>0){P.vel.x+=P.deslizeDirX*2.4;P.vel.z+=P.deslizeDirZ*2.4;P.deslizando=0;}
    P.noChao=false;P.coyote=0;P.puloBuffer=0;
    AU.pulo();
    fumaca(P.pos.x,P.pos.y+0.1,P.pos.z,3,0xcbbfa4,0.8,0.5,0.55,0.15);
  }
  if(!voando&&!espaco&&P.vel.y>3.4)P.vel.y=3.4;      /* soltar o espaço encurta o pulo */
  if(!voando)P.vel.y-=22.5*dt;
  var velQueda=P.vel.y;
  var yAntes=P.pos.y;
  P.pos.x+=P.vel.x*dt; P.pos.z+=P.vel.z*dt; P.pos.y+=P.vel.y*dt;
  /* pouso vindo de cima: se os pés cruzaram o telhado neste quadro,
     apoia na laje antes da colisão horizontal (senão o resolvedor
     ejetaria o jogador para fora do prédio ao pousar de um pulo) */
  var chaoPre=alturaSolo(P.pos.x,P.pos.z);
  if(P.vel.y<=0&&yAntes>=chaoPre-0.02&&P.pos.y<chaoPre)P.pos.y=chaoPre;
  /* colisão ciente de altura: parede bloqueia abaixo do topo do
     prédio; sobre o telhado, o jogador caminha livre pela laje */
  resolverColisao(P.pos,0.42);
  var chao=alturaSolo(P.pos.x,P.pos.z); /* chão ou telhado sob os pés */
  if(voando){
    if(P.pos.y<chao)P.pos.y=chao;
    if(P.pos.y<=chao+0.02&&P.vel.y<0)P.vel.y=0;
    P.pos.y=Math.min(P.pos.y,150);
    P.noChao=false;
  }else if(P.pos.y<=chao){
    if(!P.noChao){
      var impacto=clamp(-velQueda/11,0,1);
      if(impacto>0.16){
        AU.pouso(impacto);
        P.pousoVel-=impacto*2.6;
        G.shake=Math.min(0.42,G.shake+impacto*0.24);
        fumaca(P.pos.x,chao+0.14,P.pos.z,Math.round(3+impacto*7),0xcbbfa4,1.1,0.7,0.75,0.22);
      }
    }
    P.pos.y=chao; P.vel.y=0; P.noChao=true;
  }else if(P.pos.y>chao+0.02)P.noChao=false;
  /* carros empurram (e machucam se rápido) */
  for(var i=0;i<carros.length;i++){
    var c=carros[i];
    if(c.ativo===false)continue;
    var dx=P.pos.x-c.x,dz=P.pos.z-c.z;
    var meiaLarg=(c.largura||1.85)/2+0.5;
    if(Math.abs(dx)<c.comp/2+0.5&&Math.abs(dz)<meiaLarg&&P.pos.y<1.6){
      P.pos.z=c.z+(dz>=0?meiaLarg:-meiaLarg);
      if(Math.abs(c.vel)>7&&G.tempo-P.ultimoDano>1.2){
        danoJogador(14,c.x,c.z,"carro"); toast("Atropelado! Olha a rua, carioca!");
        P.vel.x+=c.dir*6;P.vel.y=Math.max(P.vel.y,2.6);
      }
    }
  }
  var velHoriz=Math.sqrt(P.vel.x*P.vel.x+P.vel.z*P.vel.z);
  if(P.noChao&&velHoriz>0.55){
    P.bobFase+=dt*velHoriz*1.62;
    P.passoAcc+=velHoriz*dt;
    var comprimentoPasso=P.correndo?3.35:P.agachado?1.85:2.45;
    if(P.passoAcc>comprimentoPasso){
      P.passoAcc=0;
      var sup=P.pos.y>alturaChao(P.pos.x,P.pos.z)+0.6?"pedra":superficieEm(P.pos.x,P.pos.z);
      AU.passo(P.correndo,sup,P.agachado);
      if(sup==="areia"&&velHoriz>4)
        particulas(P.pos.x,P.pos.y+0.1,P.pos.z,5,0xe8d29a,1.15,0.5,5,0.5,0.12);
      if(typeof CLIMA!=="undefined"&&CLIMA.molhado>0.42&&sup!=="areia"&&Math.random()<0.65)
        particulas(P.pos.x,P.pos.y+0.07,P.pos.z,7,0xbfd9e8,1.5,0.42,8,0.75,0.1);
    }
  }
  /* câmera: altura, balanço, inclinação e reação a impacto */
  var olhoAlvo=P.deslizando>0?0.84:P.agachado?1.05:1.62;
  P.alturaOlho+=(olhoAlvo-P.alturaOlho)*Math.min(1,dt*8.5);
  P.pousoVel+=(-P.pousoDip*46-P.pousoVel*8.5)*dt;
  P.pousoDip+=P.pousoVel*dt;
  var ampBob=clamp(velHoriz/8.5,0,1)*(mirando?0.32:1)*(P.agachado?0.55:1);
  var bobY=P.noChao?Math.sin(P.bobFase*2)*0.032*ampBob:0;
  var bobX=P.noChao?Math.cos(P.bobFase)*0.021*ampBob:0;
  var respiroCam=Math.sin(G.tempo*1.65)*0.006*clamp(1-velHoriz/3,0,1);
  var taxaGiro=dt>0?(P.yaw-P.yawAntes)/dt:0;
  P.yawAntes=P.yaw;
  var inclinacaoAlvo=clamp(-ix*0.021,-0.034,0.034)+clamp(taxaGiro*0.011,-0.045,0.045)
    +(P.deslizando>0?0.055:0)+(voando?-ix*0.13:0);
  P.inclinacao+=(inclinacaoAlvo-P.inclinacao)*Math.min(1,dt*6.5);
  P.impactoT=Math.max(0,P.impactoT-dt*3.4);
  G.shake=Math.max(0,G.shake-dt*2.6);
  var shX=(Math.random()-0.5)*G.shake*0.055, shY=(Math.random()-0.5)*G.shake*0.055;
  var direitaCam=new THREE.Vector3(Math.cos(P.yaw),0,-Math.sin(P.yaw));
  armaGrupo.visible=true;
  camera.position.set(
    P.pos.x+direitaCam.x*bobX,
    P.pos.y+P.alturaOlho+bobY+respiroCam+P.pousoDip*0.16,
    P.pos.z+direitaCam.z*bobX);
  camera.rotation.order="YXZ";
  camera.rotation.y=P.yaw+shX;
  camera.rotation.x=P.pitch+shY-P.impactoT*0.035+P.pousoDip*0.045;
  camera.rotation.z=P.inclinacao+(Math.random()-0.5)*G.shake*0.02+P.impactoT*0.028;
  var armaAtualCam=ARMAS[P.arma];
  var fovAlvo=mirando&&armaAtualCam&&armaAtualCam.id==="espingarda"?62
    :mirando?55
    :voando?(velHoriz>14?84:78)
    :P.deslizando>0?84:P.correndo&&velHoriz>6.4?80:74;
  if(Math.abs(camera.fov-fovAlvo)>0.05){
    camera.fov+=(fovAlvo-camera.fov)*Math.min(1,dt*7.5);
    camera.updateProjectionMatrix();
  }
  /* mira abre com movimento e recuo */
  var abertura=1+clamp(velHoriz/8.5,0,1)*0.85+recuo*0.55-(mirando?0.34:0);
  $("mira").style.transform="translate(-50%,-50%) scale("+Math.max(0.62,abertura).toFixed(3)+")";
  /* regeneração lenta fora de combate */
  if(G.tempo-P.ultimoDano>7&&P.hp>0&&P.hp<100)P.hp=Math.min(100,P.hp+dt*3.2);
  P.cooldown=Math.max(0,P.cooldown-dt);
  if(P.recarregando>0){
    P.recarregando-=dt;
    if(P.recarregando<=0){
      var armaRec=ARMAS[P.recarregandoArma>=0?P.recarregandoArma:P.arma];
      if(armaRec&&armaRec.tipo==="tiro"){
        var falta=armaRec.mag-armaRec.noPente, leva=Math.min(falta,armaRec.reserva);
        armaRec.noPente+=leva; armaRec.reserva-=leva;
      }
      P.recarregando=0;P.recarregandoArma=-1;
      atualizarHUDArma();
      talvezRecarregarAutomatico(); /* trocou para uma arma vazia durante a recarga */
    }
  }
  if(G.modo==="jogando"&&(mouseEdge||(mouseDown&&ARMAS[P.arma]&&ARMAS[P.arma].auto)))tentarAtacar();
  mouseEdge=false;
  atualizarViewmodel(dt,velHoriz);
  atualizarProtagonista(dt,velHoriz);
  /* veículos estacionados (cenário): empurram o jogador a pé */
  veiculosEstacionados.forEach(function(v){
    var dx=P.pos.x-v.x,dz=P.pos.z-v.z,d=Math.sqrt(dx*dx+dz*dz);
    var raio=(v.tipo==="moto"?1.05:2.05);
    if(d>0.001&&d<raio&&P.pos.y<1.7){
      P.pos.x=v.x+dx/d*raio;P.pos.z=v.z+dz/d*raio;
    }
  });
}

/* voo desbloqueável: selo de progresso no HUD + alternar com V/botão VOAR */
function jogadorVoando(){return !!(VOO.desbloqueado&&P.voando);}
function atualizarSeloVoo(){
  var selo=$("seloVoo");if(!selo)return;
  selo.classList.remove("voando","liberado");
  if(P.voando){
    selo.textContent="VOANDO E PROTEGIDO · inimigos não acertam nem roubam · V pousa";
    selo.classList.add("voando");
  }else if(VOO.desbloqueado){
    selo.textContent="VOO LIBERADO · V = VOAR";
    selo.classList.add("liberado");
  }else{
    var faltamVoo=VOO.meta-G.abates;
    selo.textContent="VOO: "+Math.min(G.abates,VOO.meta)+"/"+VOO.meta+
      (faltamVoo===1?" · falta 1 inimigo":" · faltam "+faltamVoo+" inimigos");
  }
  var btn=$("btnVoar");
  if(btn){
    btn.classList.toggle("ativo",!!P.voando);
    btn.classList.toggle("bloqueado",!VOO.desbloqueado);
    btn.textContent=VOO.desbloqueado?"VOAR":"VOO "+Math.min(G.abates,VOO.meta)+"/"+VOO.meta;
  }
}
function verificarDesbloqueioVoo(){
  atualizarSeloVoo();
  if(VOO.desbloqueado||G.abates<VOO.meta)return;
  VOO.desbloqueado=true;
  atualizarSeloVoo();
  /* animação de desbloqueio: selo pulsa/brilha e partículas sobem */
  var seloV=$("seloVoo");
  if(seloV){
    seloV.classList.remove("desbloqueio");
    void seloV.offsetWidth; /* reinicia a animação CSS */
    seloV.classList.add("desbloqueio");
    setTimeout(function(){seloV.classList.remove("desbloqueio");},3600);
  }
  particulas(P.pos.x,P.pos.y+1.4,P.pos.z,42,0x2ee66b,4.5,1.1,3.2,0.9,0.2);
  particulas(P.pos.x,P.pos.y+1.1,P.pos.z,26,0xffd23f,3.4,1.3,2.4,0.85,0.18);
  mensagemGrande("VOO LIBERADO!","5 inimigos derrubados (você + BOLSONABO + policiais) · aperte V (ou o botão VOAR) para voar");
  feed("Modo voo desbloqueado!");
  AU.tom(392,392,0.16,"triangle",0.12);
  AU.tom(523,523,0.16,"triangle",0.12,0,AU.agora()+0.16);
  AU.tom(784,1046,0.34,"triangle",0.13,0,AU.agora()+0.32);
  fraseT=Math.min(fraseT,4.5); /* uma frase comemora o desbloqueio */
}
function alternarVoo(){
  if(G.modo!=="jogando")return;
  if(!VOO.desbloqueado){
    var faltam=VOO.meta-G.abates;
    toast("Voo bloqueado: derrube mais "+faltam+(faltam===1?" inimigo":" inimigos")+
      " para liberar (VOO: "+G.abates+"/"+VOO.meta+")");
    AU.clique();atualizarSeloVoo();
    return;
  }
  P.voando=!P.voando;
  if(P.voando){
    P.noChao=false;P.deslizando=0;P.agachado=false;
    if(P.vel.y<2.6)P.vel.y=2.6;
    toast("Você está voando e protegido: inimigos não acertam nem roubam · Espaço sobe · Ctrl desce · V pousa");
    AU.ruido(0.5,1100,"bandpass",0.16);AU.tom(320,640,0.35,"sine",0.07);
  }else{
    var chao=alturaSolo(P.pos.x,P.pos.z);
    if(P.pos.y-chao<2.6)P.vel.y=Math.min(P.vel.y,0); /* pouso suave perto do solo/telhado */
    toast(chao>alturaChao(P.pos.x,P.pos.z)+0.5
      ?"Voo desligado — pousando no telhado":"Voo desligado");
    AU.ruido(0.35,700,"bandpass",0.12);
  }
  atualizarSeloVoo();
}

/* ---------------- COMBATE ---------------- */
var recuo=0, balanco=0, trocaT=0, arremessoT=0;
function trocarArma(i){
  if(i<0||i>=ARMAS.length||i===P.arma||G.modo!=="jogando")return false;
  if(!ITENS_POSSUIDOS[i]){
    toast(i===7?"Item secreto: ainda não encontrado"
      :ARMAS[i].nome+" bloqueado — derrote inimigos para encontrar os itens em ordem");
    AU.clique();
    return false;
  }
  P.arma=i; trocaT=1; /* uma recarga em andamento continua na outra arma */
  viewmodels.forEach(function(v,k){v.visible=k===i;});
  AU.clique(); atualizarHUDArma();
  if(i===7&&!G.avisouCTPS){
    G.avisouCTPS=true;
    toast("CTPS explosiva: lance longe — fora do raio de 7m ela não te afeta");
  }
  talvezRecarregarAutomatico();
  return true;
}
/* recarga automática e rápida ao esvaziar o pente; R só antecipa a manual */
function recarregar(automatica){
  var a=ARMAS[P.arma];
  if(!a)return false;
  if(a.tipo!=="tiro"||a.noPente>=a.mag)return false;
  if(P.recarregando>0){
    if(P.recarregandoArma===P.arma)return false;
    if(!automatica)toast("Terminando a recarga da outra arma…");
    return false;
  }
  if(a.reserva<=0){
    toast(automatica?"Pente vazio e sem munição de reserva — procure caixas MUNIÇÃO"
                    :"Sem munição de reserva — procure caixas MUNIÇÃO");
    AU.clique();return false;
  }
  P.recarregando=a.recarga;P.recarregandoArma=P.arma;
  AU.recarga();atualizarHUDArma();
  return true;
}
function talvezRecarregarAutomatico(){
  var a=ARMAS[P.arma];
  if(!a)return;
  if(G.modo==="jogando"&&a.tipo==="tiro"&&a.noPente<=0&&P.recarregando<=0)
    recarregar(true);
}
function alertarInimigos(raio,origemX,origemZ,tipo){
  var ox=origemX===undefined?P.pos.x:origemX;
  var oz=origemZ===undefined?P.pos.z:origemZ;
  inimigos.forEach(function(e){
    var dE=dist2d(e.pos.x,e.pos.z,P.pos.x,P.pos.z);
    if(!e.morto&&!e.nine&&e.estado==="patrulha"&&dE<raio){
      e.estado="cacar";
      if(!e.gritou){e.gritou=true;gritar(e);}
    }
    if(!e.morto&&dE<32&&e.esquivaCd<=0&&Math.random()<0.34){
      var px=-(P.pos.z-e.pos.z)/(dE||1),pz=(P.pos.x-e.pos.x)/(dE||1);
      var ladoE=Math.random()<0.5?-1:1;
      e.vel.x+=px*ladoE*rand(3.2,5);e.vel.z+=pz*ladoE*rand(3.2,5);
      e.esquivaT=0.38;e.esquivaCd=rand(2.2,4);
    }
  });
  pedestres.forEach(function(p){
    if(p.ativo!==false&&!p.morto&&dist2d(p.pos.x,p.pos.z,ox,oz)<36){
      p.fuga=3.5;p.fugaX=ox;p.fugaZ=oz;p.fugaTipo=tipo||"tiro";
    }
  });
  atravessantes.forEach(function(p){
    if(dist2d(p.pos.x,p.pos.z,ox,oz)<36){
      p.fuga=3.5;p.fugaX=ox;p.fugaZ=oz;p.fugaTipo=tipo||"tiro";
    }
  });
  assustarAnimais(ox,oz,42,2.6);
  assustarNeutros(ox,oz,38,tipo==="explosao"?4.2:3.2);
  policiais.forEach(function(pol){
    if(!pol.morto&&dist2d(pol.pos.x,pol.pos.z,P.pos.x,P.pos.z)<88)
      pol.decisaoT=Math.min(pol.decisaoT,0.05);
  });
}
function gritar(e){
  var d=dist2d(e.pos.x,e.pos.z,P.pos.x,P.pos.z);
  var vol=clamp(1.25-d/52,0.12,1);
  var base=rand(300,520),t=AU.agora();
  AU.tomPos(e.pos.x,e.pos.y+e.altura*0.9,e.pos.z,base,base*rand(1.25,1.6),0.16,"sawtooth",0.11*vol,t);
  AU.tomPos(e.pos.x,e.pos.y+e.altura*0.9,e.pos.z,base*1.5,base*0.9,0.2,"sawtooth",0.09*vol,t+0.15);
}
function tentarAtacar(){
  if(P.cooldown>0||G.modo!=="jogando")return;
  if(P.arma<0||!ITENS_POSSUIDOS[P.arma]){
    P.cooldown=0.4;balanco=1;AU.corte();
    toast("Mãos limpas — pegue a faca brilhando no calçadão");
    return;
  }
  if(P.recarregando>0&&P.recarregandoArma===P.arma)return;
  var a=ARMAS[P.arma];
  if(a.tipo==="livreto"){lancarLivreto();return;}
  P.cooldown=a.cadencia;
  if(a.tipo==="melee"){
    balanco=1; AU.corte();
    var f=frenteJogador(), melhor=null, melhorD=1e9;
    /* só vilões são atingíveis: pedestres e policiais nunca são alvo */
    inimigos.forEach(function(e){
      if(e.morto)return;
      if(Math.abs(e.pos.y-P.pos.y)>2.6)return; /* sem golpe através do telhado */
      var dx=e.pos.x-P.pos.x,dz=e.pos.z-P.pos.z,d=Math.sqrt(dx*dx+dz*dz);
      if(d>a.alcance+0.45)return;
      var dot=(dx*f.x+dz*f.z)/(d||1);
      if(dot<0.35&&d>1.1)return;
      if(d<melhorD){melhorD=d;melhor=e;}
    });
    if(melhor){
      var dir=new THREE.Vector3(melhor.pos.x-P.pos.x,0,melhor.pos.z-P.pos.z).normalize();
      AU.pancada(clamp(dir.x*Math.cos(P.yaw),-1,1)*0.5,0.65);
      danoInimigo(melhor,a.dano,dir.multiplyScalar(a.knock),false,"melee");
      G.shake=Math.min(0.4,G.shake+0.1);
    }
    return;
  }
  /* arma de fogo: reserva finita; pente vazio recarrega sozinho e rápido */
  if(a.noPente<=0){AU.clique();P.cooldown=0.32;recarregar(true);return;}
  a.noPente--;atualizarHUDArma();
  AU.tiro(a.id); recuo=Math.min(1.6,recuo+(a.id==="espingarda"?1.15:a.id==="revolver"?0.8:0.45));
  P.pitch=clamp(P.pitch+(a.id==="espingarda"?0.016:0.007),-1.45,1.45);
  G.shake=Math.min(0.5,G.shake+(a.id==="espingarda"?0.22:0.07));
  alertarInimigos(58,undefined,undefined,"tiro");
  var boca=bocas[P.arma], origemBoca=new THREE.Vector3();
  if(boca)boca.getWorldPosition(origemBoca);
  else origemBoca.copy(camera.position);
  flashSprite.position.copy(origemBoca);
  flashSprite.material.opacity=0.95;
  ejetarCapsula(origemBoca);
  fumaca(origemBoca.x,origemBoca.y,origemBoca.z,a.id==="espingarda"?5:2,0xc8ccd2,0.55,0.85,0.42,0.35);
  flashSprite.scale.setScalar(rand(0.2,0.36)*(a.id==="espingarda"?1.8:1));
  flashLuz.position.copy(origemBoca); flashLuz.intensity=26; flashLuz.color.set(0xffc46b);
  var pellets=a.pellets||1;
  for(var i=0;i<pellets;i++)dispararRaio(a,origemBoca);
  if(a.noPente===0)recarregar(true); /* automática, sem esperar o R */
}
function raioEsfera(origem,dir,centro,raio){
  var ox=centro.x-origem.x,oy=centro.y-origem.y,oz=centro.z-origem.z;
  var t=ox*dir.x+oy*dir.y+oz*dir.z;
  if(t<0)return -1;
  var d2=ox*ox+oy*oy+oz*oz-t*t;
  if(d2>raio*raio)return -1;
  return t-Math.sqrt(raio*raio-d2);
}
function raioCaixa(origem,dir,c,alturaMax){
  var tmin=0,tmax=220;
  var eixos=[["x",c.x0,c.x1],["z",c.z0,c.z1]];
  for(var i=0;i<2;i++){
    var o=origem[eixos[i][0]],d=dir[eixos[i][0]];
    if(Math.abs(d)<1e-6){if(o<eixos[i][1]||o>eixos[i][2])return -1;continue;}
    var t1=(eixos[i][1]-o)/d,t2=(eixos[i][2]-o)/d;
    if(t1>t2){var tmp=t1;t1=t2;t2=tmp;}
    tmin=Math.max(tmin,t1);tmax=Math.min(tmax,t2);
    if(tmin>tmax)return -1;
  }
  var y=origem.y+dir.y*tmin;
  if(y<0||y>alturaMax)return -1;
  return tmin;
}
function dispararRaio(a,origemBoca){
  G.tiros++;
  var dir=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
  var origem=camera.position.clone();
  var spread=a.spread*(mirando?0.35:1)*(P.correndo?1.7:1);
  dir.x+=rand(-spread,spread);dir.y+=rand(-spread,spread);dir.z+=rand(-spread,spread);
  dir.normalize();
  var melhorT=220, alvo=null, crit=false;
  /* só vilões são atingíveis: pedestres e policiais nunca são alvo */
  inimigos.forEach(function(e){
    if(e.morto)return;
    var centro=new THREE.Vector3(e.pos.x,e.pos.y+e.altura*0.55,e.pos.z);
    var t=raioEsfera(origem,dir,centro,0.4+e.altura*0.13);
    var cabeca=new THREE.Vector3(e.pos.x,e.pos.y+e.altura*0.94,e.pos.z);
    var tc=raioEsfera(origem,dir,cabeca,0.26);
    if(tc>0&&tc<melhorT){melhorT=tc;alvo=e;crit=true;}
    else if(t>0&&t<melhorT){melhorT=t;alvo=e;crit=false;}
  });
  var tParede=220;
  for(var i=0;i<COL.length;i++){
    var c=COL[i];
    var pequeno=(c.x1-c.x0)<1.4&&(c.z1-c.z0)<1.4;
    var t=raioCaixa(origem,dir,c,(c.topo!==null&&c.topo!==undefined)?c.topo:(pequeno?3.2:26));
    if(t>0&&t<tParede)tParede=t;
  }
  var tChao=220;
  if(dir.y<-0.001)tChao=-(origem.y-alturaChao(origem.x,origem.z))/dir.y;
  var tFinal=Math.min(melhorT,tParede,tChao,190);
  var impacto=origem.clone().add(dir.clone().multiplyScalar(tFinal));
  tracante(origemBoca,impacto);
  if(alvo&&melhorT<=tParede&&melhorT<=tChao){
    G.acertos++;
    var queda=melhorT>48?clamp(1-(melhorT-48)/90,0.45,1):1;
    var dano=a.dano*queda*(crit?2.1:1);
    var empurrao=dir.clone();empurrao.y=0;empurrao.normalize().multiplyScalar(a.id==="espingarda"?3.4:1.5);
    particulas(impacto.x,impacto.y,impacto.z,crit?16:10,0xd84315,2.6,0.5,6);
    danoInimigo(alvo,dano,empurrao,crit,"tiro");
  }else if(tFinal<190){
    particulas(impacto.x,impacto.y,impacto.z,9,0xd8cfb8,2.1,0.5,6,0.8,0.13);
    particulas(impacto.x,impacto.y,impacto.z,4,0xffc46b,3.2,0.32,7,0.9,0.09);
    fumaca(impacto.x,impacto.y,impacto.z,3,0xb8ac96,0.7,0.9,0.6,0.3);
    lancarDestrocos(impacto.x,impacto.y,impacto.z,3,0x9a8f7a,1.9);
    marcaImpacto(impacto,origem);
  }
}
function danoInimigo(e,dano,empurrao,crit,tipoDano){
  if(e.morto)return;
  /* REGRA DE OURO: BOLSONABO e policia nunca atingem o NINE (os
     seguidores dele, sim, e esses abates contam para o voo) */
  if(e.nine&&(tipoDano==="bolsonaro"||tipoDano==="policia"))return;
  e.ultimoTipoDano=tipoDano; /* atribuição do abate: quem deu o último dano */
  e.mortePorPolicia=tipoDano==="policia";
  e.mortePorBolsonaro=tipoDano==="bolsonaro";
  if(e.mortePorBolsonaro)e.odioBolsonaro=7; /* quem levou tiro dele revida nele */
  if(e.defesaT>0&&!crit){
    var reducao=tipoDano==="melee"?0.35:tipoDano==="explosao"?0.75:0.62;
    dano*=reducao;
    particulas(e.pos.x,e.pos.y+e.altura*0.78,e.pos.z,7,0xffd98a,2.4,0.35,5,0.7,0.11);
    if(Math.random()<0.4)feed("Ele bloqueou o golpe!");
  }
  e.hp-=dano; e.flash=1; e.hitT=1;
  if(empurrao)e.vel.add(e.tipo==="grandao"?
    empurrao.clone().multiplyScalar(0.32):empurrao);
  if(e.estado==="patrulha")e.estado="cacar";
  if(dano>=(e.tipo==="grandao"?58:34))e.atordoado=Math.max(e.atordoado,0.55);
  mostrarHit(crit);
  if(e.hp<=0)matarInimigo(e,crit);
  else{
    var frac=clamp(e.hp/e.hpMax,0,1);
    e.barra.scale.x=0.9*frac;
    e.barra.material.color.set(frac>0.5?0x00e676:frac>0.25?0xffd23f:0xff3b30);
    var limiarFuga=e.tipo==="batedor"||e.tipo==="atirador"?0.38:0.22;
    if(e.tipo!=="grandao"&&frac<limiarFuga&&!e.carregando&&
       Math.random()<0.6)e.estado="fugir";
  }
}
function itensDoLadrao(e){
  if(e.itensRoubados&&e.itensRoubados.length)return e.itensRoubados.slice();
  return e.carregando?[e.carregando]:[];
}
function nomesDosItens(ids){
  return ids.map(function(id){
    var pert=PERT.filter(function(p){return p.id===id;})[0];
    return pert?pert.nome:id.toUpperCase();
  });
}
/* todos os itens roubados por este inimigo caem no chão, no local da queda */
function derrubarItensRoubados(e){
  var ids=itensDoLadrao(e);
  if(!ids.length)return [];
  ids.forEach(function(id,i){
    var pert=PERT.filter(function(p){return p.id===id;})[0];
    var ang=i/Math.max(1,ids.length)*Math.PI*2;
    var raio=ids.length>1?0.85:0;
    spawnPickup("pertence",e.pos.x+Math.cos(ang)*raio,e.pos.z+Math.sin(ang)*raio,
      {pertence:id,rotulo:pert?pert.nome:id.toUpperCase()});
  });
  e.itensRoubados=[];e.carregando=null;
  if(e.icone){e.h.grupo.remove(e.icone);e.icone=null;}
  return nomesDosItens(ids);
}
function atualizarIconeLadrao(e){
  if(e.icone){e.h.grupo.remove(e.icone);e.icone=null;}
  var nomes=nomesDosItens(itensDoLadrao(e));
  if(!nomes.length)return;
  e.icone=spriteTexto(nomes.join(" + "),"#ff3b30");
  e.icone.position.y=e.altura+0.85;
  if(nomes.length>1)e.icone.scale.set(2.1,0.55,1);
  e.h.grupo.add(e.icone);
}
function matarInimigo(e,crit){
  if(e.morto)return; /* um abate nunca conta duas vezes */
  e.morto=true; e.morteT=0; e.hp=0;
  e.barra.visible=false;
  if(e.nine){
    if(e.rotulo)e.rotulo.visible=false;
    if(e.balao){e.balao.visible=false;e.balaoT=0;}
    if(e.avatar)e.avatar.sombra.visible=false;
  }
  var pts;
  if(e.mortePorPolicia){
    G.abates++;G.abatesPolicia++; /* abate da polícia soma para a recompensa */
    pts=50;
    if(VOO.desbloqueado)feed("Polícia neutralizou o "+(e.carregando?"ladrão":"inimigo")+" +"+pts);
    else feed("Abate da polícia contou! VOO: "+Math.min(G.abates,VOO.meta)+"/"+VOO.meta+" +"+pts);
    verificarDesbloqueioVoo();
  }else if(e.mortePorBolsonaro){
    G.abates++;G.abatesBolsonaro++; /* abate dele soma para a recompensa */
    pts=100+(crit?60:0)+(e.somzao?40:0);
    if(VOO.desbloqueado)feed("BOLSONABO derrubou um inimigo +"+pts);
    else feed("Abate do BOLSONABO contou! VOO: "+Math.min(G.abates,VOO.meta)+"/"+VOO.meta+" +"+pts);
    if(G.abates%7===0||G.abatesBolsonaro%3===0)fraseT=Math.min(fraseT,2.5);
    verificarDesbloqueioVoo();
  }else{
    G.abates++; /* abate do jogador soma com os do BOLSONABO e os da polícia */
    pts=100+(crit?60:0)+(e.somzao?40:0)+
      (e.tipo==="grandao"?80:e.tipo==="atirador"?40:e.tipo==="batedor"?30:0);
    var nomeTipo=e.nine?"NINE":e.tipo==="grandao"?"GRANDÃO":
      e.tipo==="atirador"?"ATIRADOR":e.tipo==="batedor"?"BATEDOR":null;
    feed((nomeTipo?nomeTipo+" derrubado! ":"")+(crit?"CRÍTICO! ":"")+"+"+pts+(e.somzao?" · silenciou o SOMZÃO":""));
    if(!VOO.desbloqueado&&G.abates<VOO.meta)
      feed("VOO: "+G.abates+"/"+VOO.meta+" — faltam "+(VOO.meta-G.abates)+(VOO.meta-G.abates===1?" inimigo":" inimigos"));
    if(G.abates%7===0)fraseT=Math.min(fraseT,2.5);
    verificarDesbloqueioVoo();
    /* recompensa especial: só quando o protagonista derruba o NINE
       (tiro, corpo a corpo ou CTPS), uma vez por NINE */
    if(e.nine&&!e.recompensaNine&&
       (e.ultimoTipoDano==="tiro"||e.ultimoTipoDano==="melee"||e.ultimoTipoDano==="explosao")){
      e.recompensaNine=true;
      AU.fanfarraNine();
      mostrarRecompensaNine();
      particulas(e.pos.x,e.pos.y+e.altura*0.9,e.pos.z,46,0xffd23f,4.6,1.2,3.4,0.9,0.2);
      particulas(e.pos.x,e.pos.y+e.altura*0.7,e.pos.z,30,0xce93d8,3.8,1.1,2.6,0.85,0.18);
      feed("NINE derrubado por você!");
    }
  }
  G.pontos+=pts;
  particulas(e.pos.x,e.pos.y+e.altura*0.7,e.pos.z,20,0xffd23f,3,0.7,5);
  var tinhaPertences=itensDoLadrao(e).length>0;
  if(tinhaPertences){
    var nomesCaidos=derrubarItensRoubados(e);
    mensagemGrande(nomesCaidos.join(" + ")+" NO CHÃO!",
      "Passe por cima (ou aperte E) para recuperar — marcado no radar");
    feed("No chão: "+nomesCaidos.join(", "));
  }
  /* progressão: inimigo derrotado por você deixa cair o próximo item
     da sequência (2–7), um de cada vez, marcado no chão e no radar */
  var proxItem=proximoItemPendente();
  if(!e.mortePorPolicia&&!e.mortePorBolsonaro&&ITENS_POSSUIDOS[0]&&
     proxItem>0&&PROG.itemNoChao<0){
    spawnItemNoChao(proxItem,e.pos.x,e.pos.z);
    mensagemGrande("NOVO ITEM NO CHÃO: "+ARMAS[proxItem].nome.toUpperCase(),
      "Passe por cima ou aperte E para pegar");
    feed("Caiu um item: "+ARMAS[proxItem].nome);
  }else if(!tinhaPertences){
    var sorte=Math.random();
    if(sorte<0.3)spawnPickup("dinheiro",e.pos.x,e.pos.z);
    else if(sorte<0.48)spawnPickup("municao",e.pos.x,e.pos.z);
    else if(sorte<0.58&&PROG.ctpsSecreta)spawnPickup("livreto",e.pos.x,e.pos.z);
    else if(sorte<0.66)spawnPickup("vida",e.pos.x,e.pos.z);
  }
  atualizarHUD();
}
/* ----- CTPS explosiva: granada de papelada ----- */
var projeteis=[];
function lancarLivreto(){
  if(G.modo!=="jogando"||P.cooldown>0)return;
  if(!ITENS_POSSUIDOS[7]){
    toast("Item secreto: a CTPS ainda não foi encontrada… olho no DATRETA e no COWTCHE");
    AU.clique();return;
  }
  if(P.livretos<=0){toast("Acabaram as CTPS! Procure as carteiras azuis brilhantes no chão");AU.clique();return;}
  P.livretos--;
  P.cooldown=ARMAS[7].cadencia; arremessoT=1;
  atualizarHUDArma();
  var g=criarModeloCTPS(0.21,0.05,0.3);
  /* direção a partir do jogador (não da câmera, que pode estar em transição) */
  var dir=new THREE.Vector3(
    -Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),
    -Math.cos(P.yaw)*Math.cos(P.pitch));
  var pos=new THREE.Vector3(P.pos.x,P.pos.y+P.alturaOlho-0.12,P.pos.z)
    .add(dir.clone().multiplyScalar(0.55));
  g.position.copy(pos); scene.add(g);
  /* arremesso de granada: arco alto e alcance longo para explodir longe de você */
  var vel=dir.multiplyScalar(22); vel.y+=6;
  vel.x+=P.vel.x*0.55; vel.z+=P.vel.z*0.55;
  projeteis.push({mesh:g,pos:pos,vel:vel,giro:rand(9,14)});
  AU.corte();
}
function explodir(pos){
  var dJog=dist2d(pos.x,pos.z,P.pos.x,P.pos.z);
  var ang=Math.atan2(pos.x-P.pos.x,-(pos.z-P.pos.z))-(-P.yaw);
  AU.explosao(clamp(Math.sin(ang),-1,1)*0.8,clamp(1.25-dJog/46,0.12,1));
  particulas(pos.x,pos.y+0.3,pos.z,52,0x2f6bff,9,0.9,6,0.95,0.24);
  particulas(pos.x,pos.y+0.3,pos.z,38,0xff8f2e,7.4,0.75,4,0.95,0.3);
  particulas(pos.x,pos.y+0.4,pos.z,22,0xffffff,5.4,0.45,2,0.95,0.34);
  particulas(pos.x,pos.y+0.2,pos.z,28,0x9fd4ff,3.4,1.3,-1.2,0.8,0.2);
  bolaFogo(pos.x,pos.y+0.65,pos.z,5.6,0x6fa8ff);
  bolaFogo(pos.x,pos.y+0.45,pos.z,3.8,0xffa63e);
  ondaChoque(pos.x,pos.y+0.25,pos.z,7.4,0x8db4ff);
  fumaca(pos.x,pos.y+0.55,pos.z,17,0x4a5058,2.5,2.3,1.9,1.5);
  fumaca(pos.x,pos.y+0.3,pos.z,11,0x8d99a8,3.6,1.5,1.35,0.8);
  lancarDestrocos(pos.x,pos.y+0.35,pos.z,17,0x3a4a66,6.4);
  lancarPaginas(pos.x,pos.y+0.5,pos.z,15);
  flashLuz.position.copy(pos).y+=1; flashLuz.intensity=60; flashLuz.color.set(0x6fa8ff);
  mancha(pos.x,pos.z,3.1);
  var raio=ARMAS[7].raioExplosao||7;
  /* fora do raio, a CTPS não afeta o jogador: sem dano, sem empurrão, sem tremor */
  if(dJog<raio)
    G.shake=Math.min(0.85,G.shake+0.18+0.55*clamp(1-dJog/raio,0,1));
  alertarInimigos(64,pos.x,pos.z,"explosao");
  var atingidos=0;
  inimigos.forEach(function(e){
    if(e.morto)return;
    var d=dist2d(e.pos.x,e.pos.z,pos.x,pos.z);
    if(d<raio){
      atingidos++;
      var fator=1-d/raio;                       /* queda de dano por distância */
      var dano=14+(ARMAS[7].dano-14)*fator*fator;
      var emp=new THREE.Vector3(e.pos.x-pos.x,0,e.pos.z-pos.z);
      if(emp.lengthSq()<0.01)emp.set(1,0,0);
      emp.normalize().multiplyScalar(2.5+6.5*fator);
      e.atordoado=Math.max(e.atordoado,1.1);
      danoInimigo(e,dano,emp,false,"explosao");
    }
  });
  if(atingidos>=3){G.pontos+=150;feed("EXPLOSÃO DE CTPS x"+atingidos+" +150");}
  if(dJog<raio){
    var fatorJog=1-dJog/raio;
    var danoJog=Math.round(30*Math.pow(fatorJog,1.5));
    if(danoJog>0)danoJogador(danoJog,pos.x,pos.z,"explosao");
  }
}
function atualizarProjeteis(dt){
  for(var i=projeteis.length-1;i>=0;i--){
    var pr=projeteis[i];
    pr.vel.y-=16.5*dt;
    pr.pos.add(pr.vel.clone().multiplyScalar(dt));
    pr.mesh.position.copy(pr.pos);
    pr.mesh.rotation.x+=pr.giro*dt; pr.mesh.rotation.z+=pr.giro*0.6*dt;
    particulas(pr.pos.x,pr.pos.y,pr.pos.z,1,0x5b8cff,0.25,0.32,0,0.2);
    var bateu=pr.pos.y<=alturaChao(pr.pos.x,pr.pos.z)+0.12;
    if(!bateu)for(var j=0;j<inimigos.length;j++){
      var e=inimigos[j];
      if(!e.morto&&dist2d(pr.pos.x,pr.pos.z,e.pos.x,e.pos.z)<0.62&&pr.pos.y<e.pos.y+e.altura+0.2){bateu=true;break;}
    }
    if(!bateu)for(var k=0;k<COL.length;k++){
      var c=COL[k];
      /* objetos pequenos (poste, quiosque) só param a CTPS se ela estiver baixa;
         voando por cima, ela segue até explodir longe do jogador */
      var pequeno=(c.x1-c.x0)<1.6&&(c.z1-c.z0)<1.6;
      var alturaCol=(c.topo!==null&&c.topo!==undefined)?c.topo:(pequeno?3.2:24);
      if(pr.pos.x>c.x0&&pr.pos.x<c.x1&&pr.pos.z>c.z0&&pr.pos.z<c.z1&&
         pr.pos.y<alturaCol&&pr.pos.y>alturaChao(pr.pos.x,pr.pos.z)-0.5){bateu=true;break;}
    }
    if(bateu){
      explodir(pr.pos.clone());
      scene.remove(pr.mesh);
      projeteis.splice(i,1);
    }
  }
}
/* ----- dano e roubo ----- */
function mostrarIndicadorDirecional(origemX,origemZ,tipo){
  if(origemX===undefined)return;
  var ang=Math.atan2(origemX-P.pos.x,-(origemZ-P.pos.z))-(-P.yaw);
  var ind=$("danoDir");
  var meiaL=Math.max(60,window.innerWidth/2-38);
  var meiaA=Math.max(60,window.innerHeight/2-38);
  ind.style.left=(window.innerWidth/2+Math.sin(ang)*meiaL)+"px";
  ind.style.top=(window.innerHeight/2-Math.cos(ang)*meiaA)+"px";
  ind.style.transform="translate(-50%,-50%) rotate("+ang+"rad)";
  ind.classList.toggle("roubo",tipo==="roubo");
  ind.setAttribute("data-rotulo",tipo==="roubo"?"ROUBO":"");
  ind.style.opacity=1;
  clearTimeout(G.danoDirTimer);
  G.danoDirTimer=setTimeout(function(){ind.style.opacity=0;},750);
}
function danoJogador(n,origemX,origemZ,fonte){
  if(G.modo!=="jogando"||P.hp<=0)return;
  /* voando, inimigo nenhum acerta o jogador (carro e a própria CTPS, sim) */
  if(jogadorVoando()&&fonte!=="carro"&&fonte!=="explosao")return;
  P.hp-=n; P.ultimoDano=G.tempo; P.impactoT=1;
  mostrarIndicadorDirecional(origemX,origemZ,"dano");
  $("dano").style.opacity=clamp(0.35+n/40,0,1);
  setTimeout(function(){$("dano").style.opacity=P.hp<32?0.4:0;},150);
  AU.dano(); G.shake=Math.min(0.6,G.shake+0.18);
  atualizarHUD();
  if(P.hp<=0){P.hp=0;fimDeJogo(false,"Você caiu no calçadão","A cidade venceu dessa vez. Seus pertences ficaram pelo caminho…");}
}
function tentarRoubar(e,forca){
  if(e.nine)return; /* REGRA DE OURO: o NINE nao rouba o protagonista */
  if(Math.abs(P.pos.y-e.pos.y)>2.3)return; /* no telhado, ninguém alcança seus pertences */
  if(jogadorVoando())return; /* voando, ninguém retira seus pertences */
  mostrarIndicadorDirecional(e.pos.x,e.pos.z,"roubo");
  var disponiveis=PERT.filter(function(p){return !p.roubado;});
  if(!disponiveis.length)return;
  var pert=pick(disponiveis);
  pert.integ-=rand(24,40)*DIFIC[G.dif].roubo*(forca||1);
  AU.roubo();
  if(pert.integ>0){
    toast("Estão puxando seu "+pert.nome+"! ("+Math.ceil(pert.integ)+"%)");
    particulas(P.pos.x,P.pos.y+1.2,P.pos.z,8,0xffd23f,1.8,0.4,3);
  }else{
    pert.integ=0; pert.roubado=true; G.roubos++;
    if(!e.itensRoubados)e.itensRoubados=[];
    if(e.itensRoubados.indexOf(pert.id)<0)e.itensRoubados.push(pert.id);
    e.carregando=e.itensRoubados[0]; e.estado="fugirItem"; e.fugaT=30;
    atualizarIconeLadrao(e);
    mensagemGrande("LEVARÃO SEU "+pert.nome+"!","Derrube o ladrão e pegue de volta");
    feed("Roubaram: "+pert.nome);
    var policiaPerto=false;
    policiais.forEach(function(pol){
      if(dist2d(pol.pos.x,pol.pos.z,P.pos.x,P.pos.z)<100){
        pol.decisaoT=0;policiaPerto=true;
      }
    });
    if(policiaPerto)feed("A polícia viu o roubo e vem atrás do ladrão!");
    if(PERT.every(function(p){return p.roubado;})){
      fimDeJogo(false,"Levaram tudo","Celular, carteira, mochila e dinheiro. Sem pertences, sem Hell de Janeiro.");
    }
  }
  atualizarPertences();
}

var swayX=0,swayY=0;
function atualizarViewmodel(dt,velHoriz){
  recuo=Math.max(0,recuo-dt*6.2);
  balanco=Math.max(0,balanco-dt*3.1);
  trocaT=Math.max(0,trocaT-dt*4.2);
  arremessoT=Math.max(0,arremessoT-dt*3.1);
  var a=ARMAS[P.arma];
  if(typeof maoVazia!=="undefined")maoVazia.visible=!a;
  /* atraso da arma ao girar a câmera */
  OLHAR.x=clamp(OLHAR.x,-0.09,0.09);OLHAR.y=clamp(OLHAR.y,-0.07,0.07);
  swayX+=(OLHAR.x-swayX)*Math.min(1,dt*8.5);
  swayY+=(OLHAR.y-swayY)*Math.min(1,dt*8.5);
  OLHAR.x*=Math.max(0,1-dt*7);OLHAR.y*=Math.max(0,1-dt*7);
  var ampBob=clamp(velHoriz/8.5,0,1)*(mirando?0.24:1);
  var bobX=Math.cos(P.bobFase)*0.013*ampBob;
  var bobY=Math.abs(Math.sin(P.bobFase))*0.015*ampBob;
  var respiroVM=Math.sin(G.tempo*1.65)*0.0035*clamp(1-velHoriz/3,0,1);
  var aspecto=camera.aspect;
  var mirandoArma=mirando&&!!a&&a.tipo==="tiro";
  /* sprite ilustrada: posição-base por arma (empunhadura embaixo, à direita,
     ponta/cano apontando para a mira); em tela estreita encolhe e aproxima
     do centro para não cobrir radar/HUD nem os botões de toque */
  var vmAtual=viewmodels[P.arma], vmDados=vmAtual?vmAtual.userData:{};
  var fatorTela=clamp(aspecto/1.25,0.5,1);
  var escalaAlvo=fatorTela*(mirandoArma?0.52:1);
  P.vmEscala=(P.vmEscala===undefined?escalaAlvo:P.vmEscala)
    +(escalaAlvo-(P.vmEscala===undefined?escalaAlvo:P.vmEscala))*Math.min(1,dt*10);
  armaGrupo.scale.setScalar(P.vmEscala);
  var baseX,baseY;
  if(mirandoArma&&vmDados.boca){ /* mira: boca do cano alinhada ao centro */
    baseX=-vmDados.boca.x*escalaAlvo;
    baseY=-0.01-vmDados.boca.y*escalaAlvo; /* boca no centro da mira */
  }else{
    baseX=(vmDados.baseX!==undefined?vmDados.baseX:0.19)*fatorTela;
    baseY=vmDados.baseY!==undefined?vmDados.baseY:-0.32;
    /* tela estreita encolhe a sprite: sobe a empunhadura para a ponta
       continuar logo abaixo da mira (sem flutuar no meio da tela) */
    if(vmDados.boca)baseY+=(1-fatorTela)*(vmDados.boca.y-0.09);
  }
  if(!a){ /* mão vazia ilustrada: pulso embaixo à direita, antebraço
             saindo da tela (a pose de duas mãos fica centrada) */
    var md=(typeof maoVazia!=="undefined"&&maoVazia.userData)||{};
    baseX=(md.baseX!==undefined?md.baseX:0.34)*fatorTela;
    baseY=md.baseY!==undefined?md.baseY:-0.40;
  }
  var correndoPose=P.correndo&&velHoriz>6.2&&!mirando&&recuo<0.25&&P.cooldown<=0.05?1:0;
  P.poseCorrida=(P.poseCorrida||0)+(correndoPose-(P.poseCorrida||0))*Math.min(1,dt*6);
  var pose=P.poseCorrida;
  var progressoRecarga=0;
  if(P.recarregando>0&&P.recarregandoArma===P.arma&&a&&a.recarga)
    progressoRecarga=1-clamp(P.recarregando/a.recarga,0,1);
  var curvaRecarga=Math.sin(progressoRecarga*Math.PI);
  var alvoX=baseX+bobX-swayX*(mirandoArma?0.25:1)-pose*0.055;
  var alvoY=baseY-bobY+respiroVM-trocaT*0.17-curvaRecarga*0.075-pose*0.045
    +recuo*0.025+Math.sin(arremessoT*Math.PI)*0.105+P.pousoDip*0.05-(P.agachado?0.018:0);
  armaGrupo.position.x+=(alvoX-armaGrupo.position.x)*Math.min(1,dt*13);
  armaGrupo.position.y+=(alvoY-armaGrupo.position.y)*Math.min(1,dt*13);
  armaGrupo.position.z=-0.52+recuo*0.06-Math.sin(arremessoT*Math.PI)*0.17+(mirandoArma?0.045:0);
  armaGrupo.rotation.x=recuo*0.16+curvaRecarga*0.62+trocaT*0.55
    -Math.sin(arremessoT*Math.PI)*0.78+swayY*1.5+pose*0.24;
  armaGrupo.rotation.y=swayX*1.9+pose*0.52+curvaRecarga*0.38;
  armaGrupo.rotation.z=swayX*0.85+pose*0.3-curvaRecarga*0.34+recuo*0.06;
  if(a&&a.tipo==="melee"&&balanco>0){
    var s=Math.sin((1-balanco)*Math.PI);
    if(a.id==="faca"){           /* corte diagonal rápido */
      armaGrupo.rotation.z=-s*1.7;
      armaGrupo.rotation.x-=s*0.42;
      armaGrupo.position.x-=s*0.17;
      armaGrupo.position.y+=s*0.05;
    }else if(a.id==="bastao"){   /* pancada horizontal */
      armaGrupo.rotation.y-=s*0.45;
      armaGrupo.rotation.z=-s*1.15;
      armaGrupo.position.x-=s*0.2;
    }else{                       /* taco: arco por cima */
      armaGrupo.rotation.x-=s*0.9;
      armaGrupo.rotation.z=-s*1.1;
      armaGrupo.position.y+=Math.sin((1-balanco)*Math.PI*0.5)*0.06-s*0.05;
      armaGrupo.position.x-=s*0.13;
    }
    armaGrupo.position.z-=s*0.09;
  }
  flashSprite.material.opacity=Math.max(0,flashSprite.material.opacity-dt*16);
  flashLuz.intensity=Math.max(0,flashLuz.intensity-dt*280);
}

/* ---------------- IA DOS INIMIGOS ---------------- */
function atualizarInimigos(dt){
  var portadores=[];
  for(var i=inimigos.length-1;i>=0;i--){
    var e=inimigos[i], h=e.h;
    var dxP=P.pos.x-e.pos.x, dzP=P.pos.z-e.pos.z;
    var distP=Math.sqrt(dxP*dxP+dzP*dzP);
    /* alvo pode ser o BOLSONABO se ele atirou neste inimigo (revide) */
    var aliadoVivo=typeof bolsonaro!=="undefined"&&bolsonaro&&!bolsonaro.morto;
    var dxB=aliadoVivo?bolsonaro.pos.x-e.pos.x:0, dzB=aliadoVivo?bolsonaro.pos.z-e.pos.z:0;
    var distB=aliadoVivo?Math.sqrt(dxB*dxB+dzB*dzB):1e9;
    /* REGRA DE OURO: o NINE nao mira no protagonista nem no BOLSONABO */
    if(e.nine)e.odioBolsonaro=0;
    var alvoBolsonaro=!e.nine&&aliadoVivo&&(e.odioBolsonaro||0)>0&&
      (jogadorVoando()||distB<distP+10);
    var dxAlvo=alvoBolsonaro?dxB:dxP, dzAlvo=alvoBolsonaro?dzB:dzP;
    var distAlvo=alvoBolsonaro?distB:distP;
    /* throttling: inimigo longe (>110 m) atualiza 1 a cada 3
       quadros com dt acumulado; perto/combatendo, tempo real */
    e.acumDt=(e.acumDt||0)+dt;
    if(!e.morto&&distP>110&&distB>110&&(G.quadroN+i)%3!==0)continue;
    var dte=e.acumDt;e.acumDt=0;
    if(e.morto){
      e.morteT+=dte;
      var quedaK=Math.min(1,e.morteT*2.15);
      var quedaEase=1-Math.pow(1-quedaK,3);
      h.grupo.rotation.x=-Math.PI/2*quedaEase+Math.sin(Math.min(1,e.morteT*3.2)*Math.PI)*0.045;
      h.grupo.position.y=e.pos.y+Math.sin(Math.min(1,e.morteT*2.6)*Math.PI)*0.16;
      if(e.avatar)e.avatar.sombra.visible=false;
      poseMorte(h,e.morteT);
      if(!e.poeiraMorte&&e.morteT>0.42){
        e.poeiraMorte=true;
        fumaca(e.pos.x,e.pos.y+0.24,e.pos.z,7,0xb8ac96,1.15,1.05,0.95,0.32);
        AU.pancada(clamp((e.pos.x-P.pos.x)/24,-1,1),clamp(0.5-distP/90,0.08,0.5));
      }
      if(e.morteT>6.5){
        h.grupo.position.y-=dte*0.5;
        if(e.morteT>8){scene.remove(h.grupo);inimigos.splice(i,1);}
      }
      continue;
    }
    if(e.somzao)portadores.push({x:e.pos.x,z:e.pos.z,d:distP});
    e.ataqueCd-=dte;
    e.odioBolsonaro=Math.max(0,(e.odioBolsonaro||0)-dte);
    e.hitT=Math.max(0,(e.hitT||0)-dte*3.1);
    e.defesaT=Math.max(0,(e.defesaT||0)-dte);
    e.defesaCd-=dte;e.esquivaCd-=dte;
    e.esquivaT=Math.max(0,(e.esquivaT||0)-dte);
    e.agarrandoT=Math.max(0,(e.agarrandoT||0)-dte*2.1);
    e.flash=Math.max(0,e.flash-dte*6);
    var barraVisivel=distP<58&&(e.hp<e.hpMax||distP<30);
    e.barra.visible=barraVisivel;
    if(e.barraBg)e.barraBg.visible=barraVisivel;
    if(h.torso.material.emissive)h.torso.material.emissive.setRGB(e.flash*0.75,e.flash*0.08,e.flash*0.05);
    var moverX=0,moverZ=0,velocidade=0,olharPara=null;
    if(e.atordoado>0){
      e.atordoado-=dte;
      h.grupo.rotation.z=Math.sin(G.tempo*9+e.fase)*0.085;
    }else{
      h.grupo.rotation.z=0;
      if(e.estado==="patrulha"){
        var dxA=e.patrulhaAlvo.x-e.pos.x,dzA=e.patrulhaAlvo.z-e.pos.z;
        var dA=Math.sqrt(dxA*dxA+dzA*dzA);
        if(dA<2){
          e.espera-=dte;
          if(e.espera<=0){
            e.espera=rand(1,4);
            e.patrulhaAlvo.set(clamp(e.pos.x+rand(-42,42),-525,525),0,clamp(e.pos.z+rand(-30,30),-200,138));
          }
        }else{moverX=dxA/dA;moverZ=dzA/dA;velocidade=1.45;}
        var alcanceVisao=e.tipo==="batedor"?26+e.agressividade*7:
          e.tipo==="atirador"?34:17+e.agressividade*7;
        if(!e.nine&&G.modo==="jogando"&&distP<alcanceVisao){ /* voando: perseguem por baixo, sem acertar */
          e.estado="cacar";
          if(!e.gritou){e.gritou=true;gritar(e);toast("Um grupo reparou em você!");}
        }else if(!e.nine&&G.modo==="jogando"&&aliadoVivo&&distB<13){
          e.estado="cacar";e.odioBolsonaro=Math.max(e.odioBolsonaro||0,5);
          if(!e.gritou){e.gritou=true;gritar(e);}
        }
      }
      else if(e.estado==="cacar"&&e.nine){
        /* NINE lidera de longe: acompanha o grupo a ~8,5 m do protagonista,
           recua se voce ou o BOLSONABO chegam perto, e nunca ataca/rouba */
        var angNine=G.tempo*0.16+(e.grupo%2?0:Math.PI);
        var txL=P.pos.x+Math.cos(angNine)*8.5,tzL=P.pos.z+Math.sin(angNine)*8.5;
        if(aliadoVivo&&dist2d(txL,tzL,bolsonaro.pos.x,bolsonaro.pos.z)<7.5){
          txL=e.pos.x+(e.pos.x-bolsonaro.pos.x);
          tzL=e.pos.z+(e.pos.z-bolsonaro.pos.z);
        }
        var dxL=txL-e.pos.x,dzL=tzL-e.pos.z,dL=Math.sqrt(dxL*dxL+dzL*dzL);
        if(distP<6.2){moverX=-dxP/(distP||1);moverZ=-dzP/(distP||1);velocidade=3.4;}
        else if(aliadoVivo&&distB<6.2){moverX=-dxB/(distB||1);moverZ=-dzB/(distB||1);velocidade=3.4;}
        else if(dL>0.5){moverX=dxL/dL;moverZ=dzL/dL;velocidade=e.velocidade*(distP>26?1.22:1);}
        olharPara=Math.atan2(dxP,dzP);
        e.atacando=false;
        if(distP>110)e.estado="patrulha";
      }
      else if(e.estado==="cacar"&&e.tipo==="batedor"){
        /* BATEDOR: nao briga — arranca em zigue-zague ate voce, arranca
           um pertence e foge; sem pertence disponivel, desiste e foge */
        olharPara=Math.atan2(dxP,dzP);
        e.atacando=false;
        var temPertence=PERT.some(function(pp){return !pp.roubado;});
        if(!temPertence||jogadorVoando()){e.estado="fugir";}
        else if(distP<1.65&&Math.abs(P.pos.y-e.pos.y)<2.3){
          velocidade=0;
          if(e.ataqueCd<=0&&G.modo==="jogando"){
            e.ataqueCd=0.75;e.agarrandoT=1;
            tentarRoubar(e,3.4); /* puxada forte: leva em 1-2 arranques */
          }
        }else{
          var zig=Math.sin(G.tempo*3.4+e.fase*2.1)*0.38;
          var bx=dxP/(distP||1),bz=dzP/(distP||1);
          moverX=bx-bz*zig;moverZ=bz+bx*zig;
          var bm=Math.sqrt(moverX*moverX+moverZ*moverZ)||1;
          moverX/=bm;moverZ/=bm;
          velocidade=e.velocidade*(distP>26?1.12:1);
        }
        if(distP>110)e.estado="patrulha";
      }
      else if(e.estado==="cacar"&&e.tipo==="atirador"){
        /* ATIRADOR: mantem 13-19 m do alvo, recua se voce cola, atira
           de longe com cadencia e precisao moderadas; encurralado, o
           golpe dele e fraco (danoBase baixo) */
        var alvoPosA=alvoBolsonaro?bolsonaro.pos:P.pos;
        olharPara=Math.atan2(dxAlvo,dzAlvo);
        var ux=dxAlvo/(distAlvo||1),uz=dzAlvo/(distAlvo||1);
        if(distAlvo<11){moverX=-ux;moverZ=-uz;velocidade=3.9;}
        else if(distAlvo>20){moverX=ux;moverZ=uz;velocidade=e.velocidade;}
        else{
          var ladoA=e.slot%2?1:-1;
          moverX=-uz*ladoA;moverZ=ux*ladoA;velocidade=1.15;
        }
        e.tiroCd=(e.tiroCd||1)-dte;
        if(G.modo==="jogando"&&e.tiroCd<=0&&distAlvo>=7&&distAlvo<=31&&
           (alvoBolsonaro||!jogadorVoando())){
          var origemTiro=new THREE.Vector3(e.pos.x,
            e.pos.y+e.altura*0.72,e.pos.z);
          var destinoOlho=new THREE.Vector3(alvoPosA.x,
            alvoPosA.y+(alvoBolsonaro?bolsonaro.altura*0.58:P.alturaOlho),
            alvoPosA.z);
          if(linhaLivreBolsonaro(origemTiro,destinoOlho)){
            e.tiroCd=rand(1.7,2.5)/e.agressividade;
            var acertouTiro=Math.random()<
              clamp(0.55-distAlvo*0.008,0.26,0.48);
            var destinoTiro=destinoOlho.clone();
            if(!acertouTiro){
              destinoTiro.x+=rand(-1.3,1.3);
              destinoTiro.y+=rand(-0.4,0.55);
              destinoTiro.z+=rand(-1.3,1.3);
            }
            tracante(origemTiro,destinoTiro);
            fumaca(origemTiro.x,origemTiro.y,origemTiro.z,2,0xc8ccd2,
              0.5,0.8,0.38,0.3);
            AU.ruidoPos(e.pos.x,e.pos.y+1.4,e.pos.z,0.13,1750,"lowpass",0.55);
            AU.tomPos(e.pos.x,e.pos.y+1.4,e.pos.z,150,48,0.11,"square",0.34);
            assustarNeutros(e.pos.x,e.pos.z,26,2.2);
            if(acertouTiro){
              if(alvoBolsonaro)
                danoBolsonaro(Math.round(rand(8,13)),e.pos.x,e.pos.z);
              else
                danoJogador(Math.round(rand(7,12)*DIFIC[G.dif].dano),
                  e.pos.x,e.pos.z,"inimigo");
            }else{
              particulas(destinoTiro.x,destinoTiro.y,destinoTiro.z,5,
                0xd8cfb8,1.7,0.45,6,0.8,0.12);
            }
          }else e.tiroCd=0.45; /* sem linha de tiro: reposiciona */
        }
        if(!e.nine&&distAlvo<1.95&&e.ataqueCd<=0&&!e.atacando&&
           G.modo==="jogando"&&(alvoBolsonaro||(!jogadorVoando()&&Math.abs(P.pos.y-e.pos.y)<2.3))){
          e.atacando=true;e.ataqueProg=0;e.golpeAplicado=false;
          e.ataqueCd=rand(1.2,1.8);
        }
        if(distAlvo>95)e.estado="patrulha";
      }
      else if(e.estado==="cacar"){
        /* cerco: cada um ocupa um ângulo ao redor do alvo (jogador ou BOLSONABO) */
        var alvoPos=alvoBolsonaro?bolsonaro.pos:P.pos;
        var angSlot=e.slot*2.399+G.tempo*0.22*(e.grupo%2?1:-1);
        var raioAlvo=e.agressividade<0.78&&Math.sin(G.tempo*0.7+e.slot*2)>0?4.4:1.55;
        var tx=alvoPos.x+Math.cos(angSlot)*raioAlvo, tz=alvoPos.z+Math.sin(angSlot)*raioAlvo;
        var dxT=tx-e.pos.x,dzT=tz-e.pos.z,dT=Math.sqrt(dxT*dxT+dzT*dzT);
        if(dT>0.35){moverX=dxT/dT;moverZ=dzT/dT;velocidade=e.velocidade*(distAlvo>26?1.22:1);}
        if(e.lider&&!e.lider.morto&&distAlvo>10){
          /* seguindo o NINE: nao passa na frente do lider a caminho do alvo */
          var distLider=dist2d(e.lider.pos.x,e.lider.pos.z,alvoPos.x,alvoPos.z);
          if(distAlvo<distLider-0.5)velocidade*=0.55;
        }
        olharPara=Math.atan2(dxAlvo,dzAlvo);
        /* defesa: levanta a guarda quando o jogador mira de perto */
        if(e.tipo!=="grandao"&&!alvoBolsonaro&&e.defesaCd<=0&&distP>2.1&&distP<8.5&&(mirando||mouseDown)&&Math.random()<dte*1.5){
          e.defesaT=rand(0.75,1.45);e.defesaCd=rand(2.4,4.4);
          velocidade*=0.34;
        }
        if(e.defesaT>0)velocidade*=0.4;
        /* voando, o cerco espera por baixo: nenhum golpe é iniciado */
        if(!e.nine&&distAlvo<(e.tipo==="grandao"?2.35:1.95)&&e.ataqueCd<=0&&!e.atacando&&G.modo==="jogando"&&
           (alvoBolsonaro||(!jogadorVoando()&&Math.abs(P.pos.y-e.pos.y)<2.3))){
          e.atacando=true;e.ataqueProg=0;e.golpeAplicado=false;
          e.ataqueCd=rand(1.05,1.65)/e.agressividade;
          if(Math.random()<0.4)gritar(e);
        }
        if(distAlvo>95)e.estado="patrulha";
      }
      else if(e.estado==="fugir"||e.estado==="fugirItem"){
        var fugaX=-dxP/(distP||1),fugaZ=-dzP/(distP||1);
        /* foge em direção à rua transversal mais próxima (viela de escape) */
        var ruaX=Math.round((e.pos.x+495)/66)*66-495;
        fugaX+=clamp(ruaX-e.pos.x,-1,1)*0.35;
        if(e.tipo==="batedor"){
          var zigF=Math.sin(G.tempo*4.1+e.fase*2.7)*0.55;
          var fx0=fugaX,fz0=fugaZ;
          fugaX=fx0-fz0*zigF;fugaZ=fz0+fx0*zigF;
        }
        var fm=Math.sqrt(fugaX*fugaX+fugaZ*fugaZ);
        moverX=fugaX/fm;moverZ=fugaZ/fm;
        velocidade=e.tipo==="batedor"?(e.estado==="fugirItem"?6.15:6.3):
          e.estado==="fugirItem"?4.55:5.1;
        if(e.estado==="fugirItem"){
          e.fugaT-=dte;
          if(e.fugaT<=0&&itensDoLadrao(e).length){
            var nomesLargados=derrubarItensRoubados(e);
            toast("O ladrão cansou e largou: "+nomesLargados.join(", ")+"!");
            e.estado="fugir";
          }
        }
        if(distP>70&&e.estado==="fugir")e.estado="patrulha";
      }
    }
    if(e.nine)e.atacando=false; /* trava dura da regra de ouro */
    if(e.atacando){
      e.ataqueProg+=dte/0.54;
      if(!e.golpeAplicado&&e.ataqueProg>=0.55){
        e.golpeAplicado=true;
        if(G.modo==="jogando"&&alvoBolsonaro&&distB<2.45){
          danoBolsonaro(Math.round(e.danoBase*rand(0.85,1.3)),e.pos.x,e.pos.z);
          AU.pancada(clamp((e.pos.x-P.pos.x)/18,-1,1),0.5);
        }else if(G.modo==="jogando"&&!jogadorVoando()&&distP<2.45&&Math.abs(P.pos.y-e.pos.y)<2.3){
          danoJogador(Math.round(e.danoBase*DIFIC[G.dif].dano*rand(0.8,1.25)),e.pos.x,e.pos.z,"inimigo");
          AU.pancada(clamp((e.pos.x-P.pos.x)/18,-1,1),0.55);
          if(e.tipo==="grandao"){
            var empG=Math.sqrt(dxP*dxP+dzP*dzP)||1;
            P.vel.x+=dxP/empG*5.2;P.vel.z+=dzP/empG*5.2;
            G.shake=Math.min(0.7,G.shake+0.22);
          }
          if(Math.random()<(e.tipo==="grandao"?0.8:0.58)){e.agarrandoT=1;tentarRoubar(e);}
          else toast(pick(["Empurrão! Segura seus pertences!","Ele tentou arrancar sua mochila!","Cuidado com o bolso!"]));
          if(aliadoVivo&&distB<2.2)
            danoBolsonaro(Math.round(e.danoBase*0.6),e.pos.x,e.pos.z);
        }
      }
      if(e.ataqueProg>=1){e.atacando=false;e.ataqueProg=0;}
    }
    /* separação entre inimigos */
    for(var j=0;j<inimigos.length;j++){
      var o=inimigos[j];
      if(o===e||o.morto)continue;
      var sx=e.pos.x-o.pos.x,sz=e.pos.z-o.pos.z,sd=sx*sx+sz*sz;
      if(sd<0.72&&sd>0.0001){
        var sdd=Math.sqrt(sd);
        e.pos.x+=sx/sdd*(0.85-sdd)*dte*3.2;
        e.pos.z+=sz/sdd*(0.85-sdd)*dte*3.2;
      }
    }
    e.vel.multiplyScalar(Math.max(0,1-dte*5.5));
    e.pos.x+=(moverX*velocidade+e.vel.x)*dte;
    e.pos.z+=(moverZ*velocidade+e.vel.z)*dte;
    resolverColisao(e.pos,0.42);
    e.pos.y=alturaChao(e.pos.x,e.pos.z);
    var velReal=Math.sqrt(Math.pow(moverX*velocidade+e.vel.x,2)+Math.pow(moverZ*velocidade+e.vel.z,2));
    if(velReal>0.25){
      var cicloPassada=e.altura*(0.86+velReal*0.27);
      e.fase+=dte*velReal*Math.PI*2/cicloPassada;
      var alvoYaw=olharPara!==null&&distAlvo<7?olharPara:Math.atan2(moverX+e.vel.x*0.2,moverZ+e.vel.z*0.2);
      e.yaw=angLerp(e.yaw,alvoYaw,Math.min(1,dte*(e.atacando?11:7.5)));
    }else if(olharPara!==null)e.yaw=angLerp(e.yaw,olharPara,Math.min(1,dte*8));
    h.grupo.position.copy(e.pos);
    h.grupo.rotation.y=e.yaw;
    var olharLado=0;
    if(e.estado==="fugir"||e.estado==="fugirItem")
      olharLado=Math.sin(G.tempo*1.35+e.fase*0.4)>0.55?0.85:0;   /* olha para trás */
    if(distP<118||G.quadroN%2===0)animarAndar(h,e.fase,clamp(velReal/4.5,0,1.3),{
      ataque:e.atacando?e.ataqueProg:0,
      defesa:e.defesaT>0,
      impacto:e.hitT*0.85,
      agarrando:e.agarrandoT,
      agachado:e.esquivaT>0||e.atordoado>0,
      olharLado:olharLado
    });
    if(e.atacando){
      var avanco=Math.sin(Math.min(1,e.ataqueProg)*Math.PI)*0.36;
      h.grupo.position.x+=Math.sin(e.yaw)*avanco;
      h.grupo.position.z+=Math.cos(e.yaw)*avanco;
    }
    if(h.somzao){
      var pulso=1+Math.sin(G.tempo*Math.PI*5)*0.07; /* 150 bpm */
      h.somzao.scale.set(pulso,pulso,pulso);
    }
    if(e.avatar){ /* NINE/BATEDOR/GRANDAO/ATIRADOR: ciclo animado; acao so parado */
      atualizarAvatarIlustrado(e.avatar,e.pos,e.yaw,e.fase,velReal,
        e.atacando||(e.estado==="cacar"&&distAlvo<13),e.flash);
      if(e.rotulo)e.rotulo.visible=distP<95;
      if(e.balaoT>0){
        e.balaoT-=dte;
        var largBalaoL=clamp(distP*0.16,3.4,5.6);
        e.balao.scale.set(largBalaoL,largBalaoL*0.375,1);
        if(e.balaoT<=0)e.balao.visible=false;
      }
    }
  }
  portadores.sort(function(a,b){return a.d-b.d;});
  if(G.modo==="jogando")AU.funk(portadores,{x:P.pos.x,z:P.pos.z,yaw:-P.yaw});
}
function atualizarPedestres(dt){
  /* IA por estados: caminhando · parado · desviando (obstáculo/
     veículo próximo) · reagindo (congela e olha o perigo por ~0,45 s) ·
     fugindo (tiros, explosões, buzina, veículo rápido, cerco) · retomando
     (volta ao passeio). Throttling: longe (>95 m) atualiza 1 a cada 3
     quadros com dt acumulado; perto, tempo real. Sem alocações por quadro. */
  var distVisPed=G.qualidade==="baixa"?125:180;
  for(var ip=pedestres.length-1;ip>=0;ip--){
    var p=pedestres[ip];
    if(p.ativo===false||ip>=(Q.maxPed||18)){p.h.grupo.visible=false;continue;}
    var dxP=p.pos.x-P.pos.x,dzP=p.pos.z-P.pos.z,distP=Math.sqrt(dxP*dxP+dzP*dzP);
    p.h.grupo.visible=distP<distVisPed;
    p.acumDt=(p.acumDt||0)+dt;
    if(distP>95&&(G.quadroN+ip)%3!==0)continue;
    var dtp=p.acumDt;p.acumDt=0;
    p.flash=Math.max(0,(p.flash||0)-dtp*6);
    if(p.h.torso.material.emissive)
      p.h.torso.material.emissive.setRGB(p.flash*0.75,p.flash*0.08,p.flash*0.05);
    if(!p.estado)p.estado="caminhando";
    var mx=0,mz=0,vel=0;
    var perigo=G.modo==="jogando"&&(p.fuga>0||
      (P.veiculo&&Math.abs(P.veiculo.vel)>6.5&&distP<12)||
      inimigos.some(function(e){return !e.morto&&e.estado==="cacar"&&dist2d(e.pos.x,e.pos.z,p.pos.x,p.pos.z)<13;})||
      (bolsonaro&&!bolsonaro.morto&&bolsonaro.alvoInimigo&&
       dist2d(bolsonaro.pos.x,bolsonaro.pos.z,p.pos.x,p.pos.z)<14));
    if(perigo){
      if(p.estado!=="fugindo"&&p.estado!=="reagindo"){
        p.estado="reagindo";p.estadoT=0.45; /* susto: para e olha a origem */
        if(Math.random()<0.5)AU.grito(clamp(dxP/20,-1,1),0.35);
      }
      p.fuga=Math.max(0,p.fuga-dtp);
      var fdx=p.pos.x-(p.fuga>0?p.fugaX:P.pos.x);
      var fdz=p.pos.z-(p.fuga>0?p.fugaZ:P.pos.z);
      var fd=Math.sqrt(fdx*fdx+fdz*fdz)||1;
      if(p.estado==="reagindo"){
        p.estadoT-=dtp;
        p.h.grupo.rotation.y=angLerp(p.h.grupo.rotation.y,
          Math.atan2(-fdx,-fdz),Math.min(1,dtp*10));
        if(p.estadoT<=0)p.estado="fugindo";
      }else{
        mx=fdx/fd;mz=fdz/fd;vel=4.6;
        if(Math.random()<dtp*0.22)AU.grito(clamp(dxP/20,-1,1),0.35);
      }
    }else{
      if(p.estado==="fugindo"||p.estado==="reagindo"){
        p.estado="retomando";p.estadoT=1.7; /* acalma e volta ao passeio */
        p.alvo.set(clamp(p.pos.x+rand(-46,46),-515,515),0,
                   pick([96.5,99,27,28.5,-53,106,-133])+rand(-1.5,1.5));
      }
      var dx=p.alvo.x-p.pos.x,dz=p.alvo.z-p.pos.z,d=Math.sqrt(dx*dx+dz*dz);
      if(d<2){
        p.estado="parado";
        p.espera-=dtp;
        if(p.espera<=0){
          p.espera=rand(0.5,4);
          p.alvo.set(rand(-515,515),0,pick([96.5,99,27,28.5,-53,106,-133])+rand(-1.5,1.5));
          p.estado="caminhando";
        }
      }else{
        mx=dx/d;mz=dz/d;
        vel=p.vel*(p.estado==="retomando"?1.3:1);
        if(p.estado==="retomando"){
          p.estadoT-=dtp;
          if(p.estadoT<=0)p.estado="caminhando";
        }else p.estado="caminhando";
        /* desviando: contorna veículo do trânsito/parado e o jogador a pé */
        if(distP<64){
          var desvioX=0,desvioZ=0,temDesvio=false;
          for(var ic=0;ic<carros.length;ic++){
            var c=carros[ic];
            if(c.ativo===false)continue;
            var cdx=p.pos.x-c.x,cdz=p.pos.z-c.z,cd2=cdx*cdx+cdz*cdz;
            if(cd2<26&&cd2>0.01){
              var cd=Math.sqrt(cd2),forca=(5.1-cd)/5.1;
              desvioX+=cdx/cd*forca;desvioZ+=cdz/cd*forca;temDesvio=true;
            }
          }
          if(temDesvio){
            mx+=desvioX*1.15;mz+=desvioZ*1.15;
            var mm=Math.sqrt(mx*mx+mz*mz)||1;mx/=mm;mz/=mm;
            p.estado="desviando";
          }
        }
      }
    }
    p.pos.x+=mx*vel*dtp+p.velEmpurrao.x*dtp;
    p.pos.z+=mz*vel*dtp+p.velEmpurrao.z*dtp;
    p.velEmpurrao.multiplyScalar(Math.max(0,1-dtp*5.5));
    resolverColisao(p.pos,0.38);
    p.pos.y=alturaChao(p.pos.x,p.pos.z);
    if(vel>0.2){
      p.fase+=dtp*vel*Math.PI*2/(p.h.altura*(0.86+vel*0.27));
      p.h.grupo.rotation.y=angLerp(p.h.grupo.rotation.y,Math.atan2(mx,mz),Math.min(1,dtp*7));
    }
    p.h.grupo.position.copy(p.pos);
    if(distP<110||G.quadroN%2===0)animarAndar(p.h,p.fase,clamp(vel/3.6,0,1.3),{
      celular:p.celular&&!perigo&&p.estado!=="retomando",
      olharLado:perigo?Math.sin(G.tempo*2.2+p.fase)>0.4?0.8:0:0,
      impacto:p.flash*0.85
    });
  }
}
/* ---------------- ATRAVESSANTES (faixa de pedestres) ----------------
   Ciclo: espera na calçada olhando a avenida -> atravessa sobre as
   listras da faixa (pose de ação, com o coco) -> pausa do outro lado ->
   volta. O trânsito freia antes da faixa enquanto ele está na pista
   (atualizarCarros). Foge de tiros, explosões e buzina e depois retorna
   à cabeça da faixa mais próxima. Sem colisão com o jogador. */
function atualizarAtravessantes(dt){
  var distVis=G.qualidade==="baixa"?125:180;
  atravessantes.forEach(function(p){
    var distP=dist2d(p.pos.x,p.pos.z,P.pos.x,P.pos.z);
    p.h.grupo.visible=distP<distVis;
    var mx=0,mz=0,vel=0,acao=false;
    if(p.fuga>0){
      p.fuga-=dt;
      var fdx=p.pos.x-p.fugaX,fdz=p.pos.z-p.fugaZ;
      var fd=Math.sqrt(fdx*fdx+fdz*fdz)||1;
      mx=fdx/fd;mz=fdz/fd;vel=4.4;acao=true;
      if(p.fuga<=0)p.estado="retornando";
    }else if(p.estado==="esperando"||p.estado==="pausa"){
      p.espera-=dt;
      p.yaw=angLerp(p.yaw,p.lado>0?Math.PI:0,Math.min(1,dt*5)); /* olha a avenida */
      if(p.espera<=0)p.estado="atravessando";
    }else if(p.estado==="atravessando"){
      var dz=(p.avenida-p.lado*8.6)-p.pos.z;
      if(Math.abs(dz)<0.12){
        p.lado=-p.lado;p.estado="pausa";p.espera=rand(2.2,4.6);
      }else{mz=dz>0?1:-1;vel=p.vel;acao=true;}
    }else if(p.estado==="retornando"){
      var ladoPerto=p.pos.z>=p.avenida?1:-1;
      var tx=p.xFaixa,tz=p.avenida+ladoPerto*8.6;
      var dx=tx-p.pos.x,dz2=tz-p.pos.z,d=Math.sqrt(dx*dx+dz2*dz2);
      if(d<0.25){
        p.lado=ladoPerto;p.estado="esperando";p.espera=rand(1.6,3.4);
        p.pos.x=tx;p.pos.z=tz;
      }else{mx=dx/d;mz=dz2/d;vel=1.7;acao=true;}
    }
    p.pos.x+=mx*vel*dt+p.velEmpurrao.x*dt;
    p.pos.z+=mz*vel*dt+p.velEmpurrao.z*dt;
    p.velEmpurrao.multiplyScalar(Math.max(0,1-dt*5.5));
    if(p.estado==="atravessando"&&p.fuga<=0)p.pos.x=p.xFaixa; /* sobre as listras */
    p.pos.y=alturaChao(p.pos.x,p.pos.z);
    if(vel>0.2){
      p.fase+=dt*vel*Math.PI*2/(p.altura*(0.86+vel*0.27));
      p.yaw=angLerp(p.yaw,Math.atan2(mx,mz),Math.min(1,dt*8));
    }
    p.h.grupo.position.copy(p.pos);
    p.h.grupo.rotation.y=p.yaw;
    atualizarAvatarIlustrado(p.avatar,p.pos,p.yaw,p.fase,vel,acao,0);
  });
}
/* ---------------- IA DOS POLICIAIS (patrulhas ocasionais) ----------------
   Policiais patrulham a cidade, reagem a roubo/combate próximo perseguindo e
   neutralizando inimigos e ladrões, e devolvem pertences ao jogador.
   Não atacam o jogador. No radar aparecem em azul. */
var policiaSpawnT=58,sireneT=0; /* patrulha rara de verdade */
function inimigoParaPolicia(pol){
  var melhor=null,melhorScore=1e9;
  inimigos.forEach(function(e){
    if(e.morto||e.nine)return; /* REGRA DE OURO: policia nao mira no NINE */
    var dPol=dist2d(e.pos.x,e.pos.z,pol.pos.x,pol.pos.z);
    var dJog=dist2d(e.pos.x,e.pos.z,P.pos.x,P.pos.z);
    var score=null;
    if(e.carregando&&dPol<115)score=dPol-70;                 /* ladrão com pertence: prioridade */
    else if(e.estado==="cacar"&&dPol<74&&dJog<72)score=dPol; /* cerco/combate perto do jogador */
    else if((e.estado==="fugir"||e.estado==="fugirItem")&&dPol<46)score=dPol+12;
    if(score!==null&&score<melhorScore){melhorScore=score;melhor=e;}
  });
  return melhor;
}
function entregarPertencePolicia(pol){
  var pert=PERT.filter(function(p){return p.id===pol.carregandoPertence;})[0];
  pol.carregandoPertence=null;
  if(pol.icone){pol.h.grupo.remove(pol.icone);pol.icone=null;}
  if(!pert||!pert.roubado)return;
  pert.roubado=false;pert.integ=Math.max(58,pert.integ);
  G.recuperados++;G.pontos+=150;
  mensagemGrande(pert.nome+" RECUPERADO!","A polícia devolveu seu pertence · +150 pontos");
  feed("Polícia devolveu: "+pert.nome);
  AU.pega();
  atualizarPertences();atualizarHUD();
}
function atualizarPoliciais(dt){
  /* giroflex das viaturas; sirene curta quando há ocorrência perto */
  var ocorrencia=G.modo==="jogando"&&inimigos.some(function(e){
    return !e.morto&&!e.nine&&(e.carregando||e.estado==="cacar")&&
      dist2d(e.pos.x,e.pos.z,P.pos.x,P.pos.z)<68;});
  carros.forEach(function(c){
    if(c.tipo!=="viatura")return;
    var fase=Math.sin(G.tempo*8.5+c.x*0.013)>0;
    var intensidade=ocorrencia?3.4:1.5;
    c.matVermelho.emissiveIntensity=fase?intensidade:0.25;
    c.matAzul.emissiveIntensity=fase?0.25:intensidade;
    c.brilhoV.material.opacity=fase?(ocorrencia?0.8:0.42):0;
    c.brilhoA.material.opacity=fase?0:(ocorrencia?0.8:0.42);
  });
  sireneT-=dt;
  if(ocorrencia&&sireneT<=0&&AU.ctx&&!AU.muted){
    sireneT=2.6;
    var viaturaPerto=carros.filter(function(c){
      return c.tipo==="viatura"&&dist2d(c.x,c.z,P.pos.x,P.pos.z)<95;})[0];
    if(viaturaPerto){
      var tS=AU.agora();
      AU.tomPos(viaturaPerto.x,1.7,viaturaPerto.z,760,1180,0.42,"triangle",0.055,tS);
      AU.tomPos(viaturaPerto.x,1.7,viaturaPerto.z,1180,760,0.42,"triangle",0.055,tS+0.44);
    }
  }
  if(G.modo==="jogando"){
    /* patrulhas ocasionais surgem nas redondezas e somem ao longe */
    policiaSpawnT-=dt;
    if(policiaSpawnT<=0){
      policiaSpawnT=rand(75,115); /* bem menos policiais que antes */
      var perto=policiais.filter(function(p){
        return !p.morto&&dist2d(p.pos.x,p.pos.z,P.pos.x,P.pos.z)<195;}).length;
      if(policiais.length<4&&perto<2){
        var ponto=pontoPertoJogador(58,84);
        spawnPatrulhaPolicial(ponto.x,clamp(ponto.z,-150,108));
        feed("Uma rara patrulha policial está nas redondezas");
      }
    }
    for(var i=policiais.length-1;i>=0;i--){
      var longe=policiais[i];
      if(!longe.carregandoPertence&&
         dist2d(longe.pos.x,longe.pos.z,P.pos.x,P.pos.z)>260){
        scene.remove(longe.h.grupo);policiais.splice(i,1);
      }
    }
  }
  policiais.forEach(function(pol,ipol){
    /* throttling: patrulha longe (>105 m) atualiza 1 a cada 3
       quadros com dt acumulado; perto/ocorrência, tempo real */
    pol.acumDt=(pol.acumDt||0)+dt;
    if(!pol.carregandoPertence&&
       dist2d(pol.pos.x,pol.pos.z,P.pos.x,P.pos.z)>105&&(G.quadroN+ipol)%3!==0)return;
    var dtpol=pol.acumDt;pol.acumDt=0;
    pol.flash=Math.max(0,(pol.flash||0)-dtpol*6);
    if(pol.h.torso.material.emissive)
      pol.h.torso.material.emissive.setRGB(pol.flash*0.75,pol.flash*0.08,pol.flash*0.05);
    pol.ataqueCd-=dtpol;pol.apitoT-=dtpol;
    pol.decisaoT-=dtpol;
    if(pol.decisaoT<=0){
      pol.decisaoT=0.35;
      if(G.modo==="jogando"&&!pol.carregandoPertence){
        var novoAlvo=inimigoParaPolicia(pol);
        if(novoAlvo&&novoAlvo!==pol.alvoInimigo&&
           dist2d(pol.pos.x,pol.pos.z,P.pos.x,P.pos.z)<85&&pol.apitoT<=0){
          pol.apitoT=7;
          AU.tomPos(pol.pos.x,pol.pos.y+pol.altura*0.92,pol.pos.z,
            2350,2350,0.22,"square",0.045);
          feed(novoAlvo.carregando?"Polícia atrás do ladrão!":"Polícia entrando no cerco!");
        }
        pol.alvoInimigo=novoAlvo;
        pol.alvoPickup=null;
        if(!pol.alvoInimigo){
          var melhorPk=null,melhorD=58;
          pickups.forEach(function(pk){
            if(pk.tipo!=="pertence")return;
            var dPk=dist2d(pk.pos.x,pk.pos.z,pol.pos.x,pol.pos.z);
            if(dPk<melhorD){melhorD=dPk;melhorPk=pk;}
          });
          pol.alvoPickup=melhorPk;
        }
      }else if(G.modo!=="jogando"){
        pol.alvoInimigo=null;pol.alvoPickup=null;
      }
    }
    if(pol.alvoInimigo&&(pol.alvoInimigo.morto||pol.alvoInimigo.nine))pol.alvoInimigo=null;
    if(pol.alvoPickup&&pickups.indexOf(pol.alvoPickup)<0)pol.alvoPickup=null;
    var tx=null,tz=null,velocidade=0;
    pol.estado="patrulha";
    if(pol.carregandoPertence&&G.modo==="jogando"){
      pol.estado="devolver";
      tx=P.pos.x;tz=P.pos.z;velocidade=4.7;
      if(dist2d(pol.pos.x,pol.pos.z,P.pos.x,P.pos.z)<2.35)entregarPertencePolicia(pol);
    }else if(pol.alvoInimigo&&G.modo==="jogando"){
      var e=pol.alvoInimigo;
      pol.estado="perseguir";
      tx=e.pos.x;tz=e.pos.z;
      var dAlvo=dist2d(pol.pos.x,pol.pos.z,e.pos.x,e.pos.z);
      velocidade=dAlvo>3?5.65:3.3;
      if(dAlvo<11&&e.estado==="cacar"&&!e.missao&&Math.random()<dtpol*0.55)e.estado="fugir";
      if(dAlvo<2.05&&pol.ataqueCd<=0&&!pol.atacando){
        pol.atacando=true;pol.ataqueProg=0;pol.golpeAplicado=false;
        pol.ataqueCd=0.95;
      }
    }else if(pol.alvoPickup&&G.modo==="jogando"){
      pol.estado="recolher";
      tx=pol.alvoPickup.pos.x;tz=pol.alvoPickup.pos.z;velocidade=4.45;
      if(dist2d(pol.pos.x,pol.pos.z,tx,tz)<1.55){
        var pk=pol.alvoPickup;
        var idxPk=pickups.indexOf(pk);
        if(idxPk>=0)pickups.splice(idxPk,1);
        scene.remove(pk.grupo);
        pol.carregandoPertence=pk.extra.pertence;
        var pertPk=PERT.filter(function(p){return p.id===pk.extra.pertence;})[0];
        pol.icone=spriteTexto(pertPk?pertPk.nome:"PERTENCE","#2f6bff");
        pol.icone.position.y=pol.altura+0.85;pol.h.grupo.add(pol.icone);
        toast("A polícia pegou seu "+(pertPk?pertPk.nome:"pertence")+
          " e está trazendo de volta!");
        pol.alvoPickup=null;
      }
    }else{
      var dxA=pol.alvo.x-pol.pos.x,dzA=pol.alvo.z-pol.pos.z;
      var dA=Math.sqrt(dxA*dxA+dzA*dzA);
      if(dA<2){
        pol.espera-=dtpol;
        if(pol.espera<=0){
          pol.espera=rand(1,3.5);
          var calcadas=[99,96.5,27,-53,106];
          var zCalcada=calcadas[0],menorDz=1e9;
          calcadas.forEach(function(z){
            var dz=Math.abs(z-pol.casaZ);
            if(dz<menorDz){menorDz=dz;zCalcada=z;}
          });
          pol.casaX=clamp(pol.casaX+rand(-55,55),-520,520);
          pol.alvo.set(pol.casaX,0,zCalcada+rand(-1.4,1.4));
        }
      }else{tx=pol.alvo.x;tz=pol.alvo.z;velocidade=1.55;}
    }
    if(pol.atacando){
      pol.ataqueProg+=dtpol/0.5;
      if(!pol.golpeAplicado&&pol.ataqueProg>=0.5){
        pol.golpeAplicado=true;
        var alvoGolpe=pol.alvoInimigo;
        if(alvoGolpe&&!alvoGolpe.morto&&G.modo==="jogando"&&
           dist2d(pol.pos.x,pol.pos.z,alvoGolpe.pos.x,alvoGolpe.pos.z)<2.65){
          var emp=new THREE.Vector3(alvoGolpe.pos.x-pol.pos.x,0,
            alvoGolpe.pos.z-pol.pos.z);
          if(emp.lengthSq()<0.01)emp.set(1,0,0);
          emp.normalize().multiplyScalar(4.6);
          AU.pancada(clamp((alvoGolpe.pos.x-P.pos.x)/20,-1,1),0.5);
          alvoGolpe.atordoado=Math.max(alvoGolpe.atordoado,0.75);
          danoInimigo(alvoGolpe,30,emp,false,"policia");
        }
      }
      if(pol.ataqueProg>=1){pol.atacando=false;pol.ataqueProg=0;}
    }
    var moverX=0,moverZ=0;
    if(tx!==null&&velocidade>0){
      var dxT=tx-pol.pos.x,dzT=tz-pol.pos.z,dT=Math.sqrt(dxT*dxT+dzT*dzT);
      if(dT>0.55){moverX=dxT/dT;moverZ=dzT/dT;}
      else velocidade=0;
    }
    /* separação de outros policiais e do jogador */
    policiais.forEach(function(o){
      if(o===pol)return;
      var sx=pol.pos.x-o.pos.x,sz=pol.pos.z-o.pos.z,sd=sx*sx+sz*sz;
      if(sd<1.1&&sd>0.0001){
        var sdd=Math.sqrt(sd);
        pol.pos.x+=sx/sdd*(1.05-sdd)*dtpol*3;
        pol.pos.z+=sz/sdd*(1.05-sdd)*dtpol*3;
      }
    });
    var dxJog=pol.pos.x-P.pos.x,dzJog=pol.pos.z-P.pos.z;
    var dJog2=dxJog*dxJog+dzJog*dzJog;
    if(G.modo==="jogando"&&dJog2<1.2&&dJog2>0.0001){
      var dJog=Math.sqrt(dJog2);
      pol.pos.x+=dxJog/dJog*(1.1-dJog)*dtpol*3.4;
      pol.pos.z+=dzJog/dJog*(1.1-dJog)*dtpol*3.4;
    }
    pol.pos.x+=moverX*velocidade*dtpol+pol.velEmpurrao.x*dtpol;
    pol.pos.z+=moverZ*velocidade*dtpol+pol.velEmpurrao.z*dtpol;
    pol.velEmpurrao.multiplyScalar(Math.max(0,1-dtpol*5.5));
    resolverColisao(pol.pos,0.42);
    pol.pos.y=alturaChao(pol.pos.x,pol.pos.z);
    if(velocidade>0.25){
      pol.fase+=dtpol*velocidade*Math.PI*2/(pol.altura*(0.86+velocidade*0.27));
      pol.yaw=angLerp(pol.yaw,Math.atan2(moverX,moverZ),Math.min(1,dtpol*7.5));
    }else if(pol.alvoInimigo){
      pol.yaw=angLerp(pol.yaw,Math.atan2(pol.alvoInimigo.pos.x-pol.pos.x,
        pol.alvoInimigo.pos.z-pol.pos.z),Math.min(1,dtpol*8));
    }
    pol.h.grupo.position.copy(pol.pos);
    pol.h.grupo.rotation.y=pol.yaw;
    animarAndar(pol.h,pol.fase,clamp(velocidade/4.5,0,1.3),{
      ataque:pol.atacando?pol.ataqueProg:0,
      defesa:pol.estado==="perseguir"&&velocidade<3.4&&!pol.atacando,
      olharLado:pol.estado==="patrulha"?Math.sin(G.tempo*0.7+pol.fase*0.3)*0.45:0,
      impacto:pol.flash*0.85
    });
    /* sprite ilustrado animado: patrulha no ciclo normal, perseguição
       acelera com a velocidade real, parado fica estático */
    atualizarAvatarIlustrado(pol.avatar,pol.pos,pol.yaw,pol.fase,
      velocidade,false,pol.flash);
  });
}
/* ---------------- BOLSONABO ALIADO (avatar ilustrado) ----------------
   Caricatura de terno escuro e faixa presidencial patrulhando a cidade a pé.
   Atira só nos vilões (nunca no jogador, pedestres ou policiais), não rouba
   pertences e cada abate dele soma para os 5 do voo. Se cair, reaparece
   depois em outro ponto da cidade. No radar: ponto verde-amarelo com "B". */
var bolsonaro=null;
var PONTOS_PATRULHA_BOLSONARO=[
  [-470,99],[-390,99],[-300,99],[-210,99],[-120,99],[-30,99],[62,99],
  [150,68],[230,68],[300,27],[370,27],[432,27],[488,27],
  [462,-53],[370,-53],[280,-53],[190,-53],[90,-53],[0,-53],
  [-90,-53],[-190,-53],[-290,-53],[-390,-53],[-462,-53],
  [-430,27],[-330,27],[-230,27],[-130,27],[-30,27],[70,27],[170,27]
];
function criarArmaBolsonaro(h){
  var g=new THREE.Group();
  g.position.set(0,-h.altura*0.2,h.altura*0.035);
  function peca(geo,mat,x,y,z){
    var m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);
    m.castShadow=true;g.add(m);return m;
  }
  /* cano ao longo do -Y local: com o braço erguido, aponta para a frente */
  peca(new THREE.BoxGeometry(0.048,0.27,0.078),MAT.metalEscuro,0,-0.1,0.012);
  peca(new THREE.BoxGeometry(0.04,0.2,0.055),MAT.preto,0,-0.085,-0.018);
  var cano=peca(new THREE.CylinderGeometry(0.016,0.018,0.06,10),MAT.preto,0,-0.26,0.012);
  cano.rotation.x=0;
  var empunhadura=peca(new THREE.BoxGeometry(0.044,0.08,0.17),MAT.preto,0,0.018,-0.078);
  empunhadura.rotation.x=0.24;
  peca(new THREE.BoxGeometry(0.046,0.035,0.09),MAT.metalEscuro,0,0.035,-0.01);
  var guarda=peca(new THREE.TorusGeometry(0.036,0.007,7,16),MAT.preto,0,-0.05,-0.038);
  guarda.rotation.y=Math.PI/2;
  peca(new THREE.BoxGeometry(0.012,0.035,0.018),MAT.preto,0,-0.225,0.06);
  var boca=new THREE.Object3D();boca.position.set(0,-0.31,0.012);g.add(boca);
  var flash=new THREE.Sprite(new THREE.SpriteMaterial({map:texBrilho,color:0xffc46b,
    transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
  flash.position.copy(boca.position);flash.scale.set(0.62,0.62,1);g.add(flash);
  h.cotoveloR.add(g);
  return {grupo:g,boca:boca,flash:flash};
}
function desenharBalaoPersonagem(cv,tex,texto,corBorda,corFaixa){
  if(!cv||!tex)return;
  var g=cv.getContext("2d"),w=cv.width,h=cv.height;
  g.clearRect(0,0,w,h);
  g.fillStyle="rgba(255,255,255,.96)";
  g.strokeStyle=corBorda;g.lineWidth=7;
  var x=14,y=12,larg=w-28,alt=h-58,raio=28;
  g.beginPath();
  g.moveTo(x+raio,y);g.lineTo(x+larg-raio,y);g.quadraticCurveTo(x+larg,y,x+larg,y+raio);
  g.lineTo(x+larg,y+alt-raio);g.quadraticCurveTo(x+larg,y+alt,x+larg-raio,y+alt);
  g.lineTo(w/2+34,y+alt);g.lineTo(w/2,h-8);g.lineTo(w/2-34,y+alt);
  g.lineTo(x+raio,y+alt);g.quadraticCurveTo(x,y+alt,x,y+alt-raio);
  g.lineTo(x,y+raio);g.quadraticCurveTo(x,y,x+raio,y);g.closePath();
  g.fill();g.stroke();
  g.fillStyle=corFaixa;g.fillRect(x+18,y+14,larg-36,8);
  g.fillStyle="#102018";g.textAlign="center";
  /* quebra por largura real e encolhe a fonte p/ frases longas caberem */
  var tamanhos=[38,33,29,25],linhas=[],fonte=25;
  for(var ti=0;ti<tamanhos.length;ti++){
    fonte=tamanhos[ti];
    g.font="800 "+fonte+"px Arial";
    linhas=[];var linha="";
    ("\u201C"+texto+"\u201D").split(" ").forEach(function(palavra){
      var teste=linha?linha+" "+palavra:palavra;
      if(g.measureText(teste).width>larg-72&&linha){linhas.push(linha);linha=palavra;}
      else linha=teste;
    });
    if(linha)linhas.push(linha);
    if(linhas.length<=4)break;
  }
  linhas=linhas.slice(0,4);
  var alturaLinha=fonte*1.22;
  var yTexto=y+alt/2-(linhas.length-1)*alturaLinha/2+fonte*0.36;
  linhas.forEach(function(l,idx){g.fillText(l,w/2,yTexto+idx*alturaLinha);});
  tex.needsUpdate=true;
}
function desenharBalaoBolsonaro(texto){
  if(!bolsonaro)return;
  desenharBalaoPersonagem(bolsonaro.balaoCanvas,bolsonaro.balaoTex,texto,
    "#009739","#ffdf00");
}
function desenharBalaoNine(e,texto){
  desenharBalaoPersonagem(e.balaoCanvas,e.balaoTex,texto,"#7b1fa2","#ce93d8");
}
function spawnBolsonaro(x,z){
  if(bolsonaro&&bolsonaro.h&&bolsonaro.h.grupo.parent)
    scene.remove(bolsonaro.h.grupo);
  var altura=1.78;
  var h=criarHumanoide({altura:altura,largura:1.1,pele:0xe8b48c,
    camisa:0x151a22,calca:0x11151d,bermuda:false,terno:true,bolsonaro:true,
    cabeloCor:0x9aa1a6,cabeloEstilo:"grisalho",mochila:false,celular:false});
  var pos=new THREE.Vector3(x,0,z);resolverColisao(pos,0.42);
  pos.y=alturaChao(pos.x,pos.z);
  var avatarBolsonabo=criarAvatarIlustrado(h,ATLAS_BOLSONABO,altura,{parado:[0,2,0]});
  var rotulo=spriteTexto("BOLSONABO","#00c853");
  rotulo.scale.set(1.85,0.58,1);rotulo.position.y=altura+0.48;
  rotulo.material.depthTest=true;h.grupo.add(rotulo);
  var barraBg=new THREE.Sprite(barraBgMat);
  barraBg.scale.set(1.05,0.14,1);barraBg.position.y=altura+0.2;barraBg.renderOrder=18;
  var barra=new THREE.Sprite(new THREE.SpriteMaterial({color:0x00c853,depthTest:false,transparent:true}));
  barra.scale.set(0.98,0.1,1);barra.position.y=altura+0.2;barra.renderOrder=19;
  h.grupo.add(barraBg);h.grupo.add(barra);
  var balaoCanvas=document.createElement("canvas");
  balaoCanvas.width=640;balaoCanvas.height=240;
  var balaoTex=new THREE.CanvasTexture(balaoCanvas);
  balaoTex.colorSpace=THREE.SRGBColorSpace;
  var balao=new THREE.Sprite(new THREE.SpriteMaterial({map:balaoTex,transparent:true,
    depthTest:true,depthWrite:false}));
  balao.scale.set(3.6,1.35,1);balao.position.y=altura+1.35;balao.visible=false;
  balao.renderOrder=21;h.grupo.add(balao);
  bolsonaro={h:h,pos:pos,altura:altura,fase:rand(0,9),yaw:Math.PI/2,
    hp:220,hpMax:220,morto:false,morteT:0,respawnT:0,flash:0,impactoT:0,
    alvoInimigo:null,decisaoT:0,tiroCd:rand(0.4,0.9),pente:12,recargaT:0,
    fila:[],espera:0,velEmpurrao:new THREE.Vector3(),carroCd:0,
    barra:barra,barraBg:barraBg,rotulo:rotulo,balao:balao,
    balaoCanvas:balaoCanvas,balaoTex:balaoTex,balaoT:0,avatar:avatarBolsonabo,
    ultimoX:pos.x,ultimoZ:pos.z,semProgressoT:0,ladoDesvio:0,
    refX:pos.x,refZ:pos.z,refT:0};
  bolsonaro.arma=criarArmaBolsonaro(h);
  /* a pistola 3D some (a ilustracao ja traz o fuzil); ficam a boca do cano
     como origem do tracante e o clarão do tiro */
  bolsonaro.arma.grupo.traverse(function(o){if(o.isMesh)o.visible=false;});
  h.grupo.position.copy(pos);h.grupo.rotation.y=bolsonaro.yaw;
  scene.add(h.grupo);
  escolherDestinoBolsonaro(true);
  return bolsonaro;
}
function ruaTransversalPerto(x){
  return clamp(Math.round((x+495)/66)*66-495,-462,462);
}
function montarRotaBolsonaro(destino){
  var b=bolsonaro;if(!b)return;
  b.fila=[];
  if(Math.abs(destino.z-b.pos.z)>5){
    var rua=ruaTransversalPerto(b.pos.x);
    if(Math.abs(rua-b.pos.x)>2)b.fila.push(new THREE.Vector3(rua,0,b.pos.z));
    b.fila.push(new THREE.Vector3(rua,0,destino.z));
  }
  b.fila.push(new THREE.Vector3(destino.x,0,destino.z));
}
function escolherDestinoBolsonaro(inicial){
  var b=bolsonaro;if(!b||b.morto)return;
  var candidatos=PONTOS_PATRULHA_BOLSONARO.map(function(p){
    return {x:p[0],z:p[1],
      dJog:dist2d(p[0],p[1],P.pos.x,P.pos.z),
      dAli:dist2d(p[0],p[1],b.pos.x,b.pos.z)};
  }).filter(function(p){return p.dAli>38;});
  var pertoJogador=candidatos.filter(function(p){return p.dJog<215;});
  var lista=pertoJogador.length?pertoJogador:candidatos;
  lista.sort(function(a,c){return a.dJog-c.dJog;});
  var destino=pick(lista.slice(0,Math.min(9,lista.length)));
  if(inicial){
    /* começa patrulhando o calçadão, no mesmo rumo do jogador */
    destino={x:clamp(b.pos.x+95,-470,488),z:99};
  }
  montarRotaBolsonaro(destino);
  b.espera=0;
}
function linhaLivreBolsonaro(de,para){
  var dir=para.clone().sub(de),dist=dir.length();
  if(dist<0.01)return true;
  dir.normalize();
  for(var i=0;i<COL.length;i++){
    var c=COL[i];
    var pequeno=(c.x1-c.x0)<1.6&&(c.z1-c.z0)<1.6;
    if(pequeno)continue; /* poste/palmeira não bloqueia o tiro dele */
    var t=raioCaixa(de,dir,c,(c.topo!==null&&c.topo!==undefined)?c.topo:26);
    if(t>1.2&&t<dist-0.7)return false;
  }
  return true;
}
function inimigoParaBolsonaro(){
  var b=bolsonaro,melhor=null,melhorScore=1e9;
  if(!b||b.morto)return null;
  inimigos.forEach(function(e){
    if(e.morto||e.nine)return; /* REGRA DE OURO: BOLSONABO nao mira no NINE */
    var d=dist2d(e.pos.x,e.pos.z,b.pos.x,b.pos.z);
    if(d>46)return;
    var score=d-(e.carregando?18:0)-(e.estado==="cacar"?9:0);
    if(score<melhorScore){melhorScore=score;melhor=e;}
  });
  return melhor;
}
function atirarBolsonaro(alvo){
  var b=bolsonaro;
  if(!b||b.morto||!alvo||alvo.morto||alvo.nine||G.modo!=="jogando")return false;
  b.h.grupo.updateMatrixWorld(true);
  var origem=new THREE.Vector3();
  b.arma.boca.getWorldPosition(origem);
  var dist=dist2d(alvo.pos.x,alvo.pos.z,b.pos.x,b.pos.z);
  var crit=Math.random()<0.06;
  var acertou=Math.random()<clamp(0.72-dist*0.007,0.42,0.66); /* aliado, mas sem roubar a cena */
  var destino=new THREE.Vector3(
    alvo.pos.x+(acertou?rand(-0.14,0.14):rand(-1.15,1.15)),
    alvo.pos.y+alvo.altura*(crit?0.92:0.58)+(acertou?rand(-0.12,0.12):rand(-0.35,0.5)),
    alvo.pos.z+(acertou?rand(-0.14,0.14):rand(-1.15,1.15)));
  tracante(origem,destino);
  b.arma.flash.material.opacity=0.95;
  b.arma.flash.scale.setScalar(rand(0.5,0.78));
  fumaca(origem.x,origem.y,origem.z,2,0xc8ccd2,0.5,0.8,0.38,0.3);
  AU.ruidoPos(b.pos.x,b.pos.y+1.45,b.pos.z,0.14,1900,"lowpass",0.62);
  AU.tomPos(b.pos.x,b.pos.y+1.45,b.pos.z,165,52,0.12,"sine",0.42);
  /* o disparo assusta quem está perto, mas só o vilão é atingido */
  pedestres.forEach(function(p){
    if(p.ativo!==false&&!p.morto&&dist2d(p.pos.x,p.pos.z,b.pos.x,b.pos.z)<30){
      p.fuga=3.2;p.fugaX=b.pos.x;p.fugaZ=b.pos.z;p.fugaTipo="tiro";
    }
  });
  assustarAnimais(b.pos.x,b.pos.z,36,2.4);
  assustarNeutros(b.pos.x,b.pos.z,34,3.0);
  inimigos.forEach(function(e){
    if(e.morto||e.nine)return;
    var dE=dist2d(e.pos.x,e.pos.z,b.pos.x,b.pos.z);
    if(dE<42&&e.estado==="patrulha"){e.estado="cacar";e.odioBolsonaro=Math.max(e.odioBolsonaro||0,5);}
  });
  if(acertou){
    var emp=new THREE.Vector3(alvo.pos.x-b.pos.x,0,alvo.pos.z-b.pos.z);
    if(emp.lengthSq()<0.01)emp.set(1,0,0);
    emp.normalize().multiplyScalar(1.6);
    particulas(destino.x,destino.y,destino.z,crit?15:9,0xd84315,2.4,0.5,6);
    danoInimigo(alvo,(crit?34:rand(16,24)),emp,crit,"bolsonaro");
  }else{
    particulas(destino.x,destino.y,destino.z,6,0xd8cfb8,1.8,0.45,6,0.8,0.12);
  }
  b.pente--;
  if(b.pente<=0){b.pente=12;b.recargaT=1.05;}
  return acertou;
}
function danoBolsonaro(n,origemX,origemZ){
  var b=bolsonaro;
  if(!b||b.morto||G.modo!=="jogando")return;
  b.hp-=n;b.flash=1;b.impactoT=1;
  if(origemX!==undefined){
    var emp=new THREE.Vector3(b.pos.x-origemX,0,b.pos.z-origemZ);
    if(emp.lengthSq()>0.01)b.velEmpurrao.add(emp.normalize().multiplyScalar(2.4));
  }
  if(b.hp<=0){
    b.hp=0;b.morto=true;b.morteT=0;b.respawnT=12;b.alvoInimigo=null;b.balao.visible=false;
    feed("BOLSONABO caiu! Ele reaparece em outro ponto da cidade");
    toast("BOLSONABO caiu — ele volta em outro ponto da cidade");
    fraseT=Math.min(fraseT,3);
  }
}
function reaparecerBolsonaro(){
  var b=bolsonaro;if(!b)return;
  var pontos=PONTOS_PATRULHA_BOLSONARO.filter(function(p){
    var d=dist2d(p[0],p[1],P.pos.x,P.pos.z);
    return d>55&&d<190;
  });
  var ponto=pontos.length?pick(pontos):pick(PONTOS_PATRULHA_BOLSONARO);
  b.pos.set(ponto[0],0,ponto[1]);resolverColisao(b.pos,0.42);
  b.pos.y=alturaChao(b.pos.x,b.pos.z);
  b.hp=b.hpMax;b.morto=false;b.morteT=0;b.respawnT=0;b.pente=12;b.recargaT=0;
  b.velEmpurrao.set(0,0,0);b.h.grupo.visible=true;
  if(b.avatar)b.avatar.sombra.visible=true;
  b.h.grupo.rotation.set(0,b.yaw,0);b.h.grupo.position.copy(b.pos);
  escolherDestinoBolsonaro(false);
  feed("BOLSONABO reapareceu em "+bairroDe(b.pos.x,b.pos.z)+" e voltou a patrulhar");
  fraseT=Math.min(fraseT,3.5);
}
function atualizarBolsonaro(dt){
  var b=bolsonaro;if(!b)return;
  var h=b.h;
  b.flash=Math.max(0,b.flash-dt*6);
  b.impactoT=Math.max(0,(b.impactoT||0)-dt*3.1);
  if(h.torso.material.emissive)
    h.torso.material.emissive.setRGB(b.flash*0.65,b.flash*0.08,b.flash*0.05);
  if(b.arma&&b.arma.flash)
    b.arma.flash.material.opacity=Math.max(0,b.arma.flash.material.opacity-dt*15);
  if(b.balaoT>0){
    b.balaoT-=dt;
    var dBalao=dist2d(b.pos.x,b.pos.z,P.pos.x,P.pos.z);
    var largBalao=clamp(dBalao*0.16,3.4,5.6);
    b.balao.scale.set(largBalao,largBalao*0.375,1);
    if(b.balaoT<=0)b.balao.visible=false;
  }
  if(b.morto){
    b.morteT+=dt;b.respawnT-=dt;
    var quedaK=Math.min(1,b.morteT*2.15);
    h.grupo.rotation.x=-Math.PI/2*(1-Math.pow(1-quedaK,3));
    h.grupo.position.y=b.pos.y+Math.sin(Math.min(1,b.morteT*2.6)*Math.PI)*0.14;
    if(b.avatar)b.avatar.sombra.visible=false;
    poseMorte(h,b.morteT);
    if(b.morteT>4.5)h.grupo.visible=false;
    if(b.respawnT<=0&&G.modo==="jogando")reaparecerBolsonaro();
    return;
  }
  b.tiroCd-=dt;b.carroCd-=dt;
  if(b.recargaT>0)b.recargaT-=dt;
  if(b.hp<b.hpMax&&G.modo==="jogando")
    b.hp=Math.min(b.hpMax,b.hp+dt*2.2); /* se recupera devagar fora do cerco */
  var fracHp=clamp(b.hp/b.hpMax,0,1);
  b.barra.scale.x=0.98*fracHp;
  b.barra.material.color.set(fracHp>0.5?0x00c853:fracHp>0.25?0xffd23f:0xff3b30);
  var distJog=dist2d(b.pos.x,b.pos.z,P.pos.x,P.pos.z);
  var barraVisivel=distJog<62&&(b.hp<b.hpMax||distJog<30);
  b.barra.visible=barraVisivel;b.barraBg.visible=barraVisivel;
  b.rotulo.visible=distJog<95;
  /* escolha do alvo: só vilões vivos perto dele */
  b.decisaoT-=dt;
  if(b.decisaoT<=0){
    b.decisaoT=0.18;
    b.alvoInimigo=G.modo==="jogando"?inimigoParaBolsonaro():null;
  }
  if(b.alvoInimigo&&(b.alvoInimigo.morto||b.alvoInimigo.nine))b.alvoInimigo=null;
  var moverX=0,moverZ=0,velocidade=0,olharPara=null,atirando=false;
  var alvo=b.alvoInimigo;
  if(alvo&&G.modo==="jogando"){
    var dxA=alvo.pos.x-b.pos.x,dzA=alvo.pos.z-b.pos.z;
    var distA=Math.sqrt(dxA*dxA+dzA*dzA);
    olharPara=Math.atan2(dxA,dzA);
    var origemOlho=new THREE.Vector3(b.pos.x,b.pos.y+1.48,b.pos.z);
    var destinoOlho=new THREE.Vector3(alvo.pos.x,alvo.pos.y+alvo.altura*0.58,alvo.pos.z);
    var visivel=linhaLivreBolsonaro(origemOlho,destinoOlho);
    if(distA>34||!visivel){
      moverX=dxA/(distA||1);moverZ=dzA/(distA||1);velocidade=3.55;
    }else if(distA<7.5){
      moverX=-dxA/(distA||1);moverZ=-dzA/(distA||1);velocidade=2.35;
    }else{
      /* passos laterais curtos enquanto mantém a mira */
      var lado=Math.sin(G.tempo*0.9+b.fase)>0?1:-1;
      moverX=-dzA/(distA||1)*lado;moverZ=dxA/(distA||1)*lado;velocidade=0.72;
    }
    atirando=visivel&&distA<=36&&b.recargaT<=0;
    if(atirando&&b.tiroCd<=0){
      b.tiroCd=rand(1.5,2.2); /* abate com bem menos frequência */
      atirarBolsonaro(alvo);
    }
  }else{
    if(b.espera>0){
      b.espera-=dt;
      if(b.espera<=0)escolherDestinoBolsonaro(false);
    }else{
      if(!b.fila.length)escolherDestinoBolsonaro(false);
      var destino=b.fila[0];
      if(destino){
        var dxD=destino.x-b.pos.x,dzD=destino.z-b.pos.z;
        var distD=Math.sqrt(dxD*dxD+dzD*dzD);
        if(distD<2.1){
          b.fila.shift();
          if(!b.fila.length){
            b.espera=rand(1.2,4.2);
            if(G.modo==="jogando"&&distJog<55&&Math.random()<0.4)
              fraseT=Math.min(fraseT,1.5);
          }
        }else{
          moverX=dxD/distD;moverZ=dzD/distD;
          velocidade=distJog>215?3.65:2.05; /* atravessa distritos sem virar seguidor */
        }
      }
    }
  }
  /* desvio de prédios/quiosques para não ficar preso numa parede */
  if(velocidade>0.4&&(moverX||moverZ)){
    function dentroColisor(px,pz){
      for(var ci2=0;ci2<COL.length;ci2++){
        var cc=COL[ci2];
        if((cc.x1-cc.x0)<1.6&&(cc.z1-cc.z0)<1.6)continue;
        if(px>cc.x0-0.55&&px<cc.x1+0.55&&pz>cc.z0-0.55&&pz<cc.z1+0.55)return true;
      }
      return false;
    }
    var frenteX=moverX,frenteZ=moverZ;
    if(dentroColisor(b.pos.x+frenteX*2.1,b.pos.z+frenteZ*2.1)){
      if(!b.ladoDesvio){
        var livreEsq=!dentroColisor(b.pos.x-frenteZ*2.4+frenteX*1.2,
                                     b.pos.z+frenteX*2.4+frenteZ*1.2);
        var livreDir=!dentroColisor(b.pos.x+frenteZ*2.4+frenteX*1.2,
                                     b.pos.z-frenteX*2.4+frenteZ*1.2);
        b.ladoDesvio=livreEsq&&!livreDir?1:livreDir&&!livreEsq?-1:(Math.random()<0.5?1:-1);
      }
      moverX=frenteX*0.35-frenteZ*b.ladoDesvio*1.15;
      moverZ=frenteZ*0.35+frenteX*b.ladoDesvio*1.15;
      var magDesvio=Math.sqrt(moverX*moverX+moverZ*moverZ)||1;
      moverX/=magDesvio;moverZ/=magDesvio;
    }else b.ladoDesvio=0;
  }
  /* separação do jogador, pedestres, policiais e inimigos */
  function separar(ox,oz,raio){
    var sx=b.pos.x-ox,sz=b.pos.z-oz,sd=sx*sx+sz*sz;
    if(sd<raio*raio&&sd>0.0001){
      var sdd=Math.sqrt(sd);
      b.pos.x+=sx/sdd*(raio-sdd)*dt*3.2;
      b.pos.z+=sz/sdd*(raio-sdd)*dt*3.2;
    }
  }
  if(G.modo==="jogando")separar(P.pos.x,P.pos.z,1.05);
  pedestres.forEach(function(p){if(!p.morto)separar(p.pos.x,p.pos.z,0.82);});
  policiais.forEach(function(pol){if(!pol.morto)separar(pol.pos.x,pol.pos.z,0.9);});
  inimigos.forEach(function(e){if(!e.morto)separar(e.pos.x,e.pos.z,0.86);});
  b.pos.x+=(moverX*velocidade+b.velEmpurrao.x)*dt;
  b.pos.z+=(moverZ*velocidade+b.velEmpurrao.z)*dt;
  b.velEmpurrao.multiplyScalar(Math.max(0,1-dt*5.5));
  resolverColisao(b.pos,0.42);
  b.pos.y=alturaChao(b.pos.x,b.pos.z);
  /* carros podem derrubá-lo ao atravessar uma avenida */
  if(G.modo==="jogando"&&b.carroCd<=0){
    for(var ci=0;ci<carros.length;ci++){
      var carro=carros[ci];
      if(carro.ativo===false)continue;
      var meiaLarg=(carro.largura||1.85)/2+0.45;
      if(Math.abs(b.pos.x-carro.x)<carro.comp/2+0.45&&
         Math.abs(b.pos.z-carro.z)<meiaLarg&&Math.abs(carro.vel)>6){
        b.carroCd=1.4;
        danoBolsonaro(20,carro.x,carro.z);
        b.velEmpurrao.x+=carro.dir*5;
        break;
      }
    }
  }
  /* se ficar preso num prédio, troca de rota */
  b.refT=(b.refT||0)+dt;
  if(b.refT>2.6){
    var deslocou=dist2d(b.pos.x,b.pos.z,b.refX||b.pos.x,b.refZ||b.pos.z);
    if(velocidade>0.9&&deslocou<1.4&&!alvo){
      b.fila=[];b.espera=0;b.ladoDesvio=0;
      var faixa=[99,27,-53].sort(function(a,c){
        return Math.abs(a-b.pos.z)-Math.abs(c-b.pos.z);})[0];
      if(Math.abs(faixa-b.pos.z)<16)b.pos.z=faixa;
      escolherDestinoBolsonaro(false);
    }
    b.refX=b.pos.x;b.refZ=b.pos.z;b.refT=0;
  }
  b.ultimoX=b.pos.x;b.ultimoZ=b.pos.z;
  if(velocidade>0.25){
    b.fase+=dt*velocidade*Math.PI*2/(b.altura*(0.86+velocidade*0.27));
    var yawAlvo=olharPara!==null?olharPara:Math.atan2(moverX,moverZ);
    b.yaw=angLerp(b.yaw,yawAlvo,Math.min(1,dt*(atirando?10:6.5)));
  }else if(olharPara!==null){
    b.yaw=angLerp(b.yaw,olharPara,Math.min(1,dt*9));
  }
  h.grupo.position.copy(b.pos);
  h.grupo.rotation.y=b.yaw;
  h.grupo.rotation.x=0;h.grupo.rotation.z=0;
  animarAndar(h,b.fase,clamp(velocidade/4.2,0,1.25),{
    impacto:b.impactoT*0.85,
    olharLado:alvo?0:Math.sin(G.tempo*0.55+b.fase*0.3)*0.38
  });
  if(alvo&&G.modo==="jogando"){
    /* braço direito erguido com a pistola; esquerdo apoia na recarga */
    h.bracoR.rotation.x=-1.42;h.bracoR.rotation.z=0.08;
    h.cotoveloR.rotation.x=b.recargaT>0?-0.85:-0.06;
    if(b.recargaT>0){
      h.bracoL.rotation.x=-1.05;h.bracoL.rotation.z=-0.28;
      h.cotoveloL.rotation.x=-1.15;
    }
    h.cabeca.rotation.y=0;
  }
  /* sprite animado: pernas no ciclo mesmo atirando; acao em combate parado */
  atualizarAvatarIlustrado(b.avatar,b.pos,b.yaw,b.fase,velocidade,
    !!(alvo&&G.modo==="jogando"),b.flash);
}
function atualizarCarros(dt){
  carros.forEach(function(c){
    if(c.ativo===false)return;
    if(c.velAtual===undefined)c.velAtual=c.vel;
    /* freia e para antes da faixa de pedestres com atravessante na pista
       (só quando ele está na metade da avenida da faixa do veículo) */
    var alvoVel=c.vel;
    for(var ia=0;ia<atravessantes.length;ia++){
      var at=atravessantes[ia];
      if(Math.abs(at.pos.z-c.z)>4.8)continue; /* fora da faixa do veículo */
      var distFaixa=(at.pos.x-c.x)*c.dir-(c.comp||4.35)/2;
      if(distFaixa>-1&&distFaixa<17)
        alvoVel=Math.min(alvoVel,distFaixa<2.6?0:
          c.vel*clamp((distFaixa-2.3)/7,0,1));
    }
    var taxa=alvoVel<c.velAtual?6:3.2; /* freio firme, retomada suave */
    c.velAtual+=(alvoVel-c.velAtual)*Math.min(1,dt*taxa);
    if(alvoVel===0&&c.velAtual<0.05)c.velAtual=0;
    var antes=c.x;
    c.x+=c.dir*c.velAtual*dt;
    if(c.x>548)c.x=-548; if(c.x<-548)c.x=548;
    c.grupo.position.x=c.x;
    var giro=(c.x-antes)/(c.raioRoda||0.34);
    c.rodas.forEach(function(r){r.rotation.z-=giro*c.dir;});
    if(c.interno)c.interno.rotation.x=Math.sin(G.tempo*2.2+c.x*0.05)*0.045;
  });
  G.buzinaT-=dt;
  if(G.buzinaT<=0){
    G.buzinaT=rand(3.5,10);
    if(G.modo==="jogando"&&AU.ctx){
      var perto=carros.filter(function(c){return c.ativo!==false&&dist2d(c.x,c.z,P.pos.x,P.pos.z)<70;});
      if(perto.length){
        var c=pick(perto);
        var fB=pick([370,415,440,494]),tB=AU.agora(),durB=rand(0.25,0.62);
        AU.tomPos(c.x,1.1,c.z,fB,fB,durB,"square",0.075,tB);
        AU.tomPos(c.x,1.1,c.z,fB*1.26,fB*1.26,durB,"square",0.052,tB);
      }
    }
  }
}
function atualizarPickups(dt){
  for(var i=pickups.length-1;i>=0;i--){
    var pk=pickups[i];
    pk.fase+=dt*2.4;
    pk.grupo.position.y=pk.pos.y+Math.sin(pk.fase)*0.13;
    pk.grupo.rotation.y+=dt*1.7;
    pk.vida-=dt;
    var d=dist2d(pk.pos.x,pk.pos.z,P.pos.x,P.pos.z);
    if(G.modo==="jogando"&&d<((pk.tipo==="pertence"||pk.tipo==="item")?2.15:1.75)&&Math.abs(pk.pos.y-(P.pos.y+0.9))<2.4){
      coletar(pk);
      scene.remove(pk.grupo);pickups.splice(i,1);
      continue;
    }
    if(pk.vida<=0){scene.remove(pk.grupo);pickups.splice(i,1);}
  }
}
function coletarPertenceProximo(){
  var melhor=null,melhorD=3.6;
  pickups.forEach(function(pk){
    if(pk.tipo!=="pertence"&&pk.tipo!=="item")return;
    var d=dist2d(pk.pos.x,pk.pos.z,P.pos.x,P.pos.z);
    if(d<melhorD){melhorD=d;melhor=pk;}
  });
  if(!melhor)return false;
  coletar(melhor);
  scene.remove(melhor.grupo);
  pickups.splice(pickups.indexOf(melhor),1);
  return true;
}
function coletar(pk){
  AU.pega();
  particulas(pk.pos.x,pk.pos.y,pk.pos.z,16,0xffd23f,2.4,0.6,3);
  if(pk.tipo==="item"){
    desbloquearItem(pk.extra.item);
  }else if(pk.tipo==="municao"){
    ARMAS.forEach(function(a){if(a.tipo==="tiro")a.reserva+=Math.round(a.mag*1.6);});
    toast("Munição reabastecida para todas as armas");
    talvezRecarregarAutomatico();
  }else if(pk.tipo==="vida"){
    P.hp=Math.min(100,P.hp+38);
    $("cura").style.opacity=1;setTimeout(function(){$("cura").style.opacity=0;},220);
    toast("+38 de vida");
  }else if(pk.tipo==="livreto"){
    P.livretos=Math.min(12,P.livretos+3);
    toast("+3 CTPS explosivas [F] — lance longe: fora de 7m você fica seguro");
  }else if(pk.tipo==="dinheiro"){
    var valor=randi(40,130);
    var din=PERT[3];
    din.valor+=valor; din.integ=Math.min(100,din.integ+22);
    G.pontos+=40;
    toast("Achou R$ "+valor+" no chão!");
    atualizarPertences();
  }else if(pk.tipo==="pertence"){
    var pert=PERT.filter(function(p){return p.id===pk.extra.pertence;})[0];
    if(pert){
      pert.roubado=false;pert.integ=58;
      G.recuperados++;G.pontos+=250;
      mensagemGrande(pert.nome+" RECUPERADO!","+250 pontos");
      feed("Recuperou: "+pert.nome);
      atualizarPertences();
    }
  }
  atualizarHUD();atualizarHUDArma();
}

/* ---------------- MISSÕES ---------------- */
var MISSOES=[
  {tipo:"goto",tit:"Atravesse o calçadão de Copacabana",sub:"Siga o feixe amarelo rumo ao Forte",x:-78,z:106},
  {tipo:"onda",tit:"Segura seus pertences!",sub:"Um grupo cercou você em Copacabana",n:3},
  {tipo:"goto",tit:"Chegue à Enseada de Botafogo",sub:"Passe pelo túnel ou contorne o morro",x:62,z:104},
  {tipo:"onda",tit:"Cerco em Botafogo",sub:"Ouça o SOMZÃO chegando…",n:5},
  {tipo:"goto",tit:"Atravesse o Aterro do Flamengo",sub:"Chegue ao Museu da Orla sem perder nada",x:196,z:68},
  {tipo:"sobreviva",tit:"Arrastão no Aterro!",sub:"Sobreviva às ondas por 45 segundos",tempo:45,n:6},
  {tipo:"goto",tit:"Suba até os Arcos da Lapa",sub:"Do Catete à Lapa, olho vivo",x:432,z:6},
  {tipo:"onda",tit:"Cerco na Lapa",sub:"Dez contra um — use tudo que você encontrou!",n:10},
  {tipo:"goto",tit:"Chegue ao Centro",sub:"A Catedral marca o ponto final",x:488,z:-92},
  {tipo:"onda",tit:"HELL FINAL: arrastão gigante",sub:"Quinze contra um. Proteja tudo que é seu!",n:15}
];
var MIS={idx:0,restantes:0,timer:0,reforcoT:0,reforcou:false,ativa:false};
var marcador=new THREE.Group();
(function(){
  var feixe=new THREE.Mesh(new THREE.CylinderGeometry(1.5,2.3,34,18,1,true),
    new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:0.2,depthWrite:false,side:THREE.DoubleSide}));
  feixe.position.y=17;marcador.add(feixe);
  var cristal=new THREE.Mesh(new THREE.OctahedronGeometry(0.85),
    new THREE.MeshStandardMaterial({color:0xffd23f,emissive:0xcc9900,emissiveIntensity:0.9,roughness:0.3}));
  cristal.position.y=3.2;cristal.name="cristal";marcador.add(cristal);
  var anel=new THREE.Mesh(new THREE.TorusGeometry(2.1,0.11,8,36),
    new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:0.85}));
  anel.rotation.x=Math.PI/2;anel.position.y=0.25;marcador.add(anel);
  scene.add(marcador);
})();
var marcadorLadrao=new THREE.Group();
(function(){
  var feixe=new THREE.Mesh(new THREE.CylinderGeometry(0.8,1.2,22,14,1,true),
    new THREE.MeshBasicMaterial({color:0xff3b30,transparent:true,opacity:0.28,depthWrite:false,side:THREE.DoubleSide}));
  feixe.position.y=11;marcadorLadrao.add(feixe);
  marcadorLadrao.visible=false;scene.add(marcadorLadrao);
})();
function iniciarMissao(idx){
  MIS.idx=idx;MIS.reforcou=false;MIS.ativa=true;
  if(idx>=MISSOES.length){MIS.ativa=false;marcador.visible=false;return;}
  var m=MISSOES[idx];
  $("objTit").textContent=m.tit;
  $("objSub").textContent=m.sub;
  if(m.tipo==="goto"){
    marcador.visible=true;
    marcador.position.set(m.x,alturaChao(m.x,m.z),m.z);
  }else if(m.tipo==="onda"){
    marcador.visible=false;
    var centro=pontoPertoJogador(25,34);
    spawnGrupo(m.n,centro.x,centro.z,{agressivo:true,missao:true});
    MIS.restantes=m.n;
    mensagemGrande(m.tit,m.sub);
    AU.grito(0,0.7);
  }else if(m.tipo==="sobreviva"){
    marcador.visible=true;
    marcador.position.set(P.pos.x,0,P.pos.z);
    MIS.timer=m.tempo;MIS.reforcoT=11;
    var c2=pontoPertoJogador(24,32);
    spawnGrupo(m.n,c2.x,c2.z,{agressivo:true,missao:true});
    mensagemGrande(m.tit,m.sub);
  }
  atualizarHUD();
}
function completarMissao(){
  var m=MISSOES[MIS.idx];
  G.missoesFeitas++;G.pontos+=500;
  AU.missao();
  feed("Missão cumprida +500");
  P.hp=Math.min(100,P.hp+22);
  PERT.forEach(function(p){if(!p.roubado)p.integ=Math.min(100,p.integ+26);});
  atualizarPertences();
  if(MIS.idx>=MISSOES.length-1){
    MIS.ativa=false;marcador.visible=false;
    fimDeJogo(true,"O RIO É SEU, LENDA!",
      "Você atravessou a cidade inteira e terminou com seus pertences no bolso. Copacabana à Lapa: operação cumprida.");
    return;
  }
  mensagemGrande("MISSÃO CUMPRIDA","+500 · vida e pertences reforçados");
  iniciarMissao(MIS.idx+1);
}
function atualizarMissao(dt){
  var cristal=marcador.getObjectByName("cristal");
  if(cristal){cristal.rotation.y+=dt*2.2;cristal.position.y=3.2+Math.sin(G.tempo*2.6)*0.4;}
  var ladrao=inimigos.filter(function(e){return !e.morto&&e.carregando;})[0];
  if(ladrao){
    marcadorLadrao.visible=true;
    marcadorLadrao.position.set(ladrao.pos.x,ladrao.pos.y,ladrao.pos.z);
  }else marcadorLadrao.visible=false;
  if(!MIS.ativa||G.modo!=="jogando"){atualizarObjetivoProgressao();return;}
  var m=MISSOES[MIS.idx];
  var roubado=PERT.filter(function(p){return p.roubado;})[0];
  var prefixo=roubado?"RECUPERE SEU "+roubado.nome+"! · ":"";
  if(m.tipo==="goto"){
    var d=dist2d(P.pos.x,P.pos.z,m.x,m.z);
    $("objSub").textContent=prefixo+m.sub+" · "+Math.round(d)+"m";
    if(d<7.5)completarMissao();
  }else if(m.tipo==="onda"){
    MIS.restantes=inimigos.filter(function(e){return e.missao&&!e.morto;}).length;
    $("objSub").textContent=prefixo+"Restam "+MIS.restantes+" no cerco";
    if(!MIS.reforcou&&MIS.restantes<=Math.ceil(m.n/2)&&m.n>=8){
      MIS.reforcou=true;
      var c=pontoPertoJogador(28,38);
      spawnGrupo(3,c.x,c.z,{agressivo:true,missao:true});
      toast("Reforços chegando pelo outro lado!");
    }
    if(MIS.restantes<=0)completarMissao();
  }else if(m.tipo==="sobreviva"){
    MIS.timer-=dt;MIS.reforcoT-=dt;
    var vivos=inimigos.filter(function(e){return e.missao&&!e.morto;}).length;
    $("objSub").textContent=prefixo+"Sobreviva: "+Math.ceil(Math.max(0,MIS.timer))+"s · "+vivos+" no seu encalço";
    if(MIS.reforcoT<=0&&MIS.timer>4){
      MIS.reforcoT=12;
      if(vivos<9){
        var c2=pontoPertoJogador(26,36);
        spawnGrupo(3,c2.x,c2.z,{agressivo:true,missao:true});
        toast("Mais um grupo entrando no Aterro!");
      }
    }
    if(MIS.timer<=0){
      inimigos.forEach(function(e){if(e.missao&&!e.carregando)e.estado="fugir";});
      completarMissao();
    }
  }
  atualizarObjetivoProgressao();
}
/* encontros ambientes: patrulhas surgem pela cidade */
var ambienteSpawnT=16;
function atualizarEncontros(dt){
  ambienteSpawnT-=dt;
  if(ambienteSpawnT>0||G.modo!=="jogando")return;
  var densDif=DIFIC[G.dif].densidade||1;
  ambienteSpawnT=rand(17,27)/densDif;
  var vivos=inimigos.filter(function(e){return !e.morto;}).length;
  var teto=Math.min(Q.tetoInimigos||15,
    Math.round((G.livre?14:6+G.missoesFeitas*2)*densDif));
  if(vivos>=teto)return;
  var sorte=Math.random();
  var n=Math.max(1,Math.round(
    (sorte<0.3?1:sorte<0.55?2:sorte<0.85?randi(3,5):randi(6,8))*densDif));
  var centro=pontoPertoJogador(44,62);
  spawnGrupo(n,centro.x,centro.z,{agressivo:false});
  if(n>=6)toast("Um grupo grande foi visto nas redondezas…");
}

/* ---------------- HUD ---------------- */
var ICONES={
  celular:'<svg width="20" height="26" viewBox="0 0 20 26"><rect x="3" y="1" width="14" height="24" rx="2.5" fill="none" stroke="#8db4ff" stroke-width="2"/><line x1="8" y1="21.5" x2="12" y2="21.5" stroke="#8db4ff" stroke-width="2"/></svg>',
  carteira:'<svg width="26" height="20" viewBox="0 0 26 20"><rect x="1" y="3" width="24" height="15" rx="3" fill="none" stroke="#ffb74d" stroke-width="2"/><rect x="15" y="8" width="10" height="6" rx="2" fill="#ffb74d"/></svg>',
  mochila:'<svg width="22" height="26" viewBox="0 0 22 26"><path d="M4 24 V10 a7 7 0 0 1 14 0 V24 Z" fill="none" stroke="#69f0ae" stroke-width="2"/><rect x="7" y="15" width="8" height="7" rx="2" fill="#69f0ae"/><path d="M8 4 a3 3 0 0 1 6 0" fill="none" stroke="#69f0ae" stroke-width="2"/></svg>',
  dinheiro:'<svg width="28" height="18" viewBox="0 0 28 18"><rect x="1" y="2" width="26" height="14" rx="2" fill="none" stroke="#00e676" stroke-width="2"/><circle cx="14" cy="9" r="4" fill="none" stroke="#00e676" stroke-width="2"/></svg>'
};
(function montarHUD(){
  var caixaPert=$("pertences");
  PERT.forEach(function(p){
    var div=document.createElement("div");
    div.className="pert"; div.id="pert-"+p.id;
    div.innerHTML=ICONES[p.id]+'<div><div class="nome">'+p.nome+'</div><div class="barra"><i style="width:100%"></i></div></div>';
    caixaPert.appendChild(div);
  });
  var slots=$("slots");
  ARMAS.forEach(function(a,i){
    var s=document.createElement("span"); s.textContent=i+1; s.title=a.nome;
    slots.appendChild(s);
  });
  var fita=$("fita"), dirs=["N","NE","L","SE","S","SO","O","NO"];
  for(var volta=0;volta<3;volta++)dirs.forEach(function(d){
    var s=document.createElement("span");
    s.textContent=d; if(d.length===1)s.className="card";
    fita.appendChild(s);
  });
})();
function atualizarPertences(){
  PERT.forEach(function(p){
    var el=$("pert-"+p.id);
    el.classList.toggle("roubado",p.roubado);
    el.querySelector(".barra i").style.width=clamp(p.integ,0,100)+"%";
    var nome=p.nome;
    if(p.id==="dinheiro"&&!p.roubado)nome="DINHEIRO · R$"+p.valor;
    if(p.roubado)nome=p.nome+" — ROUBADO!";
    el.querySelector(".nome").textContent=nome;
  });
}
function atualizarHUDArma(){
  var a=ARMAS[P.arma];
  if(!a){
    $("armaNome").textContent="MÃOS LIMPAS";
    $("municao").innerHTML="— <small>sem item · pegue a faca</small>";
  }else{
    $("armaNome").textContent=a.nome+
      (P.recarregando>0&&P.recarregandoArma===P.arma?" · RECARREGANDO":"");
    if(a.tipo==="tiro")$("municao").innerHTML=a.noPente+" <small>/ "+a.reserva+"</small>";
    else if(a.tipo==="livreto")$("municao").innerHTML=P.livretos+" <small>CTPS</small>";
    else $("municao").innerHTML="— <small>corpo a corpo</small>";
  }
  $("livretos").textContent=ITENS_POSSUIDOS[7]
    ?"CTPS EXPLOSIVAS: "+P.livretos+"  [F]"
    :"CTPS: ??? (item secreto)";
  var slots=$("slots").children;
  for(var i=0;i<slots.length;i++){
    slots[i].className=i===P.arma?"on":"";
    if(!ITENS_POSSUIDOS[i]){
      slots[i].className+=" travado";
      slots[i].title=(i===7?"Item secreto":ARMAS[i].nome+" (bloqueado)");
    }else slots[i].title=ARMAS[i].nome;
    if(ARMAS[i].tipo==="tiro"&&ARMAS[i].noPente+ARMAS[i].reserva===0)slots[i].className+=" vazio";
    if(i===7&&ITENS_POSSUIDOS[7]&&P.livretos===0)slots[i].className+=" vazio";
  }
  var btnLiv=$("btnLiv");
  if(btnLiv)btnLiv.classList.toggle("bloqueado",!ITENS_POSSUIDOS[7]);
}
function atualizarHUD(){
  $("hpBar").style.width=clamp(P.hp,0,100)+"%";
  $("hpNum").textContent=Math.ceil(P.hp);
  $("stBar").style.width=clamp(P.folego,0,100)+"%";
  $("stNum").textContent=Math.round(P.folego);
  $("pts").textContent=G.pontos.toLocaleString("pt-BR");
  $("abates").textContent=G.abates;
  var elRec=$("recuperados");if(elRec)elRec.textContent=G.recuperados;
  var perto=inimigos.filter(function(e){return !e.morto&&dist2d(e.pos.x,e.pos.z,P.pos.x,P.pos.z)<42;}).length;
  $("perto").textContent=perto;
  $("bairro").textContent=bairroDe(P.pos.x,P.pos.z);
}
function toast(txt){
  var el=$("toast"); el.textContent=txt; el.style.opacity=1; G.toastT=2.6;
}
function mensagemGrande(tit,sub){
  $("msgG").textContent=tit; $("msgP").textContent=sub||"";
  $("msg").style.opacity=1; G.msgT=3.2;
}
var recompensaNineTimer=null;
function mostrarRecompensaNine(){
  var el=$("recompensaNine");if(!el)return;
  el.classList.remove("visivel","saindo");
  var conf=el.querySelector(".confetes");conf.innerHTML="";
  var cores=["#ffd23f","#00c853","#2f6bff","#ff3b30","#ce93d8","#ffffff"];
  for(var i=0;i<42;i++){
    var s=document.createElement("i");
    s.style.left=(Math.random()*100)+"%";
    s.style.background=cores[i%cores.length];
    s.style.animationDelay=(Math.random()*0.55)+"s";
    s.style.setProperty("--giro",Math.round(Math.random()*540-270)+"deg");
    s.style.setProperty("--deriva",Math.round(Math.random()*90-45)+"px");
    conf.appendChild(s);
  }
  void el.offsetWidth; /* reinicia a animação de entrada */
  el.classList.add("visivel");
  clearTimeout(recompensaNineTimer);
  recompensaNineTimer=setTimeout(function(){
    el.classList.add("saindo");
    recompensaNineTimer=setTimeout(function(){
      el.classList.remove("visivel","saindo");
    },650);
  },3900);
}
function feed(txt){
  var f=$("feed"), div=document.createElement("div");
  div.textContent=txt; f.insertBefore(div,f.firstChild);
  while(f.children.length>4)f.removeChild(f.lastChild);
  setTimeout(function(){div.style.opacity=0.35;},4200);
}
/* ---------------- FRASES DO BOLSONABO E DO NINE ----------------
   Frases reais e amplamente registradas dele, exibidas em texto (sem
   áudio da voz), uma de cada vez, sem repetir em sequência: a primeira
   ~14s depois de entrar na cidade, depois a cada ~34–58s e em eventos
   (a cada 7 abates e no desbloqueio do voo). Com o personagem por perto,
   a frase sai no balão de fala sobre ele; longe, no aviso do HUD. */
var FRASES_BOLSONARO=[
  "Brasil acima de tudo, Deus acima de todos.",
  "Tá ok?",
  "Tem que mudar isso aí, tá ok?",
  "E daí? Lamento. Quer que eu faça o quê?",
  "Eu sou Messias, mas não faço milagre.",
  "Eu não sou coveiro, tá ok?",
  "Depois da facada, não vai ser uma gripezinha que vai me derrubar, não, tá ok?",
  "Alguns vão morrer, lamento, essa é a vida."
];
var fraseIdx=-1, fraseT=14, fraseVisT=0;
function mostrarFraseBolsonaro(){
  var el=$("fraseBolsonaro");if(!el)return;
  var i;
  do{i=Math.floor(Math.random()*FRASES_BOLSONARO.length);}
  while(FRASES_BOLSONARO.length>1&&i===fraseIdx);
  fraseIdx=i;
  fraseVisT=5.4;
  var perto=bolsonaro&&!bolsonaro.morto&&
    dist2d(bolsonaro.pos.x,bolsonaro.pos.z,P.pos.x,P.pos.z)<46;
  if(perto){
    el.classList.remove("visivel");
    desenharBalaoBolsonaro(FRASES_BOLSONARO[i]);
    bolsonaro.balao.visible=true;
    bolsonaro.balaoT=fraseVisT;
    return;
  }
  if(bolsonaro){bolsonaro.balao.visible=false;bolsonaro.balaoT=0;}
  el.textContent="";
  var q=document.createElement("span");q.className="fraseTxt";
  q.textContent="\u201C"+FRASES_BOLSONARO[i]+"\u201D";
  var aut=document.createElement("span");aut.className="fraseAutor";
  aut.textContent="— BOLSONABO";
  el.appendChild(q);el.appendChild(aut);
  el.classList.add("visivel");
}
/* Frases reais e amplamente registradas do NINE, em versoes curtas, no
   mesmo tom satirico do aliado: balao sobre o NINE quando ele esta perto
   (e ao surgir liderando um grupo), aviso no HUD quando esta longe. */
var FRASES_NINE=[
  "Eu sou a alma mais honesta deste país.",
  "Nunca antes na história deste país...",
  "Se eu for preso, viro herói; se me matarem, viro mártir; se me deixarem solto, viro presidente outra vez.",
  "A Venezuela tem democracia em excesso.",
  "O que está acontecendo na Faixa de Gaza... existiu: quando Hitler resolveu matar os judeus.",
  "Você vai voltar a comer picanha e tomar uma cervejinha.",
  "Parte do agronegócio é fascista e direitista.",
  "Ele é um genocida."
];
var fraseNineIdx=-1, fraseNineT=22;
function nineVivo(){
  for(var i=0;i<inimigos.length;i++)
    if(inimigos[i].nine&&!inimigos[i].morto)return inimigos[i];
  return null;
}
function mostrarFraseNine(aoSurgir){
  var nine=nineVivo();if(!nine)return;
  var el=$("fraseBolsonaro");if(!el)return;
  var i;
  do{i=Math.floor(Math.random()*FRASES_NINE.length);}
  while(FRASES_NINE.length>1&&i===fraseNineIdx);
  fraseNineIdx=i;
  fraseVisT=5.4;
  fraseNineT=rand(34,58);
  var perto=dist2d(nine.pos.x,nine.pos.z,P.pos.x,P.pos.z)<46;
  if(perto){
    el.classList.remove("visivel");
    desenharBalaoNine(nine,FRASES_NINE[i]);
    nine.balao.visible=true;
    nine.balaoT=fraseVisT;
    return;
  }
  nine.balao.visible=false;nine.balaoT=0;
  el.textContent="";
  var q=document.createElement("span");q.className="fraseTxt";
  q.textContent="\u201C"+FRASES_NINE[i]+"\u201D";
  var aut=document.createElement("span");aut.className="fraseAutor";
  aut.textContent="— NINE";
  el.appendChild(q);el.appendChild(aut);
  el.classList.add("visivel");
}
function atualizarFrases(dt){
  if(fraseVisT>0){
    fraseVisT-=dt;
    if(fraseVisT<=0){
      var el=$("fraseBolsonaro");if(el)el.classList.remove("visivel");
      if(bolsonaro){bolsonaro.balao.visible=false;bolsonaro.balaoT=0;}
    }
  }
  fraseT-=dt;
  if(fraseT<=0){
    if(G.msgT>0){fraseT=2;return;} /* não compete com a mensagem grande */
    mostrarFraseBolsonaro();
    fraseT=rand(34,58);
  }
  fraseNineT-=dt;
  if(fraseNineT<=0){
    var nine=nineVivo();
    if(nine&&G.msgT<=0&&dist2d(nine.pos.x,nine.pos.z,P.pos.x,P.pos.z)<46){
      mostrarFraseNine(false);
      fraseNineT=rand(34,58);
    }else fraseNineT=6; /* tenta de novo quando o NINE estiver por perto */
  }
}
function mostrarHit(crit){
  var el=$("hit");
  el.style.opacity=1;
  el.querySelectorAll("*");
  el.style.filter=crit?"hue-rotate(-35deg) saturate(2)":"none";
  G.hitT=0.16;
}
/* radar centrado no jogador, orientado pela direção do olhar */
var mapaCtx=$("mapa").getContext("2d");
var radarInfoCache="";
function desenharMapa(){
  var g=mapaCtx,W=336,H=336,cx=168,cy=168,R=156,alcance=112,esc=R/alcance;
  var f=frenteJogador();
  var r={x:Math.cos(P.yaw),z:-Math.sin(P.yaw)};
  function proj(x,z){
    var dx=x-P.pos.x,dz=z-P.pos.z;
    return {x:cx+(dx*r.x+dz*r.z)*esc,y:cy-(dx*f.x+dz*f.z)*esc,
            d:Math.sqrt(dx*dx+dz*dz)};
  }
  function retanguloMundo(x0,z0,x1,z1,cor){
    var pts=[proj(x0,z0),proj(x1,z0),proj(x1,z1),proj(x0,z1)];
    g.fillStyle=cor;g.beginPath();
    g.moveTo(pts[0].x,pts[0].y);
    for(var i=1;i<4;i++)g.lineTo(pts[i].x,pts[i].y);
    g.closePath();g.fill();
  }
  function linhaMundo(x0,z0,x1,z1,cor,largura){
    var a=proj(x0,z0),b=proj(x1,z1);
    g.strokeStyle=cor;g.lineWidth=largura;g.beginPath();
    g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
  }
  function pontoBorda(p,margem){
    var dx=p.x-cx,dy=p.y-cy,d=Math.sqrt(dx*dx+dy*dy)||1;
    var rr=R-margem;
    return {x:cx+dx/d*rr,y:cy+dy/d*rr,ang:Math.atan2(dy,dx)};
  }
  function trianguloBorda(p,cor,tamanho){
    var b=pontoBorda(p,13);
    g.save();g.translate(b.x,b.y);g.rotate(b.ang);
    g.fillStyle=cor;g.strokeStyle="rgba(5,10,16,.85)";g.lineWidth=2;
    g.beginPath();g.moveTo(tamanho,0);g.lineTo(-tamanho*0.75,-tamanho*0.72);
    g.lineTo(-tamanho*0.75,tamanho*0.72);g.closePath();g.fill();g.stroke();
    g.restore();
    return b;
  }
  function losango(x,y,tamanho,cor){
    g.fillStyle=cor;g.strokeStyle="rgba(5,10,16,.9)";g.lineWidth=2.4;
    g.beginPath();g.moveTo(x,y-tamanho);g.lineTo(x+tamanho,y);
    g.lineTo(x,y+tamanho);g.lineTo(x-tamanho,y);g.closePath();
    g.fill();g.stroke();
  }
  g.clearRect(0,0,W,H);
  g.save();
  g.beginPath();g.arc(cx,cy,R,0,7);g.clip();
  var fundo=g.createRadialGradient(cx,cy,10,cx,cy,R);
  fundo.addColorStop(0,"#1b2b3a");fundo.addColorStop(1,"#0d1824");
  g.fillStyle=fundo;g.fillRect(0,0,W,H);
  /* geografia ao redor: mar, praia, enseada, Aterro, Lagoa e morros */
  retanguloMundo(-580,146,580,240,"rgba(29,92,128,.88)");
  retanguloMundo(-580,98,580,146,"rgba(214,190,138,.34)");
  retanguloMundo(52,104,252,146,"rgba(29,92,128,.88)");
  retanguloMundo(112,26,268,80,"rgba(46,110,66,.55)");
  retanguloMundo(-580,-380,580,-208,"rgba(38,84,54,.62)");
  g.fillStyle="rgba(46,127,168,.8)";g.beginPath();
  for(var li=0;li<=28;li++){
    var la=li/28*Math.PI*2;
    var lp=proj(-335+Math.cos(la)*96,-98+Math.sin(la)*54);
    if(li===0)g.moveTo(lp.x,lp.y);else g.lineTo(lp.x,lp.y);
  }
  g.closePath();g.fill();
  /* avenidas e transversais */
  AVENIDAS.forEach(function(z){
    linhaMundo(P.pos.x-190,z,P.pos.x+190,z,"rgba(255,255,255,.17)",15);
  });
  linhaMundo(P.pos.x-190,104,P.pos.x+190,104,"rgba(255,210,63,.20)",7);
  var xIni=Math.floor((P.pos.x-190+495)/66)*66-495;
  for(var tx=xIni;tx<P.pos.x+200;tx+=66)
    linhaMundo(tx,-208,tx,98,"rgba(255,255,255,.10)",7);
  /* anéis de distância */
  [37,75,112].forEach(function(d){
    g.strokeStyle="rgba(255,255,255,.20)";g.lineWidth=1.6;
    g.beginPath();g.arc(cx,cy,d*esc,0,7);g.stroke();
    g.fillStyle="rgba(219,231,243,.62)";g.font="700 17px Arial";g.textAlign="left";
    g.fillText(d+"m",cx+5,cy-d*esc+18);
  });
  g.strokeStyle="rgba(255,255,255,.10)";g.lineWidth=1.4;
  g.beginPath();g.moveTo(cx-R,cy);g.lineTo(cx+R,cy);
  g.moveTo(cx,cy-R);g.lineTo(cx,cy+R);g.stroke();
  /* varredura do radar */
  var angVarredura=(G.tempo*0.85)%(Math.PI*2);
  g.save();g.translate(cx,cy);g.rotate(angVarredura);
  g.fillStyle="rgba(0,230,140,.10)";
  g.beginPath();g.moveTo(0,0);g.arc(0,0,R,-0.55,0);g.closePath();g.fill();
  g.strokeStyle="rgba(0,230,140,.5)";g.lineWidth=2;
  g.beginPath();g.moveTo(0,0);g.lineTo(R,0);g.stroke();
  g.restore();
  /* pedestres: neutros */
  pedestres.forEach(function(p){
    if(p.morto||p.ativo===false)return;
    var pp=proj(p.pos.x,p.pos.z);
    if(pp.d>alcance)return;
    g.fillStyle="rgba(207,216,227,.82)";
    g.beginPath();g.arc(pp.x,pp.y,4.2,0,7);g.fill();
  });
  /* atravessantes da faixa: ponto cinza neutro */
  atravessantes.forEach(function(p){
    var pp=proj(p.pos.x,p.pos.z);
    if(pp.d>alcance)return;
    g.fillStyle="#9aa7b4";g.strokeStyle="rgba(5,10,16,.85)";g.lineWidth=1.6;
    g.beginPath();g.arc(pp.x,pp.y,4.6,0,7);g.fill();g.stroke();
  });
  /* turistas da praia: ponto verde-água neutro */
  turistas.forEach(function(t){
    var pp=proj(t.pos.x,t.pos.z);
    if(pp.d>alcance)return;
    g.fillStyle="#26a69a";g.strokeStyle="rgba(5,10,16,.85)";g.lineWidth=1.8;
    g.beginPath();g.arc(pp.x,pp.y,5,0,7);g.fill();g.stroke();
  });
  /* perseguição do calçadão: DATRETA laranja "D", COWTCHE azul-marinho "M" */
  [[perseguicaoDatreta.datreta,"#ff8f2e","D"],[perseguicaoDatreta.cowtche,"#1b3a6b","M"]]
  .forEach(function(item){
    var pp=proj(item[0].pos.x,item[0].pos.z);
    if(pp.d>alcance){
      if(pp.d<230){
        var bb=trianguloBorda(pp,item[1],11);
        g.fillStyle="#fff";g.font="900 13px Arial";g.textAlign="center";
        g.fillText(item[2],bb.x,bb.y+5);
      }
      return;
    }
    g.fillStyle=item[1];g.strokeStyle="#fff";g.lineWidth=2.4;
    g.beginPath();g.arc(pp.x,pp.y,8.5,0,7);g.fill();g.stroke();
    g.fillStyle="#fff";g.font="900 12px Arial";g.textAlign="center";
    g.fillText(item[2],pp.x,pp.y+4.5);
  });
  /* viaturas: quadrado azul com giroflex piscando */
  carros.forEach(function(c){
    if(c.tipo!=="viatura")return;
    var pp=proj(c.x,c.z);
    if(pp.d>alcance){
      if(pp.d<250)trianguloBorda(pp,"#2f6bff",10);
      return;
    }
    var pisca=Math.sin(G.tempo*8.5+c.x*0.013)>0;
    g.save();g.translate(pp.x,pp.y);
    g.fillStyle="#2f6bff";g.strokeStyle="#fff";g.lineWidth=2.4;
    g.fillRect(-8,-8,16,16);g.strokeRect(-8,-8,16,16);
    g.fillStyle=pisca?"#ff3b30":"#82b1ff";
    g.beginPath();g.arc(0,0,3.6,0,7);g.fill();
    g.restore();
  });
  /* policiais a pé: azul com anel branco */
  policiais.forEach(function(pol){
    if(pol.morto)return;
    var pp=proj(pol.pos.x,pol.pos.z);
    if(pp.d>alcance){
      if(pp.d<265)trianguloBorda(pp,"#2f6bff",11);
      return;
    }
    if(pol.estado==="perseguir"||pol.carregandoPertence){
      g.strokeStyle="rgba(130,177,255,"+(0.55+Math.sin(G.tempo*7)*0.35)+")";
      g.lineWidth=3;g.beginPath();g.arc(pp.x,pp.y,13,0,7);g.stroke();
    }
    g.fillStyle="#2f6bff";g.strokeStyle="#fff";g.lineWidth=2.6;
    g.beginPath();g.arc(pp.x,pp.y,7.2,0,7);g.fill();g.stroke();
    g.fillStyle="#fff";g.beginPath();g.arc(pp.x,pp.y,2.5,0,7);g.fill();
  });
  /* BOLSONABO aliado: ponto verde com anel amarelo e letra B */
  if(bolsonaro&&!bolsonaro.morto){
    var pb=proj(bolsonaro.pos.x,bolsonaro.pos.z);
    if(pb.d>alcance){
      var bb=trianguloBorda(pb,"#00c853",13);
      g.strokeStyle="#ffdf00";g.lineWidth=3;
      g.beginPath();g.arc(bb.x,bb.y,10,0,7);g.stroke();
      g.fillStyle="#fff";g.font="900 16px Arial";g.textAlign="center";
      g.fillText("B",bb.x,bb.y+6);
    }else{
      if(bolsonaro.alvoInimigo){
        g.strokeStyle="rgba(255,223,0,"+(0.55+Math.sin(G.tempo*7)*0.35)+")";
        g.lineWidth=3.4;g.beginPath();g.arc(pb.x,pb.y,15,0,7);g.stroke();
      }
      g.fillStyle="#00c853";g.strokeStyle="#ffdf00";g.lineWidth=3.4;
      g.beginPath();g.arc(pb.x,pb.y,9.5,0,7);g.fill();g.stroke();
      g.fillStyle="#fff";g.font="900 15px Arial";g.textAlign="center";
      g.fillText("B",pb.x,pb.y+5.5);
    }
  }
  /* objetivo da missão */
  var objetivo=null;
  if(marcador.visible)objetivo={x:marcador.position.x,z:marcador.position.z};
  else{
    var melhorMissao=null,melhorDMissao=1e9;
    inimigos.forEach(function(e){
      if(!e.missao||e.morto)return;
      var d=dist2d(e.pos.x,e.pos.z,P.pos.x,P.pos.z);
      if(d<melhorDMissao){melhorDMissao=d;melhorMissao=e;}
    });
    if(melhorMissao)objetivo={x:melhorMissao.pos.x,z:melhorMissao.pos.z};
  }
  if(objetivo&&G.modo!=="menu"){
    var po=proj(objetivo.x,objetivo.z);
    if(po.d>alcance){
      var bo=trianguloBorda(po,"#ffd23f",13);
      g.fillStyle="#ffd23f";g.font="900 19px Arial";g.textAlign="center";
      g.fillText(Math.round(po.d)+"m",
        clamp(bo.x,34,W-34),clamp(bo.y+26,24,H-10));
    }else{
      var pulsoObj=10+Math.sin(G.tempo*5)*2.4;
      g.strokeStyle="rgba(255,210,63,.75)";g.lineWidth=3;
      g.beginPath();g.arc(po.x,po.y,pulsoObj+7,0,7);g.stroke();
      losango(po.x,po.y,pulsoObj,"#ffd23f");
    }
  }
  /* pertence largado e item de progressão no chão */
  pickups.forEach(function(pk){
    if(pk.tipo!=="pertence"&&pk.tipo!=="item")return;
    var pp=proj(pk.pos.x,pk.pos.z);
    var piscaPk=Math.sin(G.tempo*8)>-0.25;
    if(!piscaPk)return;
    if(pp.d>alcance)trianguloBorda(pp,"#ffd23f",12);
    else{
      losango(pp.x,pp.y,pk.tipo==="item"?11:9,"#ffd23f");
      if(pk.tipo==="item"){
        g.strokeStyle="#fff";g.lineWidth=2;
        g.beginPath();g.arc(pp.x,pp.y,15+Math.sin(G.tempo*6)*2.5,0,7);g.stroke();
      }
    }
  });
  /* inimigos: vermelho; NINE em roxo com "N"; ladrao com pertence pisca */
  inimigos.forEach(function(e){
    if(e.morto)return;
    var pp=proj(e.pos.x,e.pos.z);
    if(pp.d>alcance){
      if(e.nine){
        var bl=trianguloBorda(pp,"#7b1fa2",13);
        g.strokeStyle="#ce93d8";g.lineWidth=3;
        g.beginPath();g.arc(bl.x,bl.y,10,0,7);g.stroke();
        g.fillStyle="#fff";g.font="900 15px Arial";g.textAlign="center";
        g.fillText("N",bl.x,bl.y+5.5);
      }
      else if(e.carregando)trianguloBorda(pp,Math.sin(G.tempo*9)>0?"#ff4dff":"#ffd23f",14);
      else if(e.estado==="cacar"&&pp.d<310)trianguloBorda(pp,"#ff3b30",11);
      else if(pp.d<175)trianguloBorda(pp,"rgba(255,59,48,.55)",8);
      return;
    }
    if(e.nine){
      var anelL=e.carregando?(Math.sin(G.tempo*9)>0?"#ff4dff":"#ffd23f"):"#ce93d8";
      g.strokeStyle=anelL;g.lineWidth=3.4;
      g.beginPath();g.arc(pp.x,pp.y,14+Math.sin(G.tempo*7)*2.4,0,7);g.stroke();
      g.fillStyle="#7b1fa2";g.strokeStyle="#ce93d8";g.lineWidth=3;
      g.beginPath();g.arc(pp.x,pp.y,9.5,0,7);g.fill();g.stroke();
      g.fillStyle="#fff";g.font="900 15px Arial";g.textAlign="center";
      g.fillText("N",pp.x,pp.y+5.5);
      return;
    }
    if(e.carregando){
      var piscaLadrao=Math.sin(G.tempo*9)>0;
      g.strokeStyle=piscaLadrao?"#ff4dff":"#ffd23f";g.lineWidth=4;
      g.beginPath();g.arc(pp.x,pp.y,15+Math.sin(G.tempo*9)*3.5,0,7);g.stroke();
      g.fillStyle=piscaLadrao?"#ff4dff":"#ffd23f";
      g.beginPath();g.arc(pp.x,pp.y,8.6,0,7);g.fill();
      g.fillStyle="#141414";g.font="900 17px Arial";g.textAlign="center";
      g.fillText("!",pp.x,pp.y+6);
      return;
    }
    if(e.estado==="cacar"){
      g.strokeStyle="rgba(255,59,48,"+(0.5+Math.sin(G.tempo*7+e.fase)*0.32)+")";
      g.lineWidth=3;g.beginPath();g.arc(pp.x,pp.y,12.5,0,7);g.stroke();
    }
    var corTipo=e.tipo==="batedor"?"#ff9100":e.tipo==="grandao"?"#b71c1c":
      e.tipo==="atirador"?"#d500f9":"#ff3b30";
    var raioTipo=e.tipo==="grandao"?9.5:e.tipo==="batedor"?6:7;
    g.fillStyle=corTipo;g.strokeStyle="rgba(255,255,255,.88)";g.lineWidth=2.2;
    g.beginPath();g.arc(pp.x,pp.y,raioTipo,0,7);g.fill();g.stroke();
    if(e.somzao){
      g.fillStyle="#ff8f2e";g.beginPath();g.arc(pp.x,pp.y,3,0,7);g.fill();
    }else if(e.tipo==="atirador"){
      g.fillStyle="#fff";g.beginPath();g.arc(pp.x,pp.y,2.4,0,7);g.fill();
    }
  });
  /* cone de visão + jogador no centro, seta para cima (direção do olhar) */
  g.fillStyle="rgba(255,255,255,.13)";
  g.beginPath();g.moveTo(cx,cy);
  g.arc(cx,cy,58,-Math.PI/2-0.62,-Math.PI/2+0.62);g.closePath();g.fill();
  g.restore();
  g.strokeStyle="rgba(255,255,255,.42)";g.lineWidth=3;
  g.beginPath();g.arc(cx,cy,R,0,7);g.stroke();
  /* pontos cardeais girando com a direção */
  var cardeais=[["N",0,-1,"#ffd23f"],["L",1,0,"#dbe7f3"],
                ["S",0,1,"#dbe7f3"],["O",-1,0,"#dbe7f3"]];
  g.font="900 22px Arial";g.textAlign="center";
  cardeais.forEach(function(c){
    var rx=c[1]*r.x+c[2]*r.z,ry=-(c[1]*f.x+c[2]*f.z);
    g.fillStyle=c[3];
    g.fillText(c[0],cx+rx*(R-17),cy+ry*(R-17)+8);
  });
  g.save();g.translate(cx,cy);
  g.fillStyle="#fff";g.strokeStyle="#0d47a1";g.lineWidth=3;
  g.beginPath();g.moveTo(0,-17);g.lineTo(11,12);g.lineTo(0,6);g.lineTo(-11,12);
  g.closePath();g.fill();g.stroke();
  g.restore();
  /* contagem sob o radar */
  var pertoN=inimigos.filter(function(e){
    return !e.morto&&dist2d(e.pos.x,e.pos.z,P.pos.x,P.pos.z)<42;}).length;
  var policiaN=policiais.filter(function(p){
    return !p.morto&&dist2d(p.pos.x,p.pos.z,P.pos.x,P.pos.z)<alcance;}).length;
  var ladrao=inimigos.filter(function(e){return !e.morto&&e.carregando;})[0];
  var infoHtml;
  if(ladrao){
    var qtdItens=itensDoLadrao(ladrao).length;
    var pertLadrao=PERT.filter(function(p){return p.id===ladrao.carregando;})[0];
    infoHtml='<span class="perigo">LADRÃO COM '+
      (qtdItens>1?qtdItens+" PERTENCES SEUS":"SEU "+(pertLadrao?pertLadrao.nome:"PERTENCE"))+
      '</span>';
  }else{
    infoHtml='<span class="perigo">'+pertoN+(pertoN===1?" inimigo perto":" inimigos perto")+
      '</span> · <span class="policia">'+policiaN+
      (policiaN===1?" policial":" policiais")+'</span>';
  }
  if(infoHtml!==radarInfoCache){
    radarInfoCache=infoHtml;
    $("radarInfo").innerHTML=infoHtml;
  }
}
function atualizarBussola(){
  var rumo=((-P.yaw)*180/Math.PI%360+360)%360;
  $("fita").style.transform="translateX("+(-(8+rumo/45)*60-30)+"px)";
}


/* ---------------- CLIMA DINÂMICO ---------------- */
var CLIMAS={
  limpo:  {nome:"SOL",    nuvens:0.3, chuva:0,   fogPerto:1,   fogLonge:1,   vento:0.75,sol:1,   turbidez:5.5},
  nublado:{nome:"NUBLADO",nuvens:0.78,chuva:0,   fogPerto:0.82,fogLonge:0.8, vento:1.15,sol:0.62,turbidez:8.5},
  neblina:{nome:"NEBLINA",nuvens:0.62,chuva:0,   fogPerto:0.34,fogLonge:0.42,vento:0.4, sol:0.55,turbidez:11},
  chuva:  {nome:"CHUVA",  nuvens:0.92,chuva:1,   fogPerto:0.58,fogLonge:0.62,vento:1.55,sol:0.42,turbidez:10}
};
var CLIMA={estado:"limpo",alvo:CLIMAS.limpo,timer:95,molhado:0,
  nuvens:0.3,chuva:0,fogPerto:1,fogLonge:1,vento:0.75,sol:1,turbidez:5.5,relampago:0,relampagoT:9};
function trocarClima(){
  var transicoes={
    limpo:["nublado","nublado","neblina","chuva"],
    nublado:["chuva","chuva","limpo","neblina"],
    neblina:["limpo","nublado"],
    chuva:["nublado","limpo","nublado"]
  };
  CLIMA.estado=pick(transicoes[CLIMA.estado]);
  CLIMA.alvo=CLIMAS[CLIMA.estado];
  CLIMA.timer=rand(80,150);
  if(G.modo==="jogando"){
    var avisos={chuva:"Começou a chover no Rio… cuidado com o asfalto molhado",
      neblina:"Neblina baixando sobre a cidade",
      nublado:"O céu fechou sobre o Rio",
      limpo:"O sol voltou a aparecer entre as nuvens"};
    toast(avisos[CLIMA.estado]);
  }
}
/* chuva: gotas ao redor da câmera */
var CHUVA_N=1500,chuvaPos=new Float32Array(CHUVA_N*3);
for(var chi=0;chi<CHUVA_N;chi++){
  chuvaPos[chi*3]=rand(-26,26);chuvaPos[chi*3+1]=rand(0,26);chuvaPos[chi*3+2]=rand(-26,26);
}
var chuvaGeo=new THREE.BufferGeometry();
chuvaGeo.setAttribute("position",new THREE.BufferAttribute(chuvaPos,3));
var texGota=texCanvas(16,64,function(g,w,h){
  var grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,"rgba(190,220,245,0)");
  grad.addColorStop(0.55,"rgba(190,220,245,.85)");
  grad.addColorStop(1,"rgba(190,220,245,0)");
  g.fillStyle=grad;g.fillRect(6,0,4,h);
});
var chuvaMat=new THREE.PointsMaterial({size:0.62,map:texGota,transparent:true,opacity:0,
  depthWrite:false,sizeAttenuation:true,color:0xcfe4f4});
var chuvaPontos=new THREE.Points(chuvaGeo,chuvaMat);
chuvaPontos.frustumCulled=false;chuvaPontos.renderOrder=15;chuvaPontos.visible=false;
scene.add(chuvaPontos);
function atualizarChuva(dt){
  var intensidade=CLIMA.chuva;
  chuvaPontos.visible=intensidade>0.03;
  chuvaMat.opacity=intensidade*0.52;
  if(!chuvaPontos.visible)return;
  var cx=camera.position.x,cy=camera.position.y,cz=camera.position.z;
  var ventoX=CLIMA.vento*2.6;
  for(var i=0;i<CHUVA_N;i++){
    chuvaPos[i*3+1]-=dt*19.5;
    chuvaPos[i*3]+=dt*ventoX;
    if(chuvaPos[i*3+1]<cy-3){
      chuvaPos[i*3]=cx+rand(-26,26);
      chuvaPos[i*3+1]=cy+rand(14,26);
      chuvaPos[i*3+2]=cz+rand(-26,26);
    }
    if(chuvaPos[i*3]>cx+28)chuvaPos[i*3]-=56;
  }
  chuvaGeo.attributes.position.needsUpdate=true;
  /* respingos no chão ao redor do jogador */
  if(G.modo==="jogando"&&Math.random()<dt*26*intensidade){
    var ang=rand(0,Math.PI*2),d=rand(1,13);
    var sx=P.pos.x+Math.cos(ang)*d,sz=P.pos.z+Math.sin(ang)*d;
    particulas(sx,alturaChao(sx,sz)+0.09,sz,3,0xbfd9e8,0.85,0.34,8,0.85,0.085);
  }
}
function atualizarClima(dt){
  CLIMA.timer-=dt;
  if(CLIMA.timer<=0)trocarClima();
  var k=Math.min(1,dt*0.055);   /* transição lenta e suave */
  ["nuvens","chuva","fogPerto","fogLonge","vento","sol","turbidez"].forEach(function(campo){
    CLIMA[campo]+=(CLIMA.alvo[campo]-CLIMA[campo])*k;
  });
  if(CLIMA.chuva>0.25)CLIMA.molhado=Math.min(1,CLIMA.molhado+dt*0.05);
  else CLIMA.molhado=Math.max(0,CLIMA.molhado-dt*0.008);
  if(CHAO_MAT){
    CHAO_MAT.roughness=lerp(1,0.4,CLIMA.molhado);
    CHAO_MAT.envMapIntensity=lerp(0.35,1.25,CLIMA.molhado);
  }
  POCAS_MAT.opacity=CLIMA.molhado*0.85;
  if(POCAS_MAT.userData.mesh)POCAS_MAT.userData.mesh.visible=CLIMA.molhado>0.04;
  /* relâmpago e trovão na chuva forte */
  CLIMA.relampago=Math.max(0,CLIMA.relampago-dt*5.5);
  if(CLIMA.chuva>0.62){
    CLIMA.relampagoT-=dt;
    if(CLIMA.relampagoT<=0){
      CLIMA.relampagoT=rand(7,19);
      CLIMA.relampago=1;
      setTimeout(function(){CLIMA.relampago=Math.max(CLIMA.relampago,0.75);},130);
      if(AU.ctx&&!AU.muted)setTimeout(function(){AU.trovao();},rand(650,2300));
    }
  }
  atualizarChuva(dt);
}

/* ---------------- DIA / NOITE E MUNDO VIVO ---------------- */
var corDia=new THREE.Color(0x87c5e8),corNoite=new THREE.Color(0x0a1626),
    corPor=new THREE.Color(0xf2a65a),corTmp2=new THREE.Color(),corBranco=new THREE.Color(0xffffff);
var dirSol=new THREE.Vector3(0,1,0);
function atualizarCeu(dt){
  if(G.modo==="jogando")G.hora=(G.hora+dt*0.05)%24;
  else if(G.modo==="menu")G.hora=(G.hora+dt*0.008)%24;
  atualizarClima(dt);
  var ang=(G.hora-6)/12*Math.PI;
  var elev=Math.sin(ang);
  var dia=clamp(elev*1.7+0.22,0,1);
  var por=clamp(1-Math.abs(elev)*3.2,0,1)*(G.hora>5&&G.hora<20?1:0);
  corTmp2.copy(corNoite).lerp(corDia,dia).lerp(corPor,por*0.42);
  corTmp2.lerp(new THREE.Color(0x5a6672),CLIMA.chuva*0.34+(1-CLIMA.sol)*0.18);
  if(CLIMA.relampago>0)corTmp2.lerp(corBranco,CLIMA.relampago*0.55);
  scene.background.copy(corTmp2);
  scene.fog.color.copy(corTmp2).lerp(corBranco,0.16*dia);
  scene.fog.near=lerp(90,265,dia)*CLIMA.fogPerto;
  scene.fog.far=lerp(FOG_FAR*0.62,FOG_FAR,dia)*CLIMA.fogLonge;
  dirSol.set(Math.cos(ang),Math.max(elev,-0.4),0.46).normalize();
  var solX=Math.cos(ang)*330,solY=Math.max(elev,-0.35)*340+18;
  if(elev>-0.06){
    sol.position.set(P.pos.x+solX,solY,P.pos.z+150);
    sol.intensity=(clamp(elev,0,1)*2.55+0.12)*CLIMA.sol;
    sol.color.setHSL(0.11,clamp(por*0.85,0,0.85),lerp(0.72,0.93,dia));
  }else{ /* luar */
    sol.position.set(P.pos.x-solX,195,P.pos.z-120);
    sol.intensity=0.44*(1-CLIMA.chuva*0.55);sol.color.set(0xa9c6ff);
  }
  sol.target.position.set(P.pos.x,0,P.pos.z);
  hemi.intensity=lerp(0.3,0.92,dia)*(0.55+CLIMA.sol*0.45)+CLIMA.relampago*1.7;
  amb.intensity=lerp(0.1,0.17,dia)+CLIMA.relampago*0.65;
  scene.environmentIntensity=lerp(0.15,0.38,dia)*(1-CLIMA.chuva*0.22)+CLIMA.relampago*0.3;
  estrelas.material.opacity=clamp(-elev*1.8,0,0.95)*(1-CLIMA.nuvens*0.85);
  /* céu físico, sol e lua */
  var uni=ceuFisico.material.uniforms;
  uni.sunPosition.value.copy(dirSol);
  uni.turbidity.value=CLIMA.turbidez;
  uni.rayleigh.value=lerp(0.55,1.9,dia)+por*1.15;
  uni.mieCoefficient.value=0.0035+CLIMA.chuva*0.006;
  uni.cloudCoverage.value=CLIMA.nuvens;
  uni.cloudDensity.value=0.34+CLIMA.chuva*0.4;
  uni.time.value+=dt*0.55*(0.5+CLIMA.vento*0.5);
  ceuFisico.position.copy(camera.position);
  solSprite.position.copy(camera.position).add(dirSol.clone().multiplyScalar(1180));
  solSprite.material.opacity=clamp(elev*2.2,0,1)*(1-CLIMA.chuva*0.86)*(1-CLIMA.nuvens*0.45);
  luaSprite.position.copy(camera.position).add(dirSol.clone().multiplyScalar(-1120));
  luaSprite.material.opacity=clamp(-elev*1.9,0,0.92)*(1-CLIMA.nuvens*0.7);
  /* janelas acesas, postes, faróis e painéis */
  var noite=1-dia;
  FACHADA_MATS.forEach(function(m){m.emissiveIntensity=noite*1.3;});
  MATERIAIS_NOTURNOS.forEach(function(item){
    item.mat.emissiveIntensity=lerp(item.dia,item.noite,noite);
  });
  lampGlowMat.opacity=noite*0.5*(1+CLIMA.molhado*0.35);
  MAT_FEIXE_FAROL.opacity=noite*(0.115+CLIMA.chuva*0.05);
  nuvens.forEach(function(n){
    if(n.userData.baseOp===undefined)n.userData.baseOp=n.material.opacity;
    n.material.opacity=n.userData.baseOp*(0.3+CLIMA.nuvens*0.95);
    var brilho=lerp(0.32,1,dia)*(1-CLIMA.chuva*0.42);
    n.material.color.setRGB(brilho,brilho,brilho*1.02);
  });
  var hh=Math.floor(G.hora),mm=Math.floor((G.hora-hh)*60);
  var fase=G.hora>=6&&G.hora<17.4?"DIA":G.hora<19.2?"ENTARDECER":G.hora<5?"MADRUGADA":"NOITE";
  $("relogio").textContent=(hh<10?"0":"")+hh+":"+(mm<10?"0":"")+mm+" · "+fase+" · "+CLIMAS[CLIMA.estado].nome;
  G.diaAtual=dia;
}
var bondinhoT=0,tramT=0,lodT=0,ambienteSonoroT=3;
function atualizarMundo(dt){
  marTex.offset.x+=dt*0.006;marTex.offset.y+=dt*0.002;
  MATERIAIS_MAR.forEach(function(m){
    if(m.normalMap){m.normalMap.offset.x+=dt*m.userData.vel;m.normalMap.offset.y+=dt*m.userData.vel*0.45;}
    if(m.userData.shader)m.userData.shader.uniforms.uTempo.value=G.tempo;
  });
  ESPUMAS.forEach(function(esp,i){
    esp.position.z=146-i*3.4+Math.sin(G.tempo*0.55-i*0.9)*(2.8+CLIMA.vento*1.3);
    esp.material.opacity=(0.32-i*0.07)+Math.sin(G.tempo*0.55+1-i)*0.13;
  });
  nuvens.forEach(function(n){
    n.position.x+=dt*(1.6+CLIMA.vento*2.6);
    if(n.position.x>840)n.position.x=-840;
  });
  bondinhoT+=dt*0.045;
  var bt=(Math.sin(bondinhoT)+1)/2;
  bondinho.position.set(lerp(198,258,bt),lerp(33,76,bt)-Math.sin(bt*Math.PI)*3,lerp(172,222,bt));
  bondinho.rotation.z=Math.sin(G.tempo*0.8)*0.02*(0.5+CLIMA.vento);
  tramT+=dt*0.11;
  tram.position.x=432+Math.sin(tramT)*34;
  /* vento na vegetação */
  var rajada=CLIMA.vento*(0.72+0.42*Math.sin(G.tempo*0.62)+0.2*Math.sin(G.tempo*1.71));
  MATERIAIS_VENTO.forEach(function(m){
    if(m.userData.shader){
      m.userData.shader.uniforms.uTempoVento.value=G.tempo;
      m.userData.shader.uniforms.uVento.value=Math.max(0.12,rajada);
    }
  });
  /* bandeira tremulando */
  if(BANDEIRA){
    var posB=BANDEIRA.geometry.attributes.position;
    for(var vi=0;vi<posB.count;vi++){
      var vx=posB.getX(vi);
      posB.setZ(vi,Math.sin(vx*1.9+G.tempo*(4.5+CLIMA.vento*3.4))*0.17*((vx+2.3)/4.6));
    }
    posB.needsUpdate=true;
  }
  /* semáforos */
  SEMAFOROS.forEach(function(sem){
    var t=(G.tempo+sem.offset)%14;
    sem.mats.verde.emissiveIntensity=t<6?2.7:0.12;
    sem.mats.amarelo.emissiveIntensity=t>=6&&t<7.2?2.7:0.12;
    sem.mats.vermelho.emissiveIntensity=t>=7.2?2.7:0.12;
  });
  tracantes.forEach(function(t){
    if(t.vida>0){t.vida-=dt;t.mesh.material.opacity=Math.max(0,t.vida/0.055)*0.85;
      if(t.vida<=0)t.mesh.visible=false;}
  });
  manchas.forEach(function(m){
    if(m.vida>0){m.vida-=dt;if(m.vida<3)m.mesh.material.opacity=0.62*m.vida/3;
      if(m.vida<=0)m.mesh.visible=false;}
  });
  marcasImpacto.forEach(function(m){
    if(m.vida>0){m.vida-=dt;if(m.vida<3)m.mesh.material.opacity=0.78*m.vida/3;
      if(m.vida<=0)m.mesh.visible=false;}
  });
  atualizarParticulas(dt);
  /* LOD por distância (qualidade ajusta o alcance) */
  lodT-=dt;
  if(lodT<=0){
    lodT=0.45;
    var px=P.pos.x,pz=P.pos.z;
    LOD_OBJETOS.forEach(function(item){
      var d=dist2d(px,pz,item.x,item.z);
      var alcance=item.dist*Q.lod;
      item.obj.visible=item.obj.visible?d<alcance*1.14:d<alcance;
    });
  }
  /* paisagem sonora por lugar, hora e clima */
  if(AU.ctx&&!AU.muted){
    AU.ouvinte(P.pos,P.yaw,P.pitch);
    var pertoMar=clamp(1-(140-P.pos.z)/190,0.12,1);
    if(AU.marGain)AU.marGain.gain.value=0.058*pertoMar*(0.8+CLIMA.vento*0.3);
    var distAv=Math.min.apply(null,AVENIDAS.map(function(z){return Math.abs(P.pos.z-z);}));
    if(AU.ruaGain)AU.ruaGain.gain.value=0.032*clamp(1-distAv/55,0.15,1);
    if(AU.chuvaGain)AU.chuvaGain.gain.value=CLIMA.chuva*0.085;
    if(AU.chuvaGainBaixa)AU.chuvaGainBaixa.gain.value=CLIMA.chuva*0.045;
    if(AU.ventoGain)AU.ventoGain.gain.value=0.008+CLIMA.vento*0.011;
    if(AU.griloGain)AU.griloGain.gain.value=(1-(G.diaAtual===undefined?1:G.diaAtual))*0.016*(1-CLIMA.chuva*0.7);
    ambienteSonoroT-=dt;
    if(ambienteSonoroT<=0&&G.modo==="jogando"){
      ambienteSonoroT=rand(2.4,6.5);
      var sorteS=Math.random();
      var angS=rand(0,Math.PI*2),distS=rand(9,34);
      var sx2=P.pos.x+Math.cos(angS)*distS,sz2=P.pos.z+Math.sin(angS)*distS;
      if(sorteS<0.3&&(G.diaAtual||0)>0.45&&CLIMA.chuva<0.4)AU.passaro(sx2,sz2);
      else if(sorteS<0.52)AU.conversa(sx2,sz2);
      else if(sorteS<0.66&&P.pos.x>330)AU.obra(sx2,sz2);
      else if(sorteS<0.82){
        var motoPerto=carros.filter(function(c){return c.tipo==="moto"&&dist2d(c.x,c.z,P.pos.x,P.pos.z)<58;});
        if(motoPerto.length)AU.motoPassa(pick(motoPerto));
      }else{
        var busPerto=carros.filter(function(c){return c.tipo==="onibus"&&dist2d(c.x,c.z,P.pos.x,P.pos.z)<46;});
        if(busPerto.length)AU.freioOnibus(pick(busPerto));
      }
    }
  }
}

/* ---------------- FLUXO DO JOGO ---------------- */
function statsHTML(){
  var prec=G.tiros?Math.round(G.acertos/G.tiros*100):0;
  var min=Math.floor(G.tempoPartida/60),seg=Math.floor(G.tempoPartida%60);
  var comVoce=PERT.filter(function(p){return !p.roubado;}).length;
  return "<div><span>Pontos</span><b>"+G.pontos.toLocaleString("pt-BR")+"</b></div>"+
    "<div><span>Derrubados (você + BOLSONABO + policiais)</span><b>"+G.abates+"</b></div>"+
    "<div><span>Abates do BOLSONABO</span><b>"+(G.abatesBolsonaro||0)+"</b></div>"+
    "<div><span>Abates da polícia</span><b>"+(G.abatesPolicia||0)+"</b></div>"+
    "<div><span>Voo</span><b>"+(VOO.desbloqueado?"LIBERADO (V)":Math.min(G.abates,VOO.meta)+" / "+VOO.meta)+"</b></div>"+
    "<div><span>Precisão</span><b>"+prec+"%</b></div>"+
    "<div><span>Missões</span><b>"+G.missoesFeitas+" / "+MISSOES.length+"</b></div>"+
    "<div><span>Pertences com você</span><b>"+comVoce+" / 4</b></div>"+
    "<div><span>Recuperados</span><b>"+G.recuperados+"</b></div>"+
    "<div><span>Dinheiro</span><b>R$ "+PERT[3].valor+"</b></div>"+
    "<div><span>Tempo na cidade</span><b>"+min+"m"+(seg<10?"0":"")+seg+"s</b></div>";
}
function resetJogo(){
  inimigos.forEach(function(e){scene.remove(e.h.grupo);});
  inimigos.length=0;
  policiais.forEach(function(p){scene.remove(p.h.grupo);});
  policiais.length=0;
  policiaSpawnT=58;
  pickups.forEach(function(p){scene.remove(p.grupo);});
  pickups.length=0;
  projeteis.forEach(function(p){scene.remove(p.mesh);});
  projeteis.length=0;
  PERT.forEach(function(p){p.integ=100;p.roubado=false;});
  PERT[3].valor=350;
  ARMAS.forEach(function(a){a.noPente=a.mag||0;a.reserva=a.reservaIni;});
  P.pos.set(-305,0,103);P.vel.set(0,0,0);
  P.yaw=-Math.PI/2+0.38;P.pitch=-0.015;
  P.hp=100;P.folego=100;P.arma=-1;P.livretos=0;P.cooldown=0;
  for(var ii=0;ii<ITENS_POSSUIDOS.length;ii++)ITENS_POSSUIDOS[ii]=false;
  PROG.itemNoChao=-1;PROG.ctpsSecreta=false;PROG.acertos=0;
  P.recarregando=0;P.recarregandoArma=-1;P.ultimoDano=-9;
  P.voando=false;VOO.desbloqueado=false;
  P.veiculo=null;
  protagonista.pos.set(-305,0,103);protagonista.yaw=Math.PI/2+0.38;protagonista.fase=0;
  protagonista.h.grupo.position.copy(protagonista.pos);
  turistas[0].pos.set(-338,0,127);turistas[0].dir=1;turistas[0].fuga=0;turistas[0].pausa=0;
  turistas[1].pos.set(-198,0,132);turistas[1].dir=-1;turistas[1].fuga=0;turistas[1].pausa=1.4;
  turistas.forEach(function(t){t.pos.y=alturaChao(t.pos.x,t.pos.z);
    t.h.grupo.position.copy(t.pos);});
  perseguicaoDatreta.susto=0;
  perseguicaoDatreta.s=perseguicaoDatreta.sInicial;
  perseguicaoDatreta.atraso=perseguicaoDatreta.atrasoInicial;
  perseguicaoDatreta.cowtche.pos.set(-252,0,113.4);
  perseguicaoDatreta.datreta.pos.set(-258.2,0,113.4);
  [perseguicaoDatreta.cowtche,perseguicaoDatreta.datreta].forEach(function(o){
    o.yaw=Math.PI/2;o.desvioX=0;o.desvioZ=0;o.velEmpurrao.set(0,0,0);
    o.pos.y=alturaChao(o.pos.x,o.pos.z);o.h.grupo.position.copy(o.pos);
    o.h.grupo.rotation.y=o.yaw;});
  var indDir=$("danoDir");if(indDir)indDir.style.opacity=0;
  $("mira").style.opacity=1;
  fraseIdx=-1;fraseT=14;fraseVisT=0;fraseNineIdx=-1;fraseNineT=22;
  var elFrase=$("fraseBolsonaro");if(elFrase)elFrase.classList.remove("visivel");
  G.pontos=0;G.abates=0;G.abatesBolsonaro=0;G.abatesPolicia=0;G.tiros=0;G.acertos=0;G.recuperados=0;G.roubos=0;
  G.missoesFeitas=0;G.tempoPartida=0;G.livre=false;G.hora=9.2;G.shake=0;
  MIS.ativa=false;ambienteSpawnT=20;
  viewmodels.forEach(function(v){v.visible=false;});
  if(typeof maoVazia!=="undefined")maoVazia.visible=true;
  /* pose da mão vazia sorteada de novo a cada início de partida */
  if(typeof sortearMaoVazia==="function")sortearMaoVazia();
  espalharPickups();
  /* primeiro item: a faca brilhando na calçada, à frente do início */
  spawnItemNoChao(0,-291,100);
  spawnGrupo(2,-252,96,{agressivo:false});
  spawnGrupo(3,-118,27,{agressivo:false});
  /* BOLSONABO patrulha o calçadão perto do início, de terno e faixa */
  spawnBolsonaro(-290,99);
  /* bem menos policiais: só duas duplas na cidade inteira no início */
  spawnPatrulhaPolicial(-246,99);
  spawnPatrulhaPolicial(432,20);
  $("feed").innerHTML="";
  atualizarPertences();atualizarHUD();atualizarHUDArma();atualizarSeloVoo();
}
function travarMouse(){
  if(!isTouch&&document.pointerLockElement!==canvas){
    try{canvas.requestPointerLock();}catch(e){}
  }
}
function destravarMouse(){
  G.trocandoTela=true;
  if(document.pointerLockElement===canvas)document.exitPointerLock();
  setTimeout(function(){G.trocandoTela=false;},80);
}
function iniciarJogo(){
  AU.init();
  AU.introParar(); /* a música de introdução baixa e para ao entrar no jogo */
  resetJogo();
  $("telaInicio").classList.add("oculto");
  $("telaFim").classList.add("oculto");
  $("telaPausa").classList.add("oculto");
  G.modo="jogando";
  document.body.classList.remove("menu");
  armaGrupo.visible=true;
  iniciarMissao(0);
  mensagemGrande("HELL DE JANEIRO - SIMULATOR","Mãos limpas: pegue a faca no calçadão · proteja seus pertences · 5 abates liberam o voo (V)");
  travarMouse();
}
function pausarJogo(){
  if(G.modo!=="jogando")return;
  G.modo="pausa";
  $("pausaStats").innerHTML=statsHTML();
  $("telaPausa").classList.remove("oculto");
  destravarMouse();
}
function continuarJogo(){
  if(G.modo!=="pausa")return;
  $("telaPausa").classList.add("oculto");
  G.modo="jogando";
  AU.init();
  travarMouse();
}
function fimDeJogo(vitoria,tit,txt){
  if(G.modo==="fim")return;
  G.modo="fim";
  $("fimKicker").textContent=vitoria?"CIDADE DOMINADA":"FIM DE JOGO";
  $("fimTit").innerHTML=tit;
  $("fimTxt").textContent=txt;
  $("fimStats").innerHTML=statsHTML();
  $("btnLivre").classList.toggle("oculto",!vitoria);
  $("telaFim").classList.remove("oculto");
  if(vitoria)AU.missao();
  destravarMouse();
}
$("dific").addEventListener("click",function(e){
  var b=e.target.closest("button");if(!b)return;
  G.dif=parseInt(b.getAttribute("data-d"),10);
  Array.prototype.forEach.call(this.children,function(x){x.classList.toggle("on",x===b);});
  AU.init();AU.clique();
});
$("btnJogar").addEventListener("click",iniciarJogo);
/* música de introdução: navegadores bloqueiam autoplay, então ela entra no
   primeiro toque/clique/tecla da tela inicial; o botão liga/desliga */
G.musicaIntro=true;
function atualizarBtnIntro(){
  var b=$("btnSomIntro");if(!b)return;
  b.textContent=!AU.introOn?"♪ MÚSICA DE INTRODUÇÃO: TOCAR"
    :AU.introCarregando?"♪ MÚSICA DE INTRODUÇÃO: CARREGANDO… (toque p/ parar)"
    :"♪ MÚSICA DE INTRODUÇÃO: TOCANDO (toque p/ parar)";
}
function garantirMusicaIntro(e){
  /* o próprio botão liga/desliga no click; sem isto o pointerdown ligaria
     e o click desligaria em seguida */
  /* ENTRAR NA CIDADE também fica de fora: sem isto o pointerdown ligaria
     a intro (e baixaria o MP3) só para o click desligar em seguida */
  if(e&&e.target&&e.target.closest&&e.target.closest("#btnSomIntro,#btnJogar"))return;
  if(G.modo!=="menu"||!G.musicaIntro||AU.muted)return;
  AU.introIniciar();atualizarBtnIntro();
}
document.addEventListener("pointerdown",garantirMusicaIntro);
document.addEventListener("keydown",garantirMusicaIntro);
$("btnSomIntro").addEventListener("click",function(e){
  e.stopPropagation();
  if(AU.introOn){G.musicaIntro=false;AU.introParar();}
  else{G.musicaIntro=true;AU.muted=false;AU.introIniciar();}
  atualizarBtnIntro();
});
$("btnContinuar").addEventListener("click",continuarJogo);
$("btnReiniciar").addEventListener("click",iniciarJogo);
$("btnDeNovo").addEventListener("click",iniciarJogo);
$("btnLivre").addEventListener("click",function(){
  $("telaFim").classList.add("oculto");
  G.modo="jogando";G.livre=true;
  $("objTit").textContent="Cidade livre";
  $("objSub").textContent="Explore o Rio — os grupos continuam por aí";
  marcador.visible=false;
  AU.init();travarMouse();
});

/* ---------------- LOOP PRINCIPAL ---------------- */
var relogio=new THREE.Clock(), mapaT=0, hudT=0, erroMostrado=false;
G.tempo=0;G.tempoPartida=0;
document.addEventListener("visibilitychange",function(){
  /* app/aba em segundo plano: congela o relógio e o áudio (bateria e calor) */
  if(document.hidden){relogio.getDelta();if(AU.ctx&&AU.ctx.state==="running")AU.ctx.suspend();
    /* a intro é um <audio> (INTRO-SUNO-V1): pausa junto em segundo plano */
    if(AU.introOn&&AU.introAudio&&!AU.introAudio.paused){AU.introPausadaOculta=true;AU.introAudio.pause();}}
  else{
    if(AU.ctx&&AU.ctx.state==="suspended"&&!AU.muted)AU.ctx.resume();
    if(AU.introPausadaOculta){AU.introPausadaOculta=false;
      if(AU.introOn&&AU.introAudio&&G.modo==="menu"&&G.musicaIntro&&!AU.muted){
        var promessaIntro=AU.introAudio.play();
        if(promessaIntro&&promessaIntro.catch)promessaIntro.catch(function(){});
      }}
  }
});
function quadro(){
  requestAnimationFrame(quadro);
  if(document.hidden)return; /* não renderiza em segundo plano */
  var dtBruto=relogio.getDelta();
  var dt=Math.min(dtBruto,0.05);
  try{
    G.tempo+=dt;G.quadroN=(G.quadroN||0)+1;
    var dtHUD=dtBruto; /* avisos do HUD em tempo real */
    if(G.toastT>0){G.toastT-=dtHUD;if(G.toastT<=0)$("toast").style.opacity=0;}
    if(G.msgT>0){G.msgT-=dtHUD;if(G.msgT<=0)$("msg").style.opacity=0;}
    if(G.hitT>0){G.hitT-=dtHUD;if(G.hitT<=0)$("hit").style.opacity=0;}
    atualizarCeu(dt);
    atualizarMundo(dt);
    atualizarCarros(dt);
    atualizarPedestres(dt);
    atualizarAtravessantes(dt);
    atualizarTuristas(dt);
    atualizarPerseguicao(dt);
    atualizarAnimais(dt);
    if(G.modo==="menu"){
      armaGrupo.visible=false;
      var t=G.tempo*0.045;
      camera.position.set(-245+Math.sin(t)*58,24+Math.sin(G.tempo*0.11)*5,178+Math.cos(t)*20);
      camera.lookAt(-188,15,34);
      camera.rotation.z=0;
      if(Math.abs(camera.fov-62)>0.1){camera.fov=62;camera.updateProjectionMatrix();}
      atualizarInimigos(dt);
      atualizarPoliciais(dt);
      atualizarBolsonaro(dt);
      atualizarProtagonista(dt,0);
    }else if(G.modo==="jogando"){
      G.tempoPartida+=dt;
      atualizarJogador(dt);
      atualizarInimigos(dt);
      atualizarPoliciais(dt);
      atualizarBolsonaro(dt);
      atualizarProjeteis(dt);
      atualizarPickups(dt);
      atualizarMissao(dt);
      atualizarEncontros(dt);
      atualizarFrases(Math.min(dtBruto,2.5)); /* frases em tempo real, mesmo com FPS baixo */
      atualizarBussola();
      mapaT-=dt;
      if(mapaT<=0){mapaT=0.08;desenharMapa();}
      hudT-=dt;
      if(hudT<=0){hudT=0.14;atualizarHUD();}
      else{
        $("hpBar").style.width=clamp(P.hp,0,100)+"%";
        $("stBar").style.width=clamp(P.folego,0,100)+"%";
        $("stNum").textContent=Math.round(P.folego);
      }
    }
    renderizarQuadro();
    adaptarDesempenho(dt);
  }catch(err){
    if(!erroMostrado){
      erroMostrado=true;
      var d=$("erro");d.style.display="block";
      d.textContent="Erro no jogo: "+String(err.message||err)
        .replace(/data:image\/[^\s'")]+/g,"[imagem embutida]").slice(0,220);
      if(window.console)console.error(err);
    }
  }
}
/* estado inicial atrás do menu */
resetJogo();
aplicarQualidade(G.qualidade);
document.body.classList.add("menu");
armaGrupo.visible=false;
atualizarHUD();atualizarHUDArma();atualizarPertences();desenharMapa();
/* estado mínimo para testes automatizados (qualidade, radar e polícia) */
window.__ORJ={G:G,P:P,POST:POST,PERT:PERT,COL:COL,VOO:VOO,AU:AU,QUALIDADES:QUALIDADES,
  ARMAS:ARMAS,alternarVoo:alternarVoo,atualizarSeloVoo:atualizarSeloVoo,
  jogadorVoando:jogadorVoando,recarregar:recarregar,tentarAtacar:tentarAtacar,
  danoJogador:danoJogador,
  mostrarFraseBolsonaro:mostrarFraseBolsonaro,FRASES_BOLSONARO:FRASES_BOLSONARO,
  mostrarFraseNine:mostrarFraseNine,FRASES_NINE:FRASES_NINE,nineAtivo:nineAtivo,
  atualizarJogador:atualizarJogador,aplicarQualidade:aplicarQualidade,
  desenharMapa:desenharMapa,iniciarJogo:iniciarJogo,lancarLivreto:lancarLivreto,
  trocarArma:trocarArma,acaoFContextual:acaoFContextual,
  ITENS_POSSUIDOS:ITENS_POSSUIDOS,PROG:PROG,possuiItem:possuiItem,
  desbloquearItem:desbloquearItem,proximoItemPendente:proximoItemPendente,
  proximaArmaPossuida:proximaArmaPossuida,spawnItemNoChao:spawnItemNoChao,
  atualizarAnimais:atualizarAnimais,atualizarPedestres:atualizarPedestres,
  atravessantes:atravessantes,atualizarAtravessantes:atualizarAtravessantes,
  protagonista:protagonista,turistas:turistas,perseguicaoDatreta:perseguicaoDatreta,
  CAMERA_JOGO:CAMERA_JOGO,cameraTerceiraAtiva:cameraTerceiraAtiva,
  alternarCameraJogo:alternarCameraJogo,atualizarProtagonista:atualizarProtagonista,
  atualizarTuristas:atualizarTuristas,atualizarPerseguicao:atualizarPerseguicao,
  alturaSolo:alturaSolo,alturaChao:alturaChao,mostrarRecompensaNine:mostrarRecompensaNine,
  matarInimigo:matarInimigo,resolverColisao:resolverColisao,
  pontoPerseguicao:pontoPerseguicao,
  assustarNeutros:assustarNeutros,inimigoParaPolicia:inimigoParaPolicia,
  inimigoParaBolsonaro:inimigoParaBolsonaro,
  atualizarCarros:atualizarCarros,
  assustarAnimais:assustarAnimais,ajustarDensidadeUrbana:ajustarDensidadeUrbana,
  mostrarIndicadorDirecional:mostrarIndicadorDirecional,
  veiculosEstacionados:veiculosEstacionados,animais:animais,carros:carros,
  spawnGrupo:spawnGrupo,spawnPatrulhaPolicial:spawnPatrulhaPolicial,
  spawnBolsonaro:spawnBolsonaro,atualizarBolsonaro:atualizarBolsonaro,
  atirarBolsonaro:atirarBolsonaro,danoBolsonaro:danoBolsonaro,
  tentarRoubar:tentarRoubar,danoInimigo:danoInimigo,explodir:explodir,
  atualizarPoliciais:atualizarPoliciais,atualizarInimigos:atualizarInimigos,
  atualizarProjeteis:atualizarProjeteis,atualizarPickups:atualizarPickups,
  get bolsonaro(){return bolsonaro;},
  get nine(){return nineVivo();},
  get policiais(){return policiais;},
  get pedestres(){return pedestres;},
  get inimigos(){return inimigos;},
  get pickups(){return pickups;},
  get projeteis(){return projeteis;},
  cristo:CRISTO_GRUPO,camera:camera,scene:scene,armaGrupo:armaGrupo,viewmodels:viewmodels,
  maoVazia:(typeof maoVazia!=="undefined"?maoVazia:null),
  sortearMaoVazia:(typeof sortearMaoVazia==="function"?sortearMaoVazia:null),
  get maoPoseAtual(){return typeof maoPoseAtual!=="undefined"?maoPoseAtual:-1;},
  get viaturas(){return carros.filter(function(c){return c.tipo==="viatura";});}};
window.__HELL=window.__ORJ;
quadro();
