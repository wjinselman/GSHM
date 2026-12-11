// Cache the museum's existing public PDFs before building a deployment package.
// Verify exact audited bytes; never silently replace an approved public document.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(__dirname,'..');
const docs=JSON.parse(fs.readFileSync(path.join(root,'launch/preserved-documents.json')));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 for(const doc of docs){
  if(!/^pdf\/[A-Za-z0-9_-]+\.pdf$/.test(doc.path)||doc.url!=='https://gshm.org/'+doc.path)throw Error('Invalid legacy document path');
  const target=path.join(root,doc.path);
  if(fs.existsSync(target)&&hash(fs.readFileSync(target))===doc.sha256)continue;
  const response=await fetch(doc.url,{signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error(doc.url+' returned '+response.status);
  const bytes=Buffer.from(await response.arrayBuffer());
  if(hash(bytes)!==doc.sha256)throw Error(doc.path+' has changed. Restore the audited copy from the launch backup or review the changed document before updating its manifest.');
  fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);
 }
 console.log(`All ${docs.length} original museum PDFs cached and checksum-verified.`);
})().catch(e=>{console.error(e.message);process.exitCode=1;});
