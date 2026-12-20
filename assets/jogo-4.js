"use strict";
/* ---------------- CIDADE DO RIO (comprimida e estilizada) ----------------
   Eixo X: Leblon(-) → Centro(+). Eixo Z: morros(-) → mar(+).
   Avenidas em z=88 (orla), 18, -62, -142. Ruas transversais a cada 66m. */
var MUNDO={x0:-540,x1:540,z0:-350,z1:170};
var AVENIDAS=[88,18,-62,-142];
var COL=[]; /* colisores AABB {x0,x1,z0,z1,topo}: topo = altura do
   telhado/laje sólido (null = parede sem teto acessível) */
function addCol(x,z,w,d,topo){
  COL.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,
            topo:(topo===undefined?null:topo)});
}
var MORROS=[
  {x:-150,z:-318,r:155,h:96,nome:"Corcovado"},
  {x:-478,z:-222,r:82,h:64,nome:"Dois Irmãos"},
  {x:-428,z:-238,r:66,h:52},
  {x:-548,z:-110,r:95,h:82,nome:"Pedra da Gávea"},
  {x:-195,z:-252,r:100,h:50},
  {x:45,z:-308,r:175,h:72,nome:"Maciço da Tijuca"},
  {x:258,z:-262,r:115,h:56},
  {x:388,z:-222,r:95,h:48,nome:"Santa Teresa"},
  {x:512,z:-300,r:130,h:60}
];
function alturaChao(x,z){
  var h=0;
  for(var i=0;i<MORROS.length;i++){
    var m=MORROS[i], d=dist2d(x,z,m.x,m.z);
    if(d<m.r)h=Math.max(h,m.h*(1-d/m.r));
  }
  if(x>393&&x<403&&z>4&&z<42)h=Math.max(h,(42-z)/38*7.5); /* Escadaria Colorida */
  return h;
}
/* solo físico do jogador: terreno/morro ou o telhado mais alto sob
   os pés (pegada com pequena borda de apoio). É isto que sustenta o
   personagem na laje ao desligar o voo sobre um prédio. */
function alturaSolo(x,z){
  var h=alturaChao(x,z);
  for(var i=0;i<COL.length;i++){
    var c=COL[i];
    if(c.topo===null||c.topo<=h)continue;
    if(x>=c.x0-0.18&&x<=c.x1+0.18&&z>=c.z0-0.18&&z<=c.z1+0.18)h=c.topo;
  }
  return h;
}
function bairroDe(x,z){
  if(z<-168){ if(x<-300)return"ALTO LEBLON"; if(x<-60)return"ALTO DA BOA VISTA"; if(x<170)return"TIJUCA";
    if(x<330)return"LARANJEIRAS"; return"SANTA TERESA"; }
  if(z>96){ if(x<-390)return"PRAIA DO LEBLON"; if(x<-255)return"PRAIA DE IPANEMA";
    if(x<-35)return"PRAIA DE COPACABANA"; if(x<115)return"ENSEADA DE BOTAFOGO";
    if(x<265)return"ATERRO DO FLAMENGO"; return"MARINA DA GLÓRIA"; }
  if(x<-390)return"LEBLON"; if(x<-255)return"IPANEMA"; if(x<-35)return"COPACABANA";
  if(x<45)return"BOTAFOGO"; if(x<115)return (z>30?"URCA":"BOTAFOGO");
  if(x<265)return"FLAMENGO"; if(x<330)return"CATETE"; if(x<395)return"GLÓRIA";
  return z<-20?"CENTRO":"LAPA";
}
function zonaLivre(x,z){ /* onde NÃO nascem prédios */
  var dx=(x+335)/98, dz=(z+98)/56;
  if(dx*dx+dz*dz<1.12)return true;                       /* Lagoa */
  if(x>112&&x<268&&z>26&&z<80)return true;               /* Aterro do Flamengo */
  if(dist2d(x,z,72,-228)<76)return true;                 /* Maracanã */
  if(x>-42&&x<12&&z>-84&&z<84)return true;               /* túnel/morro */
  if(x>380&&x<482&&z>-58&&z<2)return true;               /* Arcos da Lapa */
  if(x>386&&x<414&&z>-2&&z<48)return true;               /* Escadaria Colorida */
  if(dist2d(x,z,492,-122)<34)return true;                /* Catedral */
  if(z<-208)return true;                                 /* encostas */
  return false;
}


