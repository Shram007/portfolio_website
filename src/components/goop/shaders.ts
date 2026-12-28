/** WebGL2 fragment shaders. Goop is a height map: "insideness" in px, rounded into a surface, lit like a studio shot. */

const CORE = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 uRes;      // css px
uniform float uScale;   // device px per css px
uniform float uTime;
uniform vec3 uColor;    // linear
out vec4 frag;

float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  float n=i.x+i.y*57.; return mix(mix(hash(n),hash(n+1.),f.x),mix(hash(n+57.),hash(n+58.),f.x),f.y); }
// smooth max of two "insideness" fields (px)
float smax(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; }
// insideness of a strand that hangs from y0 to y1: thin in the middle, a heavy bead at the end
float ball(vec2 q,float r){ return (r*r-dot(q,q))/(2.*r); } // smooth on top, so no crease down the middle
float strand(vec2 p,float x,float y0,float y1,float r,float bead){
  float L=max(y1-y0,1.), t=clamp((p.y-y0)/L,0.,1.);
  float neck=r*mix(1.,.58,smoothstep(0.,.6,t));
  float d=ball(vec2(p.x-x,p.y-clamp(p.y,y0,y1)),neck);
  vec2 q=p-vec2(x,y1-bead*.2); q.y*=q.y<0.?.52:1.; // teardrop: long shoulder, round belly
  return smax(d,ball(q,bead),r*1.1);
}
// insideness (px) -> height of a round-shouldered puddle
float dome(float f,float R){ float t=clamp(f/R,0.,1.); return R*sqrt(max(t*(2.-t),0.)); }

vec3 srgb(vec3 c){ return mix(12.92*c,1.055*pow(max(c,vec3(0)),vec3(1./2.4))-.055,step(.0031308,c)); }
float box(vec2 p,vec2 c,vec2 s,float soft){ vec2 d=abs(p-c)-s; return smoothstep(soft,-soft,max(d.x,d.y)); }
// a photo studio: one big window up left, a tall strip light on the right, bounce from the floor
vec3 studio(vec3 r){
  vec2 p=r.xy/(1.+max(r.z,-.6)); // unwrap
  float key=box(p,vec2(-.30,.42),vec2(.21,.17),.05);
  float halo=exp(-dot(p-vec2(-.30,.42),p-vec2(-.30,.42))*5.)*.55;
  float strip=box(p,vec2(.6,.06),vec2(.05,.36),.04);
  float sky=smoothstep(-.1,1.,r.y)*.35, floorB=smoothstep(.2,-1.,r.y)*.10;
  return vec3(1.,.98,.95)*(key*2.9+halo)+vec3(.85,.92,1.)*(strip*1.1+sky)+floorB;
}
// colour of thick, glossy goop. n: y up. depth 0..1: how much stuff is behind this pixel
vec3 goop(vec3 base,vec3 n,float depth,float gloss){
  vec3 L=normalize(vec3(-.45,.7,.75));
  float wrap=clamp((dot(n,L)+.35)/1.35,0.,1.);
  vec3 deep=base*base*.5+base*.08;                       // light swallowed by the body
  vec3 c=mix(deep,base,smoothstep(.0,.72,wrap));
  c=mix(c,base*1.12+.04,(1.-depth)*.5*smoothstep(.0,.6,wrap)); // thin edges glow
  vec3 r=vec3(2.*n.z*n.x,2.*n.z*n.y,2.*n.z*n.z-1.);
  float fres=.045+.955*pow(1.-clamp(n.z,0.,1.),5.);
  vec3 env=studio(r);
  float back=pow(clamp(dot(n,normalize(vec3(.5,-.8,.25))),0.,1.),2.5);
  c+=base*back*.35;                                         // light coming through the lower rim
  return c+env*(fres+.2)*gloss;
}
`;

export const POUR = CORE + /* glsl */ `uniform float uPour;   // 0..1 the coat comes down over the screen
uniform float uDrain;  // 0..1 and leaves by the bottom
uniform float uSeed;
uniform vec3 uPoint;   // cursor x, y and how hard it presses
uniform vec4 uPic;     // the picture pushed into the coat: x, y, w, h
uniform float uOrigin; // x where the coat breaks out first; below 0 for all along the top
uniform float uCalm;   // how much the settled coat still ripples

