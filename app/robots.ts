import {origin} from '@/lib/site'
export default function robots(){
 return {rules:[{userAgent:'*',allow:['/','/api/media/'],disallow:['/admin','/api/']}],sitemap:origin()+'/sitemap.xml'}
}
