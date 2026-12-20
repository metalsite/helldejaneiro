"use strict";
/* ----- prédios ----- */

var matTelhado=clonarComRepeticao(MAT_TELHA,4,4);
(function predios(){
  var faixas=[[32,72],[-48,4],[-128,-76],[-202,-156]];
  var platibandas=[],coberturas=[],toldos=[],acs=[],caixasDagua=[],antenas=[],varandas=[];
  var coresToldo=[0xc62828,0x1565c0,0x2e7d32,0xef6c00,0x6a1b9a,0x00838f,0xf2ead8];
  faixas.forEach(function(faixa,fi){
    for(var x=-522;x<528;x+=rand(27,36)){
      var zc=(faixa[0]+faixa[1])/2+rand(-3,3);
      if(zonaLivre(x,zc))continue;
      if(Math.abs(((x+495)%66+66)%66-33)<9)continue;      /* não fechar ruas transversais */
      if(Math.random()<(fi===3?0.42:0.1))continue;         /* respiros/vielas */
      var w=rand(17,26), d=Math.min(rand(17,25),(faixa[1]-faixa[0])-6);
      var base= x>360?rand(26,58) : x<-255?rand(16,34) : x<115&&zc>20?rand(9,20) : rand(15,42);
      var h=base*(fi===3?0.55:1);
      var matF=pick(FACHADAS);
      var p=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),matF);
      var telhadoP=new THREE.Mesh(new THREE.PlaneGeometry(w,d),matTelhado);
      telhadoP.rotation.x=-Math.PI/2;telhadoP.position.set(x,h+0.03,zc);
      telhadoP.receiveShadow=true;scene.add(telhadoP);
      p.position.set(x,h/2,zc); p.castShadow=true; p.receiveShadow=true;
      scene.add(p); addCol(x,zc,w,d,h);
      platibandas.push({x:x,y:h+0.32,z:zc,sx:w+0.55,sy:0.65,sz:d+0.55});
      platibandas.push({x:x,y:Math.min(h,4.6),z:zc,sx:w+0.4,sy:0.42,sz:d+0.4}); /* marquise do térreo */
      if(Math.random()<0.62){ /* cobertura da laje: sólida p/ quem pousa no telhado */
        var cob={x:x+rand(-w/4,w/4),y:h+1.15,z:zc+rand(-d/4,d/4),
          sx:rand(3,6.5),sy:rand(1.6,3),sz:rand(3,6.5),ry:rand(-0.2,0.2)};
        coberturas.push(cob);addCol(cob.x,cob.z,cob.sx,cob.sz,h+1.15+cob.sy/2);
      }
      if(Math.random()<0.5){ /* caixa d'água da laje: sólida também */
        var cxd={x:x+rand(-w/3,w/3),y:h+1.05,z:zc+rand(-d/3,d/3),
          sx:rand(0.8,1.25),sy:rand(0.85,1.2),sz:rand(0.8,1.25),cor:pick([0x37474f,0x546e7a,0x8d6e63,0x263238])};
        caixasDagua.push(cxd);addCol(cxd.x,cxd.z,2.3,2.3,h+2.0);
      }
      if(Math.random()<0.42)antenas.push({x:x+rand(-w/3,w/3),y:h+rand(2.4,4.2),z:zc+rand(-d/3,d/3),
        sy:rand(4.5,8.5)});
      /* toldos das lojas nas duas frentes */
      [-1,1].forEach(function(lado){
        if(Math.random()<0.72)toldos.push({x:x,y:3.55,z:zc+lado*(d/2+1.05),
          sx:w*0.86,sy:0.14,sz:2.3,rx:lado*0.42,cor:pick(coresToldo)});
      });
      /* aparelhos de ar-condicionado e varandas salientes */
      var nAC=randi(1,5);
      for(var ai=0;ai<nAC;ai++){
        var ladoAC=Math.random()<0.5?-1:1;
        acs.push({x:x+rand(-w/2+1.4,w/2-1.4),y:rand(4.5,Math.max(5.5,h-1.5)),
          z:zc+ladoAC*(d/2+0.34),sx:1,sy:1,sz:1,ry:ladoAC>0?0:Math.PI});
      }
      if(h>13&&Math.random()<0.6){
        var nVar=randi(2,5);
        for(var vi=0;vi<nVar;vi++){
          var ladoV=Math.random()<0.5?-1:1;
          varandas.push({x:x+rand(-w/2+2.4,w/2-2.4),y:rand(6,h-2.4),
            z:zc+ladoV*(d/2+0.85),sx:rand(2.6,4.2),sy:0.24,sz:1.7});
        }
      }
    }
  });
  instanciar(new THREE.BoxGeometry(1,1,1),MAT.concreto,platibandas);
  instanciar(new THREE.BoxGeometry(1,1,1),clonarComRepeticao(MAT_TIJOLO,2,1),coberturas);
  instanciar(new THREE.BoxGeometry(1,1,1),
    new THREE.MeshStandardMaterial({roughness:0.85,envMapIntensity:0.4}),toldos);
  instanciar(new THREE.BoxGeometry(1.05,0.78,0.62),
    new THREE.MeshStandardMaterial({color:0xe2e7e9,roughness:0.6,metalness:0.25}),acs);
  instanciar(new THREE.CylinderGeometry(1.15,1.15,1.9,14),
    new THREE.MeshStandardMaterial({roughness:0.8}),caixasDagua);
  instanciar(new THREE.CylinderGeometry(0.045,0.07,1,6),MAT.metalEscuro,antenas);
  instanciar(new THREE.BoxGeometry(1,1,1),MAT.concreto,varandas);
})();
/* favela colorida nas encostas (instanciada por morro) */
(function favela(){
  var cores=[0xe57373,0xffb74d,0xfff176,0xaed581,0x4fc3f7,0xba68c8,0xf06292,0xe0e0e0,0x90a4ae,0xff8a65,0x81d4fa];
  var janelaTex=texCanvas(128,128,function(g,w,h){
    g.fillStyle="#f4f1ea";g.fillRect(0,0,w,h);
    manchas(g,w,h,8,"rgba(90,80,70,A)",0.2,60);
    g.fillStyle="#263238";g.fillRect(14,18,30,36);g.fillRect(82,18,30,36);
    g.fillStyle="rgba(159,212,232,.85)";g.fillRect(17,21,24,14);g.fillRect(85,21,24,14);
    g.fillStyle="#4e342e";g.fillRect(50,72,30,56);
    g.fillStyle="#c9a86a";g.beginPath();g.arc(73,100,3.4,0,7);g.fill();
    g.strokeStyle="rgba(60,54,48,.6)";g.lineWidth=3;g.strokeRect(3,3,w-6,h-6);
  });
  var matCasa=new THREE.MeshStandardMaterial({map:janelaTex,roughness:0.95,envMapIntensity:0.35});
  [[-195,-252,72],[-428,-238,48],[388,-222,58]].forEach(function(f){
    var casas=[],telhados=[],caixas=[];
    for(var i=0;i<150;i++){
      var ang=rand(-0.55,1.2), dist=rand(f[2]*0.3,f[2]*0.95);
      var x=f[0]+Math.sin(ang)*dist, z=f[1]+Math.cos(ang)*dist;
      var y=alturaChao(x,z); if(y<2)continue;
      var w=rand(4.5,8.5),h=rand(3.4,8.2),d=rand(4.5,8.5),ry=rand(-0.4,0.4);
      casas.push({x:x,y:y+h/2-0.7,z:z,sx:w,sy:h,sz:d,ry:ry,cor:pick(cores)});
      telhados.push({x:x,y:y+h-0.55,z:z,sx:w+0.5,sy:0.34,sz:d+0.5,ry:ry,
        cor:pick([0x8a4a34,0x6b5a4a,0x9e9e9e,0x795548])});
      if(Math.random()<0.3)caixas.push({x:x+rand(-1.6,1.6),y:y+h+0.15,z:z+rand(-1.6,1.6),
        sx:0.62,sy:0.62,sz:0.62,cor:0x263238});
    }
    var instCasas=instanciar(new THREE.BoxGeometry(1,1,1),matCasa,casas,{sombra:false});
    var instTel=instanciar(new THREE.BoxGeometry(1,1,1),
      new THREE.MeshStandardMaterial({roughness:0.95}),telhados,{sombra:false});
    var instCx=instanciar(new THREE.CylinderGeometry(0.85,0.85,1.25,12),
      new THREE.MeshStandardMaterial({roughness:0.85}),caixas,{sombra:false});
    [instCasas,instTel,instCx].forEach(function(inst){registrarLOD(inst,f[0],f[1],560);});
  });
})();