/* ----- chão pintado em alta resolução + micro-detalhe PBR ----- */
var CHAO_MAT=null;
(function construirChao(){
  var W=2048,H=1024, gx0=-560,gx1=560,gz0=-370,gz1=195;
  function X(x){return (x-gx0)/(gx1-gx0)*W}
  function Z(z){return (z-gz0)/(gz1-gz0)*H}
  function SX(w){return w/(gx1-gx0)*W}
  function SZ(d){return d/(gz1-gz0)*H}
  var tex=texCanvas(W,H,function(g){
    g.fillStyle="#7e8a74"; g.fillRect(0,0,W,H);                       /* base verde-urbana */
    g.fillStyle="#a3a294"; g.fillRect(0,0,W,Z(96));                   /* quadras */
    /* quadras: calçadas, miolos e vielas */
    var faixasQ=[[32,72],[-48,4],[-128,-76],[-202,-156]];
    faixasQ.forEach(function(f){
      for(var x=-528;x<528;x+=66){
        g.fillStyle="rgba(196,190,172,.95)";
        g.fillRect(X(x),Z(f[0]-3),SX(56),SZ(f[1]-f[0]+6));
        g.fillStyle="rgba(168,164,150,.95)";
        g.fillRect(X(x+2.4),Z(f[0]-0.6),SX(51.2),SZ(f[1]-f[0]+1.2));
        g.fillStyle="rgba(120,124,110,.5)";
        g.fillRect(X(x+8),Z((f[0]+f[1])/2-5),SX(40),SZ(10));
      }
    });
    for(var i=0;i<7000;i++){g.fillStyle="rgba(60,70,55,"+rand(0.04,0.12)+")";
      g.fillRect(rand(0,W),rand(0,Z(96)),rand(3,20),rand(3,20));}
    /* parques com caminhos */
    function parque(x0,z0,x1,z1){
      g.fillStyle="#4d8a4a";g.fillRect(X(x0),Z(z0),SX(x1-x0),SZ(z1-z0));
      for(var n=0;n<2600;n++){g.fillStyle="rgba("+randi(40,90)+","+randi(120,170)+","+randi(40,80)+",.35)";
        g.fillRect(X(rand(x0,x1)),Z(rand(z0,z1)),rand(2,7),rand(2,7));}
      g.strokeStyle="rgba(216,206,182,.95)";g.lineWidth=SZ(2.6);g.lineCap="round";
      g.beginPath();g.moveTo(X(x0),Z((z0+z1)/2));
      g.bezierCurveTo(X(x0+(x1-x0)*0.3),Z(z0+4),X(x0+(x1-x0)*0.7),Z(z1-4),X(x1),Z((z0+z1)/2));g.stroke();
      g.beginPath();g.moveTo(X((x0+x1)/2),Z(z0));g.lineTo(X((x0+x1)/2),Z(z1));g.stroke();
      for(var f2=0;f2<130;f2++){g.fillStyle=pick(["#e57373","#ffd54f","#f48fb1","#fff"]);
        g.fillRect(X(rand(x0,x1)),Z(rand(z0,z1)),3,3);}
    }
    parque(112,26,268,80);                                            /* Aterro */
    g.fillStyle="#4d8a4a";
    g.beginPath();g.ellipse(X(-335),Z(-98),SX(112),SZ(66),0,0,7);g.fill();
    for(var n2=0;n2<3200;n2++){var a=rand(0,Math.PI*2),rr=rand(0.82,1.06);
      g.fillStyle="rgba("+randi(40,90)+","+randi(120,170)+","+randi(40,80)+",.4)";
      g.fillRect(X(-335+Math.cos(a)*104*rr),Z(-98+Math.sin(a)*60*rr),rand(2,7),rand(2,7));}
    g.strokeStyle="rgba(216,206,182,.95)";g.lineWidth=SZ(3);
    g.beginPath();g.ellipse(X(-335),Z(-98),SX(99),SZ(57),0,0,7);g.stroke();  /* ciclovia da Lagoa */
    g.fillStyle="#557f4c"; g.fillRect(X(-540),0,SX(1080),Z(-208));    /* encostas verdes */
    for(var n3=0;n3<5200;n3++){g.fillStyle="rgba("+randi(30,80)+","+randi(100,160)+","+randi(34,74)+",.42)";
      g.fillRect(rand(0,W),rand(0,Z(-208)),rand(3,12),rand(3,12));}
    /* Lagoa Rodrigo de Freitas (base sob a água) */
    g.fillStyle="#2e7fa8"; g.beginPath();g.ellipse(X(-335),Z(-98),SX(94),SZ(52),0,0,7);g.fill();
    /* areia com faixa molhada e calçadão */
    g.fillStyle="#ecd9a8"; g.fillRect(0,Z(116),W,SZ(34));
    for(var s2=0;s2<5200;s2++){g.fillStyle="rgba(190,160,100,"+rand(0.1,0.3)+")";
      g.fillRect(rand(0,W),Z(116)+rand(0,SZ(34)),2.6,2.6);}
    var molhada=g.createLinearGradient(0,Z(138),0,Z(150));
    molhada.addColorStop(0,"rgba(190,158,105,0)");molhada.addColorStop(1,"rgba(168,138,92,.85)");
    g.fillStyle=molhada;g.fillRect(0,Z(138),W,SZ(12));
    g.fillStyle="#d8d2c2"; g.fillRect(0,Z(98),W,SZ(18));
    for(var s3=0;s3<3600;s3++){g.fillStyle="rgba(90,86,76,"+rand(0.05,0.16)+")";
      g.fillRect(rand(0,W),Z(98)+rand(0,SZ(18)),2.4,2.4);}
    /* ruas transversais com faixas e desgaste */
    for(var rx=-495;rx<=528;rx+=66){
      g.fillStyle="#c9c4b2";g.fillRect(X(rx-6.4),Z(-208),SX(12.8),Z(98)-Z(-208));
      g.fillStyle="#363b41";g.fillRect(X(rx-5),Z(-208),SX(10),Z(98)-Z(-208));
      g.fillStyle="rgba(245,242,228,.75)";
      for(var dy=-204;dy<94;dy+=13)g.fillRect(X(rx)-1.4,Z(dy),2.8,SZ(6));
      for(var rp=0;rp<9;rp++){g.fillStyle="rgba(20,22,26,"+rand(0.14,0.3)+")";
        g.fillRect(X(rx+rand(-4.4,3)),Z(rand(-205,92)),SX(rand(1.2,3)),SZ(rand(2,6)));}
    }
    /* avenidas: asfalto gasto, remendos, faixas, calçadas de pedra */
    AVENIDAS.forEach(function(z){
      g.fillStyle="#cfc9b8"; g.fillRect(0,Z(z-9.4),W,SZ(18.8));
      for(var px2=0;px2<W;px2+=9)for(var pz2=0;pz2<2;pz2++){
        if(Math.random()<0.24){g.fillStyle="rgba(40,42,46,.8)";
          g.fillRect(px2,Z(z+(pz2?8.1:-9.2)),7,SZ(1.05));}
      }
      g.fillStyle="#32373d"; g.fillRect(0,Z(z-7),W,SZ(14));
      for(var n4=0;n4<2600;n4++){g.fillStyle="rgba(255,255,255,"+rand(0.02,0.09)+")";
        g.fillRect(rand(0,W),Z(z-7)+rand(0,SZ(14)),2,2);}
      for(var n5=0;n5<2100;n5++){g.fillStyle="rgba(0,0,0,"+rand(0.05,0.2)+")";
        g.fillRect(rand(0,W),Z(z-7)+rand(0,SZ(14)),rand(2,7),rand(2,5));}
      for(var rp2=0;rp2<42;rp2++){g.fillStyle="rgba(22,25,29,"+rand(0.2,0.42)+")";
        g.fillRect(X(rand(-556,540)),Z(z+rand(-6.4,4.6)),SX(rand(3,10)),SZ(rand(1.4,3.4)));}
      g.fillStyle="rgba(245,242,228,.88)";
      for(var dx=-556;dx<556;dx+=16)g.fillRect(X(dx),Z(z)-1.6,SX(7),3.2);
      g.fillStyle="rgba(255,210,63,.9)";
      g.fillRect(0,Z(z-3.6),W,2.4); g.fillRect(0,Z(z+3.6),W,2.4);
      g.fillStyle="rgba(245,242,228,.65)";
      g.fillRect(0,Z(z-6.7),W,2); g.fillRect(0,Z(z+6.7),W,2);
      /* faixas de pedestre nos cruzamentos */
      for(var cx=-495;cx<=528;cx+=66){
        g.fillStyle="rgba(248,248,244,.88)";
        for(var fx=-6;fx<=6;fx+=2.4){
          g.fillRect(X(cx-8.6),Z(z+fx-0.75),SX(3.2),SZ(1.5));
          g.fillRect(X(cx+5.4),Z(z+fx-0.75),SX(3.2),SZ(1.5));
        }
      }
    });
    /* ciclovia vermelha da orla com pictogramas */
    g.fillStyle="#a83a30"; g.fillRect(0,Z(94.5),W,SZ(3));
    g.fillStyle="rgba(255,255,255,.8)";
    for(var dx2=-540;dx2<540;dx2+=24)g.fillRect(X(dx2),Z(95.9),SX(4),2);
    /* praças */
    [[-150,-22],[150,-102],[330,42],[-420,42],[450,-102]].forEach(function(p){
      parque(p[0]-24,p[1]-16,p[0]+24,p[1]+16);
    });
  });
  tex.anisotropy=8;
  /* micro-normal e roughness repetidos dão relevo de perto sem borrar o desenho */
  var cvH=canvasDe(256,256),gh=cvH.getContext("2d");
  gh.fillStyle="#808080";gh.fillRect(0,0,256,256);
  salpicar(gh,gh,256,256,5200,2.6,0.5,true);
  rachaduras(gh,gh,256,256,7,"rgba(40,40,40,.8)");
  var normal=normalDeAltura(cvH,1.5); normal.repeat.set(240,120);
  var cvR=canvasDe(256,256),gr=cvR.getContext("2d");
  gr.fillStyle="#e8e8e8";gr.fillRect(0,0,256,256);
  manchas(gr,256,256,30,"rgba(90,90,90,A)",0.5,90);
  var rough=texturaDeCanvas(cvR,false); rough.repeat.set(180,90);
  CHAO_MAT=new THREE.MeshStandardMaterial({map:tex,normalMap:normal,
    normalScale:new THREE.Vector2(0.42,0.42),roughnessMap:rough,roughness:1,envMapIntensity:0.35});
  var chao=new THREE.Mesh(new THREE.PlaneGeometry(gx1-gx0,gz1-gz0),CHAO_MAT);
  chao.rotation.x=-Math.PI/2; chao.position.set(0,0,(gz0+gz1)/2);
  chao.receiveShadow=true; scene.add(chao);
  /* camadas de detalhe sobre o desenho: calçadão de ondas, ciclovia, areia, calçadas */
  function faixa(mat,w,d,x,z,y){
    var m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat);
    m.rotation.x=-Math.PI/2;m.position.set(x,y||0.025,z);
    m.receiveShadow=true;scene.add(m);return m;
  }
  faixa(MAT_CALCADAO,500,18,-278,107,0.03);
  faixa(clonarComRepeticao(MAT_PEDRA_PORT,120,2),580,18,262,107,0.028);
  faixa(clonarComRepeticao(MAT_ASFALTO,160,1),1120,3,0,96,0.032).material.color.set(0xb05044);
  faixa(MAT_AREIA,1120,33,0,132.5,0.02);
  AVENIDAS.forEach(function(z){
    faixa(clonarComRepeticao(MAT_PEDRA_PORT,190,0.55),1120,2.5,0,z-8.15,0.026);
    faixa(clonarComRepeticao(MAT_PEDRA_PORT,190,0.55),1120,2.5,0,z+8.15,0.026);
    /* meio-fios */
    [-7.05,7.05].forEach(function(off){
      var meio=new THREE.Mesh(new THREE.BoxGeometry(1120,0.17,0.34),MAT.concreto);
      meio.position.set(0,0.085,z+off);meio.receiveShadow=true;scene.add(meio);
    });
  });
  faixa(clonarComRepeticao(MAT_GRAMA,44,8),156,54,190,53,0.022);   /* Aterro */
})();
/* poças d'água (aparecem com a chuva, refletem o ambiente) */
var POCAS_MAT=new THREE.MeshStandardMaterial({color:0x2c4a5e,roughness:0.04,metalness:0,
  transparent:true,opacity:0,envMapIntensity:1.9,depthWrite:false});
