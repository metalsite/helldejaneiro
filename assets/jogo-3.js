"use strict";
/* ---------------- TEXTURAS (canvas) ---------------- */
function texCanvas(w,h,desenhar){
  var cv=document.createElement("canvas"); cv.width=w; cv.height=h;
  desenhar(cv.getContext("2d"),w,h);
  var t=new THREE.CanvasTexture(cv);
  t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4;
  return t;
}

var NOMES_LOJA=["PADARIA DO BAIRRO","FARMÁCIA VIDA","BAR DO ZÉ","MERCADO RIO","LANCHONETE","PIZZARIA",
  "SALÃO BELEZA","ÓTICA CLARA","PAPELARIA","AÇAÍ & CIA","BOTECO CENTRAL","LOJA DE SURF","CAFÉ ATLÂNTICA",
  "LIVRARIA","SORVETERIA","CHURRASCARIA"];
function fachadaTex(base,janela,andares,colunas,loja,estilo){
  var W=384,H=768;
  var cv=canvasDe(W,H),cvH=canvasDe(W>>1,H>>1),cvE=canvasDe(W>>1,H>>1);
  var g=cv.getContext("2d"),gh=cvH.getContext("2d"),ge=cvE.getContext("2d");
  gh.scale(0.5,0.5);ge.scale(0.5,0.5);
  var grad=g.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,base);grad.addColorStop(1,base);
  g.fillStyle=base;g.fillRect(0,0,W,H);
  gh.fillStyle="#8c8c8c";gh.fillRect(0,0,W,H);
  ge.fillStyle="#000";ge.fillRect(0,0,W,H);
  manchas(g,W,H,22,"rgba(70,66,58,A)",0.16,150);
  manchas(g,W,H,12,"rgba(255,255,255,A)",0.1,120);
  salpicar(g,null,W,H,5200,2.4,0.1,false);
  var lojaH=loja?118:44, areaH=H-lojaH-26;
  if(estilo==="vidro"){
    var gg=g.createLinearGradient(0,0,W,H);
    gg.addColorStop(0,"#7fb6cc");gg.addColorStop(0.45,"#2e5a74");gg.addColorStop(1,"#4d86a3");
    g.fillStyle=gg;g.fillRect(10,10,W-20,areaH);
    gh.fillStyle="#666";gh.fillRect(10,10,W-20,areaH);
    for(var a2=0;a2<andares;a2++)for(var c2=0;c2<colunas;c2++){
      var x2=14+c2*(W-28)/colunas,y2=14+a2*areaH/andares;
      var ww2=(W-28)/colunas-7,hh2=areaH/andares-7;
      if(Math.random()<0.2){g.fillStyle="rgba(255,214,140,.92)";g.fillRect(x2,y2,ww2,hh2);
        ge.fillStyle="#ffbe78";ge.fillRect(x2,y2,ww2,hh2);}
      else if(Math.random()<0.3){g.fillStyle="rgba(255,255,255,.28)";g.fillRect(x2,y2,ww2,hh2*0.4);}
    }
    g.strokeStyle="rgba(220,232,238,.9)";g.lineWidth=3;
    for(var c3=0;c3<=colunas;c3++){g.beginPath();g.moveTo(12+c3*(W-24)/colunas,10);g.lineTo(12+c3*(W-24)/colunas,10+areaH);g.stroke();}
    for(var a3=0;a3<=andares;a3++){g.beginPath();g.moveTo(10,12+a3*areaH/andares);g.lineTo(W-10,12+a3*areaH/andares);g.stroke();}
  }else{
    for(var a=0;a<andares;a++){
      var yAndar=14+a*areaH/andares, hAndar=areaH/andares;
      g.fillStyle="rgba(0,0,0,.14)";g.fillRect(0,yAndar+hAndar-4,W,4);       /* laje */
      gh.fillStyle="#a6a6a6";gh.fillRect(0,yAndar+hAndar-4,W,4);
      if(estilo==="antigo"){g.fillStyle="rgba(255,252,244,.75)";g.fillRect(0,yAndar,W,5);}
      for(var c=0;c<colunas;c++){
        var x=18+c*(W-36)/colunas, ww=(W-36)/colunas-20, hh=hAndar*0.58;
        var y=yAndar+hAndar*0.16;
        /* moldura e peitoril */
        g.fillStyle="rgba(248,248,246,.92)";g.fillRect(x-4,y-4,ww+8,hh+8);
        gh.fillStyle="#c2c2c2";gh.fillRect(x-4,y-4,ww+8,hh+8);
        g.fillStyle="rgba(0,0,0,.3)";g.fillRect(x-5,y+hh+4,ww+10,5);
        var acesa=Math.random()<0.24;
        if(acesa){
          g.fillStyle="#ffd98f";g.fillRect(x,y,ww,hh);
          ge.fillStyle="#ffc06a";ge.fillRect(x,y,ww,hh);
          g.fillStyle="rgba(120,70,20,.55)";g.fillRect(x+ww/2-2,y,4,hh);
        }else{
          var jg=g.createLinearGradient(x,y,x+ww,y+hh);
          jg.addColorStop(0,"#b9d9e8");jg.addColorStop(0.42,janela);jg.addColorStop(1,"#1d3448");
          g.fillStyle=jg;g.fillRect(x,y,ww,hh);
          g.fillStyle="rgba(255,255,255,.4)";
          g.beginPath();g.moveTo(x+ww*0.12,y+hh);g.lineTo(x+ww*0.52,y);g.lineTo(x+ww*0.78,y);g.lineTo(x+ww*0.38,y+hh);g.fill();
          if(Math.random()<0.42){ /* cortina / persiana */
            g.fillStyle="rgba(240,236,226,.88)";
            var cw=ww*rand(0.3,0.55);
            if(Math.random()<0.5)g.fillRect(x,y,cw,hh);else g.fillRect(x+ww-cw,y,cw,hh);
            g.strokeStyle="rgba(120,115,105,.5)";g.lineWidth=1;
            for(var pl=0;pl<6;pl++){g.beginPath();g.moveTo(x,y+pl*hh/6);g.lineTo(x+ww,y+pl*hh/6);g.stroke();}
          }
        }
        gh.fillStyle="#4c4c4c";gh.fillRect(x,y,ww,hh);
        g.strokeStyle="rgba(40,48,56,.9)";g.lineWidth=3;g.strokeRect(x,y,ww,hh);
        g.beginPath();g.moveTo(x+ww/2,y);g.lineTo(x+ww/2,y+hh);g.stroke();
        if(Math.random()<0.34){ /* varanda desenhada + grade */
          g.fillStyle="rgba(0,0,0,.24)";g.fillRect(x-9,y+hh+8,ww+18,7);
          gh.fillStyle="#d0d0d0";gh.fillRect(x-9,y+hh+8,ww+18,7);
          g.strokeStyle="rgba(30,36,42,.85)";g.lineWidth=2.4;
          for(var gr=0;gr<=6;gr++){g.beginPath();g.moveTo(x-8+gr*(ww+16)/6,y+hh-14);g.lineTo(x-8+gr*(ww+16)/6,y+hh+9);g.stroke();}
          g.beginPath();g.moveTo(x-9,y+hh-14);g.lineTo(x+ww+9,y+hh-14);g.stroke();
          if(Math.random()<0.4){g.fillStyle="#2e7d43";g.beginPath();g.arc(x+ww*rand(0.15,0.85),y+hh-8,7,0,7);g.fill();}
        }
        if(Math.random()<0.4){ /* ar-condicionado */
          var ax=x+ww-rand(16,24),ay=y+hh+9;
          g.fillStyle="#e8ecec";g.fillRect(ax,ay,20,15);
          g.strokeStyle="rgba(90,100,105,.9)";g.lineWidth=1.6;g.strokeRect(ax,ay,20,15);
          g.beginPath();g.arc(ax+10,ay+7.5,5.4,0,7);g.stroke();
          gh.fillStyle="#cfcfcf";gh.fillRect(ax,ay,20,15);
        }
        if(Math.random()<0.2){ /* escorrimento sob a janela */
          g.fillStyle="rgba(60,58,52,"+rand(0.1,0.24)+")";
          g.fillRect(x+rand(0,ww-8),y+hh+8,rand(4,9),rand(18,52));
        }
      }
    }
  }
  /* térreo */
  if(loja){
    var corLoja=pick(["#c62828","#1565c0","#2e7d32","#ef6c00","#6a1b9a","#00838f","#ad1457"]);
    g.fillStyle="#20262e";g.fillRect(0,H-lojaH,W,lojaH);
    g.fillStyle=corLoja;g.fillRect(0,H-lojaH,W,34);
    g.fillStyle="#fff";g.textAlign="center";
    var nomeLoja=pick(NOMES_LOJA).split(/\s+/);
    var passoLoja=34/nomeLoja.length;
    nomeLoja.forEach(function(palavraLoja,iLoja){
      var tamLoja=Math.min(25,passoLoja*0.9);
      g.font="900 "+tamLoja+"px Arial";
      var largLoja=g.measureText(palavraLoja).width;
      if(largLoja>W-24){tamLoja=Math.max(9,tamLoja*(W-24)/largLoja);g.font="900 "+tamLoja+"px Arial";}
      g.fillText(palavraLoja,W/2,H-lojaH+passoLoja*(iLoja+0.78));
    });
    ge.fillStyle="#8a8a8a";ge.fillRect(0,H-lojaH,W,34);
    /* toldo listrado */
    for(var tI=0;tI<16;tI++){g.fillStyle=tI%2?"#f4f1e8":corLoja;
      g.beginPath();g.moveTo(tI*W/16,H-lojaH+34);g.lineTo((tI+1)*W/16,H-lojaH+34);
      g.lineTo((tI+1)*W/16-6,H-lojaH+56);g.lineTo(tI*W/16+6,H-lojaH+56);g.fill();}
    for(var v=0;v<4;v++){
      var vx=16+v*(W-32)/4,vw=(W-32)/4-14;
      var vg=g.createLinearGradient(vx,H-58,vx+vw,H);
      vg.addColorStop(0,"#cfeaf4");vg.addColorStop(0.5,"#5d8aa3");vg.addColorStop(1,"#274b5e");
      g.fillStyle=vg;g.fillRect(vx,H-58,vw,50);
      ge.fillStyle="#7a5c34";ge.fillRect(vx,H-58,vw,50);
      g.strokeStyle="#141a20";g.lineWidth=4;g.strokeRect(vx,H-58,vw,50);
      g.fillStyle="rgba(255,255,255,.85)";g.font="700 13px Arial";
      g.fillText(pick(["ABERTO","PROMOÇÃO","NOVO","-20%",""]),vx+vw/2,H-32);
    }
  }else{
    g.fillStyle="rgba(40,42,46,.92)";g.fillRect(0,H-lojaH,W,lojaH);
    g.fillStyle="#3d2c1e";g.fillRect(W/2-34,H-lojaH+4,68,lojaH-4);
    g.fillStyle="#c9a86a";g.beginPath();g.arc(W/2+22,H-lojaH/2,4,0,7);g.fill();
    g.fillStyle="rgba(255,233,168,.95)";g.fillRect(W/2-52,H-lojaH+8,14,18);g.fillRect(W/2+38,H-lojaH+8,14,18);
    ge.fillStyle="#ffbe78";ge.fillRect(W/2-52,H-lojaH+8,14,18);ge.fillRect(W/2+38,H-lojaH+8,14,18);
    for(var gg2=0;gg2<26;gg2++){g.strokeStyle="rgba(200,205,210,.5)";g.lineWidth=2;
      g.beginPath();g.moveTo(gg2*W/25,H-lojaH);g.lineTo(gg2*W/25,H);g.stroke();}
  }
  /* grafite e sujeira na base */
  manchas(g,W,H,6,"rgba(52,50,46,A)",0.2,90);
  var map=texturaDeCanvas(cv,true);
  var emissivo=texturaDeCanvas(cvE,true);
  var normal=normalDeAltura(cvH,1.5);
  var mat=new THREE.MeshStandardMaterial({map:map,normalMap:normal,normalScale:new THREE.Vector2(0.65,0.65),
    emissiveMap:emissivo,emissive:0xffc98a,emissiveIntensity:0,roughness:0.84,envMapIntensity:0.5});
  FACHADA_MATS.push(mat);
  return mat;
}
var FACHADA_MATS=[];
var FACHADAS=[
  fachadaTex("#e8dcc4","#33566e",11,5,true),  fachadaTex("#d9e2e8","#2c4a63",14,6,false),
  fachadaTex("#e5c9a8","#3a5a70",9,4,true),   fachadaTex("#cfd8c9","#2f4f5e",12,5,false),
  fachadaTex("#e8e2d4","#40586a",16,6,true),  fachadaTex("#d8b8a0","#33566e",8,4,true),
  fachadaTex("#b9c9d6","#274b66",18,7,false,"vidro"),fachadaTex("#efe6d0","#3d5a6e",10,5,true),
  fachadaTex("#e3d3b8","#3a5468",7,4,true,"antigo"), fachadaTex("#d5dde2","#2c4a63",20,7,false,"vidro"),
  fachadaTex("#ecd9c0","#37566e",12,5,true),  fachadaTex("#c9d4c2","#2f4f5e",9,4,false),
  fachadaTex("#dcc7ae","#33566e",13,6,true)
];


