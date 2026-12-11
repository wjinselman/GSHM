const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=path.join(__dirname,'..'),dist=path.join(root,'dist');
cp.execFileSync(process.execPath,['scripts/preserve-documents.cjs'],{cwd:root});
cp.execFileSync(process.execPath,['build.cjs'],{cwd:root});
const previewBefore=fs.readFileSync(path.join(root,'index.html'),'utf8');
// A clean build must never retain obsolete pages from an earlier package.
fs.mkdirSync(dist,{recursive:true});fs.writeFileSync(path.join(dist,'obsolete.html'),'stale');
cp.execFileSync(process.execPath,['build.cjs','--production'],{cwd:root});
assert(!fs.existsSync(path.join(dist,'obsolete.html')));
assert.equal(fs.readFileSync(path.join(root,'index.html'),'utf8'),previewBefore,'production must not overwrite preview');
const sitemap=fs.readFileSync(path.join(dist,'sitemap.xml'),'utf8');
const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]);
assert.equal(urls.length,14);assert.equal(new Set(urls).size,14);
for(const url of urls){
 const u=new URL(url);assert.equal(u.origin,'https://gshm.org');
 const file=u.pathname==='/'?'index.html':u.pathname.slice(1);
 const html=fs.readFileSync(path.join(dist,file),'utf8');
 assert(html.includes('<meta name="robots" content="index,follow">'),file);
 assert(html.includes('<link rel="canonical" href="'+url+'">'),file);
 assert(html.includes('property="og:url" content="'+url+'"'),file);
 assert(!html.includes('wjinselman.github.io'),file);
 assert(!html.includes('noindex'),file);
 const preview=fs.readFileSync(path.join(root,file),'utf8');assert(preview.includes('content="noindex,follow"'));
 for(const m of html.matchAll(/(?:href|src)="([^"]+)"/g)){
  if(/^(https?:|mailto:|tel:|#|data:)/.test(m[1]))continue;
  assert(fs.existsSync(path.join(dist,m[1].split(/[?#]/)[0])),file+' missing '+m[1]);
 }
}
assert(fs.readFileSync(path.join(dist,'robots.txt'),'utf8').includes('Sitemap: https://gshm.org/sitemap.xml'));
assert(!fs.readFileSync(path.join(root,'robots.txt'),'utf8').includes('Sitemap:'));
for(const file of ['event.html','404.html'])assert(fs.readFileSync(path.join(dist,file),'utf8').includes('noindex,follow'));
const errorPage=fs.readFileSync(path.join(dist,'404.html'),'utf8');
assert(!/(?:href|src)="(?!https?:|mailto:|tel:|\/|#)[^"]/.test(errorPage),'error page assets must work at nested missing paths');
const schema=JSON.parse(fs.readFileSync(path.join(dist,'index.html'),'utf8').match(/application\/ld\+json">([^<]+)/)[1]);assert.equal(schema.url,'https://gshm.org/');
const manifest=JSON.parse(fs.readFileSync(path.join(dist,'redirect-manifest.json')));
const audit=JSON.parse(fs.readFileSync(path.join(root,'launch/old-url-audit.json')));
for(const page of audit.pages){const p=new URL(page.url).pathname;if(page.status===200&&page.type==='text/html'&&p!=='/')assert(manifest.some(r=>r.from===p),'unmapped '+p);}
const apache=fs.readFileSync(path.join(dist,'.htaccess'),'utf8');
const rules=[...apache.matchAll(/^RewriteRule (\S+) (\S+) \[([^\]]+)\]$/gm)].filter(x=>x[1]!=='^').map(x=>({pattern:new RegExp(x[1]),to:x[2],flags:x[3]}));
for(const route of manifest){
 const matching=rules.filter(r=>r.pattern.test(route.from.slice(1)));assert.equal(matching.length,1,route.from);
 const match=matching[0];
 if(route.status===301){assert.equal(match.to,'https://gshm.org'+route.to);assert(match.flags.includes('R=301'));assert(!manifest.some(r=>r.from===route.to),'redirect chain');assert(fs.existsSync(path.join(dist,route.to==='/'?'index.html':route.to.slice(1))));}
 else{assert.equal(route.status,410);assert(match.flags.includes('G'));}
}
assert(apache.includes('THE_REQUEST'),'homepage internal rewrite loop guard');
const preserved=JSON.parse(fs.readFileSync(path.join(root,'launch/preserved-documents.json')));
for(const doc of preserved){const bytes=fs.readFileSync(path.join(dist,doc.path));assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),doc.sha256);}
assert(!fs.existsSync(path.join(dist,'.git')));assert(!fs.existsSync(path.join(dist,'content.json')));assert(!fs.existsSync(path.join(dist,'build.cjs')));
console.log(`${urls.length} indexable pages; ${manifest.length} redirect/retirement rules; ${preserved.length} original PDFs; preview isolation, canonical metadata, sitemap, local links and clean package passed. Apache runtime must still be verified on the selected host.`);