(function pocinhas(){
  var geo=new THREE.CircleGeometry(1,22);
  var inst=new THREE.InstancedMesh(geo,POCAS_MAT,90);
  var m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(-Math.PI/2,0,0),
      v=new THREE.Vector3(),esc=new THREE.Vector3();
  q.setFromEuler(e);
  for(var i=0;i<90;i++){
    var z=pick(AVENIDAS)+pick([-8.1,-6.2,6.2,8.1])+rand(-0.7,0.7);
    if(i>68)z=pick([99,103,27,-53])+rand(-1.4,1.4);
    v.set(rand(-535,535),0.045,z);
    esc.set(rand(0.9,2.6),rand(0.5,1.3),1);
    m4.compose(v,q,esc);inst.setMatrixAt(i,m4);
  }
  inst.instanceMatrix.needsUpdate=true;
  inst.renderOrder=3;inst.visible=false;
  scene.add(inst);
  POCAS_MAT.userData.mesh=inst;
})();


/* ----- mar, baía, Lagoa e espuma (água com ondas e reflexo) ----- */
var marTex=texCanvas(256,256,function(g,w,h){
  g.fillStyle="#1b6f9e";g.fillRect(0,0,w,h);
  manchas(g,w,h,16,"rgba(16,84,120,A)",0.5,90);
  manchas(g,w,h,10,"rgba(64,160,196,A)",0.4,80);
  for(var i=0;i<90;i++){g.strokeStyle="rgba(255,255,255,"+rand(0.05,0.24)+")";g.lineWidth=rand(1,2.6);
    g.beginPath();var y=rand(0,h);g.moveTo(rand(-30,60),y);
    g.bezierCurveTo(w*0.35,y+rand(-7,7),w*0.65,y+rand(-7,7),w+rand(-40,30),y+rand(-5,5));g.stroke();}
});
marTex.wrapS=marTex.wrapT=THREE.RepeatWrapping; marTex.repeat.set(30,10);
var cvAguaH=canvasDe(256,256),gAguaH=cvAguaH.getContext("2d");
gAguaH.fillStyle="#808080";gAguaH.fillRect(0,0,256,256);
for(var ai=0;ai<110;ai++){
  gAguaH.strokeStyle="rgba("+randi(150,225)+","+randi(150,225)+","+randi(150,225)+",.8)";
  gAguaH.lineWidth=rand(2,6);gAguaH.beginPath();
  var ay=rand(0,256);gAguaH.moveTo(-10,ay);
  gAguaH.bezierCurveTo(70,ay+rand(-16,16),180,ay+rand(-16,16),266,ay+rand(-10,10));gAguaH.stroke();
}
var normalAgua=normalDeAltura(cvAguaH,2.0);
var MATERIAIS_MAR=[];
function materialAgua(cor,opacidade,repX,repY,vel){
  var nm=normalAgua.clone();nm.needsUpdate=true;nm.repeat.set(repX,repY);
  var mat=new THREE.MeshStandardMaterial({map:marTex,color:cor,normalMap:nm,
    normalScale:new THREE.Vector2(0.62,0.62),roughness:0.13,metalness:0,
    transparent:true,opacity:opacidade,envMapIntensity:1.3});
  mat.userData.vel=vel||0.012;
  mat.onBeforeCompile=function(sh){
    sh.uniforms.uTempo={value:0};mat.userData.shader=sh;
    sh.vertexShader="uniform float uTempo;\n"+sh.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n vec4 wp4=modelMatrix*vec4(position,1.0);"+
      " transformed.z+=sin(wp4.x*0.05+uTempo*1.2)*0.15+cos(wp4.z*0.085+uTempo*0.85)*0.12;");
  };
  MATERIAIS_MAR.push(mat);
  return mat;
}
var mar=new THREE.Mesh(new THREE.PlaneGeometry(2600,760,72,20),materialAgua(0x9fd0e8,0.97,42,13,0.011));
mar.rotation.x=-Math.PI/2; mar.position.set(0,-0.55,146+380); scene.add(mar);
var baia=new THREE.Mesh(new THREE.PlaneGeometry(212,54,28,8),materialAgua(0xa8d4e8,0.97,10,3,0.014));
baia.rotation.x=-Math.PI/2; baia.position.set(152,-0.5,124); scene.add(baia);
var lagoa=new THREE.Mesh(new THREE.CircleGeometry(1,44),materialAgua(0x8fc6dc,0.96,9,5,0.007));
lagoa.rotation.x=-Math.PI/2;lagoa.scale.set(94,52,1);lagoa.position.set(-335,0.06,-98);
scene.add(lagoa);
var ESPUMAS=[];
for(var ei=0;ei<3;ei++){
  var esp=new THREE.Mesh(new THREE.PlaneGeometry(1120,5.5-ei*1.2),
    new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.34,depthWrite:false}));
  esp.rotation.x=-Math.PI/2;esp.position.set(0,-0.24+ei*0.03,146-ei*3.4);
  esp.renderOrder=2;scene.add(esp);ESPUMAS.push(esp);
}
var espuma=ESPUMAS[0];