function camisaTex(tipo){
  return texCanvas(192,192,function(g,w,h){
    /* clubes fictícios da cidade estilizada: desenhos genéricos, sem escudo,
       patrocinador ou uniforme de clube real */
    var rotuloClube=null;
    if(tipo==="orla"){g.fillStyle="#00838f";g.fillRect(0,0,w,h);g.fillStyle="#e0f2f1";
      for(var i=0;i<4;i++){g.beginPath();g.ellipse(w/2,h*(0.24+i*0.2),w*0.62,h*0.055,0,0,Math.PI);g.fill();}
      rotuloClube="ORLA FC";}
    else if(tipo==="mare"){for(var j=0;j<8;j++){g.fillStyle=j%2?"#c6ff00":"#1a237e";g.fillRect(j*w/8,0,w/8,h);}
      rotuloClube="MARÉ FC";}
    else if(tipo==="porto"){g.fillStyle="#37474f";g.fillRect(0,0,w,h);
      g.fillStyle="#ef6c00";g.fillRect(0,h*0.42,w,h*0.2);
      g.fillStyle="#eceff1";g.fillRect(0,h*0.38,w,6);g.fillRect(0,h*0.62,w,6);
      rotuloClube="PORTO FC";}
    else if(tipo==="serra"){for(var qx=0;qx<6;qx++)for(var qy=0;qy<6;qy++){
        g.fillStyle=(qx+qy)%2?"#4a148c":"#f3e5f5";g.fillRect(qx*w/6,qy*h/6,w/6,h/6);}
      rotuloClube="SERRA FC";}
    else if(tipo==="cidade"){g.fillStyle="#ad1457";g.fillRect(0,0,w/2,h);
      g.fillStyle="#f9a825";g.fillRect(w/2,0,w/2,h);
      g.fillStyle="#263238";g.fillRect(w/2-5,0,10,h);
      rotuloClube="CIDADE FC";}
    if(rotuloClube){g.fillStyle="rgba(10,16,24,.82)";g.fillRect(0,h*0.66,w,30);
      g.fillStyle="#fff";g.font="900 21px Arial";g.textAlign="center";
      g.fillText(rotuloClube,w/2,h*0.66+22);}
    else{g.fillStyle=tipo;g.fillRect(0,0,w,h);
      g.fillStyle="rgba(255,255,255,.85)";g.fillRect(0,h*0.4,w,13);
      g.fillStyle="rgba(0,0,0,.35)";g.font="900 21px Arial";g.textAlign="center";
      g.fillText(pick(["ORLA FC","MARÉ FC","PORTO FC","SERRA FC","CIDADE FC"]),w/2,h*0.4+11);}
    /* gola, mangas e tecido */
    g.fillStyle="rgba(0,0,0,.32)";g.beginPath();g.ellipse(w/2,2,34,20,0,0,Math.PI);g.fill();
    g.fillStyle="rgba(255,255,255,.14)";g.fillRect(0,0,20,h);g.fillRect(w-20,0,20,h);
    for(var d=0;d<w;d+=3){g.fillStyle="rgba(0,0,0,.05)";g.fillRect(d,0,1,h);}
    for(var ruga=0;ruga<9;ruga++){
      var x=rand(8,w-8);
      var rg=g.createLinearGradient(x-9,0,x+9,0);
      rg.addColorStop(0,"rgba(0,0,0,0)");rg.addColorStop(0.5,"rgba(0,0,0,.14)");rg.addColorStop(1,"rgba(255,255,255,.07)");
      g.fillStyle=rg;g.fillRect(x-9,0,18,h);
    }
    /* escudo genérico e número */
    g.fillStyle="rgba(255,255,255,.94)";
    g.beginPath();g.moveTo(w*0.72-15,h*0.2);g.lineTo(w*0.72+15,h*0.2);g.lineTo(w*0.72+15,h*0.32);
    g.quadraticCurveTo(w*0.72,h*0.42,w*0.72-15,h*0.32);g.closePath();g.fill();
    g.strokeStyle="rgba(0,0,0,.55)";g.lineWidth=2.4;g.stroke();
    g.fillStyle="#123";g.font="900 19px Arial";g.textAlign="center";
    g.fillText(pick(["10","9","7","11","8"]),w*0.72,h*0.2+23);
    g.fillStyle="rgba(255,255,255,.55)";g.font="800 15px Arial";
    g.fillText("RIO·RJ",w/2,h*0.82);
  });
}
var CAMISAS=["orla","mare","porto","serra","cidade","#1565c0","#ef6c00","#2e7d32","#6a1b9a","#eceff1","#c62828","#00838f"].map(camisaTex);
var SOMZAO_TEX=texCanvas(384,192,function(g,w,h){
  g.fillStyle="#14181d";g.fillRect(0,0,w,h);
  for(var x=8;x<w;x+=11)for(var y=8;y<h;y+=11){
    g.fillStyle="rgba(255,255,255,.13)";g.beginPath();g.arc(x,y,2.1,0,7);g.fill();
  }
  g.fillStyle="#ff6d00";g.fillRect(0,0,w,13);g.fillRect(0,h-13,w,13);
  g.fillStyle="#fff";g.font="900 64px Arial";g.textAlign="center";g.fillText("SOMZÃO",w/2,h/2+26);
  g.fillStyle="rgba(255,255,255,.75)";g.font="700 17px Arial";
  g.fillText("CAIXA DO BAILE · FUNK 150 BPM",w/2,h-30);
  for(var b=0;b<4;b++){g.fillStyle="#2b3138";g.beginPath();g.arc(w/2-45+b*30,30,8,0,7);g.fill();
    g.strokeStyle="#ff6d00";g.lineWidth=2;g.stroke();}
});

function placaTex(texto,sub,cor){
  /* placa horizontal: cada palavra em sua linha, empilhada do topo,
     com fonte ajustada para caber sem cortar (ex.: FORTE / DE / COPACABANA) */
  var palavras=String(texto||"").split(/\s+/).filter(Boolean);
  var linhas=palavras.length?palavras:[""];
  var W=384,H=Math.max(120,64+linhas.length*62+(sub?44:0));
  return texCanvas(W,H,function(g,w,h){
    var pg=g.createLinearGradient(0,0,0,h);
    pg.addColorStop(0,cor||"#0d47a1");pg.addColorStop(1,"#10151c");
    g.fillStyle=pg;g.fillRect(0,0,w,h);
    salpicar(g,null,w,h,500,2,0.12,false);
    g.strokeStyle="#fff";g.lineWidth=7;g.strokeRect(8,8,w-16,h-16);
    g.fillStyle="#cfd8dc";
    [[22,22],[w-22,22],[22,h-22],[w-22,h-22]].forEach(function(pt){
      g.beginPath();g.arc(pt[0],pt[1],6,0,7);g.fill();
      g.strokeStyle="#607080";g.lineWidth=2;
      g.beginPath();g.moveTo(pt[0]-4,pt[1]);g.lineTo(pt[0]+4,pt[1]);g.stroke();});
    g.textAlign="center";g.textBaseline="middle";
    var areaTop=18,areaH=h-36-(sub?40:0),passo=areaH/linhas.length;
    linhas.forEach(function(palavra,i){
      var tam=Math.min(58,passo*0.82);
      g.font="900 "+tam+"px Arial";
      var larg=g.measureText(palavra).width;
      if(larg>w-56){tam=Math.max(15,tam*(w-56)/larg);g.font="900 "+tam+"px Arial";}
      g.fillStyle="#fff";
      g.fillText(palavra,w/2,areaTop+passo*(i+0.5));
    });
    if(sub){
      var tamSub=30;g.font="700 "+tamSub+"px Arial";
      var largSub=g.measureText(sub).width;
      if(largSub>w-56){tamSub=Math.max(13,tamSub*(w-56)/largSub);g.font="700 "+tamSub+"px Arial";}
      g.fillStyle="#ffd23f";g.fillText(sub,w/2,h-30);
    }
  });
}
function spriteTexto(texto,cor){
  var t=texCanvas(256,80,function(g,w,h){
    g.fillStyle="rgba(8,14,22,.82)";g.fillRect(6,10,w-12,h-20);
    g.strokeStyle=cor||"#ffd23f";g.lineWidth=4;g.strokeRect(6,10,w-12,h-20);
    g.fillStyle="#fff";g.font="900 34px Arial";g.textAlign="center";g.fillText(texto,w/2,55);
  });
  var s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));
  s.scale.set(1.5,0.47,1); s.renderOrder=20;
  return s;
}

