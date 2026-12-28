import * as T from 'three'

// Craggy, low-light silhouettes in the foreground. Render on demand.
export function debris(host){
 const scene=new T.Scene()
 const camera=new T.PerspectiveCamera(53,1,.1,42)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
 const canvas=renderer.domElement
 canvas.className='rocks';host.append(canvas)
 const rim=new T.DirectionalLight(0x77cfff,3.9)
 rim.position.set(.4,-1,-1.1)
 const fill=new T.DirectionalLight(0xa5b3d1,.8);fill.position.set(-2,3,1)
 scene.add(rim,fill,new T.AmbientLight(0x2b3454,.5))
 const noise=(x,y,z)=>Math.sin(x*6+y*4)*Math.cos(y*4+z*5)+Math.sin(x*19+z*11)*.47+Math.cos(y*42+x*13)*.24
 const material=new T.MeshStandardMaterial({color:0x535e75,roughness:.87,flatShading:true})
 const rocks=[[-.98,.39,.10,2],[1.01,-.09,.143,3],[-.73,-.07,.026,7],[.7,.53,.028,9],[.96,.38,.041,11],[-.49,.56,.014,14],[-.77,.42,.018,6],[.81,-.03,.014,8],[-.95,-.38,.05,5],[.45,.66,.014,18]]
 .map(([x,y,r,d],i)=>{
 const geo=new T.IcosahedronGeometry(1,r>.08?15:5),pos=geo.attributes.position
 for(let j=0;j<pos.count;j++){
 const u=pos.getX(j),v=pos.getY(j),w=pos.getZ(j)
 const s=1+noise(u+i,v,w)*.14
 pos.setXYZ(j,u*s*1.1,v*s*.76,w*s)
 }
 geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,material)
 scene.add(mesh)
 return {x,y,r,d,mesh,i}
 })
 function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setSize(Math.min(innerWidth,1550),Math.min(innerHeight,1000),false)
 }
 resize();addEventListener('resize',resize)
 return (progress,px,py)=>{
 for(const {x,y,r,d,mesh,i} of rocks){
 const depth=d-progress*19
 mesh.visible=depth>.28
 if(!mesh.visible)continue
 const half=d*Math.tan(53*Math.PI/360)
 mesh.position.set(x*half*camera.aspect+px*.14,y*half-py*.1,-depth)
 mesh.scale.setScalar(r*half*Math.min(1,camera.aspect))
 mesh.rotation.set(i*7.1+progress*1.2,i*.64+progress*2.7,i*1.4-3*progress)
 }
 renderer.render(scene,camera)
 }
}