/* ----- morros + Cristo + Pão de Açúcar ----- */


/* ---------------- INSTANCING, LOD E MATERIAIS NOTURNOS ---------------- */
var LOD_OBJETOS=[];
function registrarLOD(obj,x,z,dist){LOD_OBJETOS.push({obj:obj,x:x,z:z,dist:dist});}
var MATERIAIS_NOTURNOS=[];
function registrarNoturno(mat,dia,noite){MATERIAIS_NOTURNOS.push({mat:mat,dia:dia,noite:noite});return mat;}
var MATERIAIS_VENTO=[];
function materialComVento(mat,forca,alturaRef){
  mat.onBeforeCompile=function(sh){
    sh.uniforms.uTempoVento={value:0};sh.uniforms.uVento={value:1};
    mat.userData.shader=sh;
    sh.vertexShader="uniform float uTempoVento; uniform float uVento;\n"+sh.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n"+
      "#ifdef USE_INSTANCING\n vec2 ipV=vec2(instanceMatrix[3][0],instanceMatrix[3][2]);\n"+
      "#else\n vec2 ipV=vec2(0.0);\n#endif\n"+
      "float swayF=smoothstep(0.0,"+(alturaRef||3).toFixed(1)+",position.y+"+((alturaRef||3)/2).toFixed(2)+");\n"+
      "float ondaV=sin(uTempoVento*1.7+ipV.x*0.33+ipV.y*0.29)+0.55*sin(uTempoVento*3.1+ipV.x*0.8);\n"+
      "transformed.x+=ondaV*"+forca.toFixed(3)+"*swayF*uVento;\n"+
      "transformed.z+=cos(uTempoVento*1.35+ipV.y*0.41)*"+(forca*0.7).toFixed(3)+"*swayF*uVento;");
  };
  MATERIAIS_VENTO.push(mat);
  return mat;
}
var _dummy=new THREE.Object3D(), _corTmp=new THREE.Color();
function instanciar(geo,mat,lista,op){
  op=op||{};
  var inst=new THREE.InstancedMesh(geo,mat,Math.max(1,lista.length));
  lista.forEach(function(t,i){
    _dummy.position.set(t.x,t.y,t.z);
    _dummy.rotation.set(t.rx||0,t.ry||0,t.rz||0);
    _dummy.scale.set(t.sx===undefined?1:t.sx,t.sy===undefined?1:t.sy,t.sz===undefined?1:t.sz);
    _dummy.updateMatrix();
    inst.setMatrixAt(i,_dummy.matrix);
    if(t.cor!==undefined)inst.setColorAt(i,_corTmp.set(t.cor));
  });
  inst.count=lista.length;
  inst.instanceMatrix.needsUpdate=true;
  if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
  inst.castShadow=op.sombra!==false;
  inst.receiveShadow=op.recebe!==false;
  if(inst.computeBoundingSphere)inst.computeBoundingSphere();
  scene.add(inst);
  return inst;
}