/* ---------------- TEXTURAS PBR PROCEDURAIS (albedo + normal + roughness) ---------------- */
function canvasDe(w,h){var cv=document.createElement("canvas");cv.width=w;cv.height=h;return cv;}
function texturaDeCanvas(cv,srgb){
  var t=new THREE.CanvasTexture(cv);
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4;
  if(srgb)t.colorSpace=THREE.SRGBColorSpace;
  return t;
}
function normalDeAltura(cvH,forca){
  var w=cvH.width,h=cvH.height;
  var src=cvH.getContext("2d").getImageData(0,0,w,h).data;
  var alturas=new Float32Array(w*h);
  for(var i=0;i<w*h;i++)alturas[i]=src[i*4]/255;
  var cv=canvasDe(w,h),ctx=cv.getContext("2d"),img=ctx.createImageData(w,h),dst=img.data;
  for(var y=0;y<h;y++){
    var yCima=((y-1+h)%h)*w,yBaixo=((y+1)%h)*w,yMeio=y*w;
    for(var x=0;x<w;x++){
      var xEsq=(x-1+w)%w,xDir=(x+1)%w;
      var dx=(alturas[yMeio+xDir]-alturas[yMeio+xEsq])*forca;
      var dy=(alturas[yBaixo+x]-alturas[yCima+x])*forca;
      var inv=1/Math.sqrt(dx*dx+dy*dy+1),k=(yMeio+x)*4;
      dst[k]=(-dx*inv*0.5+0.5)*255;
      dst[k+1]=(dy*inv*0.5+0.5)*255;
      dst[k+2]=(inv*0.5+0.5)*255;
      dst[k+3]=255;
    }
  }
  ctx.putImageData(img,0,0);
  return texturaDeCanvas(cv,false);
}
/* desenhar(g,gh,gr,w,h): albedo, altura (cinza) e roughness (cinza) */
function materialTexturizado(w,h,desenhar,op){
  op=op||{};
  var cv=canvasDe(w,h),cvH=canvasDe(Math.max(32,w>>1),Math.max(32,h>>1)),
      cvR=canvasDe(Math.max(32,w>>1),Math.max(32,h>>1));
  var gh=cvH.getContext("2d"); gh.scale(cvH.width/w,cvH.height/h);
  gh.fillStyle="#808080"; gh.fillRect(0,0,w,h);
  var gr=cvR.getContext("2d"); gr.scale(cvR.width/w,cvR.height/h);
  var rv=Math.round((op.roughness===undefined?0.9:op.roughness)*255);
  gr.fillStyle="rgb("+rv+","+rv+","+rv+")"; gr.fillRect(0,0,w,h);
  desenhar(cv.getContext("2d"),gh,gr,w,h);
  var map=texturaDeCanvas(cv,true);
  var normal=normalDeAltura(cvH,op.forcaNormal===undefined?1.6:op.forcaNormal);
  var rough=texturaDeCanvas(cvR,false);
  var rep=op.repetir||[1,1];
  [map,normal,rough].forEach(function(t){t.repeat.set(rep[0],rep[1]);});
  var mat=new THREE.MeshStandardMaterial({map:map,normalMap:normal,roughnessMap:rough,
    roughness:1,metalness:op.metalness||0,normalScale:new THREE.Vector2(op.normalScale||0.75,op.normalScale||0.75),
    envMapIntensity:op.env===undefined?0.55:op.env});
  if(op.cor)mat.color.set(op.cor);
  return mat;
}
function clonarComRepeticao(mat,rx,ry){
  var m=mat.clone();
  ["map","normalMap","roughnessMap"].forEach(function(k){
    if(m[k]){m[k]=m[k].clone();m[k].needsUpdate=true;m[k].repeat.set(rx,ry);}
  });
  return m;
}
function salpicar(g,gh,w,h,n,tam,alfa,claro){
  n=Math.round(n*0.5);
  for(var i=0;i<n;i++){
    var x=rand(0,w),y=rand(0,h),t=rand(1,tam);
    g.fillStyle=claro?"rgba(255,255,255,"+rand(0.03,alfa)+")":"rgba(0,0,0,"+rand(0.03,alfa)+")";
    g.fillRect(x,y,t,t);
    if(gh){var v=randi(70,190);gh.fillStyle="rgb("+v+","+v+","+v+")";gh.fillRect(x,y,t,t);}
  }
}
function manchas(g,w,h,n,cor,alfaMax,raioMax){
  n=Math.max(2,Math.round(n*0.62));
  for(var i=0;i<n;i++){
    var x=rand(0,w),y=rand(0,h),r=rand(12,raioMax||90);
    var gr=g.createRadialGradient(x,y,0,x,y,r);
    gr.addColorStop(0,cor.replace("A",String(rand(0.03,alfaMax))));
    gr.addColorStop(1,cor.replace("A","0"));
    g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();
  }
}
function rachaduras(g,gh,w,h,n,cor){
  g.strokeStyle=cor||"rgba(15,15,18,.55)"; if(gh)gh.strokeStyle="#2a2a2a";
  for(var i=0;i<n;i++){
    var x=rand(0,w),y=rand(0,h);
    g.lineWidth=rand(0.7,1.8); if(gh)gh.lineWidth=g.lineWidth;
    g.beginPath();g.moveTo(x,y); if(gh){gh.beginPath();gh.moveTo(x,y);}
    var seg=randi(4,9);
    for(var j=0;j<seg;j++){x+=rand(-34,34);y+=rand(-34,34);g.lineTo(x,y);if(gh)gh.lineTo(x,y);}
    g.stroke(); if(gh)gh.stroke();
  }
}
var MAT_ASFALTO=materialTexturizado(384,384,function(g,gh,gr,w,h){
  g.fillStyle="#33373d";g.fillRect(0,0,w,h);
  manchas(g,w,h,26,"rgba(18,20,24,A)",0.32,150); manchas(g,w,h,16,"rgba(120,128,138,A)",0.16,110);
  salpicar(g,gh,w,h,5200,2.6,0.24,true); salpicar(g,gh,w,h,4200,2.2,0.3,false);
  for(var i=0;i<7;i++){ /* remendos */
    var x=rand(0,w-120),y=rand(0,h-80),pw=rand(60,150),ph=rand(36,90);
    g.fillStyle="rgba(22,25,29,.75)";g.fillRect(x,y,pw,ph);
    g.strokeStyle="rgba(0,0,0,.6)";g.strokeRect(x,y,pw,ph);
    gr.fillStyle="#9a9a9a";gr.fillRect(x,y,pw,ph);
  }
  rachaduras(g,gh,w,h,15);
  gr.fillStyle="rgba(70,70,70,.5)"; /* trilhas de pneu mais lisas */
  gr.fillRect(0,h*0.3,w,h*0.09);gr.fillRect(0,h*0.62,w,h*0.09);
},{roughness:0.94,repetir:[6,6],forcaNormal:1.3,normalScale:0.55});
var MAT_PEDRA_PORT=materialTexturizado(384,384,function(g,gh,gr,w,h){
  g.fillStyle="#5c574e";g.fillRect(0,0,w,h); gh.fillStyle="#3a3a3a";gh.fillRect(0,0,w,h);
  var cel=32;
  for(var y=0;y<h/cel;y++)for(var x=0;x<w/cel;x++){
    var escuro=Math.random()<0.24;
    var base=escuro?randi(38,58):randi(196,232);
    g.fillStyle="rgb("+base+","+Math.round(base*0.97)+","+Math.round(base*0.9)+")";
    var m=rand(1.5,3.2);
    g.fillRect(x*cel+m,y*cel+m,cel-2*m,cel-2*m);
    var v=randi(150,215);gh.fillStyle="rgb("+v+","+v+","+v+")";
    gh.fillRect(x*cel+m,y*cel+m,cel-2*m,cel-2*m);
  }
  salpicar(g,null,w,h,2600,2,0.16,false);
  manchas(g,w,h,12,"rgba(70,64,50,A)",0.2,120);
},{roughness:0.9,repetir:[8,8],forcaNormal:2.2,normalScale:0.8});
var MAT_CALCADAO=materialTexturizado(512,256,function(g,gh,gr,w,h){
  g.fillStyle="#ddd6c6";g.fillRect(0,0,w,h); gh.fillStyle="#909090";gh.fillRect(0,0,w,h);
  var cel=16;
  for(var y=0;y<h/cel;y++)for(var x=0;x<w/cel;x++){
    var v=randi(198,234);
    g.fillStyle="rgb("+v+","+Math.round(v*0.96)+","+Math.round(v*0.88)+")";
    g.fillRect(x*cel+1,y*cel+1,cel-2,cel-2);
  }
  g.strokeStyle="#22252a";g.lineCap="round";
  gh.strokeStyle="#4a4a4a";
  for(var linha=0;linha<3;linha++){
    g.lineWidth=21;gh.lineWidth=21;g.beginPath();gh.beginPath();
    for(var px=0;px<=w;px+=6){
      var py=34+linha*88+Math.sin(px/w*Math.PI*2)*17;
      if(px===0){g.moveTo(px,py);gh.moveTo(px,py);}else{g.lineTo(px,py);gh.lineTo(px,py);}
    }
    g.stroke();gh.stroke();
  }
  salpicar(g,null,w,h,2200,2,0.14,false);
},{roughness:0.88,repetir:[84,3],forcaNormal:1.8,normalScale:0.7});
var MAT_CONCRETO=materialTexturizado(320,320,function(g,gh,gr,w,h){
  g.fillStyle="#b4b8ba";g.fillRect(0,0,w,h);
  manchas(g,w,h,20,"rgba(90,96,100,A)",0.22,130); manchas(g,w,h,10,"rgba(230,232,230,A)",0.2,90);
  salpicar(g,gh,w,h,4200,2.2,0.16,true); salpicar(g,gh,w,h,3200,2,0.18,false);
  g.strokeStyle="rgba(70,74,78,.5)";g.lineWidth=2;
  g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.moveTo(w/2,0);g.lineTo(w/2,h);g.stroke();
  rachaduras(g,gh,w,h,6,"rgba(60,64,68,.5)");
  for(var i=0;i<12;i++){var x=rand(0,w);g.fillStyle="rgba(80,84,86,"+rand(0.05,0.16)+")";
    g.fillRect(x,rand(0,h*0.4),rand(3,9),rand(50,190));} /* escorrimento */
},{roughness:0.95,repetir:[2,2],forcaNormal:1.2,normalScale:0.5});
var MAT_ROCHA=materialTexturizado(384,384,function(g,gh,gr,w,h){
  g.fillStyle="#6d7268";g.fillRect(0,0,w,h);
  manchas(g,w,h,34,"rgba(52,58,50,A)",0.4,160); manchas(g,w,h,22,"rgba(150,152,140,A)",0.3,120);
  manchas(g,w,h,16,"rgba(64,96,58,A)",0.34,110);
  salpicar(g,gh,w,h,6500,3.2,0.26,true); salpicar(g,gh,w,h,6500,3,0.3,false);
  rachaduras(g,gh,w,h,22,"rgba(30,34,30,.6)");
},{roughness:1,repetir:[5,5],forcaNormal:2.6,normalScale:0.95});
var MAT_AREIA=materialTexturizado(384,384,function(g,gh,gr,w,h){
  g.fillStyle="#ecd9a8";g.fillRect(0,0,w,h);
  manchas(g,w,h,18,"rgba(205,175,115,A)",0.3,150); manchas(g,w,h,12,"rgba(250,240,205,A)",0.3,120);
  salpicar(g,gh,w,h,9000,1.9,0.2,true); salpicar(g,gh,w,h,6000,1.7,0.16,false);
  g.strokeStyle="rgba(190,160,100,.35)";gh.strokeStyle="#a8a8a8";
  for(var i=0;i<16;i++){var y=i*h/16+rand(-4,4);g.lineWidth=3;gh.lineWidth=3;
    g.beginPath();gh.beginPath();
    for(var px=0;px<=w;px+=16){var py=y+Math.sin(px*0.05+i)*3;
      if(px===0){g.moveTo(px,py);gh.moveTo(px,py);}else{g.lineTo(px,py);gh.lineTo(px,py);}}
    g.stroke();gh.stroke();}
},{roughness:0.96,repetir:[60,3],forcaNormal:1.1,normalScale:0.45});
var MAT_GRAMA=materialTexturizado(384,384,function(g,gh,gr,w,h){
  g.fillStyle="#477c3e";g.fillRect(0,0,w,h);
  manchas(g,w,h,24,"rgba(38,84,36,A)",0.4,150); manchas(g,w,h,16,"rgba(116,160,74,A)",0.32,110);
  manchas(g,w,h,8,"rgba(140,118,74,A)",0.22,80);
  for(var i=0;i<5200;i++){
    var x=rand(0,w),y=rand(0,h);
    g.strokeStyle="rgba("+randi(52,110)+","+randi(130,185)+","+randi(48,84)+",.75)";
    g.lineWidth=1.3;g.beginPath();g.moveTo(x,y);g.lineTo(x+rand(-3,3),y-rand(3,8));g.stroke();
    if(i%3===0){var v=randi(120,200);gh.fillStyle="rgb("+v+","+v+","+v+")";gh.fillRect(x,y,1.6,4);}
  }
},{roughness:1,repetir:[26,6],forcaNormal:1.4,normalScale:0.55});
var MAT_TIJOLO=materialTexturizado(384,384,function(g,gh,gr,w,h){
  g.fillStyle="#9a8f82";g.fillRect(0,0,w,h);gh.fillStyle="#555";gh.fillRect(0,0,w,h);
  var bh=32,bw=96;
  for(var linha=0;linha<h/bh;linha++){
    var off=(linha%2)*bw/2;
    for(var x=-1;x<w/bw+1;x++){
      var r=randi(138,178),gg=randi(74,98),b=randi(56,74);
      g.fillStyle="rgb("+r+","+gg+","+b+")";
      g.fillRect(x*bw+off+3,linha*bh+3,bw-6,bh-6);
      var v=randi(150,205);gh.fillStyle="rgb("+v+","+v+","+v+")";
      gh.fillRect(x*bw+off+3,linha*bh+3,bw-6,bh-6);
    }
  }
  salpicar(g,null,w,h,3000,2.2,0.18,false);
  manchas(g,w,h,10,"rgba(60,44,36,A)",0.24,120);
},{roughness:0.96,repetir:[4,2],forcaNormal:2.4,normalScale:0.85});
var MAT_GRAFITE=materialTexturizado(768,192,function(g,gh,gr,w,h){
  g.fillStyle="#a49a8c";g.fillRect(0,0,w,h);
  manchas(g,w,h,18,"rgba(80,74,64,A)",0.3,140);
  salpicar(g,gh,w,h,4200,2.4,0.18,false);
  g.strokeStyle="rgba(70,66,60,.55)";g.lineWidth=3;
  for(var x=0;x<=w;x+=128){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
  var cores=["#e53935","#1e88e5","#fdd835","#43a047","#8e24aa","#fb8c00","#00acc1","#ec407a"];
  for(var i=0;i<9;i++){ /* letras de grafite fictícias */
    var cx=60+i*108+rand(-14,14),cy=h*rand(0.42,0.62),r=rand(30,52);
    g.fillStyle=pick(cores);g.strokeStyle="rgba(20,20,26,.85)";g.lineWidth=5;
    g.beginPath();
    for(var a=0;a<=6.4;a+=0.5){
      var rr=r*(0.72+0.34*Math.sin(a*3+i));
      var px=cx+Math.cos(a)*rr,py=cy+Math.sin(a)*rr*0.78;
      if(a===0)g.moveTo(px,py);else g.lineTo(px,py);
    }
    g.closePath();g.fill();g.stroke();
    g.fillStyle="rgba(255,255,255,.75)";
    g.beginPath();g.arc(cx-r*0.3,cy-r*0.34,r*0.16,0,7);g.fill();
  }
  g.fillStyle="rgba(20,20,26,.8)";g.font="900 30px Arial";
  g.fillText("RIO",rand(30,w-120),h-24);
},{roughness:0.95,repetir:[3,1],forcaNormal:1.2,normalScale:0.5});
var MAT_MADEIRA=materialTexturizado(384,384,function(g,gh,gr,w,h){
  g.fillStyle="#7d5636";g.fillRect(0,0,w,h);
  for(var pI=0;pI<4;pI++){
    var y0=pI*h/4;
    g.fillStyle="rgba("+randi(105,140)+","+randi(70,94)+","+randi(42,58)+",.55)";
    g.fillRect(0,y0,w,h/4);
    for(var i=0;i<26;i++){
      g.strokeStyle="rgba(60,38,20,"+rand(0.12,0.34)+")";g.lineWidth=rand(0.8,2.2);
      var yy=y0+rand(4,h/4-4);g.beginPath();g.moveTo(0,yy);
      g.bezierCurveTo(w*0.3,yy+rand(-4,4),w*0.7,yy+rand(-4,4),w,yy+rand(-3,3));g.stroke();
      gh.strokeStyle="#666";gh.lineWidth=1.4;gh.beginPath();gh.moveTo(0,yy);gh.lineTo(w,yy);gh.stroke();
    }
    g.fillStyle="rgba(30,20,12,.8)";g.fillRect(0,y0,w,3);
    gh.fillStyle="#333";gh.fillRect(0,y0,w,3);
  }
},{roughness:0.85,repetir:[2,2],forcaNormal:1.6,normalScale:0.6});
var MAT_TELHA=materialTexturizado(384,384,function(g,gh,gr,w,h){
  g.fillStyle="#8a4a34";g.fillRect(0,0,w,h);
  var th=42,tw=48;
  for(var linha=0;linha<h/th+1;linha++)for(var x=0;x<w/tw;x++){
    var r=randi(140,186),gg=randi(76,104),b=randi(52,72);
    var grad=g.createLinearGradient(x*tw,0,(x+1)*tw,0);
    grad.addColorStop(0,"rgb("+Math.round(r*0.62)+","+Math.round(gg*0.62)+","+Math.round(b*0.62)+")");
    grad.addColorStop(0.5,"rgb("+r+","+gg+","+b+")");
    grad.addColorStop(1,"rgb("+Math.round(r*0.55)+","+Math.round(gg*0.55)+","+Math.round(b*0.55)+")");
    g.fillStyle=grad;g.fillRect(x*tw,linha*th,tw,th+8);
    var hg=gh.createLinearGradient(x*tw,0,(x+1)*tw,0);
    hg.addColorStop(0,"#3c3c3c");hg.addColorStop(0.5,"#d8d8d8");hg.addColorStop(1,"#343434");
    gh.fillStyle=hg;gh.fillRect(x*tw,linha*th,tw,th+8);
    g.fillStyle="rgba(40,22,16,.55)";g.fillRect(x*tw,linha*th+th-3,tw,4);
  }
  salpicar(g,null,w,h,1800,2.2,0.16,false);
},{roughness:0.92,repetir:[5,5],forcaNormal:2.4,normalScale:0.85});
var MAT_TECIDO=materialTexturizado(256,256,function(g,gh,gr,w,h){
  g.fillStyle="#f2f2f2";g.fillRect(0,0,w,h);
  for(var i=0;i<w;i+=3){
    g.fillStyle="rgba(0,0,0,"+rand(0.03,0.09)+")";g.fillRect(i,0,1,h);g.fillRect(0,i,w,1);
    gh.fillStyle=i%6?"#8a8a8a":"#6e6e6e";gh.fillRect(i,0,1,h);gh.fillRect(0,i,w,1);
  }
  manchas(g,w,h,8,"rgba(120,120,120,A)",0.1,90);
},{roughness:0.92,repetir:[3,3],forcaNormal:1.1,normalScale:0.35});
var MAT_PELE=materialTexturizado(256,256,function(g,gh,gr,w,h){
  g.fillStyle="#ffffff";g.fillRect(0,0,w,h);
  manchas(g,w,h,16,"rgba(190,150,130,A)",0.13,80);
  salpicar(g,gh,w,h,2600,1.6,0.07,false);
},{roughness:0.58,repetir:[2,2],forcaNormal:0.7,normalScale:0.22,env:0.4});
var TEX_GRADE=texCanvas(256,256,function(g,w,h){
  g.clearRect(0,0,w,h);
  g.strokeStyle="rgba(38,44,50,.96)";g.lineWidth=5;
  for(var i=-h;i<w+h;i+=26){
    g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.stroke();
    g.beginPath();g.moveTo(i+h,0);g.lineTo(i,h);g.stroke();
  }
});
TEX_GRADE.wrapS=TEX_GRADE.wrapT=THREE.RepeatWrapping;
var MAT_GRADE=new THREE.MeshStandardMaterial({map:TEX_GRADE,transparent:true,alphaTest:0.35,
  side:THREE.DoubleSide,roughness:0.45,metalness:0.75});
var MAT={
  concreto:MAT_CONCRETO,
  asfalto:MAT_ASFALTO,
  pedra:MAT_ROCHA,
  tijolo:MAT_TIJOLO,
  grafite:MAT_GRAFITE,
  madeira:MAT_MADEIRA,
  telha:MAT_TELHA,
  verde:new THREE.MeshStandardMaterial({color:0x2e7d43,roughness:1}),
  verdeEscuro:new THREE.MeshStandardMaterial({color:0x1e5c30,roughness:1}),
  tronco:clonarComRepeticao(MAT_MADEIRA,1,3),
  metal:new THREE.MeshStandardMaterial({color:0xaab4bc,roughness:0.28,metalness:0.92,envMapIntensity:1.1}),
  metalEscuro:new THREE.MeshStandardMaterial({color:0x2b3138,roughness:0.42,metalness:0.82,envMapIntensity:0.9}),
  branco:new THREE.MeshStandardMaterial({color:0xf4f6f8,roughness:0.55,envMapIntensity:0.6}),
  preto:new THREE.MeshStandardMaterial({color:0x14181d,roughness:0.62,envMapIntensity:0.5}),
  azulLivreto:new THREE.MeshStandardMaterial({color:0x1b4fe0,roughness:0.42,emissive:0x0a2a8a,emissiveIntensity:0.55,envMapIntensity:0.7}),
  paginas:new THREE.MeshStandardMaterial({color:0xf7f3e2,roughness:0.9}),
  vidro:new THREE.MeshStandardMaterial({color:0x9fd4e8,roughness:0.07,metalness:0,transparent:true,opacity:0.58,
    envMapIntensity:1.5})
};
MAT.tronco.color.set(0x8a6a4a);
/* CTPS explosiva: capa azul recortada da arte enviada (mão com a carteira),
   com brasão e texto da própria imagem; a mesma capa vai no livreto
   arremessado e no item coletável no chão. */
var TEX_CTPS=new THREE.TextureLoader().load("data:image/webp;base64,"+
  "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");
TEX_CTPS.colorSpace=THREE.SRGBColorSpace;
TEX_CTPS.anisotropy=4;
var TEX_CTPS_VERSO=TEX_CTPS;
var MAT_CTPS_CAPA=new THREE.MeshStandardMaterial({map:TEX_CTPS,roughness:0.42,
  emissive:0x0a2a8a,emissiveIntensity:0.32,envMapIntensity:0.7});
var MAT_CTPS_VERSO=new THREE.MeshStandardMaterial({map:TEX_CTPS_VERSO,roughness:0.42,
  emissive:0x0a2a8a,emissiveIntensity:0.32,envMapIntensity:0.7});
function criarModeloCTPS(w,h,d){
  var g=new THREE.Group();
  var corpo=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
    [MAT.azulLivreto,MAT.paginas,MAT_CTPS_CAPA,MAT_CTPS_VERSO,MAT.paginas,MAT.azulLivreto]);
  corpo.castShadow=true;corpo.receiveShadow=true;g.add(corpo);
  var paginas=caixa(w*0.92,h*0.72,d*0.94,MAT.paginas,w*0.045,0,0);
  paginas.castShadow=false;g.add(paginas);
  var lombada=caixa(w*0.1,h*1.04,d,MAT.azulLivreto,-w*0.47,0,0);
  g.add(lombada);
  return g;
}

