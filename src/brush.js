// Shared frame-local drawing tools. The caller owns canvas save/restore.
function effectBrush(c,p,f,{random,noise,clamp,frames,sustain,paint},dir){
  const {PI,sin,cos,hypot,min,max}=Math,tau=2*PI;
  const t=tau*f/frames,shape=p.shape,power=p.force/100,warp=p.warp/100,er=p.erosion/100;
  const stream=i=>random(24989*p.seed+5171*i+87*p.type);
  const phase=stream(0)()*tau;
  const wrap=x=>x-Math.floor(x);
  const ramp=(x,a,b)=>clamp((x-a)/(b-a));
  function ease(x,a,b){
    const u=ramp(x,a,b);return u*u*(3-2*u);
  }
  const grow=sustain?1:ease(f,-1,5),fade=sustain?1:ease(f,19,9),life=grow*fade;
  const grain=(x,y)=>noise(p.texture?'36R':'34R',x+phase*37,y)*(p.texture?1.28:1.65);
  const flow=(x,y)=>warp*(noise('17_NR',x+phase*32+9*cos(t),y+9*sin(t))-.5);
  const [r,g,b]=p.color.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
  const hi=max(r,g,b),d=hi-min(r,g,b);
  const hue=d?60*(hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d):0;
  const tint=(offset,value,sat=100)=>'hsl('+(hue+offset)+' '+min(sat,d*235)+'% '+value+'%)';
  const main=paint?.body??p.color,white=paint?.ivory??'#fff';
  const ink=paint?.ink??tint(-dir*28,12,39),deep=paint?.shadow??tint(-dir*17,26,66);
  const shade=paint?.dark??tint(-dir*11,40,78),light=paint?.face??tint(dir*17,69),pale=paint?.light??tint(dir*29,88);
  c.rotate(p.angle*PI/180);
  const scale=.8+.24*power;
  c.scale(scale,scale);
  function fill(color,alpha=1){
    const base=c.globalAlpha;
    c.globalAlpha*=clamp(alpha);c.fillStyle=color;c.closePath();c.fill();c.globalAlpha=base;
  }
  function poly(pts,color,alpha){
    c.beginPath();for(const point of pts)c.lineTo(...point);
    fill(color,alpha);
  }
  function halo(x,y,r,color,k=1){
    if(r<1||k<=0||!p.glow)return;
    c.save();c.globalCompositeOperation='lighter';
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color);grad.addColorStop(1,'transparent');
    c.beginPath();c.arc(x,y,r,0,tau);fill(grad,p.glow*.01*k);c.restore();
  }
  function star(x,y,h,w=h*.68,color=white){
    if(h<.2)return;
    const a=min(h,w)*.18;
    poly([[x,y-h],[x+a,y-a],[x+w,y],[x+a,y+a],[x,y+h],[x-a,y+a],[x-w,y],[x-a,y-a]],color);
  }
  // Sample the normal once so highlight bands stay locked to a bending stroke.
  function stroke(at,width,n=50){
    const path=Array.from({length:n+1},(_,i)=>at(i/n));
    return path.map(([x,y],i)=>{
      const [X,Y]=path[min(i+1,n)],[A,B]=path[max(0,i-1)];
      const k=width(i/n)/max(.001,hypot(X-A,Y-B));
      return [x,y,(B-Y)*k,(X-A)*k];
    });
  }
  function band(path,lo,hi,color,alpha=1){
    c.beginPath();
    for(const [x,y,u,v] of path)c.lineTo(x+lo*u,y+lo*v);
    for(let i=path.length-1;i>=0;i--){
      const [x,y,u,v]=path[i];c.lineTo(x+hi*u,y+hi*v);
    }
    fill(color,alpha);
  }
  function arc(x,y,rx,ry,a,span,w,color,alpha=1){
    const path=stroke(u=>[x+rx*cos(a+span*u),y+ry*sin(a+span*u)],u=>w*sin(PI*u)**.7);
    band(path,-1,1,color,alpha);
  }
  return {t,shape,power,warp,er,stream,phase,wrap,ramp,ease,grow,fade,life,grain,flow,
    tint,main,white,ink,deep,shade,light,pale,fill,poly,halo,star,stroke,band,arc};
}