/* ----- túnel sob o morro (Copacabana ↔ Botafogo) ----- */
(function tunel(){
  var matRocha=clonarComRepeticao(MAT_ROCHA,7,3);
  [[-54,10],[26,78]].forEach(function(seg){
    var zc=(seg[0]+seg[1])/2, prof=seg[1]-seg[0];
    var esq=caixa(17,17,prof,matRocha,-29.5,8.5,zc); scene.add(esq); addCol(-29.5,zc,17,prof,17);
    var dir=caixa(17,17,prof,matRocha,-0.5,8.5,zc);  scene.add(dir); addCol(-0.5,zc,17,prof,17);
    var teto=caixa(12,9.5,prof,matRocha,-15,12.2,zc); scene.add(teto);
    var copa=new THREE.Mesh(new THREE.ConeGeometry(21,13,18,3),matMorro);
    copa.position.set(-15,22,zc); copa.castShadow=true; scene.add(copa);
    /* luzes do túnel */
    for(var z=seg[0]+5;z<seg[1];z+=9){
      var luz=caixa(0.5,0.18,2.2,new THREE.MeshStandardMaterial({color:0xfff3c4,emissive:0xffdf8a,emissiveIntensity:1.6}),-15,7.3,z);
      luz.castShadow=false; scene.add(luz);
    }
  });
  [-56,80].forEach(function(z){
    var portal=caixa(15,9.5,1.6,clonarComRepeticao(MAT_CONCRETO,5,3),-15,4.75,z); scene.add(portal);
    [-4.6,4.6].forEach(function(off){
      var vent=cil(1.05,1.05,0.35,MAT.metalEscuro,-15+off,7.9,z+(z<0?-0.95:0.95),18);
      vent.rotation.x=Math.PI/2;scene.add(vent);
      var gradeV=new THREE.Mesh(new THREE.CircleGeometry(0.92,18),
        new THREE.MeshStandardMaterial({map:TEX_GRADE,transparent:true,alphaTest:0.3,side:THREE.DoubleSide,roughness:0.5,metalness:0.7}));
      gradeV.position.set(-15+off,7.9,z+(z<0?-1.15:1.15));scene.add(gradeV);
    });
    var buraco=caixa(11,7.4,1.8,new THREE.MeshStandardMaterial({color:0x11161c,roughness:1}),-15,3.7,z);
    buraco.castShadow=false; scene.add(buraco);
    var placa=new THREE.Mesh(new THREE.PlaneGeometry(11,2.4),
      new THREE.MeshBasicMaterial({map:placaTex("TÚNEL","Copacabana · Botafogo","#37474f")}));
    placa.position.set(-15,10.6,z+(z<0?-0.9:0.9)); if(z<0)placa.rotation.y=Math.PI;
    scene.add(placa);
  });
})();