// one curtain of goop: straight edge at edge, strands of up to len below it
float lip(float x,float edge,float seed){
  if(uOrigin>=0.){ float d=x-uOrigin; edge-=(1.-smoothstep(.1,.8,uPour))*(sqrt(d*d+24000.)-155.)*.85; }
  return edge+18.*sin(x*.006+seed)+10.*sin(x*.017+seed*2.3);
}
float curtain(vec2 p,float edge,float len,float cell,float seed,float live){
  float f=lip(p.x,edge,seed)-p.y;
  float c=floor(p.x/cell);
  for(float i=-1.;i<=1.;i++){
    float id=c+i, a=hash(id+seed), b=hash(id*3.7+seed+4.), g=hash(id*7.3+seed+9.);
    if(g<.06) continue;
    float x=(id+.5+(a-.5)*.62)*cell, r=cell*(.085+.10*b), w=lip(x,edge,seed);
    float l=len*(.12+.88*b*b*(.4+.6*a));
    if(live>0.){ l*=mix(.42,1.25,smoothstep(.30,.48,abs(x/uRes.x-.5))); l*=1.+.16*sin(uTime*(.35+.4*a)+g*6.28); } // short over the words, long at the sides
    float y1=w+l;
    f=smax(f,strand(p,x+3.*sin(p.y*.012+a*9.),w-r,y1,r,r*(1.45+.6*a)),cell*.62);
  }
  return f;
}
vec2 field(vec2 p){ // x: the coat, y: the thick fringe over it
  float H=uRes.y;
  float e=mix(-160.,H*1.0+420.,uPour);
  float len=(120.+300.*sin(3.14159*min(uPour,1.)))*smoothstep(0.,.12,uPour);
  float g=lip(p.x,e,uSeed);
  float a=uPour>=1.?400.:p.y<g-300.?g-p.y-90.:p.y>g+len*1.1+380.?-400.:curtain(p,e,len+80.,104.,uSeed,0.);
  float s=smoothstep(.12,1.,uPour);
  float b=p.y>90.+H*.5*s?-400.:curtain(p,mix(-190.,34.,s),min(H*.36,uRes.x*.3+70.)*s,118.,uSeed+31.,1.);
  if(uDrain>0.){ // the top of the coat runs down off the screen
    float d=mix(-200.,H+260.,uDrain);
    float n=noise(vec2(p.x*.008+uSeed,1.)); float top=p.y-(d-(90.+150.*uDrain)*n);
    a=min(a,top); b=min(b,top);
  }
  return vec2(a,b);
}
float relief(vec2 p){ // slow folds running down the coat
  float x=p.x*.0075, y=p.y*.0021-uTime*.05;
  float wob=noise(vec2(x*.7,y*1.7))*1.5;
  float a=noise(vec2(x+wob,y)), b=noise(vec2(x*2.3-wob*.8+7.,y*1.6+3.));
  return a*58.+b*17.;
}
float surface(vec2 p,vec2 f){
  float a=dome(f.x,34.)+relief(p)*smoothstep(0.,60.,f.x)*mix(1.3,uCalm,smoothstep(.8,1.,uPour));
  float b=dome(f.y,30.);
  vec2 m=p-uPoint.xy; float r2=dot(m,m);
  a+=uPoint.z*(18.*exp(-r2/9000.)-30.*exp(-r2/3000.)); // a dent with a raised rim
  if(uPic.z>0.){ vec2 q=abs(p-uPic.xy-uPic.zw*.5)-uPic.zw*.5; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-9.; a+=20.*exp(-d*d/150.); }
  return max(a,0.)+b;
}
float height(vec2 p){ return surface(p,field(p)); }
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y*uScale-gl_FragCoord.y)/uScale;
  vec2 f=field(p);
  float cov=smoothstep(-.6,.6,f.x), covB=smoothstep(-.6,.6,f.y);
  float any=max(cov,covB);
  // shadow on the page under the falling edge
  vec2 s=field(p-vec2(10.,26.));
  float sh=smoothstep(-26.,22.,max(s.x,s.y))*.34*(1.-any);
  if(any<.002){ frag=vec4(0,0,0,sh); return; }
  float e=1., h=surface(p,f);
  vec3 n=normalize(vec3(h-height(p+vec2(e,0)),height(p+vec2(0,e))-h,e));
  float depth=clamp(max(f.x,f.y)/40.,0.,1.);
  vec3 c=goop(uColor,n,depth,mix(smoothstep(0.,3.5,f.x),smoothstep(0.,3.5,f.y),covB));
  // the fringe throws its shadow on the coat
  float under=smoothstep(-34.,26.,s.y)*(1.-covB);
  c*=mix(vec3(1),uColor*.35+.35,under*.75);
  frag=vec4(srgb(c)*any,any+sh);
}
`;

export const DROPS = CORE + /* glsl */ `#define N 14
uniform vec4 uDrop[N];  // x, y of the ledge, length, bead radius
uniform vec2 uMove[N];  // sideways swing, swell
uniform vec3 uColors[N];
uniform float uReach;   // how far along the ledge a drop's colour goes, px
uniform float uLedge;   // thickness of the ledge

