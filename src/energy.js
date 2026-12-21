// Geometry is evaluated at the requested phase. A loop has no duplicated end pose.
function drawEnergy(c,p,frame,{random,noise,clamp,polar,frames,peak,sustain,element:el,paint}){
  const {sin,cos,abs,PI,pow}=Math,tau=PI*2,phase=frame/frames,t=phase*tau;
  const force=p.force/100,warp=p.warp/100,er=p.erosion/100,glow=p.glow/100;
  const kind=p.shape,seed=p.seed*7919+343,offset=seed%256;
  const wrap=x=>x-Math.floor(x);
  const rise=sustain?1:1-(1-clamp((frame+.5)/(peak+.5)))**2;
  const end=sustain?0:clamp((frame-peak)/(frames-1-peak));
  const grain=(x,y)=>noise(p.texture?'36R':'34R',x+offset,y)*(p.texture?1.25:1.7);
  const flow=(x,y)=>warp*(noise('17_NR',x+offset+8*cos(t),y+8*sin(t))-.5);
  const [r,g,b]=p.color.slice(1).match(/../g).map(h=>parseInt(h,16)/255);
  const hi=Math.max(r,g,b),delta=hi-Math.min(r,g,b);
  const hue=delta===0?0:60*(hi===r?(g-b)/delta:hi===g?2+(b-r)/delta:4+(r-g)/delta);
  const tint=(shift,light)=>'hsl('+(hue+shift)+' '+Math.min(100,delta*210)+'% '+light+'%)';
  const cool=hue>=60&&hue<=230?1:-1;
  const ink=paint?.ink??tint(cool*50,13),deep=paint?.shadow??tint(cool*39,34),shadow=paint?.dark??tint(cool*22,49);
  const main=paint?.body??p.color,light=paint?.face??tint(-cool*19,72),pale=paint?.light??tint(-cool*14,91);
  const white=paint&&(p.type!==3||frame!==4)?paint.ivory:'#fff';
  const smooth=(v,a,b)=>{const u=clamp((v-a)/(b-a));return u*u*(3-2*u)};
  function gradient(x,y,r,stops){
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    for(const [at,color] of stops)grad.addColorStop(at,color);
    return grad;
  }
  function fill(color){c.fillStyle=color;c.fill()}
  function disk(x,y,r,color){
    if(r<=0)return;
    c.beginPath();c.arc(x,y,r,0,tau);fill(color);
  }
  function aura(x,y,r,color,strength){
    if(r<=0||strength<=0||!glow)return;
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=clamp(glow*strength);
    disk(x,y,r,gradient(x,y,r,[[0,color],[1,'transparent']]));
    c.restore();
  }
  function poly(points,color){
    if(points.length<3)return;
    c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    c.closePath();fill(color);
  }
  // Concave four-point highlights with independent reach and waist.
  function spark(x,y,a,length,width,color,cross=.64){
    if(length<=0||width<=0)return;
    c.save();c.translate(x,y);c.rotate(a);
    c.beginPath();c.moveTo(-length,0);
    for(const side of [-1,1]){
      c.bezierCurveTo(side*.22*length,0,0,side*width,0,side*length*cross);
      c.bezierCurveTo(0,side*width,-side*.22*length,0,-side*length,0);
    }
    fill(color);c.restore();
  }
  // A crescent that narrows to a point at both ends.
  function crescent(rx,ry,start,span,width,color){
    const points=[];
    for(let i=0;i<=40;i++){
      const a=start+span*i/40;
      points.push([rx*cos(a),ry*sin(a)]);
    }
    for(let i=39;i>0;i--){
      const a=start+span*i/40,w=width*sin(i*PI/40);
      points.push([(rx-w)*cos(a),(ry-w)*sin(a)]);
    }
    poly(points,color);
  }
  // Stretch a bolt at the corners, pinch it between bends. Every pass shares
  // the same centreline, so changing the voltage doesn't move the lead tip.
  function arc(points,width,hot=true,outline=true){
    if(width<=0)return;
    const normals=points.map((point,i)=>{
      const [ax,ay]=points[Math.max(i-1,0)],[bx,by]=points[Math.min(i+1,points.length-1)];
      const k=(point[2]??1)/Math.max(1,Math.hypot(by-ay,bx-ax));
      return [(by-ay)*k,(ax-bx)*k];
    });
    function stroke(w,color){
      c.beginPath();c.moveTo(points[0][0],points[0][1]);
      for(const side of [1,-1]){
        for(let j=0;j<points.length;j++){
          const i=side>0?j:points.length-1-j;
          const [x,y]=points[i],[nx,ny]=normals[i];
          if(j){
            const [ax,ay]=points[i-side];
            c.quadraticCurveTo((x+ax)/2+side*nx*w*.24,(y+ay)/2+side*ny*w*.24,x+side*nx*w,y+side*ny*w);
          }else c.lineTo(x+side*nx*w,y+side*ny*w);
        }
      }
      fill(color);
    }
    if(outline&&width>1.4)stroke(width*1.7,shadow);
    stroke(width*1.22,main);
    stroke(width*.88,hot?white:light);
  }
  // Draw pressure along each segment, with a dry edge trailing the bend.
  // A return stroke briefly floods the centre, then exposes the pigment.
  function quill(points,width,side,flash){
    const left=[],right=[],core=[],shine=[],edge=[];
    for(let i=0;i<points.length;i++){
      const [x,y,w]=points[i],d=width*w*side;
      const [ax,ay]=points[Math.max(0,i-1)],[bx,by]=points[Math.min(points.length-1,i+1)];
      const scale=d/Math.max(1,Math.hypot(by-ay,bx-ax));
      const at=k=>[x+(by-ay)*scale*k,y-(bx-ax)*scale*k];
      const rough=er*grain(x+frame*4,y)*.35;
      left.push(at(-.92+rough));right.push(at(.96-rough*.37));
      edge.push(at(-.64+rough*.77));
      core.push(at(flash ? -.61 : -.35));shine.push(at(flash ? .71 : .06));
      if(i&&i<points.length-1&&abs(d)>2.3){
        const flank=i%2?1:-1;
        const tip=[x+(bx-x)*.78,y+(by-y)*.78];
        poly([at(flank*.74),at(flank*(1.19+rough)),tip,at(flank*.92)],main);
        const flick=at(flank*(1.4+rough));
        poly([flick,at(flank*1.25),[tip[0]+(x-ax)*.24,tip[1]+(y-ay)*.24]],i%3?pale:paint.gold);
      }
    }
    const outer=right.reverse();
    poly(left.concat(outer),deep);
    poly(edge.concat(outer),main);
    poly(core.concat(outer),light);
    poly(core.concat(shine.reverse()),flash||frame<7?white:pale);
  }
  // Discharge the forks independently from the root to the tip. Only
  // the surviving piece of a segment is drawn, including its travelling spark.
  function forkTrail(points,width,sign,id){
    const age=frame-5-(id%3)*.82;
    if(age<=0){quill(points,width,sign,frame===4);return 1}
    const survive=1-smooth(age,1,5.8);
    if(!survive)return 0;
    const count=points.length-1;
    for(let i=0;i<count;i++){
      const [x,y,w]=points[i],[X,Y,W]=points[i+1];
      const cut=smooth(age,.12+2.1*i/count,3+2.8*i/count);
      const retreat=clamp(cut*(1+er*grain(x,y)*1.3));
      if(retreat>=1)continue;
      const u=x+(X-x)*retreat,v=y+(Y-y)*retreat;
      quill([[u,v,w*(1-cut)],[X,Y,W]],width*survive,sign,false);
      const k=sin(PI*retreat)*survive;
      if(k>.07)spark(u,v,Math.atan2(Y-y,X-x),10*k,2.4*k,paint.gold,.48);
    }
    return survive*(1-smooth(age,0,2.7));
  }
  // The impact splits into low, angular runners. Draw from the contact
  // outwards and let the tail catch up after the return pulse.
  function runners(){
    for(const side of [-1,1]){
      const rand=random(seed+side*993);
      const delay=side===1?3:3.55;
      const head=1-(1-clamp((frame-delay)/6))**2;
      const tail=smooth(frame,delay+2,delay+10);
      if(head<=tail)continue;
      const range=(153+48*force)*(1+side*.04),line=[];
      for(let i=0;i<=14;i++){
        const u=i/14,s=tail+u*(head-tail);
        const x=range*s,y=-sin(s*PI)*(14+18*warp)+sin(s*12)*7;
        const w=(1-tail)*sin(PI*u)**.65*(3+7*rand());
        line.push([x*side,y+(rand()-.5)*25*sin(PI*u),w]);
      }
      quill(line,1,side,false);
      const [x,y]=line.at(-1);
      const k=sin(PI*head);
      spark(x,y,-side*.24,k*31,k*4,paint.gold,.56);
      aura(x,y,52,light,k*.92);
    }
  }
  // The main bends stay anchored. Pinch the stroke between them and
  // displace the finer kinks as the current passes.
  function paintedLightning(){
    const y=118,rand=random(seed+927),mirror=rand()<.5?-1:1;
    const pulse=[.12,.17,.22,.46,1.23,1,.43,.16,.76,.39,.24,.14,.095,.05][frame]||0;
    const age=clamp((frame-3)/16);
    const hit=pulse*(paint ? .76 : 1),charge=(.64+.53*force)*pulse;
    const edge=paint?.face??tint(-cool*30,64);
    const leader=[[19,-224,0],[-36,-161,17],[-17,-163,11],[-33,-109,22],[36,-88,13],
      [-11,-16,21],[9,-18,11],[-19,54,18],[0,y,5]];
    const flanks=[[38,-157,0],[-7,-106,15],[11,-99,7],[-24,-47,14],[14,-36,9],
      [-9,5,15],[5,8,7],[-11,59,15],[0,y,3]];
    c.scale(.83+.19*force,.83+.19*force);
    // Every pass uses the same vertices. With the centreline fixed,
    // the rebound can run up the channel cleared by the descending tip.
    function stroke(points,power,sign){
      if(power<.009)return;
      const line=(factor,shift,color)=>{
        const left=[],right=[];
        for(let i=0;i<points.length;i++){
          const [x,h,w]=points[i],d=w*power*sign;
          const [X,H]=points[Math.min(points.length-1,i+1)], [A,B]=points[Math.max(0,i-1)];
          const a=Math.atan2(H-B,X-A);
          left.push([x+d*(shift-factor)*sin(a),h-d*(shift-factor)*cos(a)]);
          right.push([x+d*(shift+factor)*sin(a),h-d*(shift+factor)*cos(a)]);
        }
        poly(left.concat(right.reverse()),color);
      };
      line(.91,.08,shadow);
      line(.74,.04,main);
      line(.56,-.04,edge);
      line(.38,-.09,white);
    }
    function channel(side){
      const sign=side||mirror;
      const timer=side?frame-(side<0?1:2):frame;
      if(timer<0)return;
      const power=side?(.48*charge+(timer===4?.43:0)):charge;
      const jitter=random(seed+side*613+113);
      const path=(side?flanks:leader).map(([x,h,w],i)=>{
        const X=x*(.75+warp*.58)+(jitter()-.5)*(9+30*warp)+flow(x,h)*22;
        const flick=warp*(frame<7?6:24)*sin(frame*1.7+i*4);
        const surge=clamp(1-abs(h-y+108*(timer-3))/107);
        const erosion=clamp(1-er*grain(x,h)*age*1.82);
        return [side*108+(h===y?0:sign*(X+flick)),h,w*(1+.53*surge)*erosion];
      });
      const reach=clamp((timer+.68)/3.68)*(path.length-1);
      const start=Math.floor(smooth(timer,9,14)*(path.length-1));
      const line=path.slice(start,Math.floor(reach)+1);
      if(reach%1){
        const [x,h]=line.at(-1),[X,H]=path[line.length];
        line.push([x+(X-x)*(reach%1),h+(H-h)*(reach%1),0]);
      }
      if(line.length<2||!power)return;
      if(!side&&kind===1){
        for(const [j,direction,len,fall] of [[1,-1,123,135],[4,1,155,121],[5,-1,166,89]]){
          if(j<start||reach<=j)continue;
          const fork=random(seed+j*427);
          const advance=clamp((reach-j)*.62),[x,h]=path[j];
          const dx=sign*direction*len*advance,dy=fall*advance;
          const split=.28+warp*.33*fork();
          const points=[[0,0,10],[.32,.17,7],[.24,split,9],[.64,.45,5],
            [.57,.64,7],[.88,.77,3],[.83,.84,4],[1,1,0]].map(([u,v,w],i)=>
              [x+dx*u,h+dy*(v+(i?warp*(fork()-.5)*.32:0)),w]);
          let k=advance*power**.69*(.95+.17*sin(j+frame*2));
          if(paint)k*=forkTrail(points,k,sign,j);
          else stroke(points,k,sign);
          const [x2,y2]=points[2];
          arc([[x2,y2,1.2],[x2+dx*.12,y2+dy*.21,.81],[x2+dx*.08,y2+dy*.21,.54],
            [x2+dx*.18,y2+dy*.45,0]],2.9*k);
          const [a,b]=points[3];
          arc([[a,b,1],[a+.09*dx,b-.17*dy,.8],[a+.1*dx,b-.11*dy,.54],[a+.27*dx,b-.15*dy,0]],2.7*k);
          if(advance<1)spark(...points.at(-1).slice(0,2),.4,17*k,4*k,white);
        }
      }
      for(let i=0;i<line.length-1;i++){
        const [x,h,w]=line[i],[X,H]=line[i+1];
        aura(x,h,63,main,power*.54);
        if(i%2===0&&w){
          const d=sign*(i%4?-1:1)*w*power;
          poly([[x,h],[x+d*1.86,h-7],[X,H],[x+d*.63,h+7]],main);
          const k=sign*(24+16*warp*sin(i+frame));
          arc([[x,h,0],[x+k,h+7,.75],[x+.48*k,h+16,.52],[X,H,0]],2.81*power,false,false);
        }
        if(el&&i%2)el.emit(i+start+side*11,x,h,sign>0?.3:PI-.3,w*power*2.16);
      }
      const trunk=[line[0]];
      for(let i=1;i<line.length;i++){
        const [x,h,w]=line[i-1],[X,H,W]=line[i];
        const bend=sign*(.11+.15*warp)*cos(seed+13*(start+i)+frame*.41);
        trunk.push([x+.53*(X-x)+(H-h)*bend,h+.53*(H-h)-(X-x)*bend,(w+W)*.24],line[i]);
      }
      if(paint){
        quill(trunk,power,sign,timer===4);
        if(timer===4){
          const [x,h]=path[4];
          spark(x,h,-.33,side?37:64,6,white,.39);
          aura(x,h,92,pale,.95);
        }
      }else{
        if(timer===4){
          // A one-frame double edge runs back up the struck path.
          c.save();c.translate(sign*10,0);stroke(trunk,power*1.18,sign);c.restore();
        }
        stroke(trunk,power,sign);
      }
      const [tx,ty]=line.at(-1);
      if(timer<3||side){
        aura(tx,ty,64,main,1.44*power);
        spark(tx,ty,.16,timer<3?26:67*power,6,white);
      }
      if(timer===4||timer===5){
        const [x,h]=path[3];
        spark(x,h,-.15,side?24:47,4,white,.5);
      }
    }
    if(kind===2){channel(-1);channel(1)}
    channel(0);
    if(frame<3)return;
    c.translate(0,y);
    const wave=1-(1-age)**3,span=(143+65*force)*wave;
    aura(0,0,122,main,1.41*hit);
    // A low shock front outruns the sparks, leaving a broken rim.
    for(let j=0;j<6;j++){
      const a=j*PI/3+.23;
      const cut=clamp(1-er*grain(j*38,age*93)*age*2);
      const k=(1-age)*cut;
      crescent(span,span*.23,a,cut,16*k,main);
      crescent(span,span*.23,a,.92*cut,8*k,pale);
    }
    for(let i=0;i<7;i++){
      const side=i%2?1:-1;
      const len=side*(55+73*rand())*hit,h=-(19+77*rand())*hit;
      const k=hit*(6+13*rand());
      poly([[0,7],[len*.39,h*.22],[len*.32,h*.13-k],[len,h],[len*.54,h*.19],[len*.69,h*.11],[0,12]],main);
      poly([[0,3],[len*.43,h*.18-k*.39],[len*.94,h*.9],[len*.45,h*.16]],paint?.gold??white);
    }
    for(let i=0;i<32;i++){
      const u=clamp((age-rand()*.11)*(1+rand()*.39));
      const a=rand()*1.44,side=i%2?1:-1,L=(77+rand()*136)*(.64+.49*force);
      const x=side*cos(a)*L*(2-u)*u,h=-sin(a)*L*1.81*u+u*u*157;
      const k=sin(PI*u)**.54*clamp(1-er*grain(x,h)*u);
      const theta=Math.atan2(157*u-.9*L*sin(a),side*L*cos(a)*(1-u));
      spark(x,h,theta,k*(7+rand()**2*29),3*k,i%3?edge:paint?.gold??white,i%4?.21:.74);
      if(i%5===0)arc([[x,h,0],[x+side*k*16,h+k*6,1],[x+side*k*9,h+k*13,.7],[x+side*k*32,h+k*23,0]],3*k);
    }
    if(paint)runners();
    if(el)el.rim(span*.46,7,94*hit);
    if(frame===4){
      for(let i=0;i<4;i++){
        crescent(96,78,i*PI/2,1.39,13,main);
        crescent(96,78,i*PI/2,1.19,7,paint?.gold??white);
      }
      spark(0,0,-.32,189,paint?6:11,white,.55);
    }
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      const flare=hit*(s>0?1:.83);
      const points=[[0,4],[24,-69],[25,-38],[79,-92],[56,-46],[82,-49],[39,-12],[134,-29],[55,3],[74,9],[14,12]];
      for(const [scale,color] of [[1,main],[.81,edge],[paint ? .43 : .66,white]]){
        poly(points.map(([x,h])=>[x*flare*scale,h*flare*scale]),color);
      }
      c.restore();
    }
    disk(0,0,hit*27,white);
    spark(0,0,-.04,183*hit,9*hit,white,.23);
    aura(0,0,87,white,.87*hit);
  }
  function lightning(){
    const y=124,pulse=[.12,.15,.18,.38,1.25,1,.54,.31,.76,.42,.26,.18,.13,.07,.04][frame]||0;
    const travel=clamp((frame+.6)/3.6),age=clamp((frame-3)/16);
    const wave=1-(1-age)**3;
    function channel(side){
      const rand=random(seed+side*3271);
      const mirror=rand()>.5?1:-1;
      const bolt=side?[[0,-145],[32,-75],[-23,-67],[20,12],[-14,4],[5,69],[0,y]]:
        [[0,-219],[39,-148],[19,-153],[58,-91],[-23,-54],[5,-29],[-42,32],[-9,17],[-21,63],[0,y]];
      const pts=bolt.map(([x,h],i)=>{
        if(i===bolt.length-1)return [side*100,y,.48];
        const jiggle=sin(i*9+frame*1.84)*8*warp+flow(x,h)*18;
        return [side*100+mirror*x*(.54+warp)+(rand()-.5)*(12+warp*40)+jiggle,
          h+(rand()-.5)*17, i===0?0:.6+rand()*.91];
      });
      const reach=(pts.length-1)*clamp(travel-(side&&travel<1 ? .21 : 0));
      const first=Math.floor(clamp((frame-9)/6)*(pts.length-1));
      const line=pts.slice(first,Math.floor(reach)+1);
      if(reach%1){
        const [a,b]=line.at(-1),[x,h]=pts[Math.ceil(reach)];
        line.push([a+(x-a)*(reach%1),b+(h-b)*(reach%1),.4]);
      }
      // A return stroke travels up the ionised channel. Secondary
      // channels peak just after the central strike.
      const power=(side?pulse*.4+(frame===(side>0?6:7)?.51:0):pulse)*(.57+force*.65);
      if(line.length<2||!power)return;
      for(let i=1;i<pts.length-1;i++){
        const [x,h]=pts[i],s=i%2?mirror:-mirror;
        const dx=s*(kind===1?86+rand()*71:39+rand()*52),dy=35+rand()*64;
        const flick=.68+.31*sin(frame*1.68+i*5);
        const attenuation=clamp(1-er*grain(x,h)*age*2);
        if(i<first||i>=reach||kind===0)continue;
        const leader=clamp((reach-i)*.93);
        const w=(kind===1?5.9:2.8)*power**.6*flick*attenuation*leader;
        const j=.24+.2*cos(seed+i*47),slope=sin(seed+i*73);
        const branch=[[x,h,1.4],[x+dx*(j+.24),h+dy*slope*.22,.86],[x+dx*(j+.1),h+dy*.38,1],
          [x+dx*.81,h+dy*(.52-.16*slope),.67],[x+dx*(.8-j*.33),h+dy*.61,.6],[x+dx,h+dy,0]];
        for(const pt of branch){
          pt[0]=x+(pt[0]-x)*leader;
          pt[1]=h+(pt[1]-h)*leader;
        }
        const live=paint?forkTrail(branch,w,s,i):1;
        if(!paint)arc(branch,w);
        if(leader>.94)arc([branch[2],[x+dx*.55,h+dy*.77,.5],[x+dx*.73,h+dy,0]],w*.45*live,false);
        if(i%2)spark(x,h,.19,w*6*live,w*.84*live,light);
      }
      for(const [x,h] of line)aura(x,h,69,main,power*.65);
      if(el){
        for(let i=1;i<line.length-1;i++){
          const [x,y]=line[i];
          const dir=(i+first)%2 ? .62 : PI-.62;
          el.emit(i+first+side*13,x,y,dir,(side?42:68)*Math.sqrt(power));
        }
      }
      // Add smaller, short-lived forks between the major bends. Their
      // roots stay on the channel even as the electrical front advances.
      const detail=random(seed+1967+side);
      const trunk=[line[0]];
      for(let i=1;i<line.length;i++){
        const [x0,y0]=line[i-1],[x1,y1]=line[i],dx=x1-x0,dy=y1-y0;
        const bend=(detail()-.5)*(.31+warp*.45)*sin(i*7+frame*1.41);
        const x=x0+dx*.46+dy*bend,y=y0+dy*.46-dx*bend;
        const surge=1.25*clamp(1-abs(y-(124-111*(frame-3)))/105);
        trunk.push([x,y,.32+.39*detail()+surge],line[i]);
        const w=power*(.45+.55*sin(i*1.78+frame))*(1-er*grain(x,y)*age);
        const s=i%2?-1:1,L=s*(14+detail()*22);
        arc([[x0,y0,0],[x+L,y-7,.91],[x+L*.54,y+5,.5],[x1,y1,0]],3.4*w,false,false);
        if(w>.31)spark(x,y,.46,w*22,w*4,white,.27);
      }
      if(paint)quill(trunk,10*power,mirror,frame===4);
      else arc(trunk,10*power);
      if(side&&travel===1){
        aura(side*100,y,57,main,power*1.7);
        spark(side*100,y,0,85*power,12*power,pale,.43);
      }
      const [x,h]=line.at(-1);
      if(travel<1)spark(x,h,1.25,29,7,white);
      else if(!first)spark(...pts[0].slice(0,2),.2,power*35,power*5,pale);
    }
    c.scale(.83+.19*force,.83+.19*force);
    if(kind===2){channel(-1);channel(1)}
    channel(0);
    if(frame<3)return;
    // The contact stays anchored while the flare dies, the wave spreads and
    // the ejected specks drop back under gravity.
    c.translate(0,y);
    // Filaments crawl across the ground after the flash has vanished.
    for(let i=0;i<9;i++){
      const u=clamp((frame-3-i%4)/12),a=seed+i*2.4;
      const r=(176+17*sin(i))*u**.59;
      const trail=[];
      for(let j=0;j<7;j++){
        const v=j/6,b=a+.28*sin(j*9+i+u*4);
        const d=r*(.32+v*.79);
        trail.push([d*cos(b),.34*d*sin(b),sin(v*PI)**.5]);
      }
      arc(trail,3.6*sin(PI*u)*(1-er*grain(i*48,u*77)),i%2===0,false);
    }
    const rand=random(seed+122),flash=clamp(pulse*(paint&&frame!==4 ? .78 : 1.28)),radius=wave*(136+force*66);
    aura(0,0,160,main,1.5*flash);
    for(let j=0;j<7;j++){
      const a=j*tau/7-.42;
      const cut=clamp(1-er*age*grain(cos(a)*125,sin(a)*80)*1.65);
      crescent(radius,radius*.21,a,.9*cut,(1-age)*10,main);
      crescent(radius,radius*.21,a,.74*cut,(1-age)*5,pale);
    }
    for(let i=0;i<60;i++){
      const s=i%2?1:-1,a=rand()*1.43,range=(55+rand()*132)*(.5+force*.71);
      const u=clamp((age-rand()*.12)*(1+rand()*.35));
      const x=s*range*cos(a)*(1-(1-u)**2),h=-range*sin(a)*u*2+u*u*165;
      const k=sin(PI*u)**.45*clamp(1-er*grain(x,h)*u);
      const len=k*(2+rand()**3*21);
      spark(x,h,Math.atan2(165*u-range*sin(a),s*range*(1-u)),len,k*4,i%3?light:white,.19);
    }
    for(let i=0;i<10;i++){
      const s=i%2?1:-1,x=s*flash*(28+rand()*110),h=-flash*(14+rand()*91);
      const tip=[x,h,0],k=flash*(4+rand()*6);
      arc([[0,0,2],[x*.53,h*.26,.72],[x*.41,h*.47,1],tip],k,i%3!==0);
    }
    if(el){
      for(let i=0;i<9;i++){
        const a=-PI*(.04+.92*i/8),k=clamp(age*9)*(1-age)**(el.volt?4:1.5);
        el.emit(40+i,...polar(a,radius*.49),a,k*(i%2?86:141));
      }
    }
    if(paint)runners();
    disk(0,0,flash*(paint?25:39),light);disk(0,0,flash*(paint?17:31),white);
    spark(0,0,-.04,181*flash,13*flash,white,.22);
    aura(0,0,105,white,flash);
  }
  // The shell is a wash, so the rear orbit and the scene remain visible.
  // Keep the path current for the plasma field's clipping pass.
  function shellWash(r,color){
    if(!paint)return disk(0,0,r,color);
    c.save();
    c.globalAlpha*=kind===2?.73:.54;
    disk(0,0,r,color);
    c.restore();
  }

  // A moving charge draws filaments through the shell. Core and trails
  // share a centre, while the high reflections stay on the outer sphere.
  function crystal(r,x,y,core,spin){
    const sun=kind===2,plasma=kind===1;
    c.save();c.translate(x,y);
    const count=sun?6:plasma?4:3;
    for(let i=0;i<count;i++){
      const u=wrap(phase+i/count),life=sin(PI*u);
      const a=spin+i*tau/count+t*(sun?-1:1);
      const trail=[];
      for(let j=0;j<=36;j++){
        const v=j/36;
        const angle=a+(sun?1:-1)*v*(plasma?.63:2.47)+warp*.29*sin(v*7+t+i);
        const radius=core*.62+(r*.78-core*.62)*v;
        const w=(sun?16:10)*sin(PI*v)**.74*life*(1-.57*er*grain(73*v,i*17));
        trail.push([...polar(angle,radius),...polar(angle,w)]);
      }
      ribbon(trail,[[-1,1,main],[-.6,.84,paint.gold],[.07,.61,white]]);
      const [px,py]=trail[28];
      spark(px,py,a,11*life,4*life,white);
    }
    const k=.5+.5*sin(2*t+spin);
    disk(0,0,core*1.35,gradient(0,0,core*1.35,[[0,white],[.47,white],[.74,paint.gold],[1,'transparent']]));
    disk(0,0,core*.65,white);
    crescent(core*1.44,core*1.44,-t+spin,3.85,3+4*k,pale);
    c.restore();
    // Two offset lens-shaped reflections and a broken rim catch the light.
    const a=3.64+.12*cos(t+spin);
    c.save();c.globalAlpha*=.49;
    crescent(r-4,r-4,a-.54,1.98,26+7*k,pale);
    crescent(r-3,r-3,a+2.73,1.66,17,light);
    c.restore();
    crescent(r-6,r-6,a-.15,.84,9,white);
    crescent(r-9,r-9,a+.78,.27,6,white);
    crescent(r-3,r-3,a+2.95,.97,6,paint.gold);
    spark(...polar(a+.06,r-8),-.31,15+13*k,7,white,.82);
    for(let i=0;i<5;i++){
      const q=spin+i*tau/5+.24*sin(t+i);
      const span=1.2*(1-.67*er*grain(91*cos(q),91*sin(q)));
      crescent(r+2,r+2,q,span,5,deep);
      crescent(r+3,r+3,q+.05,span*.86,3.5,i%2?paint.gold:pale);
    }
  }

  // The orbiting lights cross the silhouette twice per turn. Draw each half
  // on its own side of the sphere, keeping the same head and tail position.
  function starTracks(front,spin){
    for(let i=0;i<2;i++){
      const head=t+i*2.71+.69+.25*sin(spin);
      const rx=i?192:213,ry=(i?77:63)+13*sin(t+i*PI);
      c.save();c.rotate((i?.69:-.48)+.13*sin(t+spin));
      const path=a=>[rx*cos(a),ry*sin(a)+warp*12*sin(2*a+t)];
      const band=[];
      for(let j=0;j<=112;j++){
        const a=(front?0:PI)+j*PI/112;
        const trail=wrap((head-a)/tau);
        const sweep=sin(PI*clamp(trail*1.43))**.62;
        const w=(i?10:21)*sweep*(1-trail)**2+1.1;
        band.push([...path(a),w*cos(a),w*sin(a)]);
      }
      ribbon(band,paint?[[-1.3,1.3,ink],[-1,1,front?main:shadow],[-.51,1,paint.gold],[.27,.96,white]]:
        [[-1.21,1.22,deep],[-.98,1,main],[-.41,.91,white]]);
      if((sin(head)>0)===front){
        const [x,y]=path(head);
        aura(x,y,64,main,1.24);
        spark(x,y,.54,i?32:46,14,white,.83);
      }
      c.restore();
    }
  }

  // Dark pockets stretch and join in the same implicit field as water.
  // A moving cut at the centre keeps a clear channel around the charge.
  function plasma(spin,x,y){
    const grid=celField(c),rand=random(seed+56);
    for(let j=0;j<7;j++){
      const q=rand()*tau+t;
      const a=spin+j*tau/7+.28*sin(t+spin)+(.09+.14*warp)*sin(q);
      const r=80+9*cos(q);
      const h=30+7*sin(q+1.1)+4*cos(2*t+j);
      grid.bead(...polar(a,r),h,1.27+.17*cos(q),a+.54*sin(q));
      grid.bead(...polar(a+.36,84+21*sin(q)),9+6*cos(q*2),1.27,a+1.4);
      grid.flame(...polar(a,124),29,1.32,a,1);
    }
    grid.bead(x,y,30+6*sin(t+spin),1,0,true);
    shellWash(127,gradient(x,y,143,[[0,white],[.24,white],[.5,light],[.86,main],[1,shadow]]));
    c.save();c.clip();
    grid.layers([gradient(x,y,142,[[0,shadow],[.59,deep],[1,ink]]),shadow],[.77]);
    c.restore();
    // One pair of long discharges, with short branches peeling away
    // from the bends. The roots follow the charge instead of the shell.
    for(let i=0;i<4;i++){
      const q=t+spin+i*1.57,k=.5+.5*cos(q*2);
      const a=spin+i*PI/2+.49*sin(t+spin)+.34*cos(q)+.21*sin(3*q);
      const bend=(.22+.36*warp)*sin(q*2+i+.46);
      const reach=i%2?153+39*k:205+24*k;
      const path=[[x,y,2.2],[...polar(a+bend,66),.47],[...polar(a,96),.82],
        [...polar(a+.42*bend,129),.37],[...polar(a-bend*.31,149),1.05],
        [...polar(a-bend*.52,149+(reach-149)*.59),.24],[...polar(a+.22*bend,reach),0]];
      const w=(i%2?3.8:8.8)*(.38+.62*k);
      arc(path,w,true,false);
      arc([path[4],polar(a+.2,165),[...polar(a+.29,193),0]],w*.45,true,false);
      const [px,py]=path[4];
      aura(px,py,57,main,k);
      spark(px,py,a,8+5*w,2.4*w,white,.74);
    }
  }

  // A flare has a broad root, a hook, then a tongue that breaks free.
  // The root drifts round the limb while the tip accelerates away.
  function corona(spin){
    const rand=random(seed+697);
    for(let i=0;i<13;i++){
      const u=wrap(phase+rand()),lift=sin(PI*u);
      const a=spin+i*tau/13+.49*u+.12*sin(t+i);
      const h=(i%3?62:92)*(.86+.27*rand())*lift;
      const w=(36+rand()*22)*lift;
      const lean=1.22+warp*.61*sin(2*t+i);
      c.save();c.rotate(a);c.translate(102,0);
      for(const [s,color] of [[1.12,shadow],[1,main],[.72,light],[.43,white]]){
        c.save();c.scale(h*s,w*s);
        c.beginPath();c.moveTo(-.1,-.92);
        c.bezierCurveTo(.46,-.28,.56,-.82,.91,-.19);
        c.quadraticCurveTo(.69,-.31,.58,-.11);
        c.bezierCurveTo(.96,.03,.72,lean*.54,1.11,lean);
        c.bezierCurveTo(.66,lean*.72,.42,.06,.31,.8);
        c.lineTo(.22,.51);c.lineTo(-.1,1.13);
        fill(color);c.restore();
      }
      const chip=er*lift*(1+grain(i*27,41));
      spark(37+77*u,31*lean+41*u,.85,16*chip,6*chip,light);
      c.restore();
    }
  }

  function paintedOrb(spin,breath,release){
    const star=kind===0,sun=kind===2;
    const R=sun?113:127;
    const x=12*cos(t+spin),y=10*sin(t+spin);
    if(star)starTracks(false,spin);
    if(sun)corona(spin);
    if(el)el.rim(R-4,12,72,spin+.31*breath);
    if(!paint)disk(0,0,R+3,main);
    if(kind===1)plasma(spin,x,y);
    else{
      const shell=star?[[0,light],[.39,main],[.48,shadow],[.75,ink],[1,deep]]:
        [[0,white],[.38,pale],[.67,main],[1,shadow]];
      shellWash(R,gradient(x,y,134,shell));
      // Flame bands and starlight fold across the face at different speeds.
      for(let i=0;i<(sun?6:3);i++){
        const points=[],base=spin+i*tau/(sun?6:3);
        for(let j=0;j<=84;j++){
          const u=j/84,q=base+5*u+t;
          const a=base+(sun?-2.65:3.45)*u+.42*sin(t+spin)+.35*warp*sin(q);
          const r=28+92*u+7*sin(q*2);
          const w=(sun?16:21)*sin(PI*u)**.8*(1+.44*cos(q));
          points.push([...polar(a,r),...polar(a,w)]);
        }
        ribbon(points,sun?[[-1,.9,shadow],[-.58,.88,main],[.29,.92,light]]:
          [[-1,1,shadow],[-.48,.96,main],[.39,.95,light]]);
      }
    }
    // Reflections stay near the top of the shell as the interior rolls.
    if(!paint){
      crescent(R-2,R-2,3.41+.18*breath,1.32,9,pale);
      crescent(R-9,R-9,.3-.14*breath,.86,4,light);
    }
    for(let i=0;i<7;i++){
      const a=spin+i*tau/7+.32*sin(t+i);
      const k=clamp(1-er*grain(76*cos(a),76*sin(a)));
      crescent(R+8,R+8,a,.81*k,2+4*k,i%2?main:pale);
    }
    const core=(sun?44:star?19:26)+5*sin(2*t+spin)+17*release;
    aura(x,y,core*2.8,light,1.27);
    if(paint)crystal(R,x,y,core,spin);
    else disk(x,y,core,white);
    if(star){
      spark(x,y,.23+.14*breath,89,paint?19:37,white,.94);
      spark(x,y,1.02,64,9,pale);
      starTracks(true,spin);
    }else if(!sun){
      c.save();c.translate(x,y);
      crescent(core+6,core+6,t,3.68,5,shadow);
      crescent(core-3,core-3,PI+t,2.13,3,main);
      c.restore();
    }
  }
  function plainOrb(rand,spin,breath,release){
    const R=123;
    function orbit(front){
      for(let i=0;i<2;i++){
        c.save();c.rotate(spin+i*1.28-.62+.22*breath);
        const y=53+16*cos(t+i*3),a=front?0:PI;
        crescent(195,y,a,PI,4,main);
        crescent(195,y,a,PI,1.4,pale);
        const f=t+i*PI;
        if((sin(f)>0)===front){
          const x=195*cos(f),h=y*sin(f);
          aura(x,h,53,light,1.3);spark(x,h,-.52,29,9,white);
        }
        c.restore();
      }
    }
    if(kind===0)orbit(false);
    if(el)el.rim(R-9,kind===2?23:14,kind===2?97:79,.14*breath);
    // Slipping boundaries divide the shell into irregular, elastic cells.
    // Adjacent cells sample the same boundary, leaving thin membranes.
    const shell=gradient(-6,-9,141,[[0,white],[.27,pale],[.53,light],[.78,main],[1,shadow]]);
    shellWash(R,shell);
    const cells=gradient(0,0,128,[[0,light],[.32,shadow],[.69,deep],[1,ink]]);
    const count=[5,7,9][kind],step=tau/count;
    function border(i,u){
      const a=step*i+spin;
      return a+.48*sin(t+spin)+(.21+.15*warp)*step*sin(a*3+t+1.15*u)+.19*sin(2*t+a*2-3*u)
        +(kind===0?1.65:kind===1 ? .34 : -.81)*u;
    }
    for(let i=0;i<count;i++){
      const off=rand()*tau,z=cos(t+off),pulse=sin(t+off);
      const inner=28+rand()*22+z*16,outer=101+15*pulse;
      const swelling=.77+.2*sin(t+off*2)+.12*sin(2*t+off);
      const points=[];
      const facets=el?.ice ? 9 : 76;
      for(let j=0;j<facets;j++){
        const a=tau*j/facets;
        // Rounded sectors stretch radially as the membrane folds.
        const u=.5+.5*Math.sign(sin(a))*abs(sin(a))**.74;
        const v=.5+.49*swelling*Math.sign(cos(a))*abs(cos(a))**.78;
        const angle=border(i,u)*(1-v)+border(i+1,u)*v;
        const rr=inner+(outer-inner)*u+warp*5*sin(a*3+off+t)+(el?el.edgeWave(a)*19:0);
        const [px,py]=polar(angle,rr);
        const drift=(1-u)*16;
        points.push([px+drift*cos(t+spin),py+drift*sin(t+spin)]);
      }
      poly(points,cells);
      c.save();c.clip();
      const near=border(i,.5)+step*.45;
      const [sx,sy]=polar(near,83);
      const refraction=gradient(sx,sy,52,[[0,deep],[.64,shadow],[1,'transparent']]);
      c.globalAlpha*=.66;
      disk(sx,sy,52,refraction);
      c.restore();
      const bead=wrap(phase+off/tau);
      const radius=32+77*bead;
      disk(...polar(border(i,bead)+step*.41,radius),11*sin(PI*bead)**2,main);
      disk(...polar(border(i,bead)+step*.44,radius),8*sin(PI*bead)**2,cells);
      const angle=border(i,.84)+.03;
      const [x,y]=polar(angle,93+z*16);
      if(kind===1){
        const q=border(i,.38)+.5*step;
        disk(...polar(q,inner*.71),Math.max(0,(inner-35)*.24),cells);
      }
      disk(x,y,(1+pulse)*2.4,deep);
    }
    // Thin slivers skim the outer shell. The same flow map is sampled at
    // both ends of the cycle, including during a change of texture.
    for(let j=0;j<16;j++){
      const a=spin+j*tau/16+.13*sin(t+j),r=R+rand()*8;
      const [x,y]=polar(a,r);
      const len=clamp(1-er*grain(x+7*cos(t),y+6*sin(t))*.95);
      crescent(r,r,a,.53*len,1+rand()*6,j%3?pale:main);
    }
    // Broad reflected light follows the rim while the plasma slides
    // underneath. An off-centre core pulls the inner membranes with it.
    const core=23+6*sin(2*t+.4)+17*release;
    if(paint)crystal(R,13*cos(t+spin),13*sin(t+spin),core,spin);
    else{
      crescent(R-3,R-3,3.24+.24*breath,1.12,7,pale);
      crescent(R-8,R-8,.2-.23*breath,.75,3,light);
    }
    c.save();c.translate(13*cos(t+spin),13*sin(t+spin));
    aura(0,0,87,white,.93);
    if(!paint)disk(0,0,core,white);
    crescent(core+9,core+9,-t,3.83,6,shadow);
    crescent(core+6,core+6,3-t,1.73,5,main);
    c.restore();
    if(kind===0){
      spark(0,0,.3,88,12,white,.73);
      orbit(true);
    }else if(kind===1){
      // Curved electrical filaments bridge from the core to the air. Each
      // filament grows and vanishes on its own staggered lifetime.
      for(let i=0;i<7;i++){
        const u=wrap(phase+i*.382),k=sin(u*PI)**2;
        const a=border(i,.8)+.43*u;
        const side=i%2?-1:1;
        const bend=side*(.1+.36*warp);
        const path=[[...polar(a,core*.9),1.6],polar(a-bend,61),polar(a,91),
          polar(a+bend*.3,118),polar(a-bend*.5,146),polar(a-bend,177),[...polar(a+bend*.3,228),0]];
        arc(path,5*k,true,false);
        const [x,y]=path[4];
        aura(x,y,58,light,k*1.23);
        spark(x,y,a,37*k,14*k,white,.8);
        const branch=polar(a-.3*side,184);
        arc([path[4],branch,[...polar(a-.47*side,189),0]],2.3*k);
        spark(...branch,a,12*k,4*k,pale);
      }
    }else if(!el){
      for(let i=0;i<29;i++){
        const u=wrap(phase+rand()),k=sin(u*PI),a=spin+i*tau/29+u*.31;
        const h=(29+rand()**2*79)*k,w=(3+rand()*17)*k;
        c.save();c.rotate(a);c.translate(R-11,0);
        const lean=-h*(.28+warp*.53);
        c.beginPath();c.moveTo(-6,-w*1.9);
        c.bezierCurveTo(13,-w,18,w*.1,h,lean);
        c.bezierCurveTo(h*.38,lean*.3,h*.28,w,0,w*2);
        fill(i%3?main:light);
        poly([[-8,-w*.4],[h*.22,-w*.2],[h*.8,lean*.67],[0,w]],pale);
        c.restore();
      }
    }
  }
  // An orbit unspools along its ellipse. Plasma instead breaks from the
  // core outwards, while the sun sheds hooks with tangential momentum.
  function shedCharge(spin){
    const rand=random(seed+114);
    for(let i=0;i<10;i++){
      const age=clamp((end-.15-.21*rand())/.72);
      const k=sin(PI*age);
      const radius=94+(78+51*rand())*age;
      const w=k*(13+19*rand())*clamp(1-.62*er*grain(i*43,67));
      const a=spin+tau*i/10+.29*rand();
      if(w<.05)continue;
      c.save();
      if(kind===0){
        c.rotate(i%2?.69:-.48);
        const rx=radius+20,ry=radius*(.45+.22*age),head=a+2.32*age;
        crescent(rx,ry,head-1.44*k,1.44*k,w*.64,main);
        crescent(rx,ry,head-1.18*k,1.18*k,w*.31,pale);
        spark(rx*cos(head),ry*sin(head),.54,26*k,9*k,white);
      }else if(kind===1){
        c.rotate(a+.32*age);
        const start=radius*(.13+.87*smooth(age,.28,1));
        const d=radius-start;
        const point=(u,y)=>[start+d*u,y*k*(i%2?-1:1)];
        const path=[[start,0,0],point(.37,14),point(.54,-9),point(.74,1),[radius,0,0]];
        arc(path,w*.16,true,false);
        arc([path[2],point(.69,-6),[...point(.86,-38),0]],w*.077,true,false);
        spark(...path[2],.2,19*k,6*k,white);
      }else{
        c.rotate(a+1.17*age);c.translate(radius,0);c.rotate(.42+age);
        for(const [s,color] of [[1,shadow],[.85,main],[.49,pale]]){
          c.save();c.scale(w*s,w*s);
          c.beginPath();c.moveTo(-2.56,.44);
          c.bezierCurveTo(-.96,-.14,.45,-1.72,1.72,-.22);
          c.quadraticCurveTo(.97,-.38,1.24,.39);
          c.quadraticCurveTo(.22,-.06,-.62,.66);
          c.lineTo(-.35,.29);fill(color);c.restore();
        }
      }
      c.restore();
    }
  }
  function orb(){
    const rand=random(seed),spin=rand()*tau;
    const release=smooth(end,.23,.89);
    const breath=sin(t+spin),charge=rise*(1+.13*sin(PI*release)-.97*release);
    const size=(.73+force*.34)*charge*(1+.065*breath);
    c.save();c.scale(size,size);
    aura(0,0,234,shadow,1.2);aura(-20,-22,188,main,.86);
    if(p.ink)paintedOrb(spin,breath,release);
    else plainOrb(rand,spin,breath,release);
    c.restore();
    // Single shots throw off a luminous skin as the centre collapses.
    if(end>0){
      // Each piece of the skin keeps its tangential velocity.
      const flash=sin(PI*release)**3;
      spark(0,0,-.15,205*flash,19*flash,white,.32);
      aura(0,0,132,light,flash);
      if(p.ink)shedCharge(spin);
      else for(let j=0;j<9;j++){
        const v=clamp((end-.08*(j%4))/.77),k=sin(PI*v);
        const radius=104+(77+41*cos(7*j))*v;
        const a=spin+.698*j+v*(1.28+.41*cos(j));
        const width=(6+14*sin(j*9)**2)*k*(1-.7*er*grain(j*37,v*81));
        crescent(radius,radius,a,.83*k,width,main);
        crescent(radius,radius,a,.72*k,width*.44,pale);
        spark(...polar(a,radius),a+1.12,13*k,4*k,white);
      }
    }
    for(let i=0;i<57;i++){
      const a=rand()*tau,u=wrap(phase+rand());
      const r=(124+u*(58+rand()*54))*rise+end*39;
      const [x,y]=polar(a+u*.29,r);
      const k=sin(u*PI)*clamp(1-er*grain(x,y)*.87);
      const len=k*(2+rand()**4*17);
      spark(x,y,a+1.1,len,k*5,i%2?white:light,i%7 ? .34 : .95);
    }
  }
  // Lay in the shadow, colour and bright leading edge separately. Keep
  // the broken edge attached to the air flow, not to the arm index.
  function ribbon(samples,layers){
    for(const [lo,hi,color] of layers){
      const left=[],right=[];
      for(const [x,y,dx,dy] of samples){
        left.push([x+dx*lo,y+dy*lo]);right.push([x+dx*hi,y+dy*hi]);
      }
      poly(left.concat(right.reverse()),color);
    }
  }
  // Light travels along each fold, measured from its actual tapered lip.
  // Arm indices swap at the loop join, so only position drives the glints.
  function silk(samples,lip,side){
    const edge=[],thread=[],funnel=kind===2;
    for(let i=0;i<samples.length;i++){
      const [x,y,dx,dy]=samples[i],u=i/(samples.length-1);
      const wave=sin((funnel?8:14)*u+(funnel?.039*y:0)+2*t);
      const gleam=clamp(.4+wave+.24*sin(x*.047+y*.04-t));
      const k=gleam*(1-.76*er*grain(x*.43,y*.43));
      const w=.17*k,offset=lip-side*(.66+.13*wave);
      edge.push([x+lip*dx,y+lip*dy,w*dx,w*dy]);
      thread.push([x+offset*dx,y+offset*dy,dx*k*.044,dy*k*.044]);
    }
    ribbon(edge,[[-.8,.8,paint.gold],[-.3,.26,white]]);
    ribbon(thread,[[-1,1,pale]]);
    // Follow a single highlight down the fold instead of jumping between
    // local maxima when two patches trade brightness.
    const travel=wrap(phase+.19+(funnel?samples[Math.floor(samples.length/2)][1]/360:0));
    const index=(.88-.76*travel)*(edge.length-1),i=Math.floor(index);
    const [x,y,dx,dy]=edge[i].map((a,j)=>a+(edge[i+1][j]-a)*(index-i));
    const h=sin(PI*travel)*Math.hypot(dx,dy);
    spark(x,y,-.3,h*2.4,h*.72,white);
  }

  // Sink successive broken crescents into the throat. A faint lower lip
  // and the smaller, dimmer last turn give the eye a recessed centre.
  function throat(r,spin){
    c.save();c.scale(r,r);
    disk(0,0,1,gradient(0,0,1,[[0,ink],[.44,ink],[.83,deep],[1,'transparent']]));
    for(let i=0;i<5;i++){
      const u=wrap(phase+i/5),k=sin(PI*u);
      const a=spin+i*2.4+6.1*u,d=1.17-.91*u;
      const w=.18*k*(1-u*.6);
      crescent(d,d,a,3.3,w,shadow);
      crescent(d,d,a+.21,2.56,w*.57,main);
      crescent(d,d,a+.72,1.37,w*.22,pale);
    }
    crescent(1.06,1.06,.23,2.34,.084,paint.gold);
    crescent(1.05,1.05,.42,1.47,.045,white);
    c.restore();
  }

  // A crest and its torn-off highlights share a streamline. An arm travels
  // one pitch per cycle, so every detail on it depends on position, not ID.
  function paintedVortex(spin,collapse){
    const eye=kind===1,count=eye?3:2,pitch=tau/count;
    const hole=eye?64+5*sin(t+spin):7;
    const extent=1-.91*collapse;
    const radial=u=>hole+(214-hole)*u*extent;
    const angle=(a,u)=>a+spin+t/count+end*3.7-(eye?4.21:4.52)*u*(1-.62*collapse)+
      (.11+.16*warp)*sin(u*6+t)-.84*collapse*u;
    const center=hole*(1-.82*collapse);
    const stream=(a,u)=>{
      const theta=angle(a,u);
      const r=radial(u)+center-hole;
      const roll=sin(3*theta+2*t+u*7);
      const wave=(7*roll+11*warp*cos(theta*5-t)+(el?el.edgeWave(theta)*16:0))*u;
      return [theta,r+wave*extent];
    };
    const rand=random(seed+218);
    aura(0,0,239,shadow,.78*extent);
    if(eye){
      c.scale(1,.79);
      // Nested sweeps sink behind the near rim before reaching the dark eye.
      const rr=center*2.32;
      disk(0,0,rr,gradient(0,0,rr,[[0,ink],[.36,ink],[.51,deep],[.86,shadow],[1,'transparent']]));
      for(let i=0;i<4;i++){
        const v=wrap(phase+i/4),a=spin+v*6+i*PI/2;
        const r=center*(1.84-v*1.19),w=16*sin(PI*v)*extent;
        crescent(r,r,a,3.72,w,i%2?shadow:main);
        crescent(r,r,a,3.08,w*.29,light);
      }
    }
    for(let i=0;i<count;i++){
      const arm=[],curl=[],outside=[],crest=[];
      for(let j=0;j<=152;j++){
        const u=j/152,[a,r]=stream(i*pitch,u);
        const [x,y]=polar(a,r);
        const pulse=.5+.5*cos(11*u+2*t+sin(a));
        const nick=clamp(er*grain(x*.46+11*cos(t),y*.46+11*sin(t)));
        const k=sin(PI*u)**.72*extent;
        const w=(eye?49:75)*k*(.72+.48*pulse+.14*cos(3*a+t));
        const d=flow(x*.42,y*.42)*15*k;
        // A sharp cut on the trailing side, smooth on the leading side.
        const cut=pow(Math.max(0,sin(u*26+t)),7)*w*(.19+.89*nick);
        arm.push([...polar(a,r+d+cut*.43),...polar(a,w-cut*.54)]);
        const shine=w*(.33+.67*pulse)*(.95-.53*nick);
        crest.push([...polar(a,r+d+w*.54+cut*.14),...polar(a,shine)]);
        const split=sin(PI*clamp((u-.1)/.86))**.72;
        const height=split*(1-nick*.87)*extent;
        const rip=clamp(1.5*sin(10*u+t+.5*sin(2*a))+.53);
        outside.push([...polar(a,r+w*.69+23*k*pulse),...polar(a,16*height*rip)]);
        curl.push([...polar(a,r-w*.47+8*k*sin(a+t)),...polar(a,w*.19*height)]);
      }
      ribbon(arm,[[-.87,.6,ink],[-.79,.57,deep],[-.56,.58,shadow],[-.22,.58,main]]);
      ribbon(crest,[[-.61,.05,light],[-.24,.06,paint?pale:white]]);
      ribbon(curl,[[-1,1,main],[-.42,.37,light]]);
      ribbon(outside,[[-1,1,main],[.04,.96,pale]]);
      if(paint)silk(arm,.56,1);
    }
    // Small streaks accelerate inwards. Fade them out before their clock
    // wraps, so a traveller never teleports across the loop boundary.
    for(let i=0;i<30;i++){
      const v=wrap(phase+rand()),k=sin(PI*v)*extent;
      const u=1-v**1.36,a0=rand()*tau-t/count;
      const len=(.018+rand()**2*.16)*k,w=(2+rand()*8)*k;
      const trail=sin(PI*collapse)*sin(PI*v);
      const streak=[];
      for(let j=0;j<=16;j++){
        const h=j/16,[a,r]=stream(a0,u+len*h);
        streak.push([...polar(a,r+135*trail*u),...polar(a,w*sin(PI*h)*(1-.63*h))]);
      }
      ribbon(streak,[[-1,1,i%3?pale:main]]);
      const [x,y]=streak[0];
      if(i%6===0)spark(x,y,-.46,26*k,7*k,white);
      if(el&&i%2===0){
        const [a]=stream(a0,u);
        el.emit(i,x,y,a-1.24,66*k);
      }
    }
    if(eye){
      if(paint)throat(center*.92,spin);
      crescent(center,center,spin+t,4.6,6*extent,pale);
    }else{
      aura(0,0,96*extent,main,1.2);
      spark(0,0,-.27+.21*sin(t),77*extent,23*extent,white,.79);
    }
  }

  function paintedFunnel(spin,collapse){
    const rand=random(seed+218),scale=1-.87*collapse**2;
    const bend=v=>(59+31*warp)*v*sin(4.3*v+t+spin);
    // The foot lifts before the mouth closes.
    const level=v=>(-126+327*v*(1-.83*collapse))*scale;
    const radius=v=>(11+163*(1-v)**1.75)*(1+.08*sin(12*v-2*t))*scale;
    const mouth=radius(0);
    // The tapered body remains continuous under the travelling folds.
    const body=[];
    for(let i=0;i<=72;i++){
      const v=i/72;
      body.push([bend(v)*scale,level(v),radius(v)*(1-v**12),0]);
    }
    aura(0,level(.14),210*scale,shadow,.97);
    ribbon(body,[[-1,1,deep],[-.98,.69,shadow],[-.74,.29,main],[.71,.92,main]]);
    c.save();c.translate(0,level(0));c.scale(1,.365);
    disk(0,0,mouth,gradient(0,0,mouth,[[0,ink],[.32,ink],[.72,deep],[.88,main],[1,pale]]));
    for(let i=0;i<4;i++){
      const u=wrap(phase+i/4),r=mouth*(1-.89*u);
      const a=spin+i*1.57+u*5.8,w=27*sin(u*PI)*scale;
      crescent(r,r,a,4.3,w,main);crescent(r,r,a,3.5,w*.38,pale);
    }
    if(paint)throat(mouth*.59,spin);
    c.restore();
    // Draw from the bottom up so each overhanging lip covers the next.
    // Vertical offsets at the two ends give the helix a visible pitch.
    for(let i=6;i>=0;i--){
      const h=wrap(phase*2),pos=(i+h)/7;
      const life=smooth(pos,0,.11)*(1-smooth(pos,.87,1));
      const fold=[],strand=[];
      for(let j=0;j<=88;j++){
        const u=j/88,a=u*PI,v=clamp(pos+(u-.5)*.19);
        const r=radius(v),edge=sin(a)**.58;
        const x=(r+25*scale*edge)*cos(a)+bend(v)*scale;
        const y=level(v)+.365*r*sin(a)+scale*(10+14*warp)*sin(2*a+t+6*v);
        const scar=clamp(er*grain(x*.61,y*.61));
        const w=(22+48*(1-v))*edge*life*scale*(1-.59*scar);
        fold.push([x,y,0,w]);
        strand.push([x,y-w*.72-8*scale,0,w*.084]);
      }
      ribbon(fold,[[-.68,.56,deep],[-.7,.29,shadow],[-.71,.07,main],
        [-.71,-.4,light],[-.7,-.57,paint?pale:white]]);
      ribbon(strand,[[-1,1,light]]);
      if(paint)silk(fold,-.68,-1);
    }
    for(let j=0;j<13;j++){
      const v=wrap(phase+rand()),r=radius(v)+scale*(23+32*rand())+78*sin(PI*collapse);
      const a=spin+j*2.4+tau*v,k=sin(v*PI)*scale;
      c.save();c.translate(bend(v)*scale,level(v));c.rotate(-.18);
      crescent(r,r*.31,a,1.95*k,8*k,main);
      crescent(r,r*.31,a,1.82*k,3*k,pale);
      const x=r*cos(a),y=r*.31*sin(a);
      spark(x,y,-.29,18*k,5*k,white,.56);
      if(el&&j%2===0)el.emit(j,x,y,a-1.24,65*k);
      c.restore();
    }
    c.save();c.translate(bend(1)*scale,level(1));
    for(let j=0;j<3;j++){
      const v=wrap(phase+j/3),r=(32+62*v)*scale;
      crescent(r,r*.24,t+j*2.1,4.37,9*sin(PI*v)*scale,j?main:pale);
    }
    c.restore();
  }
  function vortex(){
    const rand=random(seed),spin=rand()*tau;
    const collapse=smooth(end,.22,1);
    const size=(.76+.28*force)*rise*(1-.47*collapse);
    c.scale(size,size);
    if(p.ink){
      if(kind===2)paintedFunnel(spin,collapse);
      else paintedVortex(spin,collapse);
      return;
    }
    if(kind===2){funnel(rand,spin,collapse);return}
    const arms=kind+2,pitch=tau/arms,eye=(kind?40:15)*(1-.77*collapse);
    // Advancing by exactly one arm pitch per period permutes the arms.
    // Varying speed along a streamline and moving cuts break rigid rotation.
    const angle=(start,u)=>start+spin+phase*pitch+end*3.2
      -(kind?4.5:5.3)*u+.24*sin(t+6*u)+.39*warp*cos(9*u+t)-collapse*u*1.72;
    const color=gradient(0,0,225,[[0,ink],[.26,deep],[.61,shadow],[1,ink]]);
    const face=gradient(0,0,217,[[0,pale],[.22,main],[.54,shadow],[.8,main],[1,deep]]);
    aura(0,0,225,shadow,1.12);
    if(kind===1){
      c.save();c.scale(eye/40,eye/40);
      disk(0,0,70,gradient(0,0,70,[[0,ink],[.56,ink],[.59,deep],[1,'transparent']]));
      crescent(47,47,t,5.8,8,main);c.restore();
    }
    for(let i=0;i<arms;i++){
      const points=[];
      // Density crests travel inward. On release the outer end unravels
      // first while the inner part keeps winding around the eye.
      const reach=1-.88*collapse;
      for(let j=0;j<=144;j++){
        const v=j/144,u=v*reach,a=angle(i*pitch,u);
        const radius=eye+(202-eye)*u+sin(3*a+t)*u*9;
        const [x,y]=polar(a,radius);
        const r=radius+flow(x*.38,y*.38)*22+(el?el.edgeWave(a)*13:0);
        const current=.5+.5*cos(u*16+2*t+.72*sin(3*a));
        const profile=pow(sin(PI*v),.69)*(.74+.5*current+.18*cos(a*2+3*u-t));
        const scar=grain(x*.68+8*cos(t),y*.68+7*sin(t));
        const cut=clamp(1-er*(scar-.23)*(1.32+end));
        const width=(kind?56:78)*profile*(.11+.89*cut)*(1-collapse);
        points.push([...polar(a,r),...polar(a,width)]);
      }
      ribbon(points,[[-.85,.43,color],[-.55,.44,face],[-.33,-.27,shadow],[.12,.46,light],[.32,.47,white]]);
      if(paint)silk(points,.44,1);
      // Thin split streams peel away and rejoin the outside of each arm.
      for(let j=0;j<3;j++){
        const trail=[];
        for(let n=0;n<=48;n++){
          const v=n/48,u=(.17+j*.21+.38*v)*reach;
          const a=angle(i*pitch,u);
          const r=eye+(202-eye)*u+sin(3*a+t)*u*9;
          const k=sin(PI*v)*(.65+.34*cos(a-t))*(1-collapse);
          trail.push([...polar(a,r+12+k*24),...polar(a,(j+1)*1.72*k)]);
        }
        ribbon(trail,[[-1,1,j===1?pale:main]]);
      }
    }
    // A particle starts on one of the moving arms and is swept into
    // the eye. Fade to zero at both ends of its own wrapped lifetime.
    if(el){
      for(let i=0;i<23;i++){
        const u=wrap(phase+i*.381966);
        const v=(.96-.89*u)*(1-.88*collapse);
        const a=angle((i+u-phase)*pitch,v);
        const r=eye+(202-eye)*v+sin(3*a+t)*v*9;
        const k=sin(u*PI)**.7*(1-collapse);
        const offset=el.ice?11*k:0;
        const tilt=el.ice ? .62+.2*sin(i*12):1.13;
        el.emit(i,...polar(a,r+offset),a-tilt,(i%3?57:86)*k,el.ice?-.28:.35);
      }
    }
    // Individual tapered strokes travel faster than the three broad bands.
    for(let i=0;i<77;i++){
      const u=wrap(phase+rand()),a0=rand()*tau;
      const k=sin(PI*u)**.76,thick=i<13?2+rand()*7:.7+rand()*3;
      const extent=(i<13 ? .09 : rand()**3*.061+.004)*k;
      const points=[];
      for(let j=0;j<=20;j++){
        const v=(1-u+extent*(j/20-.5))*(1-.76*collapse);
        // Unlike arms, individual motes cannot swap places at the seam.
        const a=angle(a0,v)-phase*pitch-u*1.53,r=eye+190*v;
        const [x,y]=polar(a,r);
        const width=thick*k*sin(PI*j/20)*clamp(1-er*grain(x,y)*.69);
        points.push([x,y,...polar(a,width)]);
      }
      ribbon(points,[[-1,1,[white,main,pale,light][i%4]]]);
      if(i%12===0){
        const [x,y]=points[10];
        aura(x,y,47,main,k);spark(x,y,-.36,18*k,4*k,white);
      }
    }
    if(paint&&kind)throat(eye,spin);
    crescent(eye+6,eye+6,-t,4.3,3,pale);
    if(kind){
      for(let j=0;j<3;j++){
        const u=wrap(phase+j/3),r=(eye+47*(1-u))*(1-collapse);
        crescent(r,r,spin+u*5+j*2.4,2.51,8*sin(PI*u)*(1-collapse),j?main:white);
      }
    }
    if(!kind){
      aura(0,0,58,main,1.4);spark(0,0,.11,54,7,white);
    }
  }
  function funnel(rand,spin,collapse){
    // Project a helix with a wide mouth and a curved, tapering tail.
    const centre=v=>[(49+32*warp)*sin(4*v+t)*v,-113+279*v*(1-collapse*.82)];
    const mouth=1-collapse*.92;
    const helix=(v,a)=>{
      const [x,y]=centre(v),r=(17+165*(1-v)**2)*mouth*(1+.1*sin(13*v-2*t)+.06*sin(3*a+t));
      return [x+r*cos(a),y+.29*r*sin(a)];
    };
    aura(0,-60,205,shadow,.85);
    c.save();c.translate(0,-113);c.scale(mouth,.29*mouth);
    disk(0,0,171,gradient(0,0,171,[[0,ink],[.56,deep],[.85,shadow],[1,main]]));
    disk(0,0,65,ink);
    for(let i=0;i<4;i++){
      const u=wrap(phase+i*.25),r=158-120*u;
      crescent(r,r,spin+t+1.6*i,5,9*sin(PI*u),light);
    }
    if(paint)throat(81,spin);
    c.restore();
    // Paint the receding half of each turn first. Each end narrows
    // into a point where the spiral turns back behind the cone.
    for(const front of [false,true]){
      for(let j=0;j<8;j++){
        const v0=(j+wrap(phase*2))/8;
        const points=[];
        for(let n=0;n<=80;n++){
          const u=n/80,v=clamp(v0+(u-.5)*.16);
          const a=(front?0:PI)+u*PI+.27*sin(5*v+t);
          const [x,y]=helix(v,a);
          const k=sin(PI*u)**.61*(1-v)**.66*clamp(v0*19)*clamp((1-v0)*19);
          const cut=clamp(1-er*grain(x*.55,y*.55)*.86);
          const w=k*(22+28*cut)*mouth;
          points.push([x,y+flow(x,y)*15,0,w]);
        }
        ribbon(points,front?[[-.55,1,deep],[-.64,.5,shadow],[-.65,.09,main],[-.67,-.48,pale]]:
          [[-.54,1,ink],[-.57,.43,deep],[-.62,-.35,shadow]]);
        if(paint&&front)silk(points,-.62,-1);
      }
    }
    if(el){
      for(let i=0;i<19;i++){
        const v=wrap(phase+i*.381966),a=spin+i*7+v*tau;
        const [x,y]=helix(v,a);
        el.emit(i,x,y,Math.atan2(-.72,cos(a)),94*sin(v*PI)**.5*(1-v*.58));
      }
    }
    for(let i=0;i<28;i++){
      const u=wrap(phase+rand()),a=rand()*tau;
      const r=(160+rand()*46)*(1-.68*u)*mouth,k=sin(PI*u);
      c.save();c.translate(0,-108+u*u*160);c.rotate(-.08);
      crescent(r,.26*r,a+u*tau,1.2*k,4*k,i%3?light:white);
      c.restore();
    }
    for(let i=0;i<63;i++){
      const v=wrap(rand()+phase),a=rand()*tau+v*10;
      const [x,y]=helix(v,a),k=sin(PI*v)**.6;
      const len=(3+rand()**3*32)*k;
      spark(x+34*cos(a),y+15*sin(a),-.35*cos(a),len,6*k,i%2?light:white,.28);
    }
  }
  c.rotate(p.angle*PI/180);
  if(p.type===3&&p.ink)paintedLightning();
  else if(p.type===3)lightning();
  else if(p.type===4)orb();
  else vortex();
}