/* ----- marcos: Arcos, Escadaria Colorida, Maracanã, Catedral, Museu da Orla, Forte ----- */
var tram, BANDEIRA=null;
(function arcos(){
  var mat=clonarComRepeticao(MAT_CONCRETO,3,3); mat.color.set(0xe6dcc4);
  for(var x=390;x<=474;x+=12){
    scene.add(caixa(2.6,15,3.4,mat,x,7.5,-30)); addCol(x,-30,2.6,3.4,15);
    scene.add(caixa(2.2,6,3,mat,x,18,-30));
  }
  scene.add(caixa(92,2.6,3.6,mat,432,16.2,-30));
  scene.add(caixa(92,1.8,3.2,mat,432,22,-30));
  for(var i=0;i<7;i++){ /* arcos */
    var arco=new THREE.Mesh(new THREE.TorusGeometry(4.6,0.85,8,18,Math.PI),mat);
    arco.position.set(396+i*12,10.4,-30); arco.castShadow=true; scene.add(arco);
  }
  for(var i2=0;i2<7;i2++){ /* arcos superiores menores */
    var arco2=new THREE.Mesh(new THREE.TorusGeometry(2.5,0.55,8,16,Math.PI),mat);
    arco2.position.set(396+i2*12,17.6,-30); arco2.castShadow=true; scene.add(arco2);
  }
  for(var px3=388;px3<=476;px3+=4)scene.add(caixa(0.24,1.05,0.24,mat,px3,23.4,-28.6));
  scene.add(caixa(92,0.2,0.24,mat,432,23.95,-28.6));
  tram=new THREE.Group();
  var matTram=new THREE.MeshStandardMaterial({color:0xf9a825,roughness:0.42,metalness:0.3,envMapIntensity:0.8});
  var corpoTram=new THREE.Mesh(new THREE.RoundedBoxGeometry(7.4,2.5,2.6,2,0.18),matTram);
  corpoTram.position.y=1.65;corpoTram.castShadow=true;tram.add(corpoTram);
  tram.add(caixa(7.45,1.05,2.66,MAT.vidro,0,2.15,0));
  tram.add(caixa(7.7,0.34,2.9,MAT.metalEscuro,0,3.05,0));
  tram.add(caixa(2.2,0.5,0.1,MAT.branco,0,1.15,1.34));
  [-2.5,2.5].forEach(function(x){[-1.05,1.05].forEach(function(z){
    var rodaT=cil(0.42,0.42,0.2,MAT.preto,x,0.42,z,14);rodaT.rotation.x=Math.PI/2;tram.add(rodaT);});});
  var panto=caixa(0.09,1.15,0.09,MAT.metalEscuro,-0.7,3.75,0);panto.rotation.z=0.5;tram.add(panto);
  var panto2=caixa(0.09,1.15,0.09,MAT.metalEscuro,0.7,3.75,0);panto2.rotation.z=-0.5;tram.add(panto2);
  tram.add(caixa(1.9,0.09,0.5,MAT.metalEscuro,0,4.3,0));
  tram.position.set(400,23,-30); tram.userData.dinamico=true; scene.add(tram);
  var placa=new THREE.Mesh(new THREE.PlaneGeometry(13,3),
    new THREE.MeshBasicMaterial({map:placaTex("ARCOS DA LAPA","","#6a1b9a")}));
  placa.position.set(432,8,-25.8); scene.add(placa);
})();
(function selaron(){
  var mosaico=texCanvas(256,64,function(g,w,h){
    var cores2=["#c62828","#1565c0","#f9a825","#2e7d32","#ffffff","#ef6c00","#00838f","#6a1b9a"];
    for(var y=0;y<4;y++)for(var x=0;x<16;x++){
      g.fillStyle=pick(cores2);g.fillRect(x*16+1,y*16+1,14,14);
      g.fillStyle="rgba(255,255,255,.35)";g.fillRect(x*16+1,y*16+1,14,4);
    }
  });
  mosaico.wrapS=mosaico.wrapT=THREE.RepeatWrapping;mosaico.repeat.set(3,1);
  var matMosaico=new THREE.MeshStandardMaterial({map:mosaico,roughness:0.42,envMapIntensity:0.8});
  for(var i=0;i<26;i++){
    var z=40-i*1.45, y=(i+1)*(7.5/26);
    var degrau=caixa(8.6,0.34,1.55,matMosaico,398,y-0.17,z);
    scene.add(degrau);
  }
  [-4.65,4.65].forEach(function(off){
    var muro=caixa(0.7,4.4,40,MAT.grafite,398+off,2.2,21);
    muro.rotation.x=0.185;scene.add(muro);addCol(398+off,21,0.8,40);
  });
  scene.add(caixa(10,7.5,8,MAT.pedra,398,3.75,-1)); addCol(398,-1,10,8,7.5);
  var placa=new THREE.Mesh(new THREE.PlaneGeometry(10,2.6),
    new THREE.MeshBasicMaterial({map:placaTex("ESCADARIA COLORIDA","","#ad1457")}));
  placa.position.set(398,3.4,43.5); scene.add(placa);
})();
(function maracana(){
  var tex=texCanvas(1024,256,function(g,w,h){
    g.fillStyle="#cfd8dc";g.fillRect(0,0,w,h);
    for(var i=0;i<64;i++){
      var grad2=g.createLinearGradient(i*w/64,0,(i+1)*w/64,0);
      grad2.addColorStop(0,"#8fa3ad");grad2.addColorStop(0.5,"#eef3f5");grad2.addColorStop(1,"#7e939e");
      g.fillStyle=grad2;g.fillRect(i*w/64,44,w/64,h-44);
    }
    manchas(g,w,h,14,"rgba(80,92,100,A)",0.18,110);
    g.fillStyle="#0d47a1";g.fillRect(0,10,w,42);
    g.fillStyle="#ffd23f";g.fillRect(0,52,w,6);
    g.fillStyle="#fff";g.font="900 34px Arial";g.textAlign="center";
    g.fillText("MARACANÃ · MARACANÃ · MARACANÃ · MARACANÃ",w/2,42);
    g.fillStyle="rgba(20,30,40,.85)";
    for(var pI=0;pI<16;pI++)g.fillRect(24+pI*64,h-52,34,52);
  });
  tex.wrapS=THREE.RepeatWrapping; tex.repeat.set(3,1);
  var estadio=new THREE.Mesh(new THREE.CylinderGeometry(52,55,21,40,1,true),
    new THREE.MeshStandardMaterial({map:tex,roughness:0.85,side:THREE.DoubleSide}));
  estadio.scale.set(1.28,1,0.92); estadio.position.set(72,10.5,-228);
  estadio.castShadow=true; scene.add(estadio);
  var membrana=new THREE.Mesh(new THREE.RingGeometry(31,52,44),
    new THREE.MeshStandardMaterial({color:0xe8ecec,roughness:0.65,side:THREE.DoubleSide,envMapIntensity:0.6}));
  membrana.rotation.x=-Math.PI/2;membrana.scale.set(1.28,0.92,1);membrana.position.set(72,22.6,-228);
  scene.add(membrana);
  var teto=new THREE.Mesh(new THREE.TorusGeometry(50,3.4,8,44),MAT.branco);
  teto.rotation.x=Math.PI/2; teto.scale.set(1.28,0.92,1); teto.position.set(72,21.5,-228);
  scene.add(teto);
  var gramado=new THREE.Mesh(new THREE.CircleGeometry(47,36),
    new THREE.MeshStandardMaterial({color:0x2e9e4f,roughness:1}));
  gramado.rotation.x=-Math.PI/2; gramado.scale.set(1.28,0.92,1);
  gramado.position.set(72,1.2,-228); scene.add(gramado);
  addCol(72,-228,128,92,22.6);
  [[18,-268],[126,-268],[18,-188],[126,-188]].forEach(function(p){
    scene.add(cil(0.35,0.5,30,MAT.metalEscuro,p[0],15,p[1],8));
    var matFoco=registrarNoturno(new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff6d8,emissiveIntensity:0.4}),0.25,2.6);
    var foco=caixa(6,3.4,0.7,matFoco,p[0],30.5,p[1]);
    foco.lookAt(72,4,-228); scene.add(foco);
  });
})();
(function catedral(){
  var cone=new THREE.Mesh(new THREE.CylinderGeometry(15,6.5,40,4),
    new THREE.MeshStandardMaterial({color:0x9aa0a3,roughness:0.95,flatShading:true}));
  cone.position.set(492,20,-122); cone.rotation.y=Math.PI/4; cone.castShadow=true; scene.add(cone);
  addCol(492,-122,24,24,40);
  [0xc62828,0x1565c0,0xf9a825,0x2e7d32].forEach(function(cor,i){
    var vitral=caixa(1.6,34,0.4,registrarNoturno(new THREE.MeshStandardMaterial({color:cor,emissive:cor,emissiveIntensity:0.55}),0.5,1.9),
      492+Math.cos(i*Math.PI/2+0.78)*10.5,19,-122+Math.sin(i*Math.PI/2+0.78)*10.5);
    vitral.lookAt(492,19,-122); scene.add(vitral);
  });
})();
(function museuOrla(){
  var pir=new THREE.Mesh(new THREE.ConeGeometry(17,13,4),
    new THREE.MeshStandardMaterial({color:0xbcd6e2,roughness:0.16,metalness:0,transparent:true,opacity:0.82,
      flatShading:true,envMapIntensity:1.4}));
  pir.position.set(196,10.5,50); pir.rotation.y=Math.PI/4; pir.castShadow=true; scene.add(pir);
  addCol(196,50,22,22,17);
  [[186,40],[206,40],[186,60],[206,60]].forEach(function(p){scene.add(cil(0.7,0.7,6,MAT.concreto,p[0],3,p[1],10));});
  var placa=new THREE.Mesh(new THREE.PlaneGeometry(10,2.6),
    new THREE.MeshBasicMaterial({map:placaTex("MUSEU DA ORLA","Aterro","#37474f")}));
  placa.position.set(196,3,64.5); scene.add(placa);
})();
(function forte(){
  var mat=MAT.pedra;
  scene.add(caixa(30,4.5,16,mat,-32,2.25,128)); addCol(-32,128,30,16,4.5);
  scene.add(caixa(8,8,8,mat,-40,4,126)); addCol(-40,126,8,8,8);
  [-38,-28].forEach(function(x){
    var cano=cil(0.32,0.42,6,MAT.metalEscuro,x,5.6,133,10);
    cano.rotation.x=Math.PI/2.25; scene.add(cano);
  });
  var placa=new THREE.Mesh(new THREE.PlaneGeometry(11,2.6),
    new THREE.MeshBasicMaterial({map:placaTex("FORTE DE COPACABANA","","#4e342e")}));
  placa.position.set(-32,3,119.6); placa.rotation.y=Math.PI; scene.add(placa);
  scene.add(cil(0.07,0.1,11,MAT.metal,-32,10.5,128,8));
  var texBandeira=texCanvas(256,170,function(g,w,h){
    g.fillStyle="#0a7a3d";g.fillRect(0,0,w,h);
    g.fillStyle="#ffd23f";g.beginPath();
    g.moveTo(w/2,14);g.lineTo(w-20,h/2);g.lineTo(w/2,h-14);g.lineTo(20,h/2);g.closePath();g.fill();
    g.fillStyle="#123a8a";g.beginPath();g.arc(w/2,h/2,37,0,7);g.fill();
    g.strokeStyle="#fff";g.lineWidth=8;g.beginPath();
    g.moveTo(w/2-36,h/2+12);g.quadraticCurveTo(w/2,h/2-16,w/2+36,h/2+8);g.stroke();
    g.fillStyle="#fff";
    for(var eI=0;eI<22;eI++){g.beginPath();g.arc(w/2+rand(-28,28),h/2+rand(-26,28),1.8,0,7);g.fill();}
  });
  BANDEIRA=new THREE.Mesh(new THREE.PlaneGeometry(4.6,3,12,6).clone(),
    new THREE.MeshStandardMaterial({map:texBandeira,side:THREE.DoubleSide,roughness:0.85}));
  BANDEIRA.position.set(-29.6,14.2,128);BANDEIRA.castShadow=true;BANDEIRA.userData.dinamico=true;
  scene.add(BANDEIRA);
})();