function caixa(w,h,d,mat,x,y,z,ry){
  var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x||0,y||0,z||0); if(ry)m.rotation.y=ry;
  m.castShadow=true; m.receiveShadow=true;
  return m;
}
function cil(rt,rb,h,mat,x,y,z,seg){
  var m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||12),mat);
  m.position.set(x||0,y||0,z||0); m.castShadow=true; m.receiveShadow=true;
  return m;
}


/* ---------------- QUALIDADE, PBR, CÉU FÍSICO E PÓS-PROCESSAMENTO ---------------- */
var SENS=1, OLHAR={x:0,y:0}, PART_MULT=1, FOG_FAR=860, PR_ATUAL=1;
/* Só dois níveis: BAIXA bem leve/fluida e NORMAL com gráficos melhores,
   sem exigir placa de vídeo dedicada (sem SSAO/bloom pesados).
   NITIDEZ: pr é o teto de pixelRatio (limitado também pelo DPR real da tela
   e por um teto de pixels totais em pixelRatioSeguro). BAIXA antiga usava
   0.65: o canvas nascia menor que a tela e o CSS esticava — visão turva.
   Agora BAIXA vai até 1.5 e NORMAL até 2.0, sempre nítido; a leveza vem de
   sombras desligadas, névoa/LOD mais curtos e menos partículas, não de
   borrar a imagem. */