/* fusão de malhas estáticas por material e célula: centenas de draw calls viram dezenas */
function assinaturaGeo(geo){
  return Object.keys(geo.attributes).sort().join(",");
}
function mesclarLista(lista){
  if(lista.length<2)return null;
  var geos=lista.map(function(item){
    var g=item.mesh.geometry.clone();
    g.applyMatrix4(item.matriz);
    return g;
  });
  var fundida=THREE.BufferGeometryUtils.mergeGeometries(geos,false);
  geos.forEach(function(g){g.dispose();});
  return fundida;
}
function mesclarEstaticos(){
  scene.updateMatrixWorld(true);
  var excluidos=new Set();
  LOD_OBJETOS.forEach(function(item){
    item.obj.traverse(function(o){excluidos.add(o);});
  });
  var grupos={};
  var candidatos=[];
  scene.traverse(function(o){
    if(!o.isMesh||o.isInstancedMesh)return;
    if(Array.isArray(o.material)||o.material.transparent)return;
    if(excluidos.has(o))return;
    var anc=o;
    while(anc){if(anc.userData&&anc.userData.dinamico)return;anc=anc.parent;}
    if(!o.geometry||!o.geometry.attributes.position||!o.geometry.attributes.uv)return;
    candidatos.push(o);
  });
  candidatos.forEach(function(o){
    var pos=new THREE.Vector3();
    o.getWorldPosition(pos);
    var celula=Math.floor(pos.x/190)+":"+Math.floor(pos.z/190);
    var chave=o.material.uuid+"|"+celula+"|"+assinaturaGeo(o.geometry)+"|"+(o.geometry.index?"i":"n");
    if(!grupos[chave])grupos[chave]={material:o.material,lista:[]};
    grupos[chave].lista.push({mesh:o,matriz:o.matrixWorld.clone(),
      sombra:o.castShadow,recebe:o.receiveShadow});
  });
  Object.keys(grupos).forEach(function(chave){
    var grupo=grupos[chave];
    if(grupo.lista.length<3)return;
    var fundida=mesclarLista(grupo.lista);
    if(!fundida)return;
    var mesh=new THREE.Mesh(fundida,grupo.material);
    mesh.castShadow=grupo.lista.some(function(i){return i.sombra;});
    mesh.receiveShadow=grupo.lista.some(function(i){return i.recebe;});
    scene.add(mesh);
    grupo.lista.forEach(function(item){
      if(item.mesh.parent)item.mesh.parent.remove(item.mesh);
    });
  });
}
/* funde as peças diretas de um grupo articulado por material (personagens, carros, armas) */
function mesclarGrupo(grupo,recursivo){
  var porMaterial={};
  var alvos=[];
  if(recursivo){
    grupo.traverse(function(o){
      if(o===grupo||!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||o.material.transparent)return;
      var anc=o;
      while(anc&&anc!==grupo){if(anc.userData&&anc.userData.dinamico)return;anc=anc.parent;}
      alvos.push(o);
    });
    grupo.updateMatrixWorld(true);
    var inversa=new THREE.Matrix4().copy(grupo.matrixWorld).invert();
    alvos.forEach(function(o){
      var chave=o.material.uuid+"|"+assinaturaGeo(o.geometry)+"|"+(o.geometry.index?"i":"n");
      if(!porMaterial[chave])porMaterial[chave]={material:o.material,lista:[]};
      porMaterial[chave].lista.push({mesh:o,
        matriz:new THREE.Matrix4().multiplyMatrices(inversa,o.matrixWorld),
        sombra:o.castShadow,recebe:o.receiveShadow});
    });
  }else{
    grupo.children.slice().forEach(function(o){
      if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||o.material.transparent)return;
      o.updateMatrix();
      var chave=o.material.uuid+"|"+assinaturaGeo(o.geometry)+"|"+(o.geometry.index?"i":"n");
      if(!porMaterial[chave])porMaterial[chave]={material:o.material,lista:[]};
      porMaterial[chave].lista.push({mesh:o,matriz:o.matrix.clone(),
        sombra:o.castShadow,recebe:o.receiveShadow});
    });
  }
  Object.keys(porMaterial).forEach(function(chave){
    var item=porMaterial[chave];
    if(item.lista.length<2)return;
    var fundida=mesclarLista(item.lista);
    if(!fundida)return;
    var mesh=new THREE.Mesh(fundida,item.material);
    fundida.computeBoundingBox();
    var tam=new THREE.Vector3();
    fundida.boundingBox.getSize(tam);
    mesh.castShadow=item.lista.some(function(i){return i.sombra;})&&Math.max(tam.x,tam.y,tam.z)>0.16;
    mesh.receiveShadow=item.lista.some(function(i){return i.recebe;});
    grupo.add(mesh);
    item.lista.forEach(function(i){if(i.mesh.parent)i.mesh.parent.remove(i.mesh);});
  });
}

