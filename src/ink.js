// The two source motifs face right. Their anchor, tilt and size are driven
// by the local stream, so the drawings follow the moving surface.
function inkSample(frames,phase){
  const f=(phase-Math.floor(phase))*frames.length,i=Math.floor(f);
  const a=frames[i],b=frames[(i+1)%frames.length];
  return j=>a[j]+(b[j]-a[j])*(f-i);
}
function inkContour(c,frames,phase){
  const v=inkSample(frames,phase);
  c.beginPath();c.moveTo(v(0),v(1));
  for(let j=2;j<frames[0].length;j+=6)c.bezierCurveTo(v(j),v(j+1),v(j+2),v(j+3),v(j+4),v(j+5));
  c.closePath();
}
function inkFlame(c,phase,x,y,reach,width,angle,colors){
  if(Math.abs(width)<1||reach<1)return;
  c.save();c.translate(x,y);c.rotate(angle);c.scale(reach/225,width/102);
  // Keep a shared root, with the bright core trailing the curled edge.
  for(const [u,v,k,col] of [[1,1,0,0],[.95,.82,0,1],[.84,.54,-4,2],[.63,.29,3,3]]){
    c.save();c.scale(u,v);c.translate(-12,-120+k);
    inkContour(c,artData.flame,phase);
    c.fillStyle=colors[col];c.fill();c.restore();
  }
  c.restore();
}
// Fold the crown into the density field before lighting it. The foam
// follows the first two cubic segments, which describe the rolling lip.
function inkFoam(phase,x,y,reach,height,angle,bead,spray){
  if(Math.abs(reach)<2||height<1)return;
  const {cos,sin,PI,min,abs}=Math;
  const size=min(height,abs(reach));
  const a=cos(angle),b=sin(angle),v=inkSample(artData.foam,phase);
  const at=u=>{
    const j=u<.5?0:6;
    const t=2*u-j/6,s=1-t;
    const cubic=k=>s*s*s*v(j+k)+3*t*s*s*v(j+k+2)+3*t*t*s*v(j+k+4)+t*t*t*v(j+k+6);
    const dx=(cubic(0)-10)*reach/205,dy=(cubic(1)-174)*height/130;
    return [x+a*dx-b*dy,y+b*dx+a*dy];
  };
  for(let j=0;j<=26;j++){
    const u=j/26;
    const r=size*(.29-.19*u+.055*sin(15*u+phase*2*PI));
    const [px,py]=at(u);
    bead(px,py,r);
    if(u<.66){
      const gap=size*.29*sin(PI*u/.66);
      bead(px-b*gap,py+a*gap,r*1.12);
    }
  }
  for(let j=0;j<8;j++){
    const u=(phase+j*.618)%1,k=sin(PI*u);
    const [px,py]=at(.19+.8*u);
    const d=height*(.28+.27*cos(7*j))*k;
    const r=(.034+.052*sin(4*j)**2)*size*k;
    spray.push([px+d*b,py-d*a,r,1.4,angle+u]);
  }
  return at;
}