var EH_APK=(location.protocol==="file:")||/; wv\)/.test(navigator.userAgent||"");
var EH_CELULAR=("ontouchstart" in window)||EH_APK;
var QUALIDADES={
  /* BAIXA (alvo Redmi Note 13, tela 2400x1080): teto ~1,15 megapixel
     renderizado (~1600x720 em paisagem) com upscale limpo e HUD nítido;
     sombras dinâmicas desligadas, névoa curta, entidades/áudio com teto. */
  baixa: {pr:1.85,sombra:512, sombraRaio:56,composer:false,ssao:0,amostras:0,bloom:0,fogFar:500,part:0.25,aniso:4,lod:0.45,maxPixels:1150000,maxPed:18,maxCarros:12,maxMotos:4,maxAnimais:8,tetoInimigos:9, tetoFontes:12},
  normal:{pr:2.0, sombra:1024,sombraRaio:88,composer:true, ssao:0,amostras:0,bloom:0,fogFar:800,part:0.8, aniso:8,lod:0.85,maxPixels:2600000,maxPed:38,maxCarros:24,maxMotos:6,maxAnimais:14,tetoInimigos:15,tetoFontes:24}
};
G.qualidade=(function(){
  /* escolha manual do jogador (menu/pausa) manda, inclusive no APK */
  try{
    var salva=localStorage.getItem("hellQualidade");
    if(salva==="baixa"||salva==="normal")return salva;
  }catch(e){}
  try{
    var gl=renderer.getContext();
    var ext=gl.getExtension("WEBGL_debug_renderer_info");
    var nome=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):"";
    if(/swiftshader|llvmpipe|software|angle \(google/i.test(nome))return "baixa";
  }catch(e){}
  /* APK (WebView) e celular começam em BAIXA: nítida, mas leve e fluida.
     NORMAL continua a um toque na tela inicial/pausa para aparelhos fortes. */
  if(EH_CELULAR)return "baixa";
  return "normal";
})();
var Q=QUALIDADES[G.qualidade];
/* ambiente PBR: reflexos neutros para vidro, metal, pintura de carro e poças */
scene.environmentIntensity=0.34;
var ambientePBRpronto=false;
function garantirAmbientePBR(){
  if(ambientePBRpronto)return;
  ambientePBRpronto=true;
  try{
    var pmrem=new THREE.PMREMGenerator(renderer);
    scene.environment=pmrem.fromScene(new THREE.RoomEnvironment(),0.04).texture;
    scene.traverse(function(o){
      if(o.material){var ms=Array.isArray(o.material)?o.material:[o.material];
        ms.forEach(function(m){m.needsUpdate=true;});}
    });
  }catch(e){}
}
/* céu físico com nuvens volumétricas do shader */
var ceuFisico=new THREE.Sky();
ceuFisico.scale.setScalar(3000);
ceuFisico.material.uniforms.turbidity.value=5.5;
ceuFisico.material.uniforms.rayleigh.value=1.6;
ceuFisico.material.uniforms.mieCoefficient.value=0.004;
ceuFisico.material.uniforms.mieDirectionalG.value=0.85;
ceuFisico.material.uniforms.cloudCoverage.value=0.32;
ceuFisico.material.uniforms.cloudDensity.value=0.42;
scene.add(ceuFisico);
/* brilho do sol e disco da lua */
var texBrilho=texCanvas(128,128,function(g){
  var gr=g.createRadialGradient(64,64,0,64,64,62);
  gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(0.25,"rgba(255,240,200,.55)");
  gr.addColorStop(1,"rgba(255,240,200,0)");g.fillStyle=gr;g.fillRect(0,0,128,128);
});
var solSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texBrilho,color:0xffe9b0,transparent:true,
  opacity:0.9,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
solSprite.scale.set(340,340,1); scene.add(solSprite);
var luaSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texBrilho,color:0xdfe9ff,transparent:true,
  opacity:0,depthWrite:false,fog:false}));
luaSprite.scale.set(90,90,1); scene.add(luaSprite);

