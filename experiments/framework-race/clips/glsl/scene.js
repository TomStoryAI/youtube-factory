// The whole world as one fragment shader: signed distances, ray marching, no geometry at all.
export const scene = /* glsl */ `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes;
uniform int uZero; // always 0: keeps the compiler from unrolling every loop
uniform sampler2D a; uniform float uPass; // pass 1 refines only the edges of pass 0
uniform float uT, uPh;          // seconds, loop phase 0..2PI
uniform vec3 uCam, uAt; uniform float uZoom;
uniform vec4 uCore;             // y, radius, fractal amount, glow
uniform vec2 uTail;             // stretch above, stretch below
uniform vec4 uCrown;            // radius, height, wall, age
uniform vec3 uJet;              // top, radius, on
uniform vec4 uRing;             // front, height, width, light
uniform vec4 uBack;             // the same for the returning rings
uniform vec3 uGrow;             // the three garden rings
uniform vec4 uOrbit;            // radius, size, angle, second angle
uniform vec2 uFlash;            // light in the water: strength, radius
uniform vec2 uSpin, uTurnA, uTurnB; // cosine and sine
uniform vec4 uSpore[26];              // place and signed size (minus = amber)
uniform vec2 uGlow[26];
const float PI=3.14159265, TAU=6.2831853;
const vec3 AMBER=vec3(1.,.40,.10), CYAN=vec3(.08,.72,1.), ROSE=vec3(1.,.16,.42);

mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float h11(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  vec2 e=vec2(0,1);
  return mix(mix(mix(h31(i),h31(i+e.yxx),f.x),mix(h31(i+e.xyx),h31(i+e.yyx),f.x),f.y),
             mix(mix(h31(i+e.xxy),h31(i+e.yxy),f.x),mix(h31(i+e.xyy),h31(i+e.yyy),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=uZero;i<4;i++){s+=a*noise(p);p=p.yzx*2.03+7.1;a*=.5;}return s;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}

int detail=5; // rounds of the fractal
bool rC,rB,rG,rS; // which bodies can this ray meet at all?
float gate=1e3; // how far a step may go before folded space hands over to the neighbour cell
// ---- water -------------------------------------------------------------
float packet(float r,vec4 w){float x=r-w.x;return w.y*cos(x*8.5)*exp(-x*x/(w.z*w.z));}
float swell(float r){float h=0.;if(uRing.y!=0.)h+=packet(r,uRing);if(uBack.y!=0.)h+=packet(r,uBack);return h;}
float wave(vec2 p){
  float r=length(p),h=swell(r);
  float a=exp(-r*.09);
  h+=a*.0065*(sin(p.x*2.1+p.y*1.3+uPh*3.)+sin(p.x*-1.7+p.y*2.6+uPh*4.)+.6*sin(p.x*4.3-p.y*3.1+uPh*5.)+.5*sin(p.y*6.1+p.x*1.1-uPh*6.));
  return h;
}
// ---- splash ------------------------------------------------------------
float splash(vec3 p){
  float d=1e3,r=length(p.xz);
  if(uCrown.z>0.){
    float a=atan(p.z,p.x), n=15., w=TAU/n;
    float id=mod(floor(a/w+.5),n), l=a-w*floor(a/w+.5);
    float am=.45+.4*h11(id), top=uCrown.y*(.26+am*(.5+.5*cos(l*n))), sl=uCrown.y*am*.5*n*sin(l*n)/max(r,.2);
    float y=max(p.y,0.);
    float wall=abs(r-uCrown.x-.42*y*y-.12*y)-uCrown.z*(1.-.45*y/max(uCrown.y,.05));
    float c=-smin(-wall,-(p.y-top)/sqrt(1.+sl*sl),.05);
    d=c*.75;
    float age=uCrown.w, v=.55+.5*h11(id+9.), vy=2.5+1.3*h11(id+31.);
    vec3 q=vec3(cos(l)*r-(.45+v*age*1.5),p.y-(vy*age-2.6*age*age),sin(l)*r);
    d=smin(d,(length(q)-(.03+.035*h11(id+4.))*min(1.,uCrown.z*40.)),.06);
    gate=min(gate,length(vec3((w*.5-abs(l))*r+.03,max(max(r-.6-1.6*age,.35+.8*age-r),0.),max(p.y-.1-3.8*age+2.6*age*age,0.))));
  }
  if(uJet.z>0.){
    float y=clamp(p.y/max(uJet.x,.05),0.,1.);
    float rad=uJet.y*(1.+1.8*exp(-max(p.y,0.)*5.)-.45*sin(y*PI));
    d=smin(d,max(r-rad,p.y-uJet.x)*.8,.1);
  }
  return d;
}
// ---- the fractal world ---------------------------------------------------
vec2 mul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
vec2 eighth(vec2 c){c=mul(c,c);c=mul(c,c);return mul(c,c);}
float bulb(vec3 p,out vec4 trap){
  vec3 z=p;float dr=1.,r=length(z);trap=vec4(1e2);
  for(int i=uZero;i<detail;i++){
    r=length(z); if(r>2.)break;
    float q=max(length(z.xz),1e-6);                 // the eighth power by squaring three times, no trigonometry
    vec2 th=mul(eighth(vec2(z.y,q)/max(r,1e-6)),uTurnA), ph=mul(eighth(z.xz/q),uTurnB);
    float r2=r*r,r4=r2*r2; dr=8.*r4*r2*r*dr+1.;
    z=r4*r4*vec3(th.y*ph.x,th.x,th.y*ph.y)+p;
    trap=min(trap,vec4(abs(z),dot(z,z)));
  }
  r=length(z);
  return .5*log(max(r,1e-4))*r/dr;
}
float core(vec3 p,out vec4 trap){
  trap=vec4(1);
  float R=uCore.y; vec3 q=p-vec3(0,uCore.x,0);
  float far=length(q)-R*1.27-max(uTail.x,uTail.y);
  if(R<.004)return 1e3;
  if(far>.2)return far;
  float up=q.y>0.?uTail.x:uTail.y, y=abs(q.y);
  float sy=1.+up/R, m=1.+1.1*smoothstep(0.,1.,y/(R*sy))*(1.-1./sy);
  vec3 e=vec3(q.x*m,q.y/sy,q.z*m);
  float wob=.035*(1.-uCore.z)*R*sin(3.*atan(q.x,q.y+1e-4)+uPh*4.)*smoothstep(0.,R,length(q.xy));
  float d=(length(e)-R-wob)/m;
  if(uCore.z>.001){
    vec3 s=q; s.xz*=mat2(uSpin.x,-uSpin.y,uSpin.y,uSpin.x); s.xy*=rot(.35);
    float b=bulb(s/R,trap)*R;
    d=mix(d,b,uCore.z);
  }
  return d;
}
// ---- garden: three rings of tentacles by folding space around the centre ---
float garden(vec3 p,out vec2 info){
  info=vec2(0);
  if(p.y>1.25)return p.y-1.05;
  float d=1e3,r=length(p.xz),a=atan(p.z,p.x);
  for(int i=uZero;i<3;i++){
    float g=i==0?uGrow.x:i==1?uGrow.y:uGrow.z; if(g<=.001)continue;
    float R=1.25+.78*float(i),far=max(abs(r-R)-.5,p.y-.95*g);
    if(far>.2){if(far<d)d=far;continue;}
    float n=11.+7.*float(i),w=TAU/n,o=float(i)*.21+.1;
    float k=floor((a+o)/w+.5),l=a+o-k*w,id=mod(k,n)+float(i)*40.;
    float py=p.y+.24*(1.-smoothstep(0.,.28,g)), H=g*(.34+.5*h11(id)), y=clamp(py,0.,H), u=y/max(H,.01);
    vec3 q=vec3(cos(l)*r-R-.22*(h11(id+7.)-.5),py,sin(l)*r);
    float b=y*y*.55;
    q.x-=b*(.35+.5*sin(uT*1.7+id*2.4)); q.z-=b*.42*sin(uT*1.35+id*1.7);
    float s=length(vec3(q.x,py-y,q.z))-g*mix(.045,.014,u);
    float tip=length(q-vec3(0,H,0))-g*(.042+.035*h11(id+3.));
    float e=smin(s,tip,.05);
    if(e<d){d=e;info=vec2(mix(1.,u,smoothstep(0.,.4,g)),id);}
    gate=min(gate,length(vec3((w*.5-abs(l))*r+.05,max(abs(r-R)-.45,0.),max(p.y-.95*g,0.))));
  }
  return d*.85;
}
float beads(vec3 p){
  if(uOrbit.y<=.002)return 1e3;
  vec3 q=p-vec3(0,uCore.x,0); float d=1e3;
  if(length(q)>uOrbit.x+.6)return length(q)-uOrbit.x-.4;
  for(int i=uZero;i<2;i++){
    vec3 s=q; s.xy*=rot(i==0?.42:-.62); s.yz*=rot(i==0?.22:-.3);
    float n=i==0?9.:7.,w=TAU/n,r=length(s.xz), rad=uOrbit.x*(i==0?1.:.87), ring=length(vec2(r-rad,s.y))-uOrbit.y*1.3;
    if(ring>.2){d=min(d,ring);continue;} // far away the whole ring is one torus
    float a=atan(s.z,s.x)+(i==0?uOrbit.z:uOrbit.w),k=floor(a/w+.5),l=a-k*w;
    float id=mod(k,n)+float(i)*20.;
    d=min(d,length(vec3(cos(l)*r-rad,s.y,sin(l)*r))-uOrbit.y*(.55+.75*h11(id)));
  }
  return d;
}
float solids(vec3 p){
  vec4 t;vec2 g; float d=1e3;
  if(rC)d=core(p,t);
  if(rB)d=smin(d,beads(p),.02+.16*(1.-uCore.z));
  return rG?min(d,garden(p,g)):d;
}
float dry(vec3 p){float d=solids(p);return rS?min(d,splash(p)):d;}
void aim(vec3 ro,vec3 rd){
  vec3 q=vec3(0,uCore.x,0)-ro; float b=length(q-rd*max(dot(q,rd),0.));
  rC=uCore.y>.004&&b<uCore.y*1.27+max(uTail.x,uTail.y)+.15;
  rB=uOrbit.y>.002&&b<uOrbit.x+.35;
  rG=uGrow.x+uGrow.y+uGrow.z>.001&&(rd.y<0.||ro.y<1.);
  float s=length(ro.xz-rd.xz*(dot(ro.xz,rd.xz)/max(dot(rd.xz,rd.xz),1e-6)));
  rS=(uCrown.z>0.||uJet.z>0.)&&s<.8+1.7*uCrown.w;
}
vec3 normal(vec3 p,float e,bool wet){
  vec3 n=vec3(0);
  for(int i=uZero;i<4;i++){
    vec3 k=2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1., q=p+k*e; float d=dry(q);
    if(wet)d=smin(q.y-wave(q.xz),d,.13);
    n+=k*d;
  }
  return normalize(n+1e-8);
}
// ---- sky -----------------------------------------------------------------
vec3 dome(vec3 d){
  float y=max(d.y,0.);
  vec3 c=mix(vec3(.014,.032,.080),vec3(.006,.009,.030),smoothstep(0.,.55,y));
  c+=vec3(.010,.055,.085)*exp(-y*11.)+vec3(.050,.014,.022)*exp(-y*24.);
  return c;
}
vec3 sky(vec3 d,float stars){
  float y=max(d.y,0.); vec3 c=dome(d);
  vec2 u=vec2(d.x/(abs(d.z)+.35),y); vec2 cir=vec2(cos(uPh),sin(uPh))*.35;
  float n=fbm(vec3(u.x*2.2+cir.x,u.y*1.1,3.+cir.y));
  float band=u.y-.20-.55*(n-.45)-.10*u.x;
  float cur=exp(-max(band,0.)*7.)*smoothstep(-.035,.03,band);
  float ray=.45+.55*noise(vec3(u.x*17.+n*7.,u.y*1.2,cir.x*2.+5.));
  c+=cur*ray*mix(vec3(.02,.30,.27),vec3(.24,.05,.34),smoothstep(0.,.30,band))*.55;
  if(stars>0.){
    vec3 g=d*62.; vec3 i=floor(g); float h=h31(i+11.);
    if(h>.965){vec3 f=fract(g)-.5; float s=h31(i+3.);
      c+=stars*smoothstep(.02,.2,y)*vec3(.8,.9,1.)*exp(-dot(f,f)*(90.+90.*s))*(.35+1.2*s*s)*(.75+.25*sin(uPh*floor(2.+4.*s)+s*40.));}
  }
  return c;
}
// ---- light without surfaces: halo and spores -------------------------------
vec3 airlight(vec3 ro,vec3 rd,float tm){
  vec3 c=vec3(0);
  vec3 q=vec3(0,uCore.x,0)-ro; float a=clamp(dot(q,rd),0.,tm); float d=length(ro+rd*a-vec3(0,uCore.x,0));
  float R=max(uCore.y,.12);
  float e=max(d-R*.8,0.)/(R*.5+.22);
  c+=mix(AMBER,vec3(1.,.30,.22),uCore.z)*uCore.w*(.20*exp(-e*1.5)+.030/(1.+e*e))*smoothstep(-.1,.25,d/R-.72);
  if(uGrow.y>.001)for(int i=uZero;i<26;i++){
    vec3 q=uSpore[i].xyz-ro; float b=dot(q,rd); if(b<0.||b>tm)continue;
    float s=uSpore[i].w, dd=dot(q,q)-b*b; dd=max(dd,0.)/(s*s);
    if(dd<400.)c+=uGlow[i].x*(s<0.?AMBER:CYAN)*(1.3/(1.+dd*sqrt(dd))-.00016);
  }
  return c;
}
// ---- surfaces ---------------------------------------------------------------
vec3 coreLight(vec3 p,vec3 n){vec3 l=vec3(0,uCore.x,0)-p;float d=length(l);l/=d;
  return mix(AMBER,vec3(1.,.34,.2),uCore.z)*uCore.w*(max(dot(n,l),0.)*.8+.2)*(.35+.65*uCore.y)/(.12+d*d*.55);}
vec3 shadeSolid(vec3 p,vec3 n,vec3 rd,bool full){
  vec4 tr;vec2 gi; float c=core(p,tr),b=beads(p),g=garden(p,gi);
  float fr=pow(1.-max(dot(n,-rd),0.),3.);
  vec3 env=dome(reflect(rd,n));
  vec3 L=normalize(vec3(-.55,.75,.45)), B=normalize(vec3(.7,.35,-.6));
  if(g<min(c,b)){
    float u=gi.x,k=h11(gi.y+13.);
    vec3 tip=mix(CYAN,ROSE,smoothstep(.45,.75,k));
    vec3 col=mix(vec3(.004,.03,.05),tip*.24,u*u)+env*fr*1.2;
    col+=tip*smoothstep(.86,1.,u)*(1.7+.6*sin(uT*2.6+gi.y*1.9));
    float pulse=exp(-pow((u-fract(uT*.55+k))*6.,2.)); col+=tip*pulse*.55;
    return col+coreLight(p,n)*vec3(.35,.3,.4)*.6;
  }
  if(b<c){return AMBER*(1.1+1.4*pow(max(dot(n,-rd),0.),2.))+env*fr*2.+vec3(1.,.8,.5)*.8*pow(max(dot(n,-rd),0.),6.);}
  // liquid lantern
  float R=max(uCore.y,.05); vec3 q=(p-vec3(0,uCore.x,0))/R, rf=refract(rd,n,.75), drop=vec3(0);
  if(uCore.z<.75){
  vec3 s=q+rf*.75; s.xz*=rot(uPh*2.); s.xy*=rot(.5);
  float sw=fbm(s*2.3+fbm(s*2.)*1.6);
  float near=length(cross(q,rf));
  drop=AMBER*(.10+2.6*sw*sw)+vec3(1.,.55,.18)*1.5*exp(-near*near*9.)*(.5+sw)+ROSE*.30*smoothstep(.45,1.,near);
  drop+=env*fr*3.+vec3(.35,.7,1.)*fr*.55;
  drop+=vec3(1.)*2.2*pow(max(dot(reflect(rd,n),L),0.),90.);
  if(uCore.z<.001)return drop;}
  // fractal: colour from the orbit, light from the gaps
  float t=tr.w, depth=length(q);
  float g1=smoothstep(.74,1.16,depth)+.22*(tr.y-.4);
  vec3 alb=mix(vec3(1.,.30,.04),vec3(.80,.05,.26),smoothstep(0.,.36,g1));
  alb=mix(alb,vec3(.17,.08,.62),smoothstep(.34,.68,g1));
  alb=mix(alb,vec3(.03,.62,.66),smoothstep(.70,1.02,g1));
  float ao=0.,sh=1.,k=.03*R,dif=max(dot(n,L),0.),bk=max(dot(n,B),0.);
  if(!full)ao=.8;
  else for(int i=uZero;i<11;i++){ // two feelers for the hollows, then a walk towards the light
    vec4 z; float e=(i==0?.05:.15)*R, h=core(i<2?p+n*e:p+n*.006+L*k,z);
    if(i<2){ao+=(i==0?.55:.45)*h/e;if(i==1){ao=clamp(.25+1.125*ao,0.,1.);if(dif<=0.)break;}}
    else{sh=min(sh,9.*h/k);k+=clamp(h,.03*R,.22*R);if(sh<.02||k>R*1.6)break;}
  }
  sh=clamp(sh,0.,1.);
  vec3 col=alb*(vec3(1.25,1.12,1.)*dif*sh*1.05+vec3(.15,.55,.85)*bk*1.1*ao+vec3(.10,.13,.24)*ao*(.6+.4*n.y));
  col+=alb*vec3(.08,.35,.45)*max(-n.y,0.)*ao;
  float gap=smoothstep(.98,.70,depth);
  float beat=.75+.25*sin(uT*3.2-depth*9.);
  col+=vec3(1.,.27,.05)*gap*gap*gap*1.5*beat;
  float run=exp(-pow(sin(q.y*2.2-uT*1.5+tr.y*1.2)*3.4,2.)); col+=vec3(.10,.75,.95)*run*(1.-gap)*.30*ao;
  col+=vec3(.25,.6,1.)*fr*.35*ao+vec3(1.,.9,.75)*pow(max(dot(reflect(rd,n),L),0.),28.)*sh*.55;
  return mix(drop,col,smoothstep(0.,.75,uCore.z));
}
float seen; // how far the eye looked
vec3 render(vec2 at,float start){
  vec2 uv=(at-.5*uRes)/uRes.x*2.;
  vec3 f=normalize(uAt-uCam),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
  vec3 rd=normalize(f*uZoom+r*uv.x+u*uv.y),ro=uCam,sum=vec3(0),thr=vec3(1);
  float rough=.75*min(1.,(abs(uRing.y)+abs(uBack.y))*12.);
  for(int leg=uZero;leg<2;leg++){ // the way to the eye, then what the water mirrors
    bool eye=leg==0; detail=eye?5:3; aim(ro,rd); bool any_=rC||rB||rS;
    float t=eye?max(0.,(length(ro)-5.2)*.6):.03,hit=0.,flat_=length(rd.xz);
    if(eye)t=max(t,start);
    if(eye&&!any_&&rd.y<0.)t=max(t,(ro.y-1.1)/-rd.y);
    if(any_||(eye?rd.y<0.:rG))for(int i=uZero;i<110;i++){
      gate=1e3; vec3 p=ro+rd*t; float R=length(p.xz), s=dry(p), w=1e3, d=s, ws=1e3;
      if(eye){
        w=p.y-swell(R); d=smin(w,s,.13);
        if(R<5.||rd.y<0.)ws=max(w,0.)/(max(-rd.y,0.)+rough*(1.-smoothstep(5.,9.,R))*flat_+.001);
      }
      if(d<(eye?.0009*t:.0025*(1.+t))){hit=1.;break;}
      t+=max(min(max(min(s*.98,ws)-(min(w,s)-d),d*.45),gate),.0004*t);
      if(t>60.||(p.y>4.5&&rd.y>0.)||(!eye&&(i>45||t>9.||(p.y>1.1&&!any_))))break;
    }
    if(eye&&hit<.5&&rd.y<-.004&&t<60.){t=ro.y/-rd.y;hit=1.;} // out of steps: the still water behind
    if(eye)seen=t;
    if(hit<.5){sum+=thr*(sky(rd,eye?1.:0.)+airlight(ro,rd,60.));break;}
    float fog=eye?exp(-max(t-7.,0.)*.055):1.;
    sum+=thr*(airlight(ro,rd,t)+dome(vec3(0))*(1.-fog)); thr*=fog;
    vec3 p=ro+rd*t; float so=solids(p), sp=rS?splash(p):1e3, w=eye?p.y-swell(length(p.xz)):1e3;
    vec3 n=normal(p,eye?max(.00055*t,.0012):.004,eye);
    float up=eye?smoothstep(.02,.16,w)*step(sp,w+.02):1.;
    if(!eye&&sp<so){sum+=thr*(dome(reflect(rd,n))*.6+coreLight(p,n)*.2+AMBER*uFlash.x*.30*exp(-max(p.y,0.)*4.));break;}
    float wm=eye?smoothstep(-.03,.05,so-min(w,sp)):0.; // 1 = water, 0 = body
    if(wm<1.)sum+=thr*(1.-wm)*shadeSolid(p,n,rd,eye);
    if(wm<=0.)break;
    n=normalize(mix(vec3(0,1,0),n,exp(-max(t-6.,0.)*.045)));
    float cs=max(dot(n,-rd),0.), F=.15+.85*pow(1.-cs,3.4), rad=length(p.xz);
    vec3 wat=vec3(.002,.010,.020)+coreLight(p,n)*vec3(.16,.10,.12);
    float fl=uFlash.x*exp(-rad*rad/(uFlash.y*uFlash.y)), x=rad-uRing.x, y=rad-uBack.x;
    wat+=AMBER*fl*(.20+.55*pow(1.-cs,2.))+vec3(1.,.6,.25)*fl*fl*.10;
    wat+=mix(AMBER,CYAN,smoothstep(.5,2.4,rad))*uRing.w*pow(.5+.5*cos(x*8.5),5.)*exp(-x*x/(uRing.z*uRing.z));
    wat+=mix(AMBER,CYAN,smoothstep(.4,2.2,rad))*uBack.w*pow(.5+.5*cos(y*8.5),5.)*exp(-y*y/(uBack.z*uBack.z));
    vec3 z=(rad-vec3(1.25,2.03,2.81))*4.; wat+=CYAN*.035*dot(uGrow,exp(-z*z));
    if(up>0.){ // thrown up water is glass
      vec3 g=dome(normalize(vec3(rd.x,.12,rd.z)+n*.45))*vec3(.7,1.,1.1)+coreLight(p,n)*.35
        +AMBER*(.05+uCrown.z*14.*(.55*exp(-max(p.y,0.)*4.5)+.16*pow(1.-cs,2.)))
        +vec3(.8,.95,1.)*1.6*pow(max(dot(reflect(rd,n),normalize(vec3(-.55,.75,.45))),0.),50.);
      wat=mix(wat,g,up);
    }
    sum+=thr*wm*wat; thr*=wm*mix(F,.30+.70*F,up);
    rd=reflect(rd,n); rd.y=abs(rd.y)+.002; rd=normalize(rd); ro=p+n*.02;
  }
  return clamp(sum,vec3(0.),vec3(7.));
}
float tone(vec3 c){return sqrt(dot(c/(1.+c),vec3(.35,.45,.2)));}
void main(){
  vec2 at=gl_FragCoord.xy;
  ivec2 q=ivec2(at),m=ivec2(uRes)-1; vec3 c=texelFetch(a,q,0).rgb; float l=tone(c),e=0.,near=1e3;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec4 b=texelFetch(a,clamp(q+ivec2(x,y),ivec2(0),m),0);e=max(e,abs(l-tone(b.rgb)));near=min(near,b.a);}
  int count=uPass<.5?1:e>.065?2:0; if(uPass<.5){c=vec3(0);near=0.;}
  for(int i=uZero;i<count;i++)c+=render(at+(uPass<.5?vec2(0):i==0?vec2(-.36,.18):vec2(.36,-.18)),near*.985);
  o=vec4(c/(uPass<.5?1.:1.+float(count)),seen);
}`;
