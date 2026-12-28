import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'

export function astronaut(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,1,.1,60)
 camera.position.z=10
 const env=new RoomEnvironment(),gen=new T.PMREMGenerator(renderer)
 scene.environment=gen.fromScene(env,.03).texture
 env.dispose();gen.dispose()
 scene.environmentIntensity=.7
 function joint(parent,x=0,y=0,z=0){
 const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o
 }
 function finish(color,metalness,roughness){return new T.MeshStandardMaterial({color,metalness,roughness})}
 const armor=finish(0x263952,.79,.23),titanium=finish(0x829ab7,.92,.23),cloth=finish(0x0c1725,.1,.86),rubber=finish(0x020819,.32,.45)
 const led=new T.MeshBasicMaterial({color:0x5adfff})
 const sphere=new T.SphereGeometry(1,32,24)
 function part(parent,geometry,m,x,y,z){const o=new T.Mesh(geometry,m);o.position.set(x,y,z);parent.add(o);return o}
 function egg(p,m,x,y,z,a,b,c){const o=part(p,sphere,m,x,y,z);o.scale.set(a,b,c);return o}
 function shell(p,m,x,y,z,w,h,d,r=.06){return part(p,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)}
 function band(p,m,y,r,h,x=0,z=0){return part(p,new T.CylinderGeometry(r,r,h,32),m,x,y,z)}
 function line(p,m,coords,r){
 const curve=new T.CatmullRomCurve3(coords.map(v=>new T.Vector3(...v)))
 return part(p,new T.TubeGeometry(curve,30,r,8,false),m,0,0,0)
 }
 const body=joint(scene),head=joint(body,0,1.61,0)
 // Visor reflection follows the view direction as the helmet turns.
 const visor=new T.ShaderMaterial({
 vertexShader:`varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 n,v;void main(){
 vec3 N=normalize(n);vec3 R=reflect(-normalize(v),N);
 float f=pow(1.-max(0.,dot(N,normalize(v))),2.);
 float h=R.y+.23*R.x+.13*R.x*R.x+.04;
 vec3 col=vec3(.005,.017,.046)+vec3(.11,.5,.95)*f;
 col+=vec3(.025,.17,.36)*exp(-abs(h)*8.)+vec3(.35,.9,1.)*exp(-abs(h)*92.);
 col+=vec3(.06,.28,.51)*pow(max(0.,R.y),6.);
 gl_FragColor=vec4(col,1.);}`})
 function helmet(m,y,z,w,h,d){
 const surface=part(head,new T.SphereGeometry(1,80,56),m,0,y,z)
 surface.scale.set(w,h,d)
 }
 helmet(armor,.04,0,.82,.84,.79)
 helmet(titanium,.035,.165,.795,.758,.752)
 helmet(rubber,.04,.22,.79,.736,.75)
 helmet(visor,.065,.31,.778,.687,.733)
 for(const [y,r,h,m] of [[.97,.685,.18,rubber],[.91,.72,.085,titanium],[.845,.7,.03,led],[.77,.71,.11,armor]])band(body,m,y,r,h)
 shell(body,cloth,0,.02,0,1.47,1.79,1.03,.33)
 shell(body,armor,0,.37,.02,1.72,.92,1.12,.23)
 shell(body,titanium,0,.29,.56,1.11,.68,.21,.11)
 shell(body,armor,0,.29,.63,1.04,.59,.17)
 shell(body,rubber,0,.34,.72,.78,.27,.03)
 for(let i=0;i<7;i++)shell(body,i<5?led:armor,-.29+i*.095,.34,.74,.054,.115,.02)
 shell(body,cloth,0,.03,-.67,1.59,2.13,.71,.15)
 shell(body,armor,0,.03,-.93,1.65,2.04,.36,.14)
 for(let i=0;i<5;i++)shell(body,rubber,0,.58-i*.14,-1.12,1.24,.066,.05)
 for(let i=0;i<4;i++)shell(body,i===3?titanium:armor,0,-.21-i*.143,0,1.52,.12,1.04,.05)
 shell(body,rubber,0,-.84,0,1.38,.6,.94,.23)
 const limbs=[]
 for(const s of [-1,1]){
 const ear=joint(head,s*.77,.03,0);ear.rotation.z=1.57
 for(const [m,r,h,y] of [[rubber,.35,.17,0],[titanium,.31,.15,-s*.05],[led,.253,.04,-s*.14],[armor,.21,.06,-s*.16]])band(ear,m,y,r,h)
 shell(body,armor,s*.69,-.59,.37,.36,.4,.43)
 shell(body,led,s*.73,.46,.52,.11,.3,.062)
 line(body,titanium,[[s*.48,-.18,.52],[s*.83,-.38,.64],[s*.99,-.51,.02],[s*.78,-.12,-.74]],.053)
 const arm=joint(body,s*.89,.54,0)
 egg(arm,cloth,0,-.39,0,.315,.7,.33)
 egg(arm,armor,0,-.08,0,.386,.412,.408)
 band(arm,titanium,-.32,.343,.115);band(arm,led,-.405,.328,.034)
 for(let i=0;i<4;i++)band(arm,cloth,-.57-i*.089,.29,.065)
 const elbow=joint(arm,0,-.9,0)
 egg(elbow,cloth,0,-.3,0,.29,.59,.29)
 band(elbow,armor,-.42,.302,.48)
 band(elbow,titanium,-.69,.28,.1);band(elbow,led,-.76,.254,.04)
 shell(elbow,rubber,0,-.98,0,.42,.4,.34,.13)
 for(let i=0;i<4;i++)egg(elbow,armor,(i-1.5)*.096,-1.18,.04,.055,.16-.02*Math.abs(i-1),.096)
 egg(elbow,cloth,-s*.195,-.99,.14,.088,.184,.095).rotation.z=-s*.35
 const hip=joint(body,s*.41,-.92,0)
 egg(hip,cloth,0,-.47,0,.399,.768,.43)
 shell(hip,armor,0,-.5,.21,.71,.75,.46,.16)
 for(let i=0;i<3;i++)band(hip,rubber,-.9-i*.09,.34,.066)
 const knee=joint(hip,0,-1.17,0)
 egg(knee,cloth,0,-.4,0,.35,.68,.36)
 shell(knee,titanium,0,0,.25,.64,.5,.36,.16)
 shell(knee,armor,0,-.44,.1,.64,.75,.59,.15)
 band(knee,rubber,-.8,.33,.14)
 shell(knee,rubber,0,-1,.14,.72,.49,1.04,.16)
 shell(knee,armor,0,-1.06,.38,.72,.31,.64,.12)
 shell(knee,titanium,0,-1.21,.15,.73,.12,1.04)
 limbs.push({s,arm,elbow,hip,knee})
 }
 for(const [color,power,x,y,z] of [[0x00aaff,16,-3,1,-2],[0x469fff,9,3,-1,-2],[0xddeeff,3,2,4,4]]){
 const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light)
 }
 const size=()=>renderer.setSize(Math.min(850,Math.floor(innerWidth*.85)),Math.min(850,Math.floor(innerWidth*.85)),false)
 size()
 return function render(t){
 const {yaw,roll,pitch,phase}=t
 body.rotation.set(pitch,yaw,roll,'ZXY')
 body.position.y=.27
 head.rotation.set(-.12+.14*Math.cos(phase),.32*Math.sin(phase*.72),.07)
 for(const {s,arm,elbow,hip,knee} of limbs){
 const wave=Math.sin(phase+s*1.43)
 arm.rotation.set(-.28+.24*wave,0,s*(.71+.38*wave))
 elbow.rotation.set(-.84-.43*wave,s*.15,s*.14)
 hip.rotation.set(-.59+.49*wave,0,s*(.23+.1*wave))
 knee.rotation.x=.76-.45*wave
 }
 renderer.render(scene,camera)
 }
}