/* SSAO (oclusão de ambiente por profundidade) + FXAA + gradação cinematográfica */
var ShaderSSAO={
  uniforms:{
    tDiffuse:{value:null}, tDepth:{value:null},
    cameraNear:{value:0.08}, cameraFar:{value:4200},
    resolution:{value:new THREE.Vector2(1280,720)},
    projInv:{value:new THREE.Matrix4()}, proj:{value:new THREE.Matrix4()},
    aoStrength:{value:0.8}, aoSamples:{value:10}, aoRadius:{value:0.95},
    usarFxaa:{value:1}, usarGrade:{value:1},
    vignette:{value:0.3}, saturation:{value:1.13}, contrast:{value:1.055}, time:{value:0}
  },
  vertexShader:"varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
  fragmentShader:[
    "uniform sampler2D tDiffuse; uniform sampler2D tDepth;",
    "uniform float cameraNear,cameraFar,aoStrength,aoSamples,aoRadius,vignette,saturation,contrast,time,usarFxaa,usarGrade;",
    "uniform vec2 resolution; uniform mat4 projInv,proj;",
    "varying vec2 vUv;",
    "float lerProf(vec2 uv){return texture2D(tDepth,uv).x;}",
    "vec3 posVisao(vec2 uv,float prof){",
    "  vec4 clip=vec4(uv*2.0-1.0,prof*2.0-1.0,1.0);",
    "  vec4 v=projInv*clip; return v.xyz/v.w;}",
    "float luma(vec3 c){return dot(c,vec3(0.299,0.587,0.114));}",
    "vec3 fxaa(vec2 uv){",
    "  vec2 rcp=1.0/resolution;",
    "  vec3 rgbNW=texture2D(tDiffuse,uv+vec2(-1.0,-1.0)*rcp).rgb;",
    "  vec3 rgbNE=texture2D(tDiffuse,uv+vec2( 1.0,-1.0)*rcp).rgb;",
    "  vec3 rgbSW=texture2D(tDiffuse,uv+vec2(-1.0, 1.0)*rcp).rgb;",
    "  vec3 rgbSE=texture2D(tDiffuse,uv+vec2( 1.0, 1.0)*rcp).rgb;",
    "  vec3 rgbM =texture2D(tDiffuse,uv).rgb;",
    "  float lNW=luma(rgbNW),lNE=luma(rgbNE),lSW=luma(rgbSW),lSE=luma(rgbSE),lM=luma(rgbM);",
    "  float lMin=min(lM,min(min(lNW,lNE),min(lSW,lSE)));",
    "  float lMax=max(lM,max(max(lNW,lNE),max(lSW,lSE)));",
    "  if(lMax-lMin<max(0.0312,lMax*0.125))return rgbM;",
    "  vec2 dir=vec2(-((lNW+lNE)-(lSW+lSE)),((lNW+lSW)-(lNE+lSE)));",
    "  float dirReduce=max((lNW+lNE+lSW+lSE)*0.03125,0.0078125);",
    "  float rcpMin=1.0/(min(abs(dir.x),abs(dir.y))+dirReduce);",
    "  dir=clamp(dir*rcpMin,vec2(-8.0),vec2(8.0))*rcp;",
    "  vec3 rgbA=0.5*(texture2D(tDiffuse,uv+dir*(1.0/3.0-0.5)).rgb+texture2D(tDiffuse,uv+dir*(2.0/3.0-0.5)).rgb);",
    "  vec3 rgbB=rgbA*0.5+0.25*(texture2D(tDiffuse,uv+dir*-0.5).rgb+texture2D(tDiffuse,uv+dir*0.5).rgb);",
    "  float lB=luma(rgbB);",
    "  return (lB<lMin||lB>lMax)?rgbA:rgbB;}",
    "void main(){",
    "  vec3 cor=usarFxaa>0.5?fxaa(vUv):texture2D(tDiffuse,vUv).rgb;",
    "  float prof=lerProf(vUv);",
    "  if(aoStrength>0.001&&prof<0.99995){",
    "    vec3 pos=posVisao(vUv,prof);",
    "    vec2 px=1.0/resolution;",
    "    vec3 pR=posVisao(vUv+vec2(px.x,0.0),lerProf(vUv+vec2(px.x,0.0)));",
    "    vec3 pL=posVisao(vUv-vec2(px.x,0.0),lerProf(vUv-vec2(px.x,0.0)));",
    "    vec3 pU=posVisao(vUv+vec2(0.0,px.y),lerProf(vUv+vec2(0.0,px.y)));",
    "    vec3 pD=posVisao(vUv-vec2(0.0,px.y),lerProf(vUv-vec2(0.0,px.y)));",
    "    vec3 dx=(abs(pR.z-pos.z)<abs(pos.z-pL.z))?(pR-pos):(pos-pL);",
    "    vec3 dy=(abs(pU.z-pos.z)<abs(pos.z-pD.z))?(pU-pos):(pos-pD);",
    "    vec3 normal=normalize(cross(dx,dy));",
    "    if(normal.z<0.0)normal=-normal;",
    "    float ruido=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);",
    "    float ang=ruido*6.28318;",
    "    vec3 up=abs(normal.y)<0.92?vec3(0.0,1.0,0.0):vec3(1.0,0.0,0.0);",
    "    vec3 t0=normalize(cross(up,normal)); vec3 b0=cross(normal,t0);",
    "    vec3 tang=t0*cos(ang)+b0*sin(ang); vec3 bitan=-t0*sin(ang)+b0*cos(ang);",
    "    float oclusao=0.0;",
    "    for(int i=0;i<16;i++){",
    "      float fi=float(i); if(fi>=aoSamples)break;",
    "      float t=(fi+0.5)/16.0; float phi=fi*2.39996; float r=sqrt(t);",
    "      vec3 k=vec3(cos(phi)*r,sin(phi)*r,sqrt(max(0.0,1.0-t)));",
    "      k*=mix(0.22,1.0,t);",
    "      vec3 amostra=pos+(tang*k.x+bitan*k.y+normal*k.z)*aoRadius;",
    "      vec4 clip=proj*vec4(amostra,1.0);",
    "      vec2 uv2=clip.xy/clip.w*0.5+0.5;",
    "      if(uv2.x<0.0||uv2.x>1.0||uv2.y<0.0||uv2.y>1.0)continue;",
    "      float prof2=lerProf(uv2); if(prof2>=0.99995)continue;",
    "      vec3 pos2=posVisao(uv2,prof2);",
    "      float alcance=smoothstep(0.0,1.0,aoRadius/max(0.001,abs(pos.z-pos2.z)));",
    "      oclusao+=(pos2.z>=amostra.z+0.035?1.0:0.0)*alcance;",
    "    }",
    "    float fade=clamp(1.0-(-pos.z)/170.0,0.0,1.0);",
    "    float ao=1.0-aoStrength*fade*(oclusao/max(1.0,aoSamples));",
    "    cor*=clamp(ao,0.32,1.0);",
    "  }",
    "  if(usarGrade>0.5){",
    "    float l=luma(cor);",
    "    cor=mix(vec3(l),cor,saturation);",
    "    cor=(cor-0.5)*contrast+0.5;",
    "    cor+=vec3(0.0,0.008,0.026)*(1.0-clamp(l,0.0,1.0));",
    "    cor+=vec3(0.02,0.008,0.0)*clamp(l,0.0,1.0)*clamp(l,0.0,1.0);",
    "    float vig=smoothstep(1.25,0.45,length(vUv-0.5)*1.65);",
    "    cor*=mix(1.0-vignette,1.0,vig);",
    "  }",
    "  gl_FragColor=vec4(cor,1.0);",
    "}"
  ].join("\n")
};
var composer=null, ssaoPass=null, bloomPass=null, renderPassPos=null;
/* Pós-processamento com autoteste por efeito.
   Causa da tela preta acima de BAIXA: o EffectComposer clona o render target e
   o clone COMPARTILHA a mesma DepthTexture. O passe de SSAO/FXAA amostava essa
   textura de profundidade enquanto ela também estava anexada como depth do
   framebuffer de destino (feedback loop) — GPUs rígidas invalidam o desenho
   inteiro e a tela fica preta; BAIXA não usa composer, por isso funcionava.
   Correção: só o buffer da cena (onde o RenderPass desenha) tem DepthTexture;
   o buffer de destino do shader tem depth comum. Além disso, cada efeito
   (base, shader, FXAA, SSAO, bloom, HalfFloat) é testado renderizando uma
   cena de teste e lendo os pixels: o que falhar é desligado sozinho, mantendo
   resolução, sombras e distância do nível escolhido. */