float field(vec2 p,out vec3 col){
  float S=-1e3, D=-1e3, W=0.; col=vec3(0);
  for(int i=0;i<N;i++){
    vec4 d=uDrop[i]; float dx=p.x-d.x;
    if(p.y<d.y-34.||p.y>d.y+d.z+110.||abs(dx)>uReach) continue;
    float w=exp(-dx*dx/(uReach*uReach*.16));
    // the ledge it hangs from: the top one runs off the page, the others are bars of goop
    float ledge=uLedge+5.*sin(p.x*.021+d.y)+4.*sin(p.x*.043)-(p.y-d.y);
    if(d.y>1.){ float q=p.y-d.y-7.; ledge=ball(vec2(max(abs(p.x-uRes.x*.5)-uRes.x*.5+26.,0.),q),13.+3.*sin(p.x*.021+d.y)); }
    float s=-1e3;
    if(abs(dx)<d.w*2.+60.){
      float t=clamp((p.y-d.y)/d.z,0.,1.);
      s=strand(p,d.x+uMove[i].x*t*t,d.y-4.,d.y+d.z,d.w*.30*(1.+uMove[i].y*.4),d.w*(1.+uMove[i].y));
    }
    w+=exp(clamp(s,-60.,30.)*.22)*step(-900.,s);
    col+=uColors[i]*w; W+=w;
    S=smax(S,s,24.); D=max(D,ledge);
  }
  col/=max(W,1e-5); return smax(S,D,30.);
}
float height(vec2 p){ vec3 c; return dome(field(p,c),34.); }
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y*uScale-gl_FragCoord.y)/uScale; vec3 col,cc;
  float f=field(p,col), cov=smoothstep(-.6,.6,f);
  float sh=smoothstep(-22.,20.,field(p-vec2(9.,24.),cc))*.26*(1.-cov);
  if(cov<.002){ frag=vec4(0,0,0,sh); return; }
  float e=1., h=dome(f,34.);
  vec3 n=normalize(vec3(h-height(p+vec2(e,0)),height(p+vec2(0,e))-h,e));
  vec3 c=goop(col,n,clamp(f/30.,0.,1.),smoothstep(0.,3.5,f));
  frag=vec4(srgb(c)*cov,cov+sh);
}
`;

export const WORD = CORE + /* glsl */ `#define N 24
uniform sampler2D uWord;  // distance inside the letters, css px
uniform vec4 uBox;        // where the word sits: x, y, w, h
uniform vec4 uRun[N];     // strands under the letters: x, y, length, radius
uniform float uMelt;      // 0 set, 1 gone down the page
uniform float uDrop;      // 0 set, 1 still above the screen
uniform float uR;         // how round the letters are

vec2 back(vec2 p,out float k){ // where this bit of goop was before it ran
  float n=noise(vec2(p.x*.012,3.)), m=uMelt*uMelt*(500.+900.*n)+uMelt*90.*n;
  float late=max(uMelt-.35,0.)*1.5; float top=uBox.y+late*late*(700.+700.*n);
  float d=uDrop*uDrop*(300.+500.*n); top-=uDrop*(uBox.y+uBox.w+d+260.); 
  float tall=uBox.w+m+d; k=tall/uBox.w;
  return vec2(p.x+sin(p.y*.012+n*6.)*6.*min(uMelt*3.,1.),uBox.y+(p.y-top)/k);
}
float field(vec2 p){
  float k; vec2 q=back(p,k);
  vec2 uv=(q-uBox.xy)/uBox.zw;
  float f=texture(uWord,clamp(uv,0.,1.)).r;
  vec2 o=max(abs(uv-.5)-.5,0.)*uBox.zw; f-=length(o);
  for(int i=0;i<N;i++){
    vec4 s=uRun[i]; if(s.w<=0.||abs(p.x-s.x)>90.) continue;
    float l=s.z*(1.+.10*sin(uTime*(.5+.3*hash(float(i)))+float(i)));
    f=smax(f,strand(vec2(p.x,q.y),s.x,s.y-s.w*1.6,s.y+l,s.w,s.w*1.55),s.w*1.9);
  }
  return f;
}
float height(vec2 p){ return dome(field(p),uR)+noise(p*.02+vec2(0.,-uTime*.2))*3.; }
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y*uScale-gl_FragCoord.y)/uScale;
  if(uDrop==0.&&p.y<uBox.y-30.){ frag=vec4(0); return; }
  float f=field(p), cov=smoothstep(-.6,.6,f);
  float sh=smoothstep(-20.,20.,field(p-vec2(9.,22.)))*.3*(1.-cov);
  if(cov<.002){ frag=vec4(0,0,0,sh); return; }
  float e=1., h=height(p);
  vec3 n=normalize(vec3(h-height(p+vec2(e,0)),height(p+vec2(0,e))-h,e));
  vec3 c=goop(uColor,n,clamp(f/uR,0.,1.),smoothstep(0.,3.5,f));
  frag=vec4(srgb(c)*cov,cov+sh);
}
`;
