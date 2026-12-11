const fs=require('node:fs'),path=require('node:path');
module.exports=function({root,output,pages}){
 const origin='https://gshm.org';
 for(const dir of ['assets','documents','pdf'])fs.cpSync(path.join(root,dir),path.join(output,dir),{recursive:true});
 for(const file of fs.readdirSync(root).filter(f=>/\.(css|js|svg)$/.test(f)&&f!=='appearance.css'))fs.copyFileSync(path.join(root,file),path.join(output,file));
 fs.writeFileSync(path.join(output,'robots.txt'),'User-agent: *\nDisallow:\n\nSitemap: '+origin+'/sitemap.xml\n');
 fs.writeFileSync(path.join(output,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.map(p=>'  <url><loc>'+origin+(p==='index.html'?'/':'/'+p)+'</loc></url>').join('\n')+'\n</urlset>\n');
 const routes=JSON.parse(fs.readFileSync(path.join(root,'launch/routes.json')));
 const entries=[{from:'/index.html',to:'/',status:301},{from:'/index.php',to:'/',status:301}];
 for(const route of routes){
  const base=route.from.replace(/\/$/,'');
  for(const from of [base,base+'/',base+'/index.html',base+'/index.php'])entries.push({...route,from});
 }
 // Absolute legacy redirects go directly to the canonical host, avoiding chains.
 const apache=['# Apache 2.4, document root. Requires mod_rewrite and AllowOverride.','Options -MultiViews','DirectoryIndex index.html','ErrorDocument 404 /404.html','ErrorDocument 410 /404.html','RewriteEngine On'];
 for(const r of entries){
  const source=r.from.slice(1).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  // THE_REQUEST prevents DirectoryIndex internal resolution from redirecting / forever.
  if(r.from==='/index.html')apache.push('RewriteCond %{THE_REQUEST} "\\s/+index\\.html(?:[?\\s])" [NC]');
  apache.push('RewriteRule ^'+source+'$ '+(r.status===410?'- [G,L]':origin+r.to+' [R=301,L,NE]'));
 }
 apache.push('# Behind a TLS proxy, replace the HTTPS condition with the host-specific trusted proxy rule.','RewriteCond %{HTTPS} !=on [OR]','RewriteCond %{HTTP_HOST} !^gshm\\.org$ [NC]','RewriteRule ^ '+origin+'%{REQUEST_URI} [R=301,L,NE]');
 fs.writeFileSync(path.join(output,'.htaccess'),apache.join('\n')+'\n');
 fs.writeFileSync(path.join(output,'redirect-manifest.json'),JSON.stringify(entries,null,2)+'\n');
};