var POST={
  testado:false,halfTestado:false,composerOk:true,shaderOk:true,fxaaOk:true,
  ssaoOk:true,bloomOk:true,halfFloatOk:false,usarComposer:false,
  ceuOk:true,sombraOk:true,ambienteOk:true,
  pacotes:{},ativo:null,vigia:0,vigiaAmostras:0,avisoTimer:0,avisosMostrados:{}
};
function mostrarAvisoGrafico(txt){
  var el=document.getElementById("avisoGrafico");
  if(!el||!txt||POST.avisosMostrados[txt])return;
  POST.avisosMostrados[txt]=true;
  el.textContent=txt; el.style.opacity=1;
  clearTimeout(POST.avisoTimer);
  POST.avisoTimer=setTimeout(function(){el.style.opacity=0;},7000);
}
function criarPacotePos(tipo){
  var w=Math.max(2,window.innerWidth),h=Math.max(2,window.innerHeight);
  var rt=new THREE.WebGLRenderTarget(w,h,{
    type:tipo==="half"?THREE.HalfFloatType:THREE.UnsignedByteType,
    depthBuffer:true,stencilBuffer:false});
  rt.texture.name="OperacaoRio.pos."+tipo;
  rt.depthTexture=new THREE.DepthTexture(w,h);
  var comp=new THREE.EffectComposer(renderer,rt);
  /* o clone (buffer da cena) fica com a DepthTexture; o destino do shader, sem ela */
  comp.writeBuffer.depthTexture=null;
  var bufferCena=comp.readBuffer;
  var rp=new THREE.RenderPass(scene,camera);
  var ssao=new THREE.ShaderPass(ShaderSSAO);
  ssao.uniforms.tDepth.value=bufferCena.depthTexture;
  var bloom=new THREE.UnrealBloomPass(new THREE.Vector2(w,h),0.34,0.55,0.82);
  var saida=new THREE.OutputPass();
  comp.addPass(rp);comp.addPass(ssao);comp.addPass(bloom);comp.addPass(saida);
  return {tipo:tipo,composer:comp,renderPass:rp,ssao:ssao,bloom:bloom,
          output:saida,bufferCena:bufferCena};
}
function descartarPacotePos(pacote){
  try{
    pacote.composer.renderTarget1.dispose();
    pacote.composer.renderTarget2.dispose();
    if(pacote.bloom.dispose)pacote.bloom.dispose();
    if(pacote.ssao.dispose)pacote.ssao.dispose();
  }catch(e){}
}
function ativarPacotePos(pacote){
  POST.ativo=pacote||null;
  composer=pacote?pacote.composer:null;
  ssaoPass=pacote?pacote.ssao:null;
  bloomPass=pacote?pacote.bloom:null;
  renderPassPos=pacote?pacote.renderPass:null;
  if(composer&&composer.readBuffer!==pacote.bufferCena)composer.swapBuffers();
}
var cenaTestePos=null,cameraTestePos=null;
function garantirCenaTestePos(){
  if(cenaTestePos)return;
  cenaTestePos=new THREE.Scene();
  cenaTestePos.background=new THREE.Color(0x3d7ea6);
  cenaTestePos.add(new THREE.HemisphereLight(0xcfe8ff,0x44553c,1.1));
  var solTeste=new THREE.DirectionalLight(0xfff2d8,2.4);
  solTeste.position.set(4,7,3);solTeste.castShadow=true;
  solTeste.shadow.mapSize.set(512,512);
  solTeste.shadow.camera.left=-6;solTeste.shadow.camera.right=6;
  solTeste.shadow.camera.top=6;solTeste.shadow.camera.bottom=-6;
  cenaTestePos.add(solTeste);
  var chao=new THREE.Mesh(new THREE.PlaneGeometry(30,30),
    new THREE.MeshStandardMaterial({color:0x9db38a,roughness:0.95,
      normalMap:MAT_TECIDO.normalMap||null}));
  chao.rotation.x=-Math.PI/2;chao.receiveShadow=true;cenaTestePos.add(chao);
  var caixaTeste=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.6,1.6),
    new THREE.MeshStandardMaterial({color:0xc62828,roughness:0.6}));
  caixaTeste.position.set(-1.1,0.8,0);caixaTeste.castShadow=true;cenaTestePos.add(caixaTeste);
  var esfera=new THREE.Mesh(new THREE.SphereGeometry(0.75,20,16),
    new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:2.6}));
  esfera.position.set(1.25,1.05,0);esfera.castShadow=true;cenaTestePos.add(esfera);
  cameraTestePos=new THREE.PerspectiveCamera(55,320/180,0.1,60);
  cameraTestePos.position.set(0,2.1,6.4);
  cameraTestePos.lookAt(0,0.9,0);
  cameraTestePos.updateMatrixWorld();
  cameraTestePos.updateProjectionMatrix();
}
function decodificarHalf(v){
  var sinal=(v>>15)&1,exp=(v>>10)&31,frac=v&1023;
  if(exp===0)return (sinal?-1:1)*(frac/1024)*Math.pow(2,-14);
  if(exp===31)return frac?NaN:(sinal?-Infinity:Infinity);
  return (sinal?-1:1)*(1+frac/1024)*Math.pow(2,exp-15);
}
function analisarPixelsTeste(buf,tipo){
  var soma=0,maximo=0,claros=0,n=0;
  for(var i=0;i<buf.length;i+=16){
    var r,g,b;
    if(tipo==="half"){
      r=decodificarHalf(buf[i])*255;g=decodificarHalf(buf[i+1])*255;b=decodificarHalf(buf[i+2])*255;
    }else{r=buf[i];g=buf[i+1];b=buf[i+2];}
    if(!isFinite(r))r=0; if(!isFinite(g))g=0; if(!isFinite(b))b=0;
    var lum=0.299*r+0.587*g+0.114*b;
    soma+=lum; if(lum>maximo)maximo=lum; if(lum>42)claros++; n++;
  }
  return {media:n?soma/n:0,max:maximo,claros:n?claros/n:0};
}
function testarPacotePos(pacote,cfg){
  var gl=renderer.getContext();
  try{
    garantirCenaTestePos();
    while(gl.getError()!==gl.NO_ERROR){}
    ativarPacotePos(pacote);
    pacote.ssao.enabled=!!cfg.shader;
    pacote.ssao.uniforms.aoStrength.value=cfg.ssao?0.8:0;
    pacote.ssao.uniforms.aoSamples.value=16;
    pacote.ssao.uniforms.usarFxaa.value=cfg.fxaa?1:0;
    pacote.ssao.uniforms.usarGrade.value=1;
    pacote.bloom.enabled=!!cfg.bloom;
    pacote.bloom.strength=0.4;
    pacote.output.enabled=true;
    pacote.renderPass.scene=cenaTestePos;
    pacote.renderPass.camera=cameraTestePos;
    pacote.ssao.uniforms.projInv.value.copy(cameraTestePos.projectionMatrixInverse);
    pacote.ssao.uniforms.proj.value.copy(cameraTestePos.projectionMatrix);
    pacote.ssao.uniforms.cameraNear.value=cameraTestePos.near;
    pacote.ssao.uniforms.cameraFar.value=cameraTestePos.far;
    pacote.ssao.uniforms.resolution.value.set(320,180);
    pacote.composer.renderToScreen=false;
    pacote.composer.setPixelRatio(1);
    pacote.composer.setSize(320,180);
    var fbOk=true;
    [pacote.composer.readBuffer,pacote.composer.writeBuffer].forEach(function(rt){
      renderer.setRenderTarget(rt);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)fbOk=false;
    });
    renderer.setRenderTarget(null);
    if(!fbOk)return false;
    pacote.composer.render();
    var erro=gl.getError();
    var buf=pacote.tipo==="half"?new Uint16Array(320*180*4):new Uint8Array(320*180*4);
    renderer.readRenderTargetPixels(pacote.composer.readBuffer,0,0,320,180,buf);
    erro=erro||gl.getError();
    var stats=analisarPixelsTeste(buf,pacote.tipo);
    return erro===gl.NO_ERROR&&stats.media>16&&stats.max>80&&stats.claros>0.22;
  }catch(e){
    return false;
  }finally{
    pacote.renderPass.scene=scene;
    pacote.renderPass.camera=camera;
    pacote.composer.renderToScreen=true;
    renderer.setRenderTarget(null);
    if(pacote.composer.readBuffer!==pacote.bufferCena)pacote.composer.swapBuffers();
  }
}
function testarHalfFloatPos(){
  if(POST.halfTestado)return;
  POST.halfTestado=true;
  try{
    var gl=renderer.getContext();
    var ext=!!(gl.getExtension("EXT_color_buffer_float")||
               gl.getExtension("EXT_color_buffer_half_float"));
    if(!ext||!POST.composerOk){POST.halfFloatOk=false;return;}
    var half=criarPacotePos("half");
    POST.halfFloatOk=testarPacotePos(half,{shader:POST.shaderOk,fxaa:POST.fxaaOk,
      ssao:POST.ssaoOk,bloom:POST.bloomOk});
    if(POST.halfFloatOk)POST.pacotes.half=half;
    else descartarPacotePos(half);
  }catch(e){POST.halfFloatOk=false;}
}
function garantirPosProcessamento(nome){
  /* Celular/APK: sem composer. O pós-processamento renderizava a cena num
     buffer intermediário + passe de shader com FXAA + saída (3 passadas em
     tela cheia): pesado e borrado. Direto no canvas, o MSAA do WebGL dá
     borda limpa e nítida gastando bem menos GPU. Desktop mantém o composer. */
  if(nome==="baixa"||EH_CELULAR){POST.usarComposer=false;return;}
  if(!POST.testado){
    POST.testado=true;
    try{
      var byte=criarPacotePos("byte");
      POST.pacotes.byte=byte;
      POST.composerOk=testarPacotePos(byte,{shader:false,fxaa:false,ssao:false,bloom:false});
      if(POST.composerOk){
        POST.shaderOk=testarPacotePos(byte,{shader:true,fxaa:false,ssao:false,bloom:false});
        POST.fxaaOk=POST.shaderOk&&
          testarPacotePos(byte,{shader:true,fxaa:true,ssao:false,bloom:false});
        POST.ssaoOk=POST.shaderOk&&
          testarPacotePos(byte,{shader:true,fxaa:POST.fxaaOk,ssao:true,bloom:false});
        POST.bloomOk=testarPacotePos(byte,{shader:POST.shaderOk,fxaa:POST.fxaaOk,
          ssao:POST.ssaoOk,bloom:true});
      }else{
        POST.shaderOk=POST.fxaaOk=POST.ssaoOk=POST.bloomOk=false;
      }
    }catch(e){
      POST.composerOk=false;
      POST.shaderOk=POST.fxaaOk=POST.ssaoOk=POST.bloomOk=false;
    }
  }
  if(!POST.composerOk){
    POST.usarComposer=false;
    ativarPacotePos(POST.pacotes.byte||null);
    return;
  }
  var querHalf=false; /* sem HalfFloat: NORMAL usa o pacote leve (byte) */
  ativarPacotePos(querHalf?POST.pacotes.half:POST.pacotes.byte);
  POST.usarComposer=true;
}
function pixelRatioSeguro(qpr){
  var w=Math.max(2,window.innerWidth),h=Math.max(2,window.innerHeight);
  var limite=Math.min(window.devicePixelRatio||1,qpr);
  var maxPixels=EH_CELULAR?(Q.maxPixels||3600000):7000000;
  limite=Math.min(limite,Math.sqrt(maxPixels/(w*h)));
  try{
    var gl=renderer.getContext();
    var maxDim=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)||4096,
                        gl.getParameter(gl.MAX_TEXTURE_SIZE)||4096);
    limite=Math.min(limite,maxDim/w,maxDim/h);
  }catch(e){}
  return Math.max(0.75,limite); /* piso de nitidez: nunca esticar demais */
}
function vigiarImagem(){
  if(!POST.vigia)return;
  POST.vigia++;
  if(POST.vigia!==24&&POST.vigia!==54&&POST.vigia!==96)return;
  var gl=renderer.getContext();
  var w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  if(w<40||h<40)return;
  var pontos=[[0.5,0.5],[0.25,0.35],[0.75,0.35],[0.5,0.78],[0.18,0.7],[0.82,0.7]];
  var buf=new Uint8Array(8*8*4),maximo=0,soma=0,n=0;
  try{
    pontos.forEach(function(p){
      gl.readPixels(Math.max(0,Math.floor(w*p[0])-4),Math.max(0,Math.floor(h*p[1])-4),
        8,8,gl.RGBA,gl.UNSIGNED_BYTE,buf);
      for(var i=0;i<buf.length;i+=4){
        var lum=0.299*buf[i]+0.587*buf[i+1]+0.114*buf[i+2];
        soma+=lum;if(lum>maximo)maximo=lum;n++;
      }
    });
  }catch(e){POST.vigia=0;return;}
  if(maximo>18||soma/Math.max(1,n)>7){POST.vigia=0;POST.vigiaAmostras=0;return;}
  POST.vigiaAmostras++;
  if(POST.vigiaAmostras<3)return;
  /* imagem preta confirmada: desliga um recurso por vez, nunca o nível inteiro */
  POST.vigiaAmostras=0;POST.vigia=1;
  if(POST.usarComposer){
    POST.usarComposer=false;POST.composerOk=false;
    mostrarAvisoGrafico("Neste aparelho a imagem ficou preta com o pós-processamento, "+
      "então ele foi desligado. O jogo segue em renderização direta, mantendo a "+
      "resolução e as sombras do nível escolhido.");
    return;
  }
  if(typeof ceuFisico!=="undefined"&&ceuFisico.visible){
    POST.ceuOk=false;ceuFisico.visible=false;
    mostrarAvisoGrafico("Neste aparelho o céu físico deixou a imagem preta e foi "+
      "desligado; o restante dos gráficos foi mantido.");
    return;
  }
  if(renderer.shadowMap.enabled){
    POST.sombraOk=false;renderer.shadowMap.enabled=false;
    scene.traverse(function(o){
      if(o.material){var ms=Array.isArray(o.material)?o.material:[o.material];
        ms.forEach(function(m){m.needsUpdate=true;});}
    });
    mostrarAvisoGrafico("Neste aparelho as sombras dinâmicas deixaram a imagem preta "+
      "e foram desligadas; o restante dos gráficos foi mantido.");
    return;
  }
  if(scene.environment){
    POST.ambienteOk=false;scene.environment=null;
    mostrarAvisoGrafico("Neste aparelho os reflexos de ambiente deixaram a imagem "+
      "preta e foram desligados; o restante dos gráficos foi mantido.");
    return;
  }
  POST.vigia=0;
}
function renderizarQuadro(){
  if(POST.usarComposer&&composer&&ssaoPass){
    if(POST.ativo&&composer.readBuffer!==POST.ativo.bufferCena)composer.swapBuffers();
    ssaoPass.uniforms.projInv.value.copy(camera.projectionMatrixInverse);
    ssaoPass.uniforms.proj.value.copy(camera.projectionMatrix);
    ssaoPass.uniforms.cameraNear.value=camera.near;
    ssaoPass.uniforms.cameraFar.value=camera.far;
    ssaoPass.uniforms.time.value=G.tempo;
    try{
      composer.render();
    }catch(e){
      POST.composerOk=false;POST.usarComposer=false;
      renderer.setRenderTarget(null);
      mostrarAvisoGrafico("O pós-processamento falhou neste aparelho e foi desligado; "+
        "o jogo segue em renderização direta.");
      renderer.render(scene,camera);
    }
  }else{
    renderer.render(scene,camera);
  }
  vigiarImagem();
}
function aplicarQualidade(nome){
  if(nome==="media"||nome==="alta"||nome==="ultra")nome="normal"; /* níveis removidos caem p/ NORMAL */
  if(!QUALIDADES[nome])nome="normal";
  G.qualidade=nome; Q=QUALIDADES[nome];
  PR_ATUAL=pixelRatioSeguro(Q.pr);
  renderer.setPixelRatio(PR_ATUAL);
  var tamSombra=Q.sombra;
  if(("ontouchstart" in window)&&tamSombra>2048)tamSombra=2048;
  try{
    var maxTex=renderer.getContext().getParameter(
      renderer.getContext().MAX_TEXTURE_SIZE)||4096;
    if(tamSombra>maxTex)tamSombra=maxTex;
  }catch(e){}
  if(sol.shadow.mapSize.x!==tamSombra){
    sol.shadow.mapSize.set(tamSombra,tamSombra);
    if(sol.shadow.map){sol.shadow.map.dispose();sol.shadow.map=null;}
  }
  var sr=Q.sombraRaio;
  sol.shadow.camera.left=-sr;sol.shadow.camera.right=sr;
  sol.shadow.camera.top=sr;sol.shadow.camera.bottom=-sr;
  sol.shadow.camera.updateProjectionMatrix();
  FOG_FAR=Q.fogFar; PART_MULT=Q.part;
  if(typeof AU!=="undefined")AU.tetoFontes=Q.tetoFontes||24;
  if(nome==="normal"&&POST.ambienteOk)garantirAmbientePBR();
  if(!POST.ambienteOk)scene.environment=null;
  if(typeof ceuFisico!=="undefined")ceuFisico.visible=nome!=="baixa"&&POST.ceuOk;
  camera.far=nome==="baixa"?720:4200;camera.updateProjectionMatrix();
  sombraCortadaAdapt=false;
  var sombrasLigadas=nome!=="baixa"&&POST.sombraOk;
  if(renderer.shadowMap.enabled!==sombrasLigadas){
    renderer.shadowMap.enabled=sombrasLigadas;
    scene.traverse(function(o){
      if(o.material){var ms=Array.isArray(o.material)?o.material:[o.material];
        ms.forEach(function(m){m.needsUpdate=true;});}
    });
  }
  scene.traverse(function(o){
    if(o.material){var ms=Array.isArray(o.material)?o.material:[o.material];
      ms.forEach(function(m){
        ["map","normalMap","roughnessMap","emissiveMap"].forEach(function(k){
          if(m[k]&&m[k].anisotropy!==Q.aniso){m[k].anisotropy=Q.aniso;m[k].needsUpdate=true;}});
        if(nome==="baixa"&&m.normalMap){
          m.userData.normalOriginal=m.normalMap;m.normalMap=null;m.needsUpdate=true;
        }else if(nome!=="baixa"&&!m.normalMap&&m.userData.normalOriginal){
          m.normalMap=m.userData.normalOriginal;m.needsUpdate=true;
        }
      });}
  });
  garantirPosProcessamento(nome);
  if(composer)composer.setPixelRatio(PR_ATUAL);
  if(ssaoPass){
    ssaoPass.enabled=!!(POST.usarComposer&&POST.shaderOk);
    ssaoPass.uniforms.aoStrength.value=POST.ssaoOk?Q.ssao:0;
    ssaoPass.uniforms.aoSamples.value=Math.max(1,Q.amostras);
    ssaoPass.uniforms.usarFxaa.value=POST.fxaaOk?1:0;
    ssaoPass.uniforms.usarGrade.value=1;
  }
  if(bloomPass){
    bloomPass.enabled=!!(POST.usarComposer&&POST.bloomOk&&Q.bloom>0);
    bloomPass.strength=Q.bloom;
  }
  if(Q.composer&&!EH_CELULAR){
    var desligados=[];
    if(!POST.usarComposer)desligados.push("o pós-processamento");
    else{
      if(Q.ssao>0&&!POST.ssaoOk)desligados.push("o SSAO");
      if(Q.bloom>0&&!POST.bloomOk)desligados.push("o bloom");
      if(!POST.fxaaOk)desligados.push("o FXAA");
    }
    if(desligados.length)
      mostrarAvisoGrafico("Neste aparelho, "+desligados.join(", ")+
        " foi desligado para a imagem não ficar preta. Resolução, sombras e "+
        "distância do nível "+nome.toUpperCase()+" foram mantidas.");
  }
  document.querySelectorAll(".qual button").forEach(function(b){
    b.classList.toggle("on",b.getAttribute("data-q")===nome);
  });
  /* densidade urbana acompanha o nível: BAIXA mantém os tetos do Redmi;
     NORMAL pode povoar mais (pedestres/animais extras nascem só então) */
  if(typeof ajustarDensidadeUrbana==="function")ajustarDensidadeUrbana();
  redimensionar();
  POST.vigia=nome==="baixa"?0:1;
  POST.vigiaAmostras=0;
}
/* Resolução adaptativa: mantém o FPS em aparelhos fracos sem trocar o preset
   e SEM borrar — o piso é 75% da resolução alvo do nível (antes caía até
   0.72 absoluto, que numa tela DPR 2.75 é só ~26% da resolução nativa:
   a tal visão turva). Se mesmo no piso estiver lento com sombras ligadas
   (NORMAL no celular), desliga as sombras antes de borrar mais. Recupera
   rápido quando o FPS melhora. */