/* ----- vegetação, postes, quiosques, placas ----- */

/* ----- vegetação instanciada com vento, postes, fiação e mobiliário urbano ----- */
var lampMat=registrarNoturno(new THREE.MeshStandardMaterial({color:0xfff6d8,emissive:0xffdf8a,emissiveIntensity:0.12}),0.12,2.4);
var lampGlowMat=new THREE.PointsMaterial({size:3.8,map:texBrilho,color:0xffdf8a,transparent:true,
  opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true});
var frondaTex=texCanvas(256,256,function(g,w,h){
  g.clearRect(0,0,w,h);g.lineCap="round";
  for(var f=0;f<11;f++){
    var ang=-Math.PI/2+(f-5)*0.36;
    var ex=w/2+Math.cos(ang)*w*0.48, ey=h*0.94+Math.sin(ang)*h*0.58+38;
    var cx=w/2+Math.cos(ang)*w*0.3, cy=h*0.94+Math.sin(ang)*h*0.44;
    g.strokeStyle="#256b38";g.lineWidth=6;
    g.beginPath();g.moveTo(w/2,h*0.94);g.quadraticCurveTo(cx,cy,ex,ey);g.stroke();
    for(var t=0.16;t<1;t+=0.07){
      var px=(1-t)*(1-t)*w/2+2*(1-t)*t*cx+t*t*ex;
      var py=(1-t)*(1-t)*h*0.94+2*(1-t)*t*cy+t*t*ey;
      var comp=26*(1-t*0.55);
      g.strokeStyle="rgba("+randi(38,66)+","+randi(128,168)+","+randi(52,80)+",.95)";
      g.lineWidth=3.4;
      g.beginPath();g.moveTo(px,py);g.lineTo(px-comp,py+comp*0.72);g.stroke();
      g.beginPath();g.moveTo(px,py);g.lineTo(px+comp,py+comp*0.72);g.stroke();
    }
  }
});
var frondaMat=materialComVento(new THREE.MeshStandardMaterial({map:frondaTex,transparent:true,alphaTest:0.24,
  side:THREE.DoubleSide,roughness:1,envMapIntensity:0.3}),0.085,3.8);
