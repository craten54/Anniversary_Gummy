const { requireDashboardAuth } = require("../lib/dashboard-auth");
const { getContentStore } = require("../lib/content-store");
const { validateContent } = require("../dist/content-model");

const payloadLimit = 192 * 1024;

function sameOrigin(req) {
 const { origin, host } = req.headers;
 if (typeof origin !== "string" || typeof host !== "string") return false;
 return origin === "https://" + host ||
  (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) && origin === "http://" + host);
}

function canReadBody(req) {
 const declared = Number(req.headers["content-length"] || 0);
 return Number.isFinite(declared) && declared >= 0 && declared <= payloadLimit;
}

module.exports = async function siteContent(req, res) {
 res.setHeader("Cache-Control", "no-store");
 res.setHeader("Vercel-CDN-Cache-Control", "no-store");
 res.setHeader("X-Content-Type-Options", "nosniff");

 if (req.method !== "GET" && req.method !== "POST") {
  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({error:"Metode tidak diizinkan."});
 }
 if (req.method === "POST") {
  res.setHeader("Vary", "Authorization");
  if (!requireDashboardAuth(req,res)) return;
  if (!sameOrigin(req)) return res.status(403).json({error:"Publikasi hanya dari dashboard situs ini."});
  if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] || "")) {
   return res.status(415).json({error:"Konten harus berformat JSON."});
  }
  if (!canReadBody(req)) return res.status(413).json({error:"Konten terlalu besar."});
 }

 try {
  const store=getContentStore();
  if(req.method==="GET"){
   const record=store?await store.read():null;
   return res.status(200).json({configured:!!store,revision:record?.revision??0,content:record?.content??null});
  }
  if(!store)return res.status(503).json({error:"Penyimpanan online belum dikonfigurasi."});

  let body;
  try{
   body=typeof req.body==="string"?JSON.parse(req.body):req.body;
   if(!body||!Number.isSafeInteger(body.revision)||body.revision<0||body.revision>=Number.MAX_SAFE_INTEGER){
    return res.status(400).json({error:"Revisi konten tidak valid."});
   }
   if(Buffer.byteLength(JSON.stringify(body))>payloadLimit)return res.status(413).json({error:"Konten terlalu besar."});
   body={revision:body.revision,content:validateContent(body.content)};
  }catch(error){
   return res.status(400).json({error:error instanceof SyntaxError?"JSON tidak valid.":error.message});
  }
  const published=await store.publish(body.revision,body.content);
  if(!published)return res.status(409).json({error:"Versi situs sudah berubah. Cadangkan draf sebelum memuat versi terbit terbaru."});
  return res.status(200).json({revision:published.revision,publishedAt:published.publishedAt});
 }catch{
  return res.status(503).json({error:"Penyimpanan online sedang tidak tersedia."});
 }
};