var matMorro=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true,
  normalMap:MAT_ROCHA.normalMap,normalScale:new THREE.Vector2(0.7,0.7),envMapIntensity:0.3});
function geometriaMorro(r,h,seed,granito){
  var geo=new THREE.ConeGeometry(r,h,46,8).clone();
  var pos=geo.attributes.position;
  var cores=new Float32Array(pos.count*3);
  var cVerde=new THREE.Color(0x2c6e3e),cVerde2=new THREE.Color(0x4a8a4c),
      cRocha=new THREE.Color(granito?0x7d7f78:0x5d6b58),cTopo=new THREE.Color(0x6fae5e),tmp=new THREE.Color();
  for(var i=0;i<pos.count;i++){
    var x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    var yn=clamp((y+h/2)/h,0,1);
    var ang=Math.atan2(z,x);
    var ruido=Math.sin(ang*5+seed)*0.13+Math.sin(ang*11+seed*2+yn*5)*0.08+
              Math.sin(ang*23-yn*9+seed)*0.045;
    var f=1+ruido*(1-yn*0.75);
    if(yn<0.985){x*=f;z*=f;}
    y+=Math.sin(ang*7+seed)*h*0.018*(1-yn);
    pos.setXYZ(i,x,y,z);
    var mistura=clamp(0.5+Math.sin(ang*9+yn*14+seed)*0.5,0,1);
    tmp.copy(cVerde).lerp(cVerde2,mistura);
    var rocha=granito?clamp(0.55+Math.sin(ang*6+yn*10)*0.4,0,1)
                     :clamp((Math.sin(ang*13+seed+yn*8)-0.55)*1.6,0,0.75);
    tmp.lerp(cRocha,rocha);
    tmp.lerp(cTopo,yn*0.24);
    tmp.multiplyScalar(0.72+yn*0.34);      /* oclusão falsa na base */
    cores[i*3]=tmp.r;cores[i*3+1]=tmp.g;cores[i*3+2]=tmp.b;
  }
  geo.setAttribute("color",new THREE.BufferAttribute(cores,3));
  geo.computeVertexNormals();
  return geo;
}
MORROS.forEach(function(m,i){
  var cone=new THREE.Mesh(geometriaMorro(m.r,m.h,i*1.73+0.6,false),matMorro);
  cone.position.set(m.x,m.h/2-2.5,m.z); cone.receiveShadow=true; cone.castShadow=true;
  scene.add(cone);
});
function morroMar(x,z,r,h,granito){
  var cone=new THREE.Mesh(geometriaMorro(r,h,x*0.01+z*0.013,granito),matMorro);
  cone.position.set(x,h/2-3,z); cone.castShadow=true; cone.receiveShadow=true; scene.add(cone); return cone;
}
morroMar(258,222,54,80,true);    /* Pão de Açúcar (granito) */
morroMar(198,172,40,36,true);    /* Morro da Urca */
morroMar(-585,240,90,55,false);  /* ilhas ao fundo */
morroMar(620,260,110,64,false);

/* Cristo Redentor remodelado a partir de fotos reais do monumento
   (referência principal: foto de Nico Kaiser, Wikimedia Commons,
   CC BY 2.0 — ver créditos na tela inicial). Proporções da foto:
   pedestal escuro alto e afunilado, túnica longa em coluna com dobras
   verticais na parte baixa, faixa diagonal no peito, mangas largas
   triangulares pendendo dos braços abertos, mãos abertas e planas,
   cabeça pequena com cabelo longo, barba e rosto sereno levemente
   inclinado. As texturas de pedra-sabão e do pedestal foram recortadas
   dessa foto e embutidas abaixo como data URI; se não carregarem,
   a cor lisa da pedra assume e nada quebra. */
