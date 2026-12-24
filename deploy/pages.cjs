// Read-only checks against a local production build. Never follow external links.
const base = 'http://127.0.0.1:3000';
async function main(){
  const sitemap=await (await fetch(base+'/sitemap.xml')).text();
  const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]));
  if(!urls.length) throw Error('Empty sitemap');
  const titles=new Set();
  const assets=new Set();
  for(const url of urls){
    const res=await fetch(base+url.pathname,{redirect:'manual'});
    const html=await res.text();
    const title=html.match(/<title>(.*?)<\/title>/)?.[1];
    const canonical=html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    if(res.status!==200 || !title || titles.has(title) || !canonical || new URL(canonical).href!==url.href ||
      !html.includes('name="description"') || res.headers.get('x-content-type-options')!=='nosniff'){
      console.error('Review',url.pathname,res.status,title,canonical);process.exitCode=1;
    }
    titles.add(title);
    for(const [,path] of html.matchAll(/(?:src|poster)="(\/[^"]+)"/g)){
      const asset=new URL(path.replaceAll('&amp;','&'),base);
      if(asset.origin!==base)continue;
      const local=asset.pathname==='/_next/image'?asset.searchParams.get('url'):asset.pathname;
      if(local?.startsWith('/') && !local.startsWith('//'))assets.add(local);
    }
  }
  for(const path of assets){
    const res=await fetch(base+path,{method:'HEAD',redirect:'manual'});
    if(!res.ok){console.error('Missing asset',path,res.status);process.exitCode=1;}
  }
  console.log('Checked',urls.length,'pages and',assets.size,'local assets');
}
main().catch(error=>{console.error(error.message);process.exitCode=1});
