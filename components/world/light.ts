import * as THREE from 'three'
export function optics(){
 const u={
  time:{value:0},mouse:{value:new THREE.Vector2()},energy:{value:1},theme:{value:0},
  ratio:{value:1},floorY:{value:.18},size:{value:.7},phase:{value:0},
 }
 const backdrop=new THREE.ShaderMaterial({
  uniforms:u,depthTest:false,depthWrite:false,transparent:false,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader:`
 varying vec2 v;
 uniform float time,theme,ratio,energy,floorY,size,phase;
 uniform vec2 mouse;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
  vec2 p=(v-.5)*vec2(ratio,1.)/size;
  float alpha=smoothstep(0.,.21,min(v.x,1.-v.x))*smoothstep(0.,.09,min(v.y,1.-v.y));
  vec2 q=p-mouse*.045;
  float fog=noise(5.*q+time*.04)+.5*noise(q*13.-time*.024)+.2*noise(q*29.);
  float beam=abs(q.x*.6-q.y*.86+.035*sin(time*.23+phase));
  float halo=(.66*fog+.38)*exp(-length(q*vec2(.8,1.))*2.9);
  vec3 blue=vec3(.004,.19,.8);
  vec3 ice=vec3(.03,.75,1.);
  if(theme>1.5){blue=vec3(.003,.38,.56);ice=vec3(.12,1.,.9);beam=abs(q.x*.3-q.y+.21*sin(q.x*4.+time*.52));}
  vec3 col=blue*halo*(1.4+energy*.4)+ice*exp(-beam*7.-length(p)*2.7)*fog*.48;
  float floorDist=(v.y-floorY)/size;
  vec2 st=vec2(p.x, floorDist*6.);
  float d=length(st);float angle=atan(st.y,st.x);
  float arcs=.0;
  for(int i=0;i<4;i++){
   float k=float(i);float r=.434+k*.070;
   float a=abs(d-r);
   float arc=.5+.5*cos(angle*(2.+k)+k*1.47+time*.28);
   arcs+= (1.-smoothstep(.001,.002+fwidth(d)*1.2,a))*arc*arc*(1.-.16*k);
  }
  float glow=.55*exp(-abs(d-.435)*46.);
  float light=exp(-abs(floorDist)*23.-abs(p.x)*3.4);
  col+=blue*(glow+2.*light)+ice*(arcs+.65*light);
  col+=vec3(.78,.94,1.)*exp(-abs(floorDist)*170.-abs(p.x)*6.)*.8;
  if(theme>.5&&theme<1.5){col=vec3(.62,.80,1.)-vec3(.33,.26,.09)*arcs;}
  float a=alpha*(theme==1.?.41:.85);
  gl_FragColor=vec4(col*a,a);
 }`})
 const sky=new THREE.Mesh(new THREE.PlaneGeometry(2,2),backdrop)
 sky.renderOrder=-10;sky.frustumCulled=false
 const materials=new Map<string,THREE.ShaderMaterial>()
 const names=['Ice','Palladium','Titanium','Carbon','Sapphire','Plasma','Cobalt','Lens']
 function metal(name:string){
   if(!materials.has(name))materials.set(name,new THREE.ShaderMaterial({
    uniforms:{...u,kind:{value:names.indexOf(name)}},side:THREE.DoubleSide,
    vertexShader:`
     varying vec3 n,wp,local;
     void main(){
      mat4 mw=modelMatrix;
      #ifdef USE_INSTANCING
       mw=mw*instanceMatrix;
      #endif
      n=normalize(mat3(mw)*normal);
      local=position;
      vec4 world=mw*vec4(position,1.);
      wp=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;
     }`,
    fragmentShader:`
     uniform float time,theme,energy,phase;
     uniform int kind;
     uniform vec2 mouse;
     varying vec3 n,wp,local;
     float strip(float v,float center,float width,float feather){
      return 1.-smoothstep(width,width+feather,abs(v-center));
     }
     vec3 studio(vec3 r){
       float ax=r.x+.36*r.y+mouse.x*.12;
       float ay=r.y+.12*r.x+mouse.y*.09;
       float roll=sin(time*.25+phase)*.043;
       float top=smoothstep(-.15,.94,ay);
       vec3 env=mix(vec3(.006,.017,.041),vec3(.27,.52,.87),top);
       env+=vec3(.32,.59,1.)*strip(ay,-.64,.06,.29);
       env+=vec3(.86,.97,1.)*(strip(ax,-.61+roll,.064,.17)+strip(ax,.71,.03,.06)*.87);
       env+=vec3(.12,.44,.98)*strip(ax,-.19,.011,.11);
       env+=vec3(.86,.97,1.)*strip(ay,.52,.035,.024);
       env+=vec3(.13,.64,1.)*strip(ay,-.16,.027,.069);
       env+=vec3(.4,.77,1.)*strip(ay,.06+.15*r.x,.005,.024);
       env+=vec3(.22,.57,.94)*strip(ax,.03,.005,.06);
       if(theme==1.)env=.33+env*.73+vec3(.42)*smoothstep(-.3,.6,r.x);
       if(theme==2.)env=env.bgr*.16+env*vec3(.28,1.14,1.)+.26*vec3(.04,1.,.75)*sin(3.*ax+time*.65);
       return env;
     }
     void main(){
       vec3 N=normalize(n),V=normalize(cameraPosition-wp);
       vec3 R=reflect(-V,N);
       float f=pow(1.-abs(dot(V,N)),3.);
       vec3 env=studio(R);
       vec3 cyan=theme==2.?vec3(.13,1.,.88):vec3(.04,.79,1.);
       vec3 deep=theme==2.?vec3(.012,.45,.64):vec3(.006,.15,.83);
       vec3 col=env;
       if(kind==0){
         float band=.5+.5*sin(local.x*1.5+local.y*.83+1.8);
         vec3 brushed=mix(vec3(.026,.081,.16),vec3(.29,.48,.68),band);
         col=brushed*.63+env*vec3(.62,.78,.92);
         col+=vec3(.013)*fract(sin(dot(floor(local.xy*680.),vec2(42.7,3.77)))*1234.);
         if(theme==1.)col=col*.75+vec3(.18);
         if(theme==2.)col+=.17*(.5+.5*cos(wp.x*3.+time*.9+vec3(1.1,3.,5.)));
       }
       if(kind==1)col=env*1.14+.102+f*.45;
       if(kind==2)col=env*.67+.032+cyan*f*.21;
       if(kind==3)col=env*.17+vec3(.018,.026,.042);
       if(kind==4||kind==7){
         vec3 ray=refract(-V,N,1./1.51);
         vec3 refraction=studio(ray+vec3(.13*sin(wp.y*4.7),0.,0.));
         col=mix(deep*.53+refraction*vec3(.05,.39,.84),env,.12+f*.72)+cyan*(f*.52+.084);
         if(kind==7)col=col*.57+env*.12;
       }
       if(kind==5)col=cyan*(.9+.19*energy)+vec3(.42,.17,.15);
       if(kind==6)col=deep+vec3(.01,.16,.35);
       col+=cyan*f*.24*energy;
       gl_FragColor=vec4(col,1.);
     }`
   }))
   return materials.get(name)!
 }
 return {u,sky,metal,dispose(){materials.forEach(m=>m.dispose())}}
}
