import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export function models(slots){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setSize(640,350,false)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,640/350,.1,30)
 camera.position.z=6.7
 const env=new RoomEnvironment(),gen=new T.PMREMGenerator(renderer)
 scene.environment=gen.fromScene(env,.03).texture
 env.dispose();gen.dispose()
 const material=(color,metalness=.6,roughness=.16)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const edge=material(0xb9d7ff,.94),blue=material(0x087cff),dark=material(0x071932,.48),glow=material(0x59e5ff,.15)
 glow.emissive.setHex(0x1684ff)
 const rim=new T.DirectionalLight(0x70ceff,3)
 rim.position.set(-4,4,3);scene.add(rim)
 const groups=slots.map(()=>new T.Group())
 let g
 function mesh(geom,m,x,y,z,r=0){
 const obj=new T.Mesh(geom,m)
 obj.position.set(x,y,z);obj.rotation.z=r;g.add(obj);return obj
 }
 const box=(w,h,d,m,x=0,y=0,z=0,r=0)=>mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(w,h,d,.32)*.42),m,x,y,z,r)
 const ball=(r,m,x,y,z)=>mesh(new T.SphereGeometry(r,28,20),m,x,y,z)
 const ring=(r,m,x,y,z)=>mesh(new T.TorusGeometry(r,.06,12,64),m,x,y,z)
 g=groups[0]
 box(3.86,2.56,.31,edge);box(3.73,2.44,.22,dark,0,0,.11)
 box(3.55,.37,.13,blue,0,.97,.21)
 for(let i=0;i<3;i++)ball(.068,i===0?glow:edge,-1.52+i*.24,.98,.29)
 for(let j of [-1,1])for(let k of [-1,1])box(.75,.145,.16,glow,j*.85,k*.06-.19,.31,j*k*.65).position.y=-.2-k*.2
 box(.16,1.47,.15,edge,0,-.2,.32,-.32)
 g=groups[1]
 ring(.73,edge,0,.82,0)
 box(2.7,2.3,.89,blue,0,-.38)
 box(2.54,2.17,.16,dark,0,-.38,.42)
 for(let i of [-1,1])ball(.095,edge,i*.73,.52,.53)
 ring(.52,glow,0,-.48,.56)
 box(.38,.1,.12,edge,-.16,-.53,.65,-.73);box(.7,.1,.12,edge,.17,-.42,.65,.83)
 g=groups[2]
 box(3.36,1.98,.42,dark,0,-.42)
 for(let j of [0,1]){
 const angle=j*.29
 box(3.42,.43,.45,edge,-.06*j,.77+.51*j,0,angle)
 for(let k=-2;k<3;k++)box(.35,.44,.06,blue,k*.65*Math.cos(angle)-.06*j,.77+.51*j+k*.65*Math.sin(angle),.239,angle+(j?-.42:.42))
 }
 mesh(new T.CylinderGeometry(.67,.67,.19,3),glow,0,-.44,.32).rotation.set(Math.PI/2,Math.PI/2,0)
 g=groups[3]
 box(2.35,2.35,.42,edge);box(2.1,2.1,.26,dark,0,0,.22)
 box(1.57,1.57,.24,blue,0,0,.4)
 for(let j of [-1,1])for(let k=-3;k<=3;k++){
 box(.13,.49,.17,edge,k*.29,j*1.34,0)
 box(.49,.13,.17,edge,j*1.34,k*.29,0)
 }
 for(let j of [-1,1])box(.13,.9,.1,glow,-.2+j*.16,0,.57,j*.33)
 box(.48,.11,.11,glow,-.2,-.12,.57);box(.14,.9,.12,glow,.41,0,.57)
 g=groups[4]
 for(let i=0;i<6;i++){
 const a=i*Math.PI/3,x=Math.cos(a),y=Math.sin(a)
 box(1.76,.1,.14,glow,x*.79,y*.79,0,a)
 box(.69,.69,.69,i%2?edge:blue,x*1.62,y*1.62,0,a)
 }
 ball(.63,blue,0,0,0);ring(.81,edge,0,0,0)
 const ctx=slots.map(el=>{const canvas=document.createElement('canvas');canvas.width=640;canvas.height=350;el.append(canvas);return canvas.getContext('2d')})
 function draw(i,turn=0,tilt=0){
 const group=groups[i]
 group.rotation.set(.14+tilt,-.31+turn,.09)
 scene.add(group);renderer.render(scene,camera);scene.remove(group)
 ctx[i].clearRect(0,0,640,350);ctx[i].drawImage(renderer.domElement,0,0)
 }
 groups.forEach((_,i)=>draw(i))
 return draw
}