var copaMat=materialComVento(new THREE.MeshStandardMaterial({roughness:1,flatShading:true,envMapIntensity:0.3}),0.035,3.4);
var PALMEIRAS=[],ARVORES=[],ARBUSTOS=[],TUFO=[];
function palmeira(x,z,esc){
  var altP=rand(5.5,8.2)*(esc||1);
  PALMEIRAS.push({x:x,z:z,h:altP,rot:rand(0,Math.PI*2),incl:rand(-0.06,0.06)});
  addCol(x,z,0.55,0.55,alturaChao(x,z)+altP);
}
function arvore(x,z,esc){
  var altA=rand(2.6,3.9)*(esc||1);
  ARVORES.push({x:x,z:z,h:altA,esc:esc||1,rot:rand(0,Math.PI*2)});
  addCol(x,z,0.6,0.6,alturaChao(x,z)+altA);
}
(function vegetacao(){
  for(var x=-528;x<300;x+=rand(14,20))palmeira(x+rand(-2,2),101.5);
  for(var x2=-520;x2<270;x2+=rand(23,33))palmeira(x2,79.5,0.92);
  for(var x3=-500;x3<520;x3+=rand(38,58))palmeira(x3,pick([27,-53]),0.85);
  for(var i=0;i<52;i++){var px=rand(118,262),pz=rand(30,76);if(dist2d(px,pz,196,50)>20)arvore(px,pz,rand(1,1.55));}
  for(var j=0;j<44;j++){var ang=rand(0,Math.PI*2),lx=-335+Math.cos(ang)*rand(97,113),lz=-98+Math.sin(ang)*rand(55,67);arvore(lx,lz,rand(0.9,1.45));}
  for(var k=0;k<84;k++){
    var ax=rand(-520,520), az=pick([27,-53,-133])+rand(-1.5,1.5);
    if(!zonaLivre(ax,az))arvore(ax,az,rand(0.75,1.05));
  }
  [[-150,-22],[150,-102],[330,42],[-420,42],[450,-102]].forEach(function(pr){
    for(var t=0;t<9;t++)arvore(pr[0]+rand(-20,20),pr[1]+rand(-13,13),rand(0.9,1.3));
  });
  for(var m=0;m<170;m++){ /* mata nas encostas */
    var morro=pick(MORROS), a=rand(0,Math.PI*2), d=morro.r*rand(0.42,0.96);
    var mx=morro.x+Math.cos(a)*d, mz=morro.z+Math.sin(a)*d;
    if(mz>-215&&Math.random()<0.62)continue;
    arvore(mx,mz,rand(1.15,2));
  }
  for(var b=0;b<220;b++){ /* arbustos em parques, Lagoa e calçadas */
    var bx,bz;
    var sorte=Math.random();
    if(sorte<0.4){bx=rand(116,264);bz=rand(29,77);}
    else if(sorte<0.65){var aa=rand(0,Math.PI*2);bx=-335+Math.cos(aa)*rand(98,112);bz=-98+Math.sin(aa)*rand(56,66);}
    else{bx=rand(-525,525);bz=pick([96.8,79.8,26.6,-53.4])+rand(-0.8,0.8);}
    ARBUSTOS.push({x:bx,z:bz,esc:rand(0.5,1.15),rot:rand(0,6.3)});
  }
  for(var gI=0;gI<520;gI++){ /* tufos de grama */
    var gx,gz;
    if(Math.random()<0.55){gx=rand(114,266);gz=rand(28,78);}
    else{var ga=rand(0,Math.PI*2);gx=-335+Math.cos(ga)*rand(96,112);gz=-98+Math.sin(ga)*rand(54,66);}
    TUFO.push({x:gx,z:gz,esc:rand(0.7,1.5),rot:rand(0,6.3)});
  }
})();
(function montarVegetacao(){
  var troncoPalmeira=new THREE.CylinderGeometry(0.13,0.27,1,8).clone();troncoPalmeira.translate(0,0.5,0);
  instanciar(troncoPalmeira,clonarComRepeticao(MAT_MADEIRA,1,4),PALMEIRAS.map(function(pl){
    return {x:pl.x,y:alturaChao(pl.x,pl.z),z:pl.z,sy:pl.h,rz:pl.incl,ry:pl.rot};
  }));
  var frondas=[],cocos=[];
  PALMEIRAS.forEach(function(pl){
    var y=alturaChao(pl.x,pl.z)+pl.h+0.95;
    for(var i=0;i<3;i++)frondas.push({x:pl.x+pl.incl*pl.h,y:y,z:pl.z,ry:pl.rot+i*Math.PI/3});
    for(var c=0;c<3;c++)cocos.push({x:pl.x+pl.incl*pl.h+rand(-0.24,0.24),y:y-1.55,z:pl.z+rand(-0.24,0.24),
      sx:0.85,sy:0.85,sz:0.85});
  });
  instanciar(new THREE.PlaneGeometry(5.4,3.9),frondaMat,frondas);
  instanciar(new THREE.SphereGeometry(0.19,9,7),
    new THREE.MeshStandardMaterial({color:0x6d7c2e,roughness:0.9}),cocos);
  var troncoArvore=new THREE.CylinderGeometry(0.15,0.3,1,8).clone();troncoArvore.translate(0,0.5,0);
  instanciar(troncoArvore,clonarComRepeticao(MAT_MADEIRA,1,3),ARVORES.map(function(ar){
    return {x:ar.x,y:alturaChao(ar.x,ar.z),z:ar.z,sy:ar.h,ry:ar.rot};
  }));
  var copas=[];
  var verdes=[0x2e7d43,0x256b38,0x3c9150,0x1e5c30,0x4a9a58,0x357a44];
  ARVORES.forEach(function(ar){
    var y0=alturaChao(ar.x,ar.z);
    for(var i=0;i<3;i++){
      var esc=rand(0.85,1.4)*ar.esc;
      copas.push({x:ar.x+rand(-0.95,0.95),y:y0+ar.h+rand(0.75,1.85),z:ar.z+rand(-0.95,0.95),
        sx:esc,sy:esc*rand(0.82,1.05),sz:esc,ry:rand(0,6.3),cor:pick(verdes)});
    }
  });
  instanciar(new THREE.IcosahedronGeometry(1.72,1),copaMat,copas);
  instanciar(new THREE.IcosahedronGeometry(0.85,1),copaMat,ARBUSTOS.map(function(ab){
    return {x:ab.x,y:alturaChao(ab.x,ab.z)+0.42*ab.esc,z:ab.z,
      sx:ab.esc*1.25,sy:ab.esc*0.72,sz:ab.esc,ry:ab.rot,cor:pick(verdes)};
  }));
  var tufoTex=texCanvas(128,128,function(g,w,h){
    g.clearRect(0,0,w,h);g.lineCap="round";
    for(var i=0;i<46;i++){
      var x=w/2+rand(-34,34);
      g.strokeStyle="rgba("+randi(46,96)+","+randi(130,185)+","+randi(44,80)+",.96)";
      g.lineWidth=rand(2.4,4.4);
      g.beginPath();g.moveTo(x,h);g.quadraticCurveTo(x+rand(-8,8),h*0.55,x+rand(-30,30),rand(4,h*0.42));g.stroke();
    }
  });
  var tufoMat=materialComVento(new THREE.MeshStandardMaterial({map:tufoTex,transparent:true,alphaTest:0.3,
    side:THREE.DoubleSide,roughness:1}),0.06,0.85);
  var tufos=[];
  TUFO.forEach(function(t){
    var y=alturaChao(t.x,t.z)+0.4*t.esc;
    tufos.push({x:t.x,y:y,z:t.z,sx:t.esc,sy:t.esc,sz:t.esc,ry:t.rot});
    tufos.push({x:t.x,y:y,z:t.z,sx:t.esc,sy:t.esc,sz:t.esc,ry:t.rot+Math.PI/2});
  });
  instanciar(new THREE.PlaneGeometry(0.95,0.85),tufoMat,tufos,{sombra:false});
})();
/* postes de iluminação + postes de energia com fiação aérea */
(function postes(){
  var mastros=[],bracos=[],lampadas=[],brilhos=[];
  function poste(x,z,virado){
    mastros.push({x:x,y:3.2,z:z});
    bracos.push({x:x,y:6.35,z:z+virado*0.9});
    lampadas.push({x:x,y:6.26,z:z+virado*1.78});
    brilhos.push(x,6.26,z+virado*1.78);
  }
  for(var x=-530;x<535;x+=36){poste(x,80.5,1);poste(x+18,95.5,-1);}
  for(var x2=-530;x2<535;x2+=48){poste(x2,10.5,1);poste(x2+24,-69.5,1);poste(x2,-149.5,1);}
  instanciar(new THREE.CylinderGeometry(0.09,0.14,6.4,9),MAT.metalEscuro,mastros);
  instanciar(new THREE.BoxGeometry(0.13,0.13,1.95),MAT.metalEscuro,bracos);
  instanciar(new THREE.BoxGeometry(0.46,0.17,0.85),lampMat,lampadas,{sombra:false});
  var geoBrilho=new THREE.BufferGeometry();
  geoBrilho.setAttribute("position",new THREE.BufferAttribute(new Float32Array(brilhos),3));
  var pontosBrilho=new THREE.Points(geoBrilho,lampGlowMat);
  pontosBrilho.frustumCulled=false;scene.add(pontosBrilho);
  /* energia: postes de concreto, cruzetas e fios com barriga */
  var postesE=[],cruzetas=[],fios=[];
  [27,-53,-133].forEach(function(z){
    var tops=[];
    for(var px=-528;px<=528;px+=44){
      if(zonaLivre(px,z)&&Math.random()<0.5)continue;
      postesE.push({x:px,y:4.6,z:z});
      cruzetas.push({x:px,y:8.75,z:z});
      tops.push(px);
    }
    for(var i=0;i<tops.length-1;i++){
      if(tops[i+1]-tops[i]>60)continue;
      [-1.05,0,1.05].forEach(function(off){
        var yTop=off===0?9.35:8.75;
        for(var seg=0;seg<6;seg++){
          var t0=seg/6,t1=(seg+1)/6;
          var sag0=Math.sin(t0*Math.PI)*0.85,sag1=Math.sin(t1*Math.PI)*0.85;
          fios.push(tops[i]+(tops[i+1]-tops[i])*t0,yTop-sag0,z+off*0.32,
                    tops[i]+(tops[i+1]-tops[i])*t1,yTop-sag1,z+off*0.32);
        }
      });
    }
  });
  instanciar(new THREE.CylinderGeometry(0.17,0.24,9.2,9),MAT.concreto,postesE);
  instanciar(new THREE.BoxGeometry(0.16,0.16,2.5),MAT.madeira,cruzetas);
  var geoFios=new THREE.BufferGeometry();
  geoFios.setAttribute("position",new THREE.BufferAttribute(new Float32Array(fios),3));
  var linhasFios=new THREE.LineSegments(geoFios,
    new THREE.LineBasicMaterial({color:0x1c2126,transparent:true,opacity:0.62}));
  linhasFios.frustumCulled=false;scene.add(linhasFios);
})();
/* quiosques, praia e mobiliário */
var SEMAFOROS=[];
(function quiosquesEPraia(){
  var menuTex=texCanvas(256,320,function(g,w,h){
    g.fillStyle="#17323e";g.fillRect(0,0,w,h);
    g.fillStyle="#ffd23f";g.font="900 30px Arial";g.textAlign="center";g.fillText("QUIOSQUE",w/2,42);
    g.fillStyle="#fff";g.font="700 21px Arial";g.textAlign="left";
    ["Água de coco","Caipirinha","Açaí 500ml","Milho verde","Queijo coalho","Cerveja gelada","Suco natural"].forEach(function(item,i){
      g.fillText(item,22,92+i*32);
      g.textAlign="right";g.fillStyle="#8be09a";g.fillText("R$ "+(8+i*3),w-20,92+i*32);
      g.textAlign="left";g.fillStyle="#fff";
    });
  });
  var matBulbo=registrarNoturno(new THREE.MeshStandardMaterial({color:0xffe2a0,emissive:0xffc46b,emissiveIntensity:0.25}),0.2,2.2);
  var bulbos=[],banquinhos=[];
  for(var x=-470;x<260;x+=92){
    var g=new THREE.Group();
    var corpoK=new THREE.Mesh(new THREE.RoundedBoxGeometry(5.6,2.9,4.5,2,0.12),
      clonarComRepeticao(MAT_CONCRETO,2,1));
    corpoK.position.y=1.45;corpoK.castShadow=true;corpoK.receiveShadow=true;g.add(corpoK);
    var telhado=new THREE.Mesh(new THREE.ConeGeometry(4.7,1.9,4),
      clonarComRepeticao(MAT_TELHA,3,2));
    telhado.material.color.set(pick([0xd8b8a8,0xb8c8d8,0xc8d8b8,0xe8d8b8]));
    telhado.position.y=3.9;telhado.rotation.y=Math.PI/4;telhado.castShadow=true;g.add(telhado);
    g.add(caixa(5.7,0.95,0.14,MAT.vidro,0,1.85,2.28));
    g.add(caixa(5.9,0.16,1.15,MAT.madeira,0,1.28,2.75));       /* balcão */
    var menu=new THREE.Mesh(new THREE.PlaneGeometry(1.25,1.56),
      new THREE.MeshStandardMaterial({map:menuTex,roughness:0.7}));
    menu.position.set(-3.35,1.45,2.2);menu.rotation.y=0.35;g.add(menu);
    g.add(caixa(1.1,1.5,0.8,new THREE.MeshStandardMaterial({color:0xe53935,roughness:0.5}),3.35,0.75,1.4));
    g.position.set(x,0,106);scene.add(g);addCol(x,106,5.6,4.5,3.0);
    registrarLOD(g,x,106,430);
    for(var bx2=-2.2;bx2<=2.2;bx2+=1.1)banquinhos.push({x:x+bx2,y:0.42,z:109.9});
    for(var bl=0;bl<14;bl++){
      var angB=bl/14*Math.PI*2;
      bulbos.push({x:x+Math.cos(angB)*3.35,y:3.12-Math.abs(Math.sin(angB*3))*0.14,z:106+Math.sin(angB)*2.75});
    }
  }
  instanciar(new THREE.CylinderGeometry(0.34,0.3,0.85,12),MAT.madeira,banquinhos);
  instanciar(new THREE.SphereGeometry(0.09,8,7),matBulbo,bulbos,{sombra:false});
  var cores=[0xe53935,0x1e88e5,0xfdd835,0x43a047,0xfb8c00,0x8e24aa,0x00acc1,0xec407a];
  var guardaSois=[],mastrosGuarda=[],toalhas=[],castelos=[];
  for(var i=0;i<64;i++){
    var bx=rand(-525,45),bz=rand(121,141);
    mastrosGuarda.push({x:bx,y:1.15,z:bz,rz:rand(-0.09,0.09)});
    guardaSois.push({x:bx,y:2.42,z:bz,ry:rand(0,6.3),cor:pick(cores)});
    toalhas.push({x:bx+rand(-1.9,1.9),y:0.06,z:bz+rand(-1.2,1.2),ry:rand(0,3.1),cor:pick(cores)});
    if(i%5===0)castelos.push({x:rand(-520,40),y:0.32,z:rand(124,140),sx:rand(0.7,1.4),sy:rand(0.7,1.3),sz:rand(0.7,1.4)});
  }
  instanciar(new THREE.CylinderGeometry(0.045,0.045,2.3,7),MAT.branco,mastrosGuarda);
  instanciar(new THREE.ConeGeometry(1.95,0.68,11),
    new THREE.MeshStandardMaterial({roughness:0.82,flatShading:true}),guardaSois);
  instanciar(new THREE.BoxGeometry(1.75,0.06,0.95),
    new THREE.MeshStandardMaterial({roughness:1}),toalhas,{sombra:false});
  instanciar(new THREE.ConeGeometry(0.85,0.85,10),
    new THREE.MeshStandardMaterial({color:0xdcc08e,roughness:1}),castelos);
  /* postos de salvamento */
  [[-450,"11"],[-320,"9"],[-190,"6"],[-90,"4"]].forEach(function(p){
    var g2=new THREE.Group();
    g2.add(caixa(3.4,3.4,3,MAT.branco,0,2.9,0));
    g2.add(caixa(3.95,0.42,3.55,new THREE.MeshStandardMaterial({color:0xc62828,roughness:0.65}),0,4.85,0));
    g2.add(caixa(3.5,1.15,0.12,MAT.vidro,0,3.65,1.55));
    g2.add(caixa(3.7,0.18,0.9,MAT.madeira,0,1.28,1.85));
    for(var deg=0;deg<5;deg++)g2.add(caixa(1.15,0.16,0.42,MAT.madeira,-2.25,0.35+deg*0.34,1.5-deg*0.42));
    var num=new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.8),
      new THREE.MeshBasicMaterial({map:placaTex(p[1],"POSTO","#c62828")}));
    num.position.set(0,1.9,1.56);g2.add(num);
    var boia=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.15,9,20),
      new THREE.MeshStandardMaterial({color:0xff5722,roughness:0.6}));
    boia.position.set(1.95,2.6,1.2);g2.add(boia);
    g2.position.set(p[0],0,119);scene.add(g2);addCol(p[0],119,3.4,3,5.06);
  });
  /* bancos do calçadão e do Aterro */
  var assentos=[],encostos=[];
  for(var bI=0;bI<40;bI++){
    var bancoX=rand(-525,265),bancoZ=bI<28?99.7:rand(34,72);
    if(bI>=28)bancoX=rand(120,260);
    assentos.push({x:bancoX,y:0.48,z:bancoZ});
    encostos.push({x:bancoX,y:0.92,z:bancoZ-0.34,rx:-0.16});
  }
  instanciar(new THREE.BoxGeometry(2.25,0.16,0.72),MAT.madeira,assentos);
  instanciar(new THREE.BoxGeometry(2.25,0.72,0.13),MAT.madeira,encostos);
  /* gols de futevôlei e rede na areia */
  [[-425,129],[-265,131],[-125,128]].forEach(function(gl){
    [-3.4,3.4].forEach(function(off){
      scene.add(cil(0.07,0.07,2.25,MAT.branco,gl[0]+off,1.12,gl[1],9));
      addCol(gl[0]+off,gl[1],0.3,0.3,2.25);
    });
    var trav=cil(0.06,0.06,6.9,MAT.branco,gl[0],2.25,gl[1],9);
    trav.rotation.z=Math.PI/2;scene.add(trav);
    var rede=new THREE.Mesh(new THREE.PlaneGeometry(6.8,2.1),
      new THREE.MeshStandardMaterial({map:TEX_GRADE,transparent:true,alphaTest:0.28,side:THREE.DoubleSide,roughness:0.8}));
    rede.material.map=TEX_GRADE.clone();rede.material.map.needsUpdate=true;
    rede.material.map.repeat.set(9,3);
    rede.position.set(gl[0],1.12,gl[1]-0.85);rede.rotation.x=0.32;scene.add(rede);
  });
  /* carrinhos de ambulante */
  var placaCarrinho=placaTex("ÁGUA DE COCO","gelada · milho · açaí","#2e7d32");
  for(var cI=0;cI<9;cI++){
    var cx3=-490+cI*82+rand(-16,16),cz3=cI%2?100.6:117.5;
    var car=new THREE.Group();
    car.add(caixa(1.7,1.05,1.05,new THREE.MeshStandardMaterial({color:pick(cores),roughness:0.55,metalness:0.25}),0,0.95,0));
    car.add(caixa(1.78,0.12,1.12,MAT.metal,0,1.53,0));
    car.add(caixa(0.75,0.62,0.62,MAT.branco,0.35,1.9,0));       /* caixa térmica */
    [-0.62,0.62].forEach(function(off){
      var rodaC=cil(0.3,0.3,0.12,MAT.preto,off,0.3,0.58,14);rodaC.rotation.x=Math.PI/2;car.add(rodaC);
    });
    car.add(cil(0.04,0.04,2.5,MAT.metalEscuro,-0.55,1.85,0,7));
    var guardaC=new THREE.Mesh(new THREE.ConeGeometry(1.55,0.55,11),
      new THREE.MeshStandardMaterial({color:pick(cores),roughness:0.82,flatShading:true}));
    guardaC.position.set(-0.55,3.05,0);guardaC.castShadow=true;car.add(guardaC);
    var placaC=new THREE.Mesh(new THREE.PlaneGeometry(1.65,0.52),
      new THREE.MeshBasicMaterial({map:placaCarrinho}));
    placaC.position.set(0,1.02,0.55);car.add(placaC);
    car.position.set(cx3,0,cz3);car.rotation.y=rand(-0.35,0.35);
    scene.add(car);addCol(cx3,cz3,1.9,1.3,3.4);
    registrarLOD(car,cx3,cz3,360);
  }
})();
/* pontos de ônibus, bancas, placas de rua, semáforos, lixeiras e muros */
(function mobiliario(){
  var placaOnibus=placaTex("ÔNIBUS","ponto","#1565c0");
  var anuncios=["RIO SURF","AÇAÍ DA ORLA","TEATRO DA CIDADE","MARACANÃ","FEIRA DA GLÓRIA"].map(function(txt,i){
    return texCanvas(256,384,function(g,w,h){
      var coresA=["#0d47a1","#6a1b9a","#ad1457","#1b5e20","#e65100"];
      g.fillStyle=coresA[i];g.fillRect(0,0,w,h);
      manchas(g,w,h,8,"rgba(255,255,255,A)",0.16,110);
      g.fillStyle="#ffd23f";g.beginPath();g.arc(w/2,120,66,0,7);g.fill();
      g.fillStyle="#fff";g.font="900 34px Arial";g.textAlign="center";
      txt.split(" ").forEach(function(palavra,li){g.fillText(palavra,w/2,248+li*40);});
    });
  });
  var tetosPonto=[],postesPonto=[],bancosPonto=[],vidrosPonto=[],placasPonto=[];
  var posicoesPonto=[];
  for(var x=-462;x<520;x+=118){posicoesPonto.push([x,79.2,0]);posicoesPonto.push([x+58,27.4,Math.PI]);}
  for(var x2=-420;x2<520;x2+=142)posicoesPonto.push([x2,-53.2,0]);
  posicoesPonto.forEach(function(pp){
    if(zonaLivre(pp[0],pp[1])&&pp[1]!==79.2)return;
    var ry=pp[2],dirZ=ry===0?1:-1;
    tetosPonto.push({x:pp[0],y:2.78,z:pp[1],ry:ry,rx:0.1*dirZ});
    [-2.15,2.15].forEach(function(off){
      postesPonto.push({x:pp[0]+off,y:1.38,z:pp[1]-dirZ*0.72});
    });
    bancosPonto.push({x:pp[0],y:0.55,z:pp[1]-dirZ*0.45});
    vidrosPonto.push({x:pp[0],y:1.5,z:pp[1]-dirZ*0.78});
    placasPonto.push({x:pp[0]+2.85,y:2.45,z:pp[1],ry:ry});
    postesPonto.push({x:pp[0]+2.85,y:1.5,z:pp[1],sy:1.12});
    addCol(pp[0],pp[1]-dirZ*0.5,4.7,0.8,2.86);
  });
  instanciar(new THREE.BoxGeometry(5.1,0.16,1.9),
    new THREE.MeshStandardMaterial({color:0x2e6b8a,roughness:0.45,metalness:0.5,envMapIntensity:0.8}),tetosPonto);
  instanciar(new THREE.CylinderGeometry(0.07,0.07,2.76,8),MAT.metalEscuro,postesPonto);
  instanciar(new THREE.BoxGeometry(4.3,0.14,0.55),MAT.madeira,bancosPonto);
  instanciar(new THREE.BoxGeometry(4.6,1.9,0.07),MAT.vidro,vidrosPonto,{sombra:false});
  instanciar(new THREE.PlaneGeometry(1.15,0.72),
    new THREE.MeshBasicMaterial({map:placaOnibus,side:THREE.DoubleSide}),placasPonto,{sombra:false});
  /* painéis de anúncio nos pontos */
  posicoesPonto.slice(0,14).forEach(function(pp,i){
    var matPainel=new THREE.MeshStandardMaterial({map:anuncios[i%anuncios.length],roughness:0.55,
      emissive:0xffffff,emissiveMap:anuncios[i%anuncios.length],emissiveIntensity:0.14});
    registrarNoturno(matPainel,0.12,0.85);
    var painel=new THREE.Mesh(new THREE.BoxGeometry(1.25,1.85,0.14),matPainel);
    painel.position.set(pp[0]-3.1,1.32,pp[1]);
    painel.castShadow=true;scene.add(painel);
    addCol(pp[0]-3.1,pp[1],1.3,0.4,2.25);
  });
  /* bancas de jornal */
  var bancaTex=texCanvas(384,256,function(g,w,h){
    g.fillStyle="#263238";g.fillRect(0,0,w,h);
    g.fillStyle="#ffd23f";g.font="900 34px Arial";g.textAlign="center";g.fillText("BANCA",w/2,40);
    var coresR=["#e53935","#1e88e5","#fdd835","#43a047","#8e24aa","#fb8c00","#ec407a","#00acc1"];
    for(var linha=0;linha<3;linha++)for(var col=0;col<8;col++){
      g.fillStyle=pick(coresR);g.fillRect(14+col*45,58+linha*62,38,54);
      g.fillStyle="rgba(255,255,255,.9)";g.fillRect(18+col*45,64+linha*62,30,9);
      g.fillStyle="rgba(0,0,0,.55)";g.fillRect(18+col*45,82+linha*62,30,5);g.fillRect(18+col*45,92+linha*62,22,5);
    }
  });
  var corposBanca=[],tetosBanca=[],toldosBanca=[];
  [[-396,27.6],[-198,96.8],[-66,27.6],[66,96.8],[198,27.6],[330,27.6],[462,27.6],[-264,-52.6],[132,-52.6],[396,-52.6]].forEach(function(bp){
    corposBanca.push({x:bp[0],y:1.35,z:bp[1]});
    tetosBanca.push({x:bp[0],y:2.86,z:bp[1]});
    toldosBanca.push({x:bp[0],y:2.5,z:bp[1]+1.55,rx:0.38,cor:pick([0x2e7d32,0xc62828,0x1565c0,0xef6c00])});
    addCol(bp[0],bp[1],3.4,2.4,2.97);
  });
  instanciar(new THREE.BoxGeometry(3.4,2.7,2.4),
    new THREE.MeshStandardMaterial({map:bancaTex,roughness:0.75}),corposBanca);
  instanciar(new THREE.BoxGeometry(3.8,0.22,2.8),MAT.metalEscuro,tetosBanca);
  instanciar(new THREE.BoxGeometry(3.6,0.1,1.5),
    new THREE.MeshStandardMaterial({roughness:0.85}),toldosBanca);
  /* placas de rua */
  var nomesRua=["Av. Atlântica","Av. Vieira Souto","Av. Delfim Moreira","Rua do Catete",
    "Av. Pres. Vargas","Rua das Laranjeiras","Av. Maracanã","Av. Rio Branco"];
  var postesRua=[];
  var cruzamentos=[[-462,96.6,0],[-330,96.6,1],[-198,96.6,0],[-66,27.4,3],[66,96.6,0],
    [198,27.4,5],[330,27.4,3],[462,27.4,4],[72,-132.6,6],[492,-52.6,7],[-396,27.4,2],[264,96.6,0]];
  cruzamentos.forEach(function(cr){
    postesRua.push({x:cr[0],y:1.7,z:cr[1]});
    [0,Math.PI/2].forEach(function(ry,i){
      var nome=nomesRua[(cr[2]+i)%nomesRua.length];
      var placaR=new THREE.Mesh(new THREE.PlaneGeometry(2.5,0.52),
        new THREE.MeshBasicMaterial({map:placaTex(nome,"","#0d47a1"),side:THREE.DoubleSide}));
      placaR.position.set(cr[0],3.25-i*0.58,cr[1]);placaR.rotation.y=ry;
      scene.add(placaR);
    });
    addCol(cr[0],cr[1],0.35,0.35,3.4);
  });
  instanciar(new THREE.CylinderGeometry(0.06,0.08,3.4,8),MAT.metalEscuro,postesRua);
  /* semáforos (dois grupos em fases opostas) */
  var mastrosSem=[],bracosSem=[],caixasSem=[];
  var discos=[[],[]]; /* por fase: {vermelho:[],amarelo:[],verde:[]} */
  discos=[{vermelho:[],amarelo:[],verde:[]},{vermelho:[],amarelo:[],verde:[]}];
  var faseSem=0;
  [-429,-297,-165,-33,99,231,363,495].forEach(function(sx){
    [88,18,-62].forEach(function(sz){
      var px=sx+7.6,pz=sz+8.3;
      mastrosSem.push({x:px,y:3.1,z:pz});
      bracosSem.push({x:px-2.6,y:6.05,z:pz});
      caixasSem.push({x:px-4.9,y:5.25,z:pz});
      var grupo=discos[faseSem%2];faseSem++;
      [["vermelho",0.52],["amarelo",0],["verde",-0.52]].forEach(function(luz){
        [-1,1].forEach(function(lado){
          grupo[luz[0]].push({x:px-4.9,y:5.25+luz[1],z:pz+lado*0.24,ry:lado>0?0:Math.PI});
        });
      });
      addCol(px,pz,0.4,0.4,5.9);
    });
  });
  instanciar(new THREE.CylinderGeometry(0.09,0.12,6.2,9),MAT.metalEscuro,mastrosSem);
  instanciar(new THREE.BoxGeometry(5.4,0.14,0.14),MAT.metalEscuro,bracosSem);
  instanciar(new THREE.BoxGeometry(0.52,1.62,0.42),MAT.preto,caixasSem);
  [0,1].forEach(function(f){
    var mats={
      vermelho:new THREE.MeshStandardMaterial({color:0x5c0d0d,emissive:0xff2a1e,emissiveIntensity:0.15}),
      amarelo:new THREE.MeshStandardMaterial({color:0x5c4a0d,emissive:0xffc400,emissiveIntensity:0.15}),
      verde:new THREE.MeshStandardMaterial({color:0x0d4d24,emissive:0x00e676,emissiveIntensity:0.15})
    };
    ["vermelho","amarelo","verde"].forEach(function(corL){
      instanciar(new THREE.CircleGeometry(0.17,16),mats[corL],discos[f][corL],{sombra:false,recebe:false});
    });
    SEMAFOROS.push({mats:mats,offset:f*7});
  });
  /* lixeiras, hidrantes e balizadores */
  var lixeiras=[];
  for(var lx=-520;lx<530;lx+=rand(34,52)){
    lixeiras.push({x:lx,y:0.48,z:pick([96.7,79.9,26.7,-53.3]),cor:pick([0x2e7d32,0xef6c00,0x546e7a])});
  }
  instanciar(new THREE.CylinderGeometry(0.34,0.28,0.95,13),
    new THREE.MeshStandardMaterial({roughness:0.6,metalness:0.35}),lixeiras);
  var hidrantes=[];
  for(var hx=-460;hx<520;hx+=rand(120,190))hidrantes.push({x:hx,y:0.42,z:pick([26.8,-53.2,79.8])});
  instanciar(new THREE.CylinderGeometry(0.2,0.26,0.85,11),
    new THREE.MeshStandardMaterial({color:0xc62828,roughness:0.5,metalness:0.3}),hidrantes);
  var balizadores=[];
  for(var bx3=-522;bx3<282;bx3+=13)balizadores.push({x:bx3,y:0.42,z:97.3});
  instanciar(new THREE.CylinderGeometry(0.09,0.11,0.85,9),MAT.metal,balizadores);
  /* muros grafitados com portões de grade entre as quadras */
  var muros=[],portoes=[];
  [74.6,-51.4].forEach(function(mz){
    for(var cx=-462;cx<528;cx+=66){
      if(zonaLivre(cx,mz))continue;
      if(cx>-48&&cx<18)continue;                    /* túnel */
      muros.push({x:cx,y:1.18,z:mz,sx:46,sy:2.36,sz:0.42});
      addCol(cx,mz,46,0.5,2.36);
      if(Math.random()<0.55){
        portoes.push({x:cx+rand(-14,14),y:1.12,z:mz+(mz>0?0.28:-0.28)});
      }
    }
  });
  instanciar(new THREE.BoxGeometry(1,1,1),clonarComRepeticao(MAT_GRAFITE,7,1),muros);
  var matPortao=new THREE.MeshStandardMaterial({map:TEX_GRADE.clone(),transparent:true,alphaTest:0.32,
    side:THREE.DoubleSide,roughness:0.45,metalness:0.75});
  matPortao.map.needsUpdate=true;matPortao.map.repeat.set(4,2);
  instanciar(new THREE.PlaneGeometry(4.4,2.25),matPortao,portoes,{sombra:false});
})();

