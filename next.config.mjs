const config = {
  ...(process.env.NEXT_DIST_DIR ? {distDir:process.env.NEXT_DIST_DIR}:{}),
  // Compile the CJS/ESM boundary in the Admin SDK for serverless runtimes.
  transpilePackages:['firebase-admin','jwks-rsa','jose'],
  serverExternalPackages:['@google-cloud/firestore','@google-cloud/storage','sharp','nodemailer'],
  poweredByHeader:false,
  images:{unoptimized:true,localPatterns:[{pathname:'/assets/**'}]},
  htmlLimitedBots:/.*/,
  experimental:{cpus:2},
  devIndicators:false,
  async headers(){
    return [{source:'/:path*',headers:[
      {key:'X-Content-Type-Options',value:'nosniff'},
      {key:'Referrer-Policy',value:'no-referrer'},
      {key:'X-Frame-Options',value:'DENY'},
      {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=(), payment=()'},
      {key:'Strict-Transport-Security',value:'max-age=31536000'},
    ]},{source:'/assets/:path*',headers:[{key:'Cache-Control',value:'public,max-age=86400,stale-while-revalidate=604800'}]}]
  }
}
export default config
