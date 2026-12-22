// Coordinates are local to the spell. Continuous clocks drive flowing light,
// while the one-shot envelopes independently control opening and release.
function drawMagic(c,p,f,{random,noise,clamp,polar,frames,sustain,element,paint:colors}){
  const {PI,sin,cos,min,max,sqrt,hypot,atan2}=Math,tau=2*PI;
  const t=tau*f/frames,warp=p.warp/100,er=p.erosion/100,power=p.force/100;
  const stream=i=>random(p.seed*32971+p.type*859+i*17203);
  const seed=stream(0)()*tau;
  const wrap=x=>x-Math.floor(x);
  const ramp=(x,a,b)=>clamp((x-a)/(b-a));
  function smooth(x,a,b){
    const v=ramp(x,a,b);return v*v*(3-2*v);
  }
  const open=sustain?1:smooth(f,-1,5),fade=sustain?1:smooth(f,19,10);
  const grain=(x,y)=>noise(p.texture?'36R':'34R',x+39*seed,y)*(p.texture?1.28:1.65);
  const flow=(x,y)=>warp*(noise('17_NR',x+seed*32+12*cos(t),y+12*sin(t))-.5);
  const [r,g,b]=p.color.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
  const hi=max(r,g,b),d=hi-min(r,g,b);
  const hue=d?60*(hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d):0;
  const tint=(offset,l)=>'hsl('+(hue+offset)+' '+min(100,d*225)+'% '+l+'%)';
  const shift=p.type===15?1:-1;
  const main=colors?.body??p.color,ink=colors?.ink??tint(shift*19,12),deep=colors?.shadow??tint(shift*30,36);
  const mid=colors?.dark??tint(shift*19,54);
  const light=colors?.face??tint(-shift*23,72),pale=colors?.light??tint(-shift*29,89),white=colors?.ivory??'#fff';
  c.rotate(p.angle*PI/180);
  const size=.8+.26*power;
  c.scale(size,size);
  c.lineJoin='round';
  function path(points){
    c.beginPath();for(const v of points)c.lineTo(...v);
  }
  function paint(color,alpha=1,width=0){
    if(alpha<=0)return;
    const a=c.globalAlpha;c.globalAlpha=a*clamp(alpha);
    if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}
    else{c.fillStyle=color;c.fill()}
    c.globalAlpha=a;
  }
  function poly(points,color,alpha){
    path(points);c.closePath();paint(color,alpha);
  }
  function line(points,width,color,alpha){
    if(width<=0)return;
    path(points);paint(color,alpha,width);
  }
  function ring(x,y,rx,ry,width,color,alpha=1,a=0,b=tau){
    if(min(rx,ry,width)<=0)return;
    c.beginPath();c.ellipse(x,y,rx,ry,0,a,b);paint(color,alpha,width);
  }
  function halo(x,y,radius,color,k=.8){
    if(!p.glow||k<=0||radius<1)return;
    c.save();c.globalCompositeOperation='lighter';
    const grad=c.createRadialGradient(x,y,0,x,y,radius);
    grad.addColorStop(0,color);grad.addColorStop(1,'transparent');
    c.beginPath();c.arc(x,y,radius,0,tau);paint(grad,p.glow*.01*k);c.restore();
  }
  function star(x,y,h,w=h*.67,color=white){
    if(h<.25)return;
    const k=min(h,w)*.16;
    poly([[x,y-h],[x+k,y-k],[x+w,y],[x+k,y+k],[x,y+h],[x-k,y+k],[x-w,y],[x-k,y-k]],color);
  }
  // Radial ribbons can peel away from their underlying ellipse.
  function sweep(at,width,color,alpha=1,n=40){
    const a=[],b=[];
    for(let i=0;i<=n;i++){
      const u=i/n,k=width*sin(PI*u)**.72*(.44+u);
      a.push(at(u,-k));b.push(at(u,k));
    }
    poly(a.concat(b.reverse()),color,alpha);
  }
  function jewel(x,y,a,h,w){
    if(h<.2)return;
    c.save();c.translate(x,y);c.rotate(a);
    poly([[0,-h],[w,0],[0,h],[-w,0]],deep);
    poly([[0,-h],[w,0],[0,h*.53],[-w,0]],colors.gold);
    poly([[0,-h],[0,h*.28],[-w,0]],white);
    poly([[0,-h*.53],[w*.49,0],[0,h*.46],[-w*.49,0]],main);
    c.restore();
  }

  // The distant sky stays behind the opening. Narrow light bands move
  // at different rates while the near rim rotates independently.
  function sky(){
    const rand=stream(81);
    c.save();c.rotate(-.39);
    for(let i=0;i<7;i++){
      const y=rand()*310-155,phase=rand()*tau;
      const band=(u,k)=>{
        const x=360*u-180;
        return [x,y+38*sin(5*u+phase+.33*sin(t))+k+flow(x,y)*23];
      };
      sweep(band,12+rand()*27,i%2?mid:main,.13);
      sweep(band,1+rand()*5,i%2?colors.opal:light,.21);
    }
    for(let i=0;i<26;i++){
      const x=rand()*278-139,y=rand()*330-165;
      const h=(2+rand()*5)*(.55+.45*sin(t+i));
      star(x,y,h,h*.63,i%3?pale:colors.gold);
    }
    c.restore();
  }
  function flash(){
    const beam=sustain?.85+.13*sin(2*t):smooth(f,-1,5)*smooth(f,11,6);
    const kick=sustain?.2+.32*(1+sin(t)):smooth(f,5,9)*smooth(f,14,9);
    const base=135,top=base-346*sqrt(beam),rand=stream(1);
    const radius=(56+power*44)*sqrt(open)*fade;
    const lift=sustain?1:smooth(f,13,7);
    halo(0,base,124,main,beam);
    ring(0,base,radius,radius*.18,3,light,fade);
    ring(0,base,radius*1.24,radius*.25,1.6,main,fade);
    const core=c.createLinearGradient(0,base,0,top-1);
    core.addColorStop(0,white);core.addColorStop(.44,main);core.addColorStop(1,'transparent');
    c.beginPath();c.moveTo(-radius,base);
    c.bezierCurveTo(-28*beam,base-13,-51*beam,base-136,-52*beam,top);
    c.lineTo(52*beam,top);c.bezierCurveTo(53*beam,base-163,19*beam,base-9,radius,base);
    c.quadraticCurveTo(0,base+24*beam,-radius,base);paint(core,.65*lift);
    for(let i=0;i<28;i++){
      const u=wrap(rand()+f/frames),x=(rand()-.5)*radius*1.94;
      const y=base-350*u,w=(1+rand()*4)*sin(PI*u)*fade;
      const h=(8+rand()*87)*(.26+beam)*(1-er*.7*grain(x,y));
      if(colors){
        const dx=warp*19*sin(i+t);
        poly([[x,y+h],[x-w,y],[x+dx,y-h*1.2],[x+w,y]],i%3?light:colors.gold,.69*lift);
      }else poly([[x-w,y+h],[x-w*.6,y-h],[x+w,y-h*1.2],[x+w,y+h]],i%3?main:pale,.82);
    }
    c.beginPath();c.moveTo(-radius,base);
    c.quadraticCurveTo(0,base-12,-12*beam,top);c.lineTo(12*beam,top);
    c.quadraticCurveTo(0,base-12,radius,base);paint(core,beam);
    for(let i=0;i<24;i++){
      const v=wrap(f/frames+rand()),x=(rand()-.5)*radius*2.52;
      const y=base-335*v,h=(2+rand()*9)*sin(PI*v)*fade;
      star(x,y,h,h*.7,i%3?light:white);
    }
    for(let j=0;j<3;j++){
      const at=(u,k)=>{
        const a=j*tau/3+u*6.3-t+seed;
        const r=(93+21*sin(9*u+seed)+warp*28*cos(3*a))*(1-.52*u);
        return [(r+k)*sin(a)*beam,base-u*(base-top)*.92+k*.43*cos(a)];
      };
      for(const [w,col] of [[19,mid],[13,light],[7,white]])sweep(at,w*beam,col);
      if(colors){
        sweep((u,k)=>at(u,k-21*beam),3*beam,colors.gold);
        const v=wrap(f/frames+j/3);
        jewel(...at(v,0),.23*sin(t+j),16*sin(PI*v)*beam,6*beam);
      }
      for(let i=1;i<=2;i++)element?.emit(j*2+i,...at(i*.37,0),-PI/2,48*beam);
    }
    if(colors){
      for(let i=0;i<12;i++){
        const a=i*tau/12+t,r=radius*1.35;
        const arc=(v,k)=>[(r+k)*cos(a+.48*v),base+(r*.24+k)*sin(a+.48*v)];
        sweep(arc,i%3?1.7:3.5,colors.gold,fade);
        jewel(...arc(.5,0),0,beam*(i%3?6:12),beam*4);
      }
    }
    const y=sustain?base-166-46*cos(t):base-165*smooth(f,0,6)+30*smooth(f,8,12);
    halo(0,y,110,main,beam+kick);
    star(0,y,185*beam,43*beam,pale);
    star(0,y,155*beam,28*beam);
    c.save();c.translate(0,y);c.scale(1,.16);halo(0,0,224,light,kick);c.restore();
    star(0,y,60*kick,244*kick,light);star(0,y,40*kick,228*kick);
    if(!sustain){
      const v=smooth(f,8,19);
      ring(0,y,210*v,42*v,3*(1-v),light,1-v);
      for(let i=0;i<20;i++){
        const x=(rand()-.5)*440*v;
        const Y=y+(rand()-.5)*64*v;
        const w=rand()*41*(1-v);
        line([[x-w,Y],[x+w,Y]],rand()*4+.6,i%2?white:main,sin(PI*v));
      }
    }
  }
  // A cut propagates down the long axis before its two lips separate.
  // Facets follow the lips while detached chips continue outwards.
  function rift(){
    c.rotate(.46);
    const length=sustain?1:smooth(f,-1,3)*smooth(f,18,12);
    const gap=(sustain?.92+.08*sin(t):smooth(f,1,6)*smooth(f,14,8));
    const center=u=>sin(u*9+seed)*warp*14*gap;
    const lip=(u,side,k=0)=>{
      const y=(u-.5)*440*length,h=sin(PI*u)**.71;
      const rough=grain(u*379,side*88+6*cos(t));
      const width=54+13*sin(8*u+side*2-t)+flow(u*164,side*104)*66+er*40*(rough-.45);
      return [center(u)+side*h*(gap*width+k),y];
    };
    const strip=(s,k)=>Array.from({length:37},(_,i)=>lip(i/36,s,k));
    const outline=strip(1,0).concat(strip(-1,0).reverse());
    halo(0,0,178,mid,gap);
    for(const side of [-1,1]){
      for(const [k,col] of [[26,deep],[17,main],[8,pale],[4,white]]){
        poly(strip(side,k*length).concat(strip(side,0).reverse()),col);
      }
    }
    poly(outline,ink);
    c.save();c.clip();
    if(colors)sky();
    halo(-38,56,110,mid,1.24);halo(36,-86,86,main,1.4);
    const rand=stream(2);
    for(let i=0;i<66;i++){
      const x=(rand()-.5)*155,u=wrap(rand()+f/frames);
      star(x,(u-.5)*388,(i%8?2:9)*sin(PI*u),i%8?1:5,i%3?white:light);
    }
    c.restore();
    for(const side of [-1,1]){
      for(let i=0;i<9;i++){
        const u=.12+.76*(i+rand()*.72)/9;
        const h=(7+39*rand())*gap;
        const tip=lip(u,side,21+h);
        poly([lip(u-.086,side,8),tip,lip(u+.014,side,17),lip(u+.08,side,7)],i%2?main:mid);
        poly([lip(u-.056,side,5),tip,lip(u+.012,side,9)],i%2?light:main);
        if(colors){
          const root=lip(u,side,12);
          poly([root,tip,lip(u+.08,side,7)],i%2?deep:colors.opal,.68);
          line([root,tip],1.8,colors.gold,gap);
          if(i%3===1)jewel(...tip,.18*side,11*gap,5*gap);
        }
        if(i%2)element?.emit(i+(side+1)*8,...lip(u,side,14),side===1?0:PI,45*gap);
      }
      const u=.49+side*(.27+.09*sin(t));
      star(...lip(u,side,5),36*gap,66*gap);
    }
    for(let i=0;i<42;i++){
      const u=rand(),side=i%2?1:-1,v=sustain?wrap(rand()+f/frames):ramp(f,rand()*6,16+rand()*3);
      const x=side*sin(PI*u)**.71*78,y=(u-.5)*390;
      const dx=side*v*(30+rand()*88)*(.34+er),dy=(rand()-.5)*v*96;
      const h=(5+rand()*20)*sin(PI*v);
      c.save();c.translate(x+dx,y+dy);c.rotate(side*v*(rand()-.5)*3);
      poly([[0,-h],[side*h*.49,0],[0,h]],i%3?main:pale);
      poly([[0,-h],[-side*h*.26,.3*h],[0,h]],i%3?mid:main);
      c.restore();
    }
    const cut=sustain?0:length*(1-gap);
    star(0,0,228*cut,8*cut);
  }
  function portal(){
    const k=sustain?1:smooth(f,0,6)*smooth(f,17,10);
    const h=(sustain?1:smooth(f,-1,4)*smooth(f,19,12));
    c.scale(.74*(.12+.88*k),h);
    const radius=172+4*sin(t);
    const grad=c.createRadialGradient(-20,20,0,0,0,radius);
    for(const [u,col] of [[0,ink],[.53,ink],[.88,deep],[1,main]])grad.addColorStop(u,col);
    c.beginPath();c.arc(0,0,radius,0,tau);paint(grad,.95);
    if(colors){
      c.save();c.clip();sky();
      const well=c.createRadialGradient(-16,19,0,0,0,radius*.83);
      well.addColorStop(0,ink);well.addColorStop(.44,ink);well.addColorStop(1,'transparent');
      c.fillStyle=well;c.fillRect(-radius,-radius,radius*2,radius*2);
      for(let i=0;i<5;i++){
        const u=wrap(f/frames+i/5),r=radius*(1-.87*u);
        const at=(v,k)=>polar(seed+u*2+v*3+i*2.4,r+k+5*sin(v*9+t));
        sweep(at,2.6*sin(PI*u),colors.opal,.41);
      }
      c.restore();
    }
    const rand=stream(3);
    for(let i=0;i<72;i++){
      const u=wrap(rand()+f/frames),a=rand()*tau+u*.83;
      const r=radius*(1-u**.66);
      star(...polar(a,r),sin(PI*u)*(i%7?3:10),i%7?2:6,i%2?pale:main);
    }
    for(let i=0;i<16;i++){
      const a=seed+i*2.4+t;
      const depth=i<6;
      const at=(u,k)=>{
        const b=a+u*(depth?2.8:1.74);
        const r=depth?38+u*125:radius+49*(1-u)**3;
        const bend=24*flow(88*cos(b),88*sin(b))+10*warp*sin(6*b-t);
        const tooth=er*(grain(144*cos(b),144*sin(b))-.5)*26;
        return polar(b,r+k+bend+tooth);
      };
      sweep(at,depth?6:13,i%2?main:mid,depth?(colors?.17:.35):.95);
      if(!depth){
        sweep(at,7,i%2?pale:light,colors?.76:1);
        sweep(at,colors?1.8:3,white);
        element?.emit(i,...at(.63,0),a+2,43);
      }
    }
    ring(0,0,radius-15,radius-15,2,light,.8);
    if(colors){
      // The gold frame turns against the flowing outer strokes.
      for(let i=0;i<8;i++){
        const a=i*PI/4+.09*sin(t+seed);
        const at=(u,w)=>polar(a+u*PI/4,191+w-17*sin(PI*u)**2);
        sweep(at,5,deep);sweep(at,2.6,colors.gold);
        ring(0,0,194,194,1.6,pale,.8,a+.12,a+.67);
        jewel(...polar(a,191),a+PI/2,i%2?15:26,i%2?7:12);
        for(const side of [-1,1])
          jewel(...polar(a+side*.086,185),a+PI/2,7,3);
      }
    }
    for(let i=0;i<5;i++){
      const a=i*tau/5-t+seed;
      ring(0,0,204,204,2,main,.9,a,a+.83);
      const pos=polar(a,radius);
      halo(...pos,55,main);star(...pos,23,30);
    }
  }
  // Each rotating pattern travels one repeated sector per period. Individual
  // glyphs, gaps and travelling highlights remain distinct on the outer dial.
  function sigil(){
    const summon=p.shape===2,compass=p.shape===1,rand=stream(4);
    const rise=sustain?1:smooth(f,-1,6);
    const lit=sustain?1:smooth(f,17,9);
    const strength=rise*lit;
    const breath=.5+.5*sin(t+seed);
    const spin=t+seed;
    const point=(a,r)=>polar(a-PI/2,r);
    function diamond(x,y,w,h,color,alpha=1){
      poly([[x,y-h],[x+w,y],[x,y+h],[x-w,y]],color,alpha);
    }
    function dial(r,n,angle,width,alpha=1){
      for(let i=0;i<n;i++){
        const a=i*tau/n+angle;
        const active=sustain?1:ramp(f+.9-i/n*4,0,2)*ramp(18-f-(1-i/n)*5,0,3);
        const cut=.04+er*grain(128*cos(a),128*sin(a))*.55;
        const stop=a+tau/n*(1-cut)*active;
        ring(0,0,r,r,width,main,alpha,a,stop);
        ring(0,0,r+width*.25,r+width*.25,width*.38,white,alpha,a,stop);
      }
    }
    function rune(i){
      const glyph=[
        [[-5,-7],[0,-2],[5,-7],[0,1],[0,7]],
        [[-5,3],[0,-7],[5,3],[-5,0],[0,7]],
        [[-4,6],[-4,-6],[4,0],[-3,1],[4,6]],
        [[0,7],[0,-7],[5,-2],[-5,3]],
        [[-4,-6],[-4,3],[0,7],[4,3],[4,-6],[0,-2],[-4,-6]],
        [[-5,-1],[0,-7],[5,-1],[0,6],[-5,-1]]
      ];
      const k=clamp(.68+.42*cos(i*1.36-t)-er*grain(i*17,11)*.6);
      line(glyph[Math.floor(rand()*glyph.length)],2,i%3?pale:light,k);
    }
    function needle(a,length,width,base){
      c.save();c.rotate(a);
      const pts=[[0,-length],[width,-base],[0,-base*.62],[-width,-base]];
      poly(pts,main,.92);
      poly([pts[0],pts[1],pts[2]],mid,.93);
      poly([pts[0],[0,-base*.84],[-width*.68,-base]],colors?.gold??pale);
      diamond(0,-base,width*.62,width,ink);
      diamond(0,-base,width*.28,width*.67,white);
      c.restore();
    }
    const y=summon?86:0,sy=summon?.38:1;
    c.save();c.translate(0,y);c.scale(1,sy);
    const radius=.4+.6*sqrt(open);
    c.scale(radius,radius);c.globalAlpha*=fade;
    halo(0,0,222,mid,.45*strength);
    c.beginPath();c.arc(0,0,179,0,tau);paint(ink,.17*open);
    dial(190,12,seed*.1,4);
    dial(145,8,-t/8,6);
    ring(0,0,181,181,1.6,colors?.gold??pale,open);
    ring(0,0,155,155,1.6,main,open);
    for(let i=0;i<48;i++){
      const a=i*tau/48+.08*sin(t)+seed*.18;
      c.save();c.rotate(a);
      if(i%6===0&&colors){
        // Eight-point brass clasps echo the embroidered stars on the hat.
        star(0,-168,13,9,colors.gold);
        c.translate(0,-168);c.rotate(PI/4);star(0,0,9,7,colors.ivory);
      }else if(i%6===0)diamond(0,-168,6,12,main);
      else{c.translate(0,-168);rune(i)}
      c.restore();
    }
    for(let j=0;j<4;j++){
      const a=spin+j*PI/2;
      sweep((u,k)=>polar(a+u*.98,190+k+warp*7*sin(6*u)),4,light,lit);
      star(...polar(a+.85,190),14*strength);
    }
    const turn=(compass?t/8:.26*sin(t))+.04*warp*sin(2*t);
    c.save();c.rotate(turn);
    if(compass){
      for(let i=0;i<8;i++){
        const a=i*PI/4;
        const A=point(a,144),B=point(a+PI*.75,144);
        line([A,B],2.5,light,lit);
        line([point(a,121),point(a+PI/2,121)],1.7,main,lit);
        ring(...A,10,10,3,pale,lit);
        c.save();c.rotate(a);diamond(0,-144,5,8,main,lit);c.restore();
      }
      for(let i=0;i<8;i++){
        const a=i*PI/4;
        needle(a+PI/8,(87+breath*19)*strength,10*strength,48*strength);
        needle(a,(124+6*breath)*strength,16*strength,68*strength);
        needle(a,188+36*strength,10,186);
      }
      c.save();c.rotate(-turn);dial(80,8,PI/16,3);c.restore();
      ring(0,0,49,49,3,pale,lit);
    }else{
      const n=summon?6:3;
      for(let i=0;i<n;i++){
        const a=tau*i/n;
        const A=point(a,132);
        line([A,point(a+tau/3,132)],4,main,lit);
        line([point(a,122),point(a+tau/3,122)],1.4,pale,lit);
        ring(...point(a+PI/n,76),57,57,2,light,.72*lit);
        c.save();c.translate(...A);c.rotate(a);
        c.beginPath();c.arc(0,0,23,0,tau);paint(ink,.9);
        ring(0,0,23,23,3,pale);ring(0,0,18,18,2,main);
        diamond(0,0,7,14,white);diamond(0,0,4,7,mid);c.restore();
      }
      if(!summon){
        // A crescent drawn with two circular arcs leaves its interior clear.
        c.beginPath();c.arc(0,0,52,-PI/4,PI*1.25);
        c.arc(0,-52/sqrt(2),52/sqrt(2),PI,0,true);
        c.closePath();paint(main,lit);
      }
    }
    c.restore();
    ring(0,0,34,34,2,light,lit);
    halo(0,0,78,main,1.3*strength);
    star(0,0,(49+breath*12)*strength,(34+breath*9)*strength,main);
    star(0,0,41*strength,25*strength);
    c.restore();
    if(summon){
      const height=(236+21*breath)*strength;
      const rays=c.createLinearGradient(0,y,0,y-height-1);
      rays.addColorStop(0,main);rays.addColorStop(1,'transparent');
      for(let i=0;i<26;i++){
        const a=i*tau/26+seed+.08*sin(t);
        const x=151*cos(a),z=y+49*sin(a);
        const h=height*(.42+rand()*.62);
        const w=(4+rand()*23)*strength;
        poly([[x-w,z],[x+w,z],[x+w*.3,z-h],[x-w*.32,z-h]],rays,.4+rand()*.46);
      }
      for(let i=0;i<3;i++){
        const at=(u,k)=>{
          const a=i*tau/3+u*4.3-t;
          return [cos(a)*(158-111*u+warp*19*sin(6*u))+k,y+47*sin(a)*(1-u)-height*u];
        };
        sweep(at,7*strength,main);sweep(at,3*strength,pale);
      }
      const cy=y-height*.62;
      halo(0,cy,93,main,strength);
      diamond(0,cy,37*strength,76*strength,colors?.gold??main);
      diamond(0,cy,32*strength,68*strength,ink);
      diamond(0,cy,19*strength,46*strength,light);
      star(0,cy,54*strength,68*strength);
    }
    for(let i=0;i<44;i++){
      const a=rand()*tau,v=wrap(f/frames+rand());
      const r=168+v*65+flow(i*13,42)*29;
      const x=r*cos(a),z=y+sy*r*sin(a)-(summon?v*276:0);
      star(x,z,(3+rand()*10)*sin(PI*v)*sqrt(fade*open),3,i%3?main:white);
    }
    for(let i=0;i<8;i++){
      const a=i*PI/4-.1*sin(t);
      element?.emit(i,178*cos(a)*radius,y+178*sin(a)*sy*radius,summon?-PI/2:a,47*strength);
    }
  }
  function shield(){
    const rand=stream(6),kind=p.shape;
    const action=p.shieldAction,burst=kind===2;
    const casting=action==='spawn',breaking=action==='break';
    const contactFlash=smooth(f,0,4)*smooth(f,10,4);
    const hit=action?(action==='hit'||breaking?contactFlash:0):
      sustain?(.5+.5*cos(t-PI/2))**6:smooth(f,2,5)*smooth(f,9,5);
    const build=casting?smooth(f,0,10):action||sustain?1:sqrt(open);
    const scale=casting?.14+.86*build+.075*sin(PI*smooth(f,5,16)):
      action?1-.035*hit:.3+.7*build;
    const contact=kind===0?[104,-64]:kind===1?[.91*31-8*hit,-19.1]:[14,-29];
    const [cx,cy]=contact;
    const pulse=wrap((f-3)/frames);
    const wave=action==='hit'||breaking?smooth(f,2,17):0;
    const energy=sin(PI*wave);
    const crest=[[0,-196],[161,-115],[143,41],[99,127],[0,203],[-99,127],[-143,41],[-161,-115]];
    c.scale(scale,scale);
    c.globalAlpha*=action?sqrt(build):burst?build:build*fade;
    if(kind===0)bubble();
    else if(kind===1)honeycomb();
    else if(action||colors)emblem();
    else fracture();
    if(breaking)shatter(f);
    else if(colors&&burst&&!action)shatter(fractureClock());
    if(casting)assemble();
    if(action==='idle'||casting)return;
    halo(cx,cy,114,light,1.36*hit);
    for(let i=0;i<10;i++){
      const a=i*tau/10+seed+rand()*.33;
      const h=(35+rand()*71)*hit*hit;
      c.save();c.translate(cx,cy);c.rotate(a);
      poly([[7,0],[h*.46,-7*hit],[h,0],[h*.3,3*hit]],i%2?main:pale,hit);
      c.restore();
    }
    star(cx,cy,59*hit,110*hit,light);star(cx,cy,44*hit,85*hit);
    for(let i=0;i<26;i++){
      const v=sustain?wrap(f/frames+rand()):ramp(f,rand()*6+2,17+rand()*2);
      const a=rand()*tau,u=(34+rand()*124)*v;
      const x=cx+cos(a)*u,y=cy+sin(a)*u+v*v*30;
      const h=(6+22*rand())*sin(PI*v)*(.25+er)*(sustain?.4:1);
      c.save();c.translate(x,y);c.rotate(a);
      poly([[-h,0],[0,h*.18],[h*.6,0],[0,-h*.18]],i%3?light:white);c.restore();
    }
    // The centre stays clear. Reflection bands, a grazing rim and local
    // impact light all use the same moving silhouette as the shield.
    function film(outline,r,x,y){
      c.save();path(outline);c.closePath();c.clip();
      const wash=c.createRadialGradient(0,0,r*.28,0,0,r);
      wash.addColorStop(0,'transparent');wash.addColorStop(.42,'transparent');wash.addColorStop(.73,mid);
      wash.addColorStop(.89,light);wash.addColorStop(1,colors.opal);
      paint(wash,.3);
      const s=sin(t+seed);
      for(const [offset,width,alpha] of [[-134,28,.15],[-99,5,.26],[128,17,.1]]){
        const at=(u,k)=>[offset+14*s+(u-.5)*220+k+27*sin(u*PI),440*u-220];
        sweep(at,width,white,alpha);
      }
      if(hit){
        const spot=c.createRadialGradient(x,y,0,x,y,102);
        spot.addColorStop(0,white);spot.addColorStop(.36,main);spot.addColorStop(1,'transparent');
        c.beginPath();c.arc(x,y,102,0,tau);paint(spot,.61*hit);
      }
      if(energy&&kind!==0){
        for(let i=0;i<2;i++){
          const v=clamp(wave*1.22-i*.22),d=258*v;
          const h=sin(PI*v)**.73;
          ring(x,y,d,d,19*h,light,.23*h);
          for(let j=0;j<4;j++){
            const a=seed+j*PI/2+v*.86;
            const at=(u,k)=>[x+(d+k)*cos(a+u*1.48),y+(d+k)*sin(a+u*1.48)];
            sweep(at,5*h,j%2?white:colors.gold,h);
          }
        }
      }
      c.restore();
    }

    // On cast two points trace the actual perimeter in opposite directions.
    // Once they meet the temporary lines fade, leaving the idle rim.
    function stitch(outline){
      if(!casting||f>=16)return;
      const v=smooth(f,0,13),k=1-smooth(f,10,16),n=outline.length;
      for(const side of [-1,1]){
        const at=u=>{
          const q=wrap(side*u*.5+(kind===0?.75:0))*n,i=Math.floor(q);
          const [x,y]=outline[i],[X,Y]=outline[(i+1)%n];
          return [x+(X-x)*(q-i),y+(Y-y)*(q-i)];
        };
        const points=Array.from({length:85},(_,i)=>at(v*i/84));
        line(points,11,colors.gold,.56*k);line(points,4,white,k);
        star(...at(v),34*k,21*k);
      }
    }

    function bubble(){
      const R=178+4*sin(t+seed);
      const bearing=atan2(cy,cx),axis=hypot(cx,cy)/R,z=sqrt(1-axis*axis);
      const shell=(a,k=0)=>{
        const dent=hit*(.5+.5*cos(a-bearing))**23;
        const r=R+k-dent*(16+warp*22)+flow(70*cos(a),70*sin(a))*13;
        return polar(a,r);
      };
      const outline=Array.from({length:161},(_,i)=>shell(tau*i/160));
      if(colors){
        film(outline,R,cx,cy);
        poly(outline,main,.045);paint(deep,.89,9);paint(light,1,4);
        stitch(outline);
      }else{
        const grad=c.createRadialGradient(0,0,R*.32,0,0,R+4);
        for(const [u,col] of [[0,main+'06'],[.68,main+'24'],[.96,main+'99'],[1,light]])grad.addColorStop(u,col);
        poly(outline,grad);paint(main,1,5);
      }
      c.save();c.clip();
      // Project circles about the contact normal onto the front hemisphere.
      // Occluded sections of a ripple disappear over the horizon.
      c.rotate(bearing);
      for(let j=0;j<3;j++){
        const u=action?clamp(wave*1.32-j*.16):wrap(pulse+j/3);
        const a=u*2.32,r=R*sin(a),x=R*axis*cos(a);
        const fov=Math.acos(max(-1,min(1,-R*z*cos(a)/max(.001,r*axis))));
        const intensity=sin(PI*u)**.55*(j===0?1:.47);
        if(colors&&intensity>.01){
          const at=(v,k)=>{
            const b=PI-fov+2*fov*v;
            return [x+(r+k)*z*cos(b),(r+k)*sin(b)];
          };
          sweep(at,22*intensity,light,.26*intensity,84);
          sweep(at,5*intensity,colors.gold,intensity,84);
        }
        ring(x,0,r*z,r,7,main,intensity,PI-fov,PI+fov);
        ring(x,0,r*z,r,2,pale,intensity,PI-fov,PI+fov);
      }
      c.restore();
      for(let i=0;i<10;i++){
        const a=seed+i*tau/10+.11*sin(t+i);
        const span=.37+rand()*.62;
        const at=(u,k)=>shell(a+u*span,k-(i%2?8:24)+er*grain(i*94,u*112)*10);
        sweep(at,i%2?8:3,i%3?light:main,.89);
        if(i%2)sweep(at,4,white);
        element?.emit(i,...at(.64,0),a+.64*span,41);
      }
      if(colors){
        for(let i=0;i<6;i++){
          const a=i*PI/3+.12*sin(t);
          const at=(u,k)=>shell(a+PI*u/3,k-5-9*sin(PI*u)**2);
          sweep(at,2.7,colors.gold);
          sweep((u,k)=>shell(a+u*.86+.09,k-38+13*sin(PI*u)),9,colors.opal,.34);
          jewel(...shell(a),a+PI/2,i%3?12:20,7);
        }
      }
      // Broad asymmetric reflection lobes live on the moving outline.
      for(const a of [3.66,colors?.31:1.11]){
        sweep((u,k)=>shell(a+u*.65,k-32+12*sin(PI*u)),colors?9:13,white,colors?.73:.9);
        const pos=shell(a+.28,-17);
        halo(...pos,41,main);star(...pos,24,17);
      }
    }
    function honeycomb(){
      const radius=191+6*sin(t);
      c.save();c.transform(.91,-.1,0,1,-8*hit,0);
      const edge=hexagon(0,0,radius);
      if(colors)film(edge,radius,31,-16);
      poly(edge,main,colors?.034:.09);c.save();c.clip();
      // Neighbouring cells light up in order of distance to the hit.
      for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
        const x=52*(i+j*.5),y=45*j;
        const dist=hypot(x-31,y+16);
        if(dist>266)continue;
        const rough=grain(72+x,27+y);
        const age=wrap(pulse-dist/300+.08*warp*rough);
        const idle=.12+.16*cos(t+x*.019+y*.022);
        const response=energy*max(0,1-Math.abs(wave*262-dist)/74);
        const lightUp=action?clamp(idle+response+hit*clamp(1-dist/92)):(.5+.5*cos(tau*age))**9;
        const k=casting?smooth(f,dist/41,6+dist/41):action||sustain?1:smooth(f,-1+dist/61,2+dist/61);
        const r=(29.2-er*rough*7)*k;
        const axis=lightUp*warp*.17;
        const tile=hexagon(x+(x-31)*axis,y+(y+16)*axis,r);
        const alpha=clamp(.36+lightUp*.55+.27*dist/210-er*rough*.5);
        poly(tile,main,alpha*((colors?.08:.22)+.53*lightUp));
        paint(lightUp>.65?white:main,alpha,1.8+lightUp*2);
        poly([tile[0],tile[1],tile[2],[x,y]],light,alpha*(colors?.16:.26));
        if(colors){
          line([tile[5],tile[0],tile[1]],2.1,colors.gold,alpha*(.42+lightUp));
          poly([tile[2],tile[3],tile[4],[x,y]],colors.opal,.28*response);
        }
      }
      c.restore();
      line([...edge,edge[0]],9,mid);
      line([...edge,edge[0]],4,light);
      const inner=hexagon(0,0,radius-12);
      line([...inner,inner[0]],1.5,colors?.gold??main);
      if(colors)stitch(edge);
      for(let i=0;i<6;i++){
        const [x,y]=edge[i],[x2,y2]=edge[(i+1)%6];
        const dx=x2-x,dy=y2-y;
        const at=(u,k)=>[x+u*dx+dy*k/radius,y+u*dy-dx*k/radius];
        const s=.5+.5*sin(t+i*PI/3);
        sweep((u,k)=>at(u,k+10),5+4*s,main,.78);
        sweep((u,k)=>at(u,k),5*s,white);
        if(colors){
          jewel(x,y,atan2(y,x)+PI/2,20,8);
          jewel(...at(.5,-6),atan2(dy,dx),10,4);
        }
        star(x,y,10+s*14,10);
        element?.emit(i,...at(.48,2),atan2(-dx,dy),50);
      }
      c.restore();
    }
    function assemble(){
      const v=smooth(f,0,17),k=sin(PI*v);
      const r=184+33*(1-v);
      for(let i=0;i<6;i++){
        const a=seed+i*tau/6+v*1.24;
        const at=(u,w)=>polar(a+.92*u,r+w);
        sweep(at,11*k,main);sweep(at,5*k,colors?.gold??white);
        star(...at(.94,0),28*k,11*k);
      }
      for(let i=0;i<24;i++){
        const a=i*2.4+seed,u=ramp(f,i%4,12+i%6);
        const z=sin(u*PI),r=193*(1-u)+27;
        star(...polar(a+.55*u,r),z*(6+9*sin(i)**2),z*6,i%3?light:white);
      }
      halo(0,0,196,main,k);
    }
    function emblem(){
      const shell=crest.concat([crest[0]]);
      if(colors)film(crest,187,cx,cy);
      poly(crest,main,(colors?.055:.14)+.14*hit);
      c.save();c.clip();
      poly([[0,-199],[0,205],[165,-114]],main,colors?.06:.15);
      line(shell,24,mid);line(shell,14,main);line(shell,6,pale);
      line(shell.map(([x,y])=>[x*.86,y*.86]),3,colors?.gold??light);
      for(const side of [-1,1]){
        if(colors){
          c.save();c.scale(side,1);
          // Split feathers leave windows of clear glass around the gem.
          for(let i=0;i<3;i++){
            const y=i*26,h=1-i*.21;
            const at=(u,w)=>[13+112*h*u,-16+y+45*u-(108-i*19)*u*u+w];
            sweep(at,18*h,deep,.88);sweep(at,14*h,light,.94);
            sweep((u,w)=>at(u,w-7*h),4*h,colors.gold);
          }
          line([[0,134],[83,45],[113,-15]],2,colors.gold,.86);
          line([[0,-140],[95,-102],[121,-58]],2,light,.84);
          jewel(90,-102,.37,13,6);
          c.restore();
        }else{
          poly([[0,119],[114*side,-56],[42*side,-16],[0,-111]],light,.79);
          poly([[0,83],[75*side,-23],[0,11]],main);
        }
      }
      if(colors)jewel(0,0,0,102,33);
      const sheen=wrap(f/frames+seed)*540-270;
      poly([[sheen-130,-200],[sheen-24,-200],[sheen+130,200],[sheen+24,200]],pale,colors?.1:.18);
      if(!colors)ring(cx,cy,264*wave,264*wave,6,light,energy);
      star(0,-18,(colors?42:82)+8*cos(t),colors?24:40);c.restore();
      if(colors)stitch(crest);
      for(let i=0;i<crest.length;i++){
        const [x,y]=crest[i],a=atan2(y,x);
        const r=clamp(1-er*grain(x,y));
        if(colors)jewel(x,y,a+PI/2,16,7);
        star(x,y,(7+10*r)*(1+.4*sin(i+t)),5+flow(x,y)*5);
        element?.emit(i,x,y,a,47);
      }
    }
    // Cut the actual rendered shield into shared-edge pieces, preserving
    // its reflections, hexagons and element attachments on the shards.
    function shatter(clock){
      if(clock<=2)return;
      const source=document.createElement('canvas'),size=c.canvas.width;
      source.width=source.height=size;
      source.getContext('2d').drawImage(c.canvas,0,0);
      const inv=c.getTransform().inverse();
      c.save();c.resetTransform();c.clearRect(0,0,size,size);c.restore();
      const rng=stream(37);
      const count=colors?34+Math.round(er*26):45;
      const sites=Array.from({length:count},(_,i)=>{
        const a=i*2.4+seed+(colors?1.06:.43)*rng(),r=14+192*(i/count)**(colors?1.16:.75);
        return [cx*(1-r/220)+cos(a)*r,cy*(1-r/220)+sin(a)*r];
      });
      const bounds=[[-320,-320],[320,-320],[320,320],[-320,320]];
      const rim=kind===0?Array.from({length:64},(_,i)=>polar(i*tau/64,176)):
        kind===1?hexagon(0,0,190).map(([u,v])=>[u*.91-8*hit,v-u*.1]):crest;
      for(const [x,y] of sites){
        const pts=cell(x,y,sites,bounds);
        const dist=hypot(x-cx,y-cy),a=atan2(y-cy,x-cx);
        const delay=dist*.014+er*grain(x,y)*1.7;
        const crack=smooth(clock,2+delay,4+delay),fly=ramp(clock,5+delay,18+delay*.24);
        const spread=fly*(74+146*rng())*(.66+er*.7);
        const k=1-smooth(fly,.14,1);
        if(k<=0)continue;
        // As fragments turn edge-on, the rim flashes and the wide face
        // narrows. The closest pieces separate first along the impact normal.
        const turn=colors?fly*(2.2+4.7*grain(x,y)):0;
        const facing=cos(turn);
        c.save();c.translate(x+spread*cos(a),y+spread*sin(a)+(colors?131:86)*fly*fly);
        c.rotate((rng()-.5)*fly*(3+warp*9));c.scale(k*(colors?max(.055,Math.abs(facing)):1),k);c.translate(-x,-y);
        path(pts);c.closePath();c.clip();
        c.save();c.transform(inv.a,inv.b,inv.c,inv.d,inv.e,inv.f);
        c.globalAlpha=1;c.drawImage(source,0,0);c.restore();
        // The inner face ends just inside the physical rim.
        path(rim);c.clip();
        if(colors){
          const shine=1-Math.abs(facing);
          const facet=c.createLinearGradient(x-21,y-24,x+21,y+24);
          facet.addColorStop(0,colors.opal);facet.addColorStop(.49,main);
          facet.addColorStop(.5,mid);facet.addColorStop(1,deep);
          poly(pts,facet,(.24+.48*shine)*crack);
          paint(colors.gold,crack,5);paint(white,crack,1.7+3*shine);
        }else{
          poly(pts,main,.16*crack);paint(light,crack,5);paint(white,crack,1.7);
        }
        c.restore();
      }
    }
    function hexagon(x,y,r){
      return Array.from({length:6},(_,i)=>{
        const a=i*PI/3-PI/2;
        return [x+cos(a)*r,y+sin(a)*r];
      });
    }
    // Voronoi half-planes give adjacent pieces exactly the same crack.
    function cell(x,y,sites,bounds){
      let pts=bounds;
      for(const [X,Y] of sites){
        const dx=X-x,dy=Y-y;
        if(!dx&&!dy)continue;
        const side=([a,b])=>(a-(X+x)/2)*dx+(b-(Y+y)/2)*dy;
        const next=[];
        pts.forEach((A,i)=>{
          const B=pts[(i+1)%pts.length],u=side(A),v=side(B);
          if(u<=0)next.push(A);
          if((u<=0)!==(v<=0))next.push([A[0]+(B[0]-A[0])*u/(u-v),A[1]+(B[1]-A[1])*u/(u-v)]);
        });
        pts=next;
      }
      return pts;
    }
    function fractureClock(){
      // Restore through frame zero. The second impact lands on a closed crest.
      const phase=(f+16)%frames;
      return sustain?15*smooth(phase,0,8)*smooth(phase,20,9):f;
    }
    function fracture(){
      const sites=Array.from({length:32},(_,i)=>{
        const a=i*2.4+seed+rand()*.78,r=12+166*(i/32)**.78;
        return [cx+cos(a)*r,cy+sin(a)*r];
      });
      const shell=crest.concat([crest[0]]);
      const clock=fractureClock();
      for(let i=0;i<sites.length;i++){
        const [x,y]=sites[i],pts=cell(x,y,sites,crest);
        if(pts.length<3)continue;
        const a=atan2(y-cy,x-cx),dist=hypot(y-cy,x-cx);
        const rough=grain(x,y),delay=dist/55+er*rough*2;
        const crack=smooth(clock,2+delay,4+delay);
        const fly=ramp(clock,5+delay,18+delay*.21);
        const spread=fly*(62+rand()*102)*(.44+er);
        const shrink=1-smooth(fly,.12,1);
        c.save();c.translate(x+cos(a)*spread,y+sin(a)*spread+67*fly**2);
        c.rotate(fly*(rand()-.5)*(3+warp*8));c.scale(shrink,shrink);c.translate(-x,-y);
        c.globalAlpha*=sqrt(shrink);
        poly(pts,main,.19+.28*crack);paint(light,crack,3.6);
        c.save();c.clip();
        poly([[0,-199],[0,205],[165,-114]],main,.15);
        line(shell,24,mid);line(shell,14,main);line(shell,6,pale);
        line(shell.map(([u,v])=>[u*.86,v*.86]),3,light);
        for(const side of [-1,1]){
          poly([[0,119],[114*side,-56],[42*side,-16],[0,-111]],light,.79);
          poly([[0,83],[75*side,-23],[0,11]],main);
        }
        star(0,-18,87,40);c.restore();
        if(i>=24)element?.emit(i,x,y,a,48);
        c.restore();
      }
    }
  }
  if(p.type===13)[flash,rift,portal][p.shape]();
  else if(p.type===14)sigil();
  else shield();
}
