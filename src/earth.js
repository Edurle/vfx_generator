// Earth, foliage and healing. Geometry is evaluated at the requested frame,
// with separate random streams for the silhouette and secondary particles.
function drawEarth(c,p,f,tools){
  const {polar,frames,sustain,element,paint}=tools;
  const {PI,abs,sin,cos,atan2,min,max,sqrt}=Math,tau=2*PI;
  const rock=p.type===16;
  const {t,shape,warp,er,stream,phase,wrap,ramp,ease,grow,fade,life,grain,flow,
    tint,main,white,ink,deep,shade,light,pale,fill,poly,halo,star,stroke,band,arc}=effectBrush(c,p,f,tools,rock?1:-1);
  const mix=([x,y],[X,Y],u)=>[x+(X-x)*u,y+(Y-y)*u];
  // Map each seam into the face itself. The marks travel with the block
  // as it breaks off, including when the exposed lip turns downwards.
  function strata(top,bottom,id,heat){
    const rand=stream(810+id);
    const point=(u,v)=>mix(mix(top[0],top[1],u),mix(bottom[0],bottom[1],u),v);
    for(let i=0;i<4;i++){
      const start=.08+i*.21+rand()*.11;
      const shift=(rand()-.5)*.23;
      const end=.52+rand()*.48;
      const a=point(0,start),b=point(.37,start+shift*.24),d=point(end,start+shift);
      poly([a,b,d,point(.31,start+shift*.24+.065),point(0,start+.11)],ink,.57);
      poly([a,point(0,start+.029),b,d,point(.48,start+shift*.38-.016)],light,.76);
    }
    const u=.22+rand()*.5;
    const cuts=[point(u,0),point(u-.11,.27),point(u+.1,.37),point(u-.16,.79)];
    const vein=stroke(v=>cuts[Math.round(3*v)],v=>2.7*(1-v),3);
    band(vein,-1,1,ink);
    band(vein,-.81,.06,paint.gold,heat);
  }
  function stone(x,y,w,h,angle,id,hot){
    if(min(w,h)<.4)return;
    const rand=stream(510+id);
    c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);
    const a=[-.92,-.28],b=[-.39,-.84],top=[.47,-1+rand()*.46];
    const side=[1,.03],foot=[.33,.92],left=[-.74,.65],ridge=[.06,-.33+rand()*.3];
    poly([a,b,top,side,foot,left],ink);
    poly([a,ridge,foot,left],deep);
    poly([top,side,foot,ridge],shade);
    poly([a,b,top,ridge],main);
    poly([ridge,top,side],main,.46);
    poly([a,b,top,[0,-.65]],hot?white:light);
    poly([ridge,foot,[.46,.74]],hot?light:main);
    if(paint&&w>9){
      poly([a,b,mix(b,top,.64),mix(a,b,.73)],pale,.77);
      poly([mix(a,left,.28),mix(ridge,foot,.16),mix(ridge,foot,.3),mix(a,left,.32)],ink,.8);
      poly([mix(ridge,foot,.16),mix(side,foot,.44),mix(ridge,foot,.24)],light,.69);
    }
    c.restore();
  }
  function rocks(){
    const fissure=shape===0,spires=shape===1;
    const ground=fissure?16:spires?130:76;
    const rise=1-(1-ramp(f+1,0,6))**2;
    const impact=ease(f,0,4)*ease(f,10,5);
    const rand=stream(1);
    // Draw the cracks in a flattened ground plane. Each fork inherits the
    // current front of its parent, so no segment appears ahead of the impact.
    c.save();c.translate(0,ground);c.scale(1,fissure?.61:.24);
    halo(0,0,186,main,impact);
    const span=rise*(fissure?216:183);
    if(fissure){
      const slabs=stream(91);
      for(let i=0;i<13;i++){
        const a=i*tau/13+phase,r=(114+slabs()*98)*grow;
        const base=(37+slabs()*46)*grow;
        const face=[polar(a,base),polar(a+.08,r*.92),polar(a+.32,r),polar(a+.46,base*1.3)];
        if(paint){
          const lip=face.map(([x,y])=>[x,y+grow*(12+13*sin(i*9)**2)*fade]);
          poly([face[0],face[3],lip[3],lip[0]],ink,fade);
          poly([face[2],face[3],lip[3],lip[2]],shade,fade);
          poly([face[0],face[3],mix(face[3],lip[3],.31)],paint.gold,impact);
        }
        poly(face,deep,fade*.8);
        poly([face[0],face[1],polar(a+.2,r*.76),face[3]],shade,fade*.71);
        poly([face[0],polar(a+.05,base+16),face[3]],light,fade);
      }
    }
    for(let i=0;i<11;i++){
      const a=tau*(i+.38*rand())/11+phase;
      c.save();c.rotate(a);
      const L=(.73+.31*rand())*span;
      const pts=Array.from({length:8},(_,j)=>[L*j/7,(rand()-.5)*j*(5+warp*12)]);
      const width=(fissure?29:13)*life;
      const split=stroke(u=>pts[Math.round(7*u)],u=>width*(1-u)**.7,7);
      band(split,-1,1,ink);band(split,-.68,.64,deep);
      band(split,-.28,.43,main);band(split,-.04,.23,paint?.gold??pale,fade);
      if(paint){
        band(split,.03,.13,white,impact);
        const at=pts[3],tip=pts[5],side=i%2?1:-1;
        const fork=[at,[at[0]+9,at[1]+side*16],[tip[0]-14,tip[1]+side*22],[tip[0]+11,tip[1]+side*42]];
        const branch=stroke(u=>fork[Math.round(u*3)],u=>width*.34*(1-u),3);
        band(branch,-1,1,ink);band(branch,-.3,.29,light,impact);
      }
      if(fissure){
        const [x,y]=pts[4];
        poly([[x,y-6*life],[x+19*life,y-28*life],[x+56*life,y-46*life],[x+21*life,y-18*life],[x,y+6*life]],shade);
        if(i%2)element?.emit(i,x,y,0,52*life);
      }
      c.restore();
    }
    for(let i=0;i<6;i++)arc(0,0,span,span,i*tau/6+.14*phase,.9,6*life,i%2?main:light,fade);
    c.restore();
    // Blocks break along common irregular bedding planes. The individual
    // strata retain their face shading as they separate, spin and fall.
    function column(id,x,H,W,lean,delay){
      const rng=stream(80+id);
      const age=f-delay,rise=ease(age,-1,4);
      if(!rise)return;
      const drop=ramp(age,7,17);
      const levels=[0,.32,.66,1];
      const cuts=levels.map((u,i)=>{
        const w=W*(1-u*.45),y=-H*u;
        const rough=(grain(42*i,32*id)-.45)*er*W;
        if(paint){
          const step=w*.33*sin(id*3+phase+i*2);
          return [[-w,y+rough+step],[-.33*w,y-w*(i===3?.69:.13)+step*.32],
            [.39*w,y+rough*.46-step*.5],[w,y+rough*.6+w*.31-step]];
        }
        return [[-w,y+rough+w*.18],[-.21*w,y-w*(i===3?1.1:.27)],[.44*w,y-w*.04],[w,y+rough*.6+w*.43]];
      });
      c.save();c.translate(x,ground);c.rotate(lean);
      c.beginPath();c.rect(-300,-500,600,504);c.clip();
      for(let j=0;j<3;j++){
        const a=cuts[j],b=cuts[j+1],q=(j+.5)/3;
        const split=ramp(age,6+j*.65,16);
        const dx=split*(rng()-.5)*(50+er*125);
        const dy=(H+W*.58)*(1-rise)+drop*drop*H*1.5-90*split*q;
        c.save();c.translate(dx,dy-q*H);c.rotate(split*(rng()-.5)*2.1);c.translate(0,q*H);
        poly(a.concat(b.slice().reverse()),ink);
        for(let i=0;i<3;i++){
          poly([a[i],b[i],b[i+1],a[i+1]],[shade,deep,ink][i]);
          if(paint&&i<2)strata([b[i],b[i+1]],[a[i],a[i+1]],id*10+3*j+i,impact);
        }
        const A=b[0],B=b[1],C=b[2],D=b[3];
        const ridge=[B[0]+W*.18,B[1]+H*.17];
        poly([A,B,C,D,ridge],j===2?main:shade);
        poly([A,B,ridge,[A[0]+W*.15,A[1]+H*.16]],main);
        poly([A,B,C,[B[0],B[1]+W*.22]],light);
        poly([B,C,ridge],j===2?light:main,.76);
        poly([ridge,[ridge[0]-W*.14,ridge[1]-H*.04],a[1]],main,.78);
        const seam=[B[0]+W*.16,B[1]+H*.21];
        poly([C,[C[0]+W*.07,C[1]+H*.12],seam,[C[0]+W*.13,C[1]+H*.17],a[2]],ink,.87);
        poly([A,[A[0]+W*.13,A[1]+H*.07],a[0]],light,.68);
        const crack=stroke(u=>b[Math.round(u*3)],u=>sin(u*PI)*(.6+er*4),3);
        const flare=paint?max(impact,sin(PI*split)*.86):impact;
        band(crack,-1,1,paint?.gold??pale,flare);
        if(paint){
          const exposed=ease(split,0,.21);
          poly([A,B,C,D,ridge],light,.46*exposed);
          poly([A,B,mix(B,C,.59),mix(B,ridge,.21)],white,.63*exposed);
          band(crack,-.38,.34,white,flare);
        }
        if(j===2)element?.emit(id,...B,-PI/2,47*life);
        c.restore();
      }
      c.restore();
    }
    if(spires){
      for(const s of [-1,1]){
        column(1+s,89*s,163,38,s*(.45+.22*warp),2);
        column(5+s,47*s,245+21*s,51,s*(.22+.24*warp),1.2);
      }
      column(9,0,295,67,warp*.36*sin(phase),0);
      for(let j=0;j<5;j++){
        const side=j%2?1:-1;
        const at=u=>[side*(44+10*j+(1-u)*60),ground-171*(1-u)*(1-.12*j)];
        const streak=stroke(at,u=>sin(PI*u)*impact*5);
        band(streak,-1,1,light);
      }
    }else{
      const n=fissure?9:13;
      for(let i=0;i<n;i++){
        const a=PI*(1+(i+.2+rand()*.6)/n),L=(fissure?98:226)*(.37+.68*rand())*grow;
        const path=stroke(u=>[cos(a)*L*u,ground+sin(a)*L*u],u=>sin(PI*u)**.6*13*impact);
        band(path,-1,1,main);band(path,-.45,.47,pale);
      }
      halo(0,ground,104,light,impact*1.6);
      star(0,ground,(fissure?34:49)*impact,182*impact);
    }
    // A shallow dust wave precedes the heavier ballistic debris.
    const dust=stream(3);
    for(let i=0;i<24;i++){
      const u=ramp(f,dust()*3,13+dust()*6),s=i%2?1:-1;
      const x=s*(25+151*sqrt(u))*(.33+.67*dust()),y=ground+14-24*u+dust()*18;
      const r=(11+dust()*25)*sin(PI*u)**.72*(fissure?.55:1);
      c.save();c.translate(x,y);c.scale(r,r*.7);
      if(paint){
        const roll=.25*sin(i+u*6);
        c.globalAlpha*=1-ease(u,.44,1);
        c.beginPath();c.moveTo(-1.47,.45);
        c.bezierCurveTo(-1.75,-.21,-1.2,-.57,-.9,-.48);
        c.bezierCurveTo(-.81,-1.26,-.02+roll,-1.48,.26,-.87);
        c.bezierCurveTo(.83,-1.04,1.26,-.37,1.24,.34);
        c.quadraticCurveTo(.23,1.02,-1.47,.45);fill(shade,.88);
        c.beginPath();c.moveTo(-1.25,-.14);
        c.quadraticCurveTo(-1.07,-.68,-.62,-.35);
        c.bezierCurveTo(-.72,-1.42,.24+roll,-1.3,.19,-.48);
        c.quadraticCurveTo(.81,-.9,1.03,-.06);
        c.quadraticCurveTo(.3,-.44,.6,.15);
        c.quadraticCurveTo(0,.5,-1.25,-.14);fill(paint.dust,.91);
        arc(-.22,-.59,.52,.53,3.43,1.97,.08,light);
        c.restore();continue;
      }
      c.beginPath();c.arc(0,0,1,0,tau);fill(shade,.8);
      c.beginPath();c.arc(.1,-.25,.81,0,tau);fill(main,.85);
      c.beginPath();c.moveTo(-.68,-.34);c.quadraticCurveTo(-.32,-1.52,.77,-.84);
      c.quadraticCurveTo(.04,-1,-.68,-.34);fill(light,.91);
      c.restore();
    }
    const bits=stream(2);
    for(let i=0;i<54;i++){
      const s=i%2?1:-1,big=i<10,u=ramp(f,bits()*3,12+bits()*6.9);
      const k=grain(i*28,32);
      const x=s*(bits()*32+(21+bits()*179)*u**.69);
      const height=(fissure?102:spires?203:289)*(.25+bits()*.76);
      const y=ground-4*height*u*(1-u)+bits()*38;
      const w=(big?(spires?20:fissure?24:36):9)*(.42+bits()*.68)*sin(PI*u)**.62*(1+er*(k-.38));
      const a=s*(u*(2+warp*4)+bits()*3);
      if(!fissure&&!spires&&big){
        const trail=stroke(v=>[x*(.4+.6*v),ground+(y-ground)*v],v=>w*.46*v);
        band(trail,-1,1,main,impact*.67);
      }
      stone(x,y,w,w*(.7+bits()*.86),a,i,i%3===0);
      if(paint&&big){
        const split=ease(u,.34,.8),chip=w*er*.58*split;
        stone(x+s*26*split,y+39*split**2,chip,chip*.71,a+u*4,100+i,false);
      }
      if(!spires&&!fissure&&big)element?.emit(i,x,y,atan2(y-ground,x),w*1.95);
    }
  }
  function leaf(x,y,a,h,fold,blossom=false){
    if(h<.3)return;
    c.save();c.translate(x,y);c.rotate(a);c.scale(h,h*fold);
    if(blossom){
      // A notched petal rolls through its edge-on profile.
      c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(.14,-.49,.77,-.75,1,-.16);
      c.lineTo(.77,-.05);c.lineTo(1.02,.02);
      c.bezierCurveTo(.93,.58,.34,.52,0,0);fill(paint?.petal??tint(-103,64));
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.45,.32,1.02,.02);
      c.lineTo(.77,-.05);c.lineTo(1,-.16);
      c.quadraticCurveTo(.67,-.81,0,0);fill(paint?.blush??tint(-96,85));
      c.beginPath();c.moveTo(.33,-.19);c.quadraticCurveTo(.79,-.53,1,-.16);
      c.lineTo(.77,-.05);c.quadraticCurveTo(.76,-.29,.33,-.19);fill(white);
      poly([[0,0],[.63,-.03],[.25,.07]],white);
      if(paint){
        poly([[0,0],[.27,-.16],[.11,-.03],[.63,.08],[.23,.16]],paint.rose,.59);
        poly([[.08,0],[.55,-.15],[.31,-.03]],white,.82);
        poly([[.77,-.05],[1.02,.02],[.83,.19]],paint.blush);
      }
    }else{
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.17,-.48,.67,-.25,1,-.17);
      c.bezierCurveTo(.68,.18,.31,.52,0,0);fill(shade);
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.18,-.41,.67,-.25,1,-.17);
      c.quadraticCurveTo(.45,-.07,0,0);fill(main);
      c.beginPath();c.moveTo(.12,.03);c.quadraticCurveTo(.59,-.04,1,-.17);
      c.quadraticCurveTo(.39,.28,.12,.03);fill(deep,.55);
      poly([[0,0],[.7,-.13],[1,-.17],[.4,-.024]],light);
      poly([[.33,-.055],[.54,-.22],[.43,-.05]],pale,.86);
      if(paint){
        for(let i=0;i<3;i++){
          const x=.2+.17*i,y=-.14*x;
          poly([[x,y],[x+.22,y+.14-.04*i],[x+.06,y]],light,.79);
          poly([[x,y],[x+.17,y-.19+.035*i],[x+.07,y-.02]],pale,.68);
        }
      }
    }
    c.restore();
  }
  // The stem points along the branch tangent. Sepals unfold before the
  // petals so a growing bud stays attached even when the vine sways.
  function flower(x,y,a,h,openness,q){
    if(h<.35)return;
    c.save();c.translate(x,y);c.rotate(a);
    for(const side of [-1,1])leaf(0,0,side*(.48+openness*.76),h*.81,side*.68);
    const spread=openness*(.92+.08*cos(t+q));
    for(let i=0;i<5;i++){
      const b=(i-2)*tau/5*spread;
      leaf(0,0,b,h*(.81+.19*sin(i*8+q)),.48+.4*spread,true);
    }
    star(0,0,h*.43*spread,h*.36*spread,paint.gold);
    star(0,0,h*.19*spread,h*.19*spread,white);
    c.restore();
  }
  function nature(){
    const petals=shape===1,thorn=shape===2;
    if(petals)petalWind();
    else vines(thorn);
    const rand=stream(51);
    for(let i=0;i<42;i++){
      const u=wrap(rand()+f/frames),a=i*2.4+u*1.4;
      const r=(85+128*rand())*(.58+.42*grow);
      const x=r*cos(a),y=r*sin(a)+34*(.5-u);
      const h=(2+rand()*10)*sin(PI*u)*sqrt(life);
      star(x,y,h,h*.6,i%4?light:white);
    }
  }
  function vines(thorn){
    const count=thorn?4:3;
    const rand=stream(41);
    const energy=sustain?1:ease(f,-1,4)*ease(f,18,10);
    halo(0,125,128,main,life*.69);
    for(let j=0;j<3;j++)arc(0,146,141*grow,24*grow,j*tau/3+t/3,1.84,5*life,main);
    for(let i=0;i<count;i++){
      const side=i%2?-1:1,outer=i<2;
      const head=sustain?1:ease(f-i*.56,-1,5);
      const tail=sustain?0:ease(f,9+i*.54,18);
      const offset=phase+i*2.39+rand()*.61;
      const at=u=>{
        const sway=(7+21*warp)*sin(6*u+t+offset)*u;
        const bend=flow(i*47,112*u)*19;
        if(thorn){
          const reach=outer?147:89;
          const a=u*(outer?4.34:4.95)-.62+.13*sin(t+offset);
          return [side*(reach*sin(a)+bend+sway),147-(outer?289:334)*u+19*sin(6*u+offset)*u];
        }
        const v=max(0,u-.68),curl=v*14;
        const x=outer?120*sin(PI*min(u,.68)*.95)+17:61*sin(min(u,.68)*7.7-1);
        const y=153-(outer?307:415)*min(u,.68);
        return [side*(x+47*(cos(curl)-1))+sway+bend,y-63*sin(curl*.76)-v*22];
      };
      const width=u=>(outer?20:15)*(thorn?1.26:1)*(1-u)**.62*
        (1-er*.49*grain(132*u,i*34))*sqrt(energy);
      const body=stroke(v=>at(tail+v*(head-tail)),v=>width(v)*min(1,head*4)*ease(v,0,.12)**.36,88);
      band(body,-1,1,thorn?ink:deep);
      band(body,-.78,.48,thorn?deep:shade);
      band(body,-.85,-.29,main);
      band(body,-.86,-.69,light);
      band(body,.57,.79,shade);
      if(paint){
        // Split a finer tendril off the stem and turn it in on itself.
        for(let j=0;j<3;j++){
          if(thorn&&j!==1)continue;
          const anchor=.21+.23*j;
          const k=ease(head,anchor,anchor+.24)*ease(tail,anchor+.05,anchor-.16)*energy;
          const [x,y]=at(anchor),[X,Y]=at(anchor+.003);
          const a=atan2(Y-y,X-x),bend=side*(j%2?1:-1);
          const curl=v=>{
            const b=a+bend*(.52+v*3.25+.21*sin(t+offset+j)),d=k*(44+7*j)*sin(v*2.57);
            return [x+d*cos(b),y+d*sin(b)];
          };
          const tip=stroke(curl,v=>k*(1-v*.91)*(thorn?4.4:3.1),36);
          band(tip,-1,1,deep);band(tip,-.83,-.12,thorn?paint.rose:light);
          if(!thorn&&j===1)leaf(...curl(.74),a+1.3*bend,24*k,bend*.69);
        }
      }
      for(let j=0;j<11;j++){
        const u=.1+.074*j+rand()*.028;
        const k=ease(head,u-.06,u+.085)*ease(tail,u+.06,u-.065)*sqrt(energy);
        const [x,y]=at(u),[X,Y]=at(u+.003);
        const a=atan2(Y-y,X-x),sign=j%2?1:-1;
        const h=(25+rand()*44)*k;
        if(thorn){
          c.save();c.translate(x,y);c.rotate(a);c.scale(h,sign*h);
          c.beginPath();c.moveTo(-.38,0);c.quadraticCurveTo(.08,.25,.44,1);
          c.quadraticCurveTo(.26,.12,.46,0);fill(deep);
          poly([[-.23,.08],[.44,1],[.16,.22]],main);
          poly([[.44,1],[.16,.22],[.39,.06]],shade);
          poly([[.44,1],[.19,.45],[.24,.4]],light);
          if(paint){
            poly([[.44,1],[.09,.29],[.26,.35]],paint.rose);
            poly([[.44,1],[.17,.44],[.23,.46]],paint.gold);
            poly([[.44,1],[.29,.51],[.22,.63]],paint.petal);
          }
          c.restore();
        }else{
          const turn=paint?ease(head,u-.02,u+.16):1;
          const direction=a+sign*(.89+.28*sin(t+offset+j*2))*(.36+.64*turn);
          leaf(x,y,direction,h,sign*(.69+.35*sin(t+j))*(.32+.68*turn));
          if(paint&&(j===3||j===7)){
            const root=mix([x,y],at(u+.04),.5);
            flower(...root,a-sign*1.16,(j===3?20:27)*k,ease(head,u+.03,u+.21),offset+j);
          }
        }
        if(j===3||j===7)element?.emit(i*20+j,x,y,a+sign*1.26,52*k);
      }
      const [x,y]=at(head);
      halo(x,y,42,main,life);
      if(paint&&!thorn){
        const [X,Y]=at(head-.004);
        flower(x,y,atan2(y-Y,x-X),29*life,ease(head,.82,1),offset);
      }else star(x,y,19*life,12*life);
    }
    for(let i=0;i<20;i++){
      const v=wrap(rand()+f/frames),a=rand()*tau+t;
      const x=cos(a)*(110+rand()*68),y=174-355*v;
      const h=(10+31*rand())*sin(PI*v)*life;
      leaf(x,y,a+sin(t+i),h,cos(a*2),!thorn&&i%4===0);
    }
  }
  function petalWind(){
    const rand=stream(37);
    // The back of the stream crosses behind a second, brighter sweep.
    c.save();c.rotate(-.55);
    const head=sustain?1:ease(f,-1,6),tail=sustain?0:ease(f,8,18);
    const path=(u,j)=>{
      const a=(u*1.45+.34)*PI+j*.41+.27*sin(t+phase);
      const r=196-86*u+flow(71*u,j*26)*30;
      return [r*cos(a)+45*u,r*sin(a)*.78+21*j-12+warp*23*sin(9*u-t)];
    };
    for(let j=0;j<3;j++){
      const ribbon=stroke(v=>path(tail+v*(head-tail),j),v=>
        sin(v*PI)**.77*(j===1?18:6)*life*(1-.7*er*grain(185*v,52*j)),84);
      band(ribbon,-1,1,deep,.64);
      band(ribbon,-1,.52,main,paint?.59:.94);
      band(ribbon,-.89,-.6,paint?.gold??pale);
      if(paint){
        const spray=stroke(v=>{
          const [x,y]=path(tail+v*(head-tail),j);
          return [x+17*sin(8*v+t+j),y+29*cos(7*v-t+phase)];
        },v=>2*life*sin(PI*v));
        band(spray,-1,1,j===1?paint.blush:light,.78);
      }
    }
    for(let i=0;i<63;i++){
      const v=wrap(rand()+f/frames),j=i%3;
      // Late petals fly free instead of collecting at the tip as the trail fades.
      const u=v*head+tail*(1-v)*.42,[x,y]=path(u,j);
      const [X,Y]=path(u+.003,j);
      const a=atan2(Y-y,X-x),drift=(rand()-.5)*(68+er*114);
      const width=(i%4===0?58:19+rand()*24)*sin(PI*v)**.56*sqrt(life);
      const tilt=rand()*tau+t+v*6;
      const xx=x-sin(a)*drift+tail*(55+drift),yy=y+cos(a)*drift+tail*tail*69;
      leaf(xx,yy,a+.84*sin(tilt),width,cos(tilt),i%3!==1);
      if(i%4===0)element?.emit(i,xx,yy,a,width*.93);
    }
    c.restore();
  }
  function heal(){
    const stars=shape===0,bloom=shape===1;
    const rand=stream(77),base=stars?151:bloom?99:paint?172:130;
    const breath=.5+.5*sin(t+phase);
    const lift=sustain?1:ease(f,-1,6);
    const retreat=sustain?0:ease(f,8,18);
    const pulse=(.82+.18*breath)*life;
    // The luminous core is cut into the same silhouette at every size.
    function cross(x,y,h,a){
      if(h<.15)return;
      c.save();c.translate(x,y);c.rotate(a);c.scale(h,h);
      if(paint){
        for(let j=0;j<4;j++){
          c.rotate(PI/2);
          poly([[-.38,-.24],[-.29,-.77],[0,-1.14],[.29,-.77],[.38,-.24],[0,0]],deep,.88);
          poly([[-.32,-.23],[-.24,-.76],[0,-1.09],[.24,-.76],[.32,-.23],[0,.09]],paint.gold);
          poly([[-.22,-.17],[-.17,-.74],[0,-.91],[.17,-.74],[.22,-.17],[0,.11]],white);
          poly([[.22,-.17],[0,-.35],[0,-.01]],light);
        }
        poly([[-.43,0],[0,-.43],[.43,0],[0,.43]],white);
        star(0,0,.36,.36,main);
        c.restore();return;
      }
      const pts=[[-.32,-1],[.32,-1],[.32,-.32],[1,-.32],[1,.32],[.32,.32],
        [.32,1],[-.32,1],[-.32,.32],[-1,.32],[-1,-.32],[-.32,-.32]];
      poly(pts,main);c.scale(.76,.76);poly(pts,white);c.restore();
    }
    function motes(count,r,y,h){
      const rng=stream(91);
      for(let i=0;i<count;i++){
        const u=wrap(rng()+f/frames),v=sin(PI*u)**.75;
        const a=rng()*tau+t;
        const x=(rng()-.5)*2*r+warp*42*sin(a+6*u);
        const z=y-u*h,k=(4+rng()*23)*v*life*(1-er*grain(i*26,81)*.66);
        if(i%4===0)cross(x,z,k*ease(abs(x),32,78),.18*sin(a));
        else star(x,z,k,k*.56,i%3?pale:main);
      }
    }
    c.save();c.translate(0,base);c.scale(1,.22);
    halo(0,0,221,main,life);
    for(let i=0;i<3;i++){
      const u=wrap(f/frames+i/3),r=(63+132*u)*sqrt(grow);
      for(let j=0;j<3;j++)arc(0,0,r,r,j*tau/3+t,2.05,6*sin(PI*u)*life,j===1?white:light);
    }
    if(paint){
      const r=149*sqrt(grow);
      for(let i=0;i<12;i++){
        const a=tau*i/12+.18*sin(t+phase);
        arc(0,0,r,r,a,.48,2.4*life,paint.gold,.89);
        const [x,y]=polar(a,r);
        star(x,y,life*(i%3?12:33),life*(i%3?3:8),white);
      }
    }
    c.restore();
    // Shafts have independent rise phases and fade at their upper tips.
    const height=(stars?372:bloom?227:308)*lift;
    const beam=c.createLinearGradient(0,base,0,base-height-1);
    beam.addColorStop(0,light);beam.addColorStop(.4,main);beam.addColorStop(1,'transparent');
    for(let i=0;i<21;i++){
      const u=wrap(f/frames+rand()),x=(rand()-.5)*(stars?242:163);
      const v=sin(PI*u),w=v*(2+rand()*17)*life;
      const y=base-height*(.5+.51*v),dx=flow(123,i*26)*34;
      if(paint){
        const shaft=stroke(q=>[x+dx*q+14*q*sin(t+i+q*3),base+(y-base)*q],
          q=>w*(1-q)**.72,20);
        band(shaft,-1,1,beam,.09+v*.2);
        band(shaft,-.3,-.13,beam,.48);
      }else poly([[x-w,base],[x+w,base],[x+w*.26+dx,y],[x-w*.42+dx,y]],beam,.1+v*.34);
    }
    if(stars){
      for(let j=0;j<3;j++){
        const at=u=>{
          const v=retreat+(lift-retreat)*u,a=tau*j/3+t+v*5.4;
          return [sin(a)*(125+31*warp*sin(8*v+t))*(1-.38*v),base-334*v+cos(a)*25];
        };
        const curve=stroke(at,u=>sin(PI*u)**.65*(j?8:14)*life*(1-er*.65*grain(u*172,j*30)));
        band(curve,-1,1,main,paint?.68:1);band(curve,-.55,.27,pale);
        if(paint){
          band(curve,.76,1.04,paint.gold);
          const u=wrap(f/frames+j/3),h=sin(PI*u)*life;
          star(...at(u),25*h,12*h,white);
          const filament=stroke(v=>{
            const [x,y]=at(v);
            return [x+18*sin(8*v-t+j),y+9*cos(9*v+t)];
          },v=>1.7*life*sin(PI*v));
          band(filament,-1,1,paint.opal);
        }
        for(let i=0;i<3;i++){
          const u=wrap(f/frames+i/3);
          element?.emit(j*3+i,...at(u),-PI/2,53*sin(PI*u)*life);
        }
      }
      const cy=base-(171+breath*37)*lift-88*retreat;
      halo(0,cy,116,main,1.15*pulse);
      if(paint){
        for(let j=0;j<4;j++){
          const a=j*PI/2+t;
          arc(0,cy,65*pulse,65*pulse,a,1.28,2.1*life,paint.gold);
          star(65*pulse*cos(a),cy+65*pulse*sin(a),9*life,6*life,pale);
        }
      }
      cross(0,cy,(paint?48:54)*pulse,.06*sin(t));
      star(16*pulse,cy-34*pulse,26*life,22*life);
      motes(53,156,base,368);
    }else if(bloom){
      // Outer sepals unfold first. The tip can lift away while its root
      // stays at the heart of the flower, then peels off on release.
      for(let row=0;row<3;row++){
        const n=3-row;
        for(let i=-n;i<=n;i++){
          const u=i/n,a=abs(u),id=row*15+i+5;
          const k=sustain?1:ease(f,-.6+row*.69,5+row*.7);
          const drift=ease(retreat,.08*row,1);
          const q=t+row*1.4+a*2;
          const tilt=u*(1.5+row*.12)*(.34+.66*k)+.15*sin(q)*u+flow(14*id,36)*.16;
          const h=(249-46*row-70*a+19*sin(q))*k*(1-drift*.81);
          const w=(42-row*3+6*cos(q))*k*(1-drift);
          const x=u*(28+98*drift),y=base-11+row*6-drift*(127+104*rand());
          c.save();c.translate(x,y);c.rotate(tilt+drift*u*.45);
          const bend=warp*17*sin(q+id)-u*(paint?26:8);
          const path=stroke(v=>[bend*sin(v*PI),-v*h],v=>
            w*sin(PI*v)**(paint?.63:.78)*(1-er*.38*grain(v*71,id*24)),24);
          if(paint){
            // The throat is denser than the tip. Side veins curl away
            // from the midrib without moving off the opening petal.
            const wash=c.createLinearGradient(0,0,0,-h);
            wash.addColorStop(0,deep);wash.addColorStop(.48,main);
            wash.addColorStop(.82,row?light:paint.opal);wash.addColorStop(1,pale);
            band(path,-1,1,wash,.52+row*.13);
            band(path,-1,-.86,paint.gold,.94);band(path,.88,1,pale,.86);
            band(path,-.11,.03,white,.9);
            for(const side of [-1,1]){
              const vein=path.map(([x,y,dx,dy],j)=>{
                const offset=side*(.42+.34*sin(j*.21+.3*sin(q)));
                return [x+dx*offset,y+dy*offset,dx*.045,dy*.045];
              });
              band(vein,-1,1,pale,.69);
            }
          }else{
            band(path,-1,1,row===0?deep:shade,.95);
            band(path,-.89,.92,main,.49+row*.16);
            band(path,-.65,.25,light,.48+row*.2);
            band(path,-.5,-.32,pale);
            band(path,.54,.68,white,.73);
          }
          const top=path[path.length-1];
          star(top[0],top[1],(7+8*cos(q)**4)*life);
          if(!row&&i%2===0)element?.emit(id,top[0],top[1],-PI/2,49*life);
          c.restore();
        }
      }
      const y=base-107*lift-138*retreat+7*sin(t);
      c.save();c.translate(0,y);c.scale(pulse,pulse);
      c.beginPath();c.arc(0,0,63,0,tau);fill(deep,.69);
      for(let j=0;j<3;j++)arc(0,0,63,63,j*tau/3+t,1.98,3,pale);
      c.restore();
      halo(0,y,102,main,life);
      if(paint){
        for(let i=0;i<8;i++){
          const a=i*PI/4+.28*sin(t),r=64*pulse;
          star(r*cos(a),y+r*sin(a),12*pulse,8*pulse,paint.gold);
        }
      }else{
        star(0,y,109*pulse,114*pulse,light);
        star(0,y,96*pulse,91*pulse);
      }
      cross(0,y,46*pulse,0);
      motes(42,186,base,276);
    }else{
      const y=32-(paint?67:39)*lift-103*retreat+9*sin(t);
      // Each feather flexes about its own root, with a delayed upstroke
      // towards the tips. Mirrors share phases and surface markings.
      for(const side of [-1,1]){
        c.save();c.translate(0,y);c.scale(side,1);
        for(let i=0;i<8;i++){
          const u=i/7,q=t-u*1.8;
          const spread=sustain?.87+.13*sin(q):ease(f,-1+u,4+u*3)*fade;
          const dx=(206-119*u)*spread,dy=(-182+232*u+32*cos(q))*lift;
          const at=v=>[17+dx*v,45+dy*v-(21+warp*31)*sin(PI*v)+70*(1-spread)*v];
          const path=stroke(at,v=>(25-8*u)*spread*sin(PI*v)**.8*(1-er*.39*grain(i*81,143*v)));
          if(paint){
            const vane=path.map(([x,y,nx,ny],j)=>{
              const v=j/(path.length-1);
              const cut=max(0,sin(33*v+3*i))**9*ease(v,.31,.74)*(.26+.5*er);
              return [x-nx*cut*.5,y-ny*cut*.5,nx*(1-cut*.5),ny*(1-cut*.5)];
            });
            band(vane,-1,1,shade,.68);
            band(vane,-.95,.91,i%3?light:paint.opal,.84);
            band(vane,-.91,-.13,pale,.94);
            band(vane,-.21,-.04,paint.gold);
            band(vane,-.95,-.77,white);
            if(i%2===0)star(...at(1),10*spread,6*spread,paint.gold);
          }else{
            band(path,-1,1,shade);
            band(path,-.85,.85,main);
            band(path,-.62,.31,pale);
            band(path,-.37,.16,white);
          }
          if(i%2===0)element?.emit(i+(side+1)*6,...at(.85),-.65,43*life);
        }
        c.restore();
      }
      const haloY=y-127*life;
      for(let i=0;i<4;i++)arc(0,haloY,79*life,19*life,t+i*PI/2,1.55,5,light,life);
      if(paint){
        for(let i=0;i<6;i++){
          const a=i*PI/3-t;
          arc(0,haloY,94*life,25*life,a,.92,2.1*life,paint.gold);
          star(94*life*cos(a),haloY+25*life*sin(a),9*life,5*life,white);
        }
      }
      star(79*life*cos(t),haloY+19*life*sin(t),23*life);
      halo(0,y,106,main,1.4*pulse);
      star(0,y,139*life,65*life,main);
      star(0,y,121*life,46*life);
      motes(38,155,base,359);
    }
  }
  if(rock)rocks();
  else if(p.type===17)nature();
  else heal();
}
