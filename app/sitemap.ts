import {getPublicData} from '@/lib/server/data'
import {origin} from '@/lib/site'
export const dynamic='force-dynamic'
export default async function sitemap(){
 const {projects}=await getPublicData()
 return [{url:origin()+'/'},...projects.map(p=>({url:origin()+'/work/'+encodeURIComponent(p.slug)}))]
}
