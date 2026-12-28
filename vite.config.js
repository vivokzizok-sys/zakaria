import {defineConfig,loadEnv} from 'vite'
const site=loadEnv('production',process.cwd(),'SITE_').SITE_URL || 'https://'+(process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || 'localhost:5173')
export default defineConfig({plugins:[{name:'sharing',transformIndexHtml:html=>html.replaceAll('__SITE__',new URL(site).origin)}]})

