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
 const render=()=>{
 const rect=el.getBoundingClientRect()
 if(rect.bottom<0||rect.top>innerHeight+310)return
 const progress=(innerHeight-rect.top)/(innerHeight+rect.height)
 group.rotation.set(.42+progress,.45+progress*3,.14)
 const spread=.84+.27*Math.sin(progress*Math.PI)
 group.children.forEach((c,i)=>c.position.set(i%3-1,Math.floor(i/3)%3-1,Math.floor(i/9)-1).multiplyScalar(spread))
 renderer.render(scene,camera)
 }
 new ResizeObserver(()=>{camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight,false);render()}).observe(el)
 addEventListener('scroll',render,{passive:true})
 el.append(renderer.domElement);el.querySelector('img').hidden=true
 renderer.domElement.addEventListener('webglcontextlost',()=>{el.querySelector('img').hidden=false})
}
