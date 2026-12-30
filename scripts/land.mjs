// Run with the Natural Earth 1:110m ne_110m_land.geojson file as argument.
// Pack one byte per angle. Sample longitude more sparsely near the poles.
import fs from 'node:fs'
const polygons = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).features.map(f=>f.geometry.coordinates)
const dots = []
for(let y = 1; y < 120; y++) {
  const lat = y * 1.5 - 90
  const edges = []
  for(const polygon of polygons) for(const ring of polygon) {
    for(let i=1; i<ring.length; i++){
      const [a,b] = ring[i-1], [c,d] = ring[i]
      if ((b>lat)!==(d>lat)) edges.push(a+(lat-b)*(c-a)/(d-b))
    }
  }
  edges.sort((a,b)=>a-b)
  const stride = Math.max(1,Math.round(1/Math.cos(lat*Math.PI/180)))
  for(let x=0; x<240; x+=stride) {
    const lng = x*1.5-180
    if(edges.filter(e=>e<lng).length%2) dots.push(x,y)
  }
}
fs.writeFileSync('public/assets/land.bin',Buffer.from(dots))
