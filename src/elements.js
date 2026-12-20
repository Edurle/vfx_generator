// Each effect supplies moving attachment points in its own coordinates.
// x points away from the surface, y runs along it. The local clock is
// periodic so attachments can also be used on the persistent effects.
const Elements=(()=>{
  const names={base:'原版',fire:'火焰',ice:'冰晶',volt:'雷电'};
  const colors={fire:'#ff6328',ice:'#58dcff',volt:'#ffc638'};
  const label=p=>FX.names[p.type]+(p.fantasy?' · 幻想手绘':p.ink?' · 手绘':'')+(p.shieldAction?' · '+FX.shieldActions[p.shieldAction]:'')+(p.element?' · '+names[p.element]:'');
  function create(c,p,f,{random,noise,frames}){
    const {sin,cos,PI,abs}=Math,tau=2*PI,t=tau*f/frames;
    const fire=p.element==='fire',ice=p.element==='ice',volt=p.element==='volt';
    const power=p.force*.01,w=p.warp*.01,er=p.erosion*.01;
    const seed=p.seed*8639+43;
    const phase=random(seed)()*tau;
    const [r,g,b]=p.color.slice(1).match(/../g).map(h=>parseInt(h,16)/255);
    const hi=Math.max(r,g,b),d=hi-Math.min(r,g,b);
    const hue=!d?0:60*(hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d);
    const tint=(shift,l)=>'hsl('+(hue+shift)+' '+Math.min(100,d*230)+'% '+l+'%)';
    const cold=ice?1:-1,main=p.color,white='#fff';
    const dark=tint(42*cold,32),edge=tint(23*cold,48),hot=tint(-19*cold,68),pale=tint(-26*cold,89);
    const wrap=x=>x-Math.floor(x);
    function fill(color){
      c.closePath();c.fillStyle=color;c.fill();
    }
    function polygon(pts,color){
      c.beginPath();
      for(const [x,y] of pts)c.lineTo(x,y);
      fill(color);
    }
    // A hot concave lobe folds into a hooked tip. Adjacent lobes crest
    // at different times. The two inner contours travel up the same curve.
    function flame(q,lean,u,ash){
      const bend=sin(q)*(.16+w*.22);
      const curl=cos(q*2)*.12;
      const tip=lean+.27+bend;
      function lobe(k,color,x,y){
        c.save();c.translate(x,y);c.scale(k,k);
        c.beginPath();c.moveTo(-.28,-.1);
        c.bezierCurveTo(.11,-.45,.32,.04+bend,.63,-.16+bend);
        c.quadraticCurveTo(.53,.02+bend,.4,.07+bend);
        c.bezierCurveTo(.56,.17+bend,.8,tip-.47+curl,1.18,tip);
        c.bezierCurveTo(.85,tip-.18,.82,tip+.17,.46,.29+bend);
        c.quadraticCurveTo(.55,.39+bend,.66,.42+bend);
        c.bezierCurveTo(.21,.56+bend,.23,.13,-.28,.27);
        c.quadraticCurveTo(-.06,.07,-.28,-.1);
        fill(color);c.restore();
      }
      lobe(1,edge,0,0);
      lobe(.9,main,-.02,.006);
      lobe(.7,hot,-.06,.022);
      lobe(.49,pale,-.1,.029);
      lobe(.31,white,-.15,.01);
      for(let j=0;j<3;j++){
        const a=wrap(u+j*.385),k=ash*sin(a*PI);
        const x=.5+.94*a,y=(j%2?-1:1)*(.28+.3*a)+bend+.19*sin(q+j);
        c.save();c.translate(x,y);c.rotate(lean*.5+.35*sin(q+j));c.scale(k,k);
        c.beginPath();c.moveTo(-.12,0);
        c.bezierCurveTo(-.09,-.16,.08,.04,.26,-.07);
        c.quadraticCurveTo(.03,.18,-.12,0);fill(j?main:hot);c.restore();
      }
    }
    function crystal(x,y,a,s,shine){
      c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
      const tip=[1,0],L=[.53,-.2],R=[.69,.14],foot=[-.21,.05],ridge=[.39,.025];
      polygon([foot,[-.03,-.16],L,tip,R,[.12,.19]],dark);
      polygon([foot,[-.03,-.15],L,ridge],edge);
      polygon([foot,ridge,R,[.12,.18]],main);
      polygon([ridge,L,tip],pale);
      polygon([ridge,tip,R],hot);
      polygon([foot,ridge,tip,[.37,.048]],white);
      polygon([L,[.66,-.05],tip],white);
      polygon([[.04,-.11],[.28,-.17],[.29,-.12],[.21,-.035]],main);
      if(shine>.05){
        c.translate(.56,-.15);c.scale(shine,shine);
        polygon([[-.24,0],[-.023,-.023],[0,-.31],[.025,-.024],[.23,0],[.025,.024],[0,.31],[-.023,.023]],white);
      }
      c.restore();
    }
    function frost(q,lean,u,ash){
      const scale=.86+.13*cos(q);
      crystal(.03,-.06,lean*.42-.5,.55*scale,0);
      crystal(.02,.14,lean*.42+.38,.38*scale,0);
      crystal(0,0,lean*.42,scale,Math.max(0,cos(q*2))**6);
      for(let j=0;j<3;j++){
        const a=wrap(u+j*.36),k=ash*sin(a*PI);
        crystal(.5+.88*a,(j%2?-1:1)*(.21+a*.33),a*4+j,.29*k,0);
      }
    }
    function bolt(q,lean,ash){
      // The fork endpoints stay attached while individual elbows flash over.
      const z=.08+.18*w,shift=z*sin(q*2),h=lean*.45;
      const line=[[-.28,-.06],[.14,shift],[.29,-.28+shift],[.43,.04+h*.22],
        [.64,.03+h*.52+shift],[.59,.22+h*.5],[.92,h+.12],[1.25,h-.07+shift]];
      function trace(points,weight){
        for(const [width,color] of [[.104,edge],[.074,main],[.035,white]]){
          const left=[],right=[];
          points.forEach(([x,y],i)=>{
            const k=width*weight*(.66+.44*cos(i*5+q)**2)*sin(PI*i/(points.length-1))**.5;
            left.push([x-k*.46,y-k]);right.push([x+k*.46,y+k]);
          });
          polygon(left.concat(right.reverse()),color);
        }
      }
      trace(line,.54+.46*sin(q*2)**2);
      trace([line[3],[.61,-.19],[.57,-.24],[.78,-.28+shift],[.93,-.54]],.48);
      trace([line[5],[.43,.47],[.68,.4],[.75,.68+shift]],.33*ash);
      const [x,y]=line[4],k=.08+.15*sin(q*2)**4;
      polygon([[x-k,y],[x-k*.15,y-.025],[x,y-k],[x+.02,y-.03],
        [x+k,y],[x+.02,y+.025],[x,y+k],[x-.02,y+.025]],white);
    }
    function emit(id,x,y,angle,size,lean=0){
      if(size<1)return;
      const rand=random(seed+id*15391);
      const offset=rand(),q=t*(fire?2:1)+offset*tau;
      const u=wrap(f/frames*(ice?1:2)+offset);
      const tex=noise(p.texture?'36R':'34R',offset*241,phase*39);
      const ash=er*(.65+tex)*1.24;
      const scale=size*(.69+.38*power)*(.72+.4*rand());
      c.save();c.translate(x,y);c.rotate(angle);
      const pulse=fire?1+.23*sin(q):ice?1:.88+.17*cos(3*q);
      c.scale(scale*pulse,scale*(.9+.22*w));
      if(fire)flame(q,lean,u,ash);
      if(ice)frost(q,lean,u,ash);
      if(volt)bolt(q,lean,ash);
      c.restore();
    }
    // Continuous displacement on the host contour. For a circular host
    // the caller supplies an angle, so the two ends match exactly.
    function edgeWave(a){
      const q=phase+9*a;
      if(fire)return .13*sin(q+2*t)+.09*sin(2*q-3*t)+.07*cos(3*q-t);
      if(ice)return .35*(abs(2*wrap((q+.08*sin(t))/PI)-1)-.5);
      return .18*sin(q*2+3*t)+.09*cos(q*5-4*t);
    }
    function rim(radius,count,size,rotation=0){
      for(let i=0;i<count;i++){
        const a=phase+rotation+tau*(i+.19*sin(phase+i*37))/count;
        const strength=(i%3===0?1:.58+.16*cos(i*27));
        emit(i,radius*cos(a),radius*sin(a),a,size*strength,.18*sin(7*i+phase));
      }
    }
    return {fire,ice,volt,emit,edgeWave,rim,edge,hot,pale};
  }
  return {names,colors,create,label};
})();
