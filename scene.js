import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export function start(el){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.1,40)
 camera.position.z=8
 const env=new RoomEnvironment()
 const generator=new T.PMREMGenerator(renderer)
 scene.environment=generator.fromScene(env,.02).texture
 env.dispose();generator.dispose()
 const group=new T.Group()
 scene.add(group)
 const glass=new T.MeshStandardMaterial({color:0x009aff,metalness:.65,roughness:.13})
 const silver=new T.MeshStandardMaterial({color:0xe8f8ff,metalness:1,roughness:.12})
 const geometry=new RoundedBoxGeometry(.77,.77,.77,4,.13)
 for(let i=0;i<27;i++){
 const cube=new T.Mesh(geometry,i%3===1? silver:glass)
 cube.position.set(i%3-1,Math.floor(i/3)%3-1,Math.floor(i/9)-1)
 group.add(cube)
 }
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 const sections=[...document.querySelectorAll('#list details')]
 let mode=0,changed=-1000,animation=0
 const origins=group.children.map(c=>c.position.clone())
 const target=new T.Vector3()
 const render=()=>{
 const rect=el.getBoundingClientRect()
 if(rect.bottom<0||rect.top>innerHeight+310)return
 const progress=(innerHeight-rect.top)/(innerHeight+rect.height)
 group.rotation.set(.42+progress,.45+progress*3,.14)
 const phase=Math.min(1,(performance.now()-changed)/850)
 const blend=phase*phase*(3-2*phase)
 const spread=.84+.32*Math.sin(progress*Math.PI)+.33*Math.sin(phase*Math.PI)
 group.children.forEach((c,i)=>{
 const a=i*2.4,b=1-2*i/26,r=Math.sqrt(1-b*b)
 const angle=i*Math.PI*2/9
 target.set(i%3-1,Math.floor(i/3)%3-1,Math.floor(i/9)-1)
 if(mode===1)target.set(Math.cos(angle)*1.26,Math.floor(i/9)-1,Math.sin(angle)*1.26)
 if(mode===2)target.set((i%9-4)*.44,Math.floor(i/9)-1,.6*Math.sin(i*1.4))
 if(mode===3)target.set(r*Math.sin(a),b,r*Math.cos(a)).multiplyScalar(1.5)
 if(mode===4)target.set(Math.sin(i*.64),i*.14-1.82,Math.cos(i*.64))
 c.position.lerpVectors(origins[i],target.multiplyScalar(spread),blend)
 c.scale.setScalar(1-(mode ? .31 : 0)*blend-.28*Math.sin(phase*Math.PI))
 })
 renderer.render(scene,camera)
 cancelAnimationFrame(animation)
 if(phase<1)animation=requestAnimationFrame(render)
 }
 sections.forEach((item,i)=>item.addEventListener('toggle',()=>{
 if(!item.open)return
 mode=i;changed=performance.now()
 group.children.forEach((c,j)=>origins[j].copy(c.position))
 render()
 }))
 new ResizeObserver(()=>{camera.aspect=el.clientWidth/el.clientHeight;camera.position.z=8/Math.min(camera.aspect,1);camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight,false);render()}).observe(el)
 addEventListener('scroll',render,{passive:true})
 el.append(renderer.domElement);el.querySelector('img').hidden=true
 renderer.domElement.addEventListener('webglcontextlost',()=>{el.querySelector('img').hidden=false})
}