var CRISTO_GRUPO=null;
(function cristo(){
  var g=new THREE.Group(), topo=96-2.5;
  var mat=new THREE.MeshStandardMaterial({color:0xe8efec,roughness:0.62,envMapIntensity:0.55,
    emissive:0x8fa8a0,emissiveIntensity:0.1});
  var matSombra=new THREE.MeshStandardMaterial({color:0xc9d4d0,roughness:0.72,envMapIntensity:0.4,
    emissive:0x71857e,emissiveIntensity:0.08,side:THREE.DoubleSide});
  var matPedestal=new THREE.MeshStandardMaterial({color:0x35322e,roughness:0.85,envMapIntensity:0.3});
  registrarNoturno(mat,0.05,0.5);
  registrarNoturno(matPedestal,0.02,0.22);
  function texturaFoto(material,url,repX,repY,relevo){
    try{
      new THREE.TextureLoader().load(url,function(tex){
        tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
        tex.repeat.set(repX,repY);
        tex.colorSpace=THREE.SRGBColorSpace;
        tex.anisotropy=4;
        material.map=tex;
        if(relevo){material.bumpMap=tex;material.bumpScale=relevo;}
        material.needsUpdate=true;
      },undefined,function(){/* sem textura: fica a cor lisa */});
    }catch(e){/* idem */}
  }
  /* textura-cristo-pedra.jpg embutida (data URI, 10469 bytes, SHA-256 d3094a2863c2af697a1ac2a730ea18a538be80d77264f18fc728acb02cebeb59):
     o jogo também roda como HTML único offline. */
  var TEXTURA_CRISTO_PEDRA="data:image/jpeg;base64,"+
    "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";
  /* textura-cristo-pedestal.jpg embutida (data URI, 7347 bytes, SHA-256 d7466306caac9b2548cbfe709350ed9bc249ecaaa8ab6d3ed03e2182a615fe69):
     o jogo também roda como HTML único offline. */
  var TEXTURA_CRISTO_PEDESTAL="data:image/jpeg;base64,"+
    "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";
  texturaFoto(mat,TEXTURA_CRISTO_PEDRA,5,2.5,0.6);
  texturaFoto(matPedestal,TEXTURA_CRISTO_PEDESTAL,4,2,0.4);
  function pecaCristo(geo,material,x,y,z,rx,ry,rz,sx,sy,sz){
    var m=new THREE.Mesh(geo,material);
    m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);
    if(sx!==undefined)m.scale.set(sx,sy,sz);
    m.castShadow=true;m.receiveShadow=true;g.add(m);return m;
  }
  /* mirante + pedestal escuro afunilado (octogonal, como na foto) */
  pecaCristo(new THREE.CylinderGeometry(9.4,10,0.7,8),matPedestal,0,0.35,0,0,Math.PI/8,0);
  pecaCristo(new THREE.CylinderGeometry(5.5,6.9,6.2,8),matPedestal,0,3.8,0,0,Math.PI/8,0);
  pecaCristo(new THREE.CylinderGeometry(6,6,0.75,8),matPedestal,0,7.25,0,0,Math.PI/8,0);
  /* túnica em coluna: lathe achatado frente-trás (elipse), afunilando
     da base larga aos ombros, como a silhueta real */
  var pts=[];
  [[2.78,0],[2.7,1.4],[2.52,4.2],[2.36,7.2],[2.3,9.6],[2.44,11.6],
   [2.52,13.8],[2.36,15.4],[1.6,16.6],[0.8,17.3]].forEach(function(pt){
    pts.push(new THREE.Vector2(pt[0],pt[1]));
  });
  var corpo=pecaCristo(new THREE.LatheGeometry(pts,36),mat,0,7.6,0);
  corpo.scale.set(1,1,0.58);
  /* dobras verticais da parte baixa da túnica (caneluras da foto) */
  for(var dI=0;dI<16;dI++){
    var ang=dI/16*Math.PI*2;
    var rx=Math.cos(ang)*2.56, rz=Math.sin(ang)*1.5;
    var dobra=pecaCristo(new THREE.CapsuleGeometry(0.085,7.6,3,8),matSombra,
      rx,11.7,rz);
    dobra.rotation.z=Math.cos(ang)*0.035;
    dobra.rotation.x=-Math.sin(ang)*0.035;
  }
  /* faixa diagonal do manto cruzando o peito + dobra paralela */
  function faixa(yOff,raio,material){
    var curva=new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.05,22.9+yOff,0.95),
      new THREE.Vector3(-0.7,21.5+yOff,1.42),
      new THREE.Vector3(0.85,19.9+yOff,1.4),
      new THREE.Vector3(1.95,18.1+yOff,0.92)
    ]);
    var tubo=new THREE.Mesh(new THREE.TubeGeometry(curva,20,raio,10),material);
    tubo.scale.z=0.62;tubo.castShadow=true;g.add(tubo);
  }
  faixa(0,0.36,mat);
  faixa(-0.72,0.17,matSombra);
  /* pano vertical pendendo do ombro (lado direito da estátua) */
  pecaCristo(new THREE.CapsuleGeometry(0.62,5.6,4,12),mat,-1.72,19,1.02,0.05,0,0.05,1,1,0.42);
  pecaCristo(new THREE.CapsuleGeometry(0.5,4.6,4,12),matSombra,1.78,19.4,0.98,0.05,0,-0.04,1,1,0.4);
  /* coraçãozinho no peito */
  pecaCristo(new THREE.SphereGeometry(0.21,12,10),matSombra,0,23.15,1.38,0,0,0,1,1.15,0.55);
  /* braços abertos, levemente inclinados, com mangas triangulares largas */
  [-1,1].forEach(function(lado){
    var braco=pecaCristo(new THREE.CapsuleGeometry(0.6,8.4,4,14),mat,
      lado*6.35,23.62,0,0,0,lado*(Math.PI/2-0.045));
    braco.scale.set(1,1,0.82);
    /* manga: triângulo de tecido pendendo sob o braço */
    var forma=new THREE.Shape();
    forma.moveTo(lado*1.55,24.05);
    forma.lineTo(lado*10.7,23.25);
    forma.lineTo(lado*3.35,18.55);
    forma.quadraticCurveTo(lado*2.1,21.2,lado*1.55,24.05);
    var mangaGeo=new THREE.ExtrudeGeometry(forma,
      {depth:0.72,bevelEnabled:true,bevelThickness:0.14,bevelSize:0.14,bevelSegments:2});
    var manga=new THREE.Mesh(mangaGeo,matSombra);
    manga.position.z=-0.36;manga.castShadow=true;manga.receiveShadow=true;
    g.add(manga);
    /* mão aberta e plana, dedos estendidos */
    pecaCristo(new THREE.SphereGeometry(0.72,16,12),mat,
      lado*11.55,23.38,0,0,0,lado*-0.06,1.35,0.34,0.92);
    for(var fI=0;fI<4;fI++){
      var fz=(fI-1.5)*0.34;
      var dedo=pecaCristo(new THREE.CapsuleGeometry(0.125,0.72,3,10),mat,
        lado*12.85,23.42,fz,0,(fI-1.5)*0.1,lado*(Math.PI/2-0.05));
      dedo.scale.set(1,1,0.72);
    }
    pecaCristo(new THREE.CapsuleGeometry(0.14,0.55,3,10),mat,
      lado*11.9,23.3,0.78,0.7,0,lado*(Math.PI/2-0.5));
  });
  /* pescoço + cabeça serena: cabelo longo, barba, olhos baixos */
  pecaCristo(new THREE.CylinderGeometry(0.52,0.66,1.5,14),mat,0,25.15,0);
  var cabecaG=new THREE.Group();
  cabecaG.position.set(0,26.55,0.08);
  cabecaG.rotation.set(0.1,0.07,0); /* levemente inclinada, como na foto */
  g.add(cabecaG);
  function pecaCabeca(geo,material,x,y,z,rx,ry,rz,sx,sy,sz){
    var m=new THREE.Mesh(geo,material);
    m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);
    if(sx!==undefined)m.scale.set(sx,sy,sz);
    m.castShadow=true;cabecaG.add(m);return m;
  }
  pecaCabeca(new THREE.SphereGeometry(1.02,22,17),mat,0,0,0,0,0,0,0.88,1.13,0.94);
  /* cabelo: massa atrás/topo + mechas laterais até os ombros */
  pecaCabeca(new THREE.SphereGeometry(1.1,22,16),matSombra,0,0.24,-0.24,0,0,0,0.94,1.22,0.96);
  [-1,1].forEach(function(lado){
    pecaCabeca(new THREE.CapsuleGeometry(0.3,1.55,4,12),matSombra,
      lado*0.88,-0.72,-0.1,0.06,0,lado*0.08,1,1,0.8);
  });
  /* rosto: sobrancelhas/olhos baixos, nariz, boca e barba */
  [-1,1].forEach(function(lado){
    pecaCabeca(new THREE.SphereGeometry(0.17,12,9),matSombra,
      lado*0.33,0.3,0.86,0.25,0,lado*-0.12,1.45,0.34,0.4);
    pecaCabeca(new THREE.SphereGeometry(0.13,12,9),matSombra,
      lado*0.33,0.13,0.9,0.3,0,0,1.35,0.3,0.38);
  });
  pecaCabeca(new THREE.CapsuleGeometry(0.15,0.44,4,10),mat,0,-0.12,0.94,0.32,0,0,0.82,1,0.9);
  pecaCabeca(new THREE.SphereGeometry(0.16,12,9),matSombra,0,-0.52,0.88,0.2,0,0,1.25,0.32,0.42);
  pecaCabeca(new THREE.SphereGeometry(0.62,16,13),matSombra,0,-0.88,0.42,0.35,0,0,0.92,1.18,0.78);
  g.position.set(-150,topo,-318); g.rotation.y=0.5;
  scene.add(g);
  CRISTO_GRUPO=g;
})();
/* bondinho do Pão de Açúcar */
var bondinho=new THREE.Group();
(function(){
  var matCabine=new THREE.MeshStandardMaterial({color:0xd84315,roughness:0.38,metalness:0.35,envMapIntensity:0.9});
  var corpo=new THREE.Mesh(new THREE.RoundedBoxGeometry(3.4,2.7,3.4,3,0.22),matCabine);
  corpo.castShadow=true;bondinho.add(corpo);
  bondinho.add(caixa(3.46,1.15,3.46,MAT.vidro,0,0.42,0));
  bondinho.add(caixa(3.55,0.24,3.55,MAT.metalEscuro,0,1.48,0));
  bondinho.add(caixa(3.55,0.3,3.55,MAT.metalEscuro,0,-1.42,0));
  [-1.45,1.45].forEach(function(x){[-1.45,1.45].forEach(function(z){
    bondinho.add(caixa(0.2,2.7,0.2,MAT.metalEscuro,x,0,z));});});
  bondinho.add(cil(0.09,0.09,1.7,MAT.metalEscuro,0,2.35,0,8));
  var roldana=cil(0.34,0.34,0.18,MAT.metal,0,3.25,0,14);
  roldana.rotation.x=Math.PI/2;bondinho.add(roldana);
  bondinho.userData.dinamico=true;
  scene.add(bondinho);
})();
(function cabo(){
  [-0.55,0.55].forEach(function(off){
    var pts=[new THREE.Vector3(198+off,39.5,172),new THREE.Vector3(228+off,56,197),
             new THREE.Vector3(258+off,82.5,222)];
    var curva=new THREE.CatmullRomCurve3(pts);
    var linha=new THREE.Line(new THREE.BufferGeometry().setFromPoints(curva.getPoints(24)),
      new THREE.LineBasicMaterial({color:0x22282e,transparent:true,opacity:0.85}));
    scene.add(linha);
  });
})();