function placaBairro(x,z,texto,sub,cor){
  var g=new THREE.Group();
  g.add(cil(0.09,0.11,4.6,MAT.metalEscuro,-3.4,2.3,0,8));
  g.add(cil(0.09,0.11,4.6,MAT.metalEscuro,3.4,2.3,0,8));
  var tex=placaTex(texto,sub,cor);
  var mat=new THREE.MeshBasicMaterial({map:tex});
  var frente=new THREE.Mesh(new THREE.PlaneGeometry(9.6,3),mat); frente.position.y=4.4; g.add(frente);
  var verso=new THREE.Mesh(new THREE.PlaneGeometry(9.6,3),mat); verso.position.y=4.4; verso.rotation.y=Math.PI; g.add(verso);
  g.position.set(x,0,z); scene.add(g);
  addCol(x-3.4,z,0.4,0.4,4.6); addCol(x+3.4,z,0.4,0.4,4.6);
}
placaBairro(-462,96.5,"LEBLON","Av. Delfim Moreira","#00695c");
placaBairro(-322,96.5,"IPANEMA","Av. Vieira Souto","#ad1457");
placaBairro(-150,96.5,"COPACABANA","Av. Atlântica","#0d47a1");
placaBairro(38,96.5,"BOTAFOGO","Enseada","#37474f");
placaBairro(150,96.5,"FLAMENGO","Aterro","#c62828");
placaBairro(296,27,"CATETE · GLÓRIA","Largo do Machado","#6a1b9a");
placaBairro(458,27,"LAPA","Arcos · Escadaria Colorida","#4a148c");
placaBairro(70,-133,"TIJUCA","Maracanã","#1b5e20");
placaBairro(258,-133,"LARANJEIRAS","","#e65100");
placaBairro(492,-53,"CENTRO","Av. Presidente Vargas","#263238");
/* céu: nuvens, estrelas, sol/lua */
var nuvens=[];
(function ceu(){
  var texNuvem=texCanvas(256,128,function(g,w,h){
    for(var i=0;i<26;i++){
      var x=rand(40,w-40),y=rand(44,h-40),r=rand(18,44);
      var grad=g.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,"rgba(255,255,255,.55)");grad.addColorStop(1,"rgba(255,255,255,0)");
      g.fillStyle=grad;g.beginPath();g.arc(x,y,r,0,7);g.fill();
    }
  });
  for(var i=0;i<16;i++){
    var s=new THREE.Sprite(new THREE.SpriteMaterial({map:texNuvem,transparent:true,opacity:rand(0.5,0.9),depthWrite:false}));
    s.position.set(rand(-700,700),rand(150,230),rand(-420,320));
    s.scale.set(rand(150,300),rand(45,80),1);
    scene.add(s); nuvens.push(s);
  }
})();
var estrelas;
(function(){
  var n=700,pos=new Float32Array(n*3);
  for(var i=0;i<n;i++){
    var a=rand(0,Math.PI*2),e=rand(0.12,1.4),r=1150;
    pos[i*3]=Math.cos(a)*Math.cos(e)*r; pos[i*3+1]=Math.sin(e)*r; pos[i*3+2]=Math.sin(a)*Math.cos(e)*r;
  }
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  estrelas=new THREE.Points(geo,new THREE.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false}));
  scene.add(estrelas);
})();
/* cidade construída: funde o que é estático para renderizar rápido */
mesclarEstaticos();