var frameEMA=16,adaptaT=0,sombraCortadaAdapt=false;
function adaptarDesempenho(dt){
  if(dt<=0||G.modo!=="jogando")return;
  frameEMA=frameEMA*0.94+Math.min(dt*1000,80)*0.06;
  adaptaT+=dt;
  if(adaptaT<1.1)return;
  adaptaT=0;
  var alvo=pixelRatioSeguro(Q.pr);
  /* piso: ~0,9 megapixel renderizado (ou 85% do alvo, o maior) — abaixo
     disso borra; prefere cortar sombras/partículas/LOD a derrubar mais */
  var pisoPx=Math.sqrt(900000/Math.max(1,window.innerWidth*window.innerHeight));
  var piso=Math.min(alvo,Math.max(0.75,alvo*0.85,EH_CELULAR?pisoPx:0));
  if(frameEMA>24&&PR_ATUAL>piso+0.01){
    PR_ATUAL=Math.max(piso,PR_ATUAL-0.14);
    renderer.setPixelRatio(PR_ATUAL);
    if(composer)composer.setPixelRatio(PR_ATUAL);
    redimensionar();
  }else if(frameEMA>34&&renderer.shadowMap.enabled&&!sombraCortadaAdapt){
    sombraCortadaAdapt=true;
    renderer.shadowMap.enabled=false;
    scene.traverse(function(o){
      if(o.material){var ms=Array.isArray(o.material)?o.material:[o.material];
        ms.forEach(function(m){m.needsUpdate=true;});}
    });
    mostrarAvisoGrafico("Sombras desligadas para o jogo rodar liso neste aparelho; "+
      "a nitidez da imagem foi mantida.");
  }else if(frameEMA>34&&PART_MULT>0.12){
    PART_MULT=0.12; /* último corte antes de qualquer borrão: partículas */
  }else if(frameEMA<13.5&&PR_ATUAL<alvo-0.01){
    PR_ATUAL=Math.min(alvo,PR_ATUAL+0.16);
    renderer.setPixelRatio(PR_ATUAL);
    if(composer)composer.setPixelRatio(PR_ATUAL);
    redimensionar();
  }
}
/* controles de qualidade e sensibilidade (menu e pausa) */
document.querySelectorAll(".qual button").forEach(function(b){
  b.addEventListener("click",function(){
    try{localStorage.setItem("hellQualidade",b.getAttribute("data-q"));}catch(e){}
    aplicarQualidade(b.getAttribute("data-q"));
    AU.init();AU.clique();
    if(typeof toast==="function"&&G.modo==="jogando")toast("Gráficos: "+b.getAttribute("data-q").toUpperCase());
  });
});
/* sensibilidade salva localmente , como a qualidade gráfica */
(function restaurarSensibilidade(){
  try{
    var salva=parseFloat(localStorage.getItem("hellSensibilidade"));
    if(isFinite(salva)&&salva>=0.25&&salva<=3)SENS=salva;
  }catch(e){}
  document.querySelectorAll(".sensRange").forEach(function(o){o.value=SENS;});
  document.querySelectorAll(".sensVal").forEach(function(o){o.textContent=SENS.toFixed(2)+"x";});
})();
document.querySelectorAll(".sensRange").forEach(function(r){
  r.addEventListener("input",function(){
    SENS=parseFloat(r.value);
    try{localStorage.setItem("hellSensibilidade",String(SENS));}catch(e){}
    document.querySelectorAll(".sensRange").forEach(function(o){o.value=r.value;});
    document.querySelectorAll(".sensVal").forEach(function(o){o.textContent=SENS.toFixed(2)+"x";});
  });
});
