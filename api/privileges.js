import {productionStore} from '../server/production-inbox.mjs'
import {checkGoogleIdentity} from '../server/google-identity.mjs'
import {current,publish} from '../server/offers.mjs'
import {policy} from '../src/policy.mjs'
export default async function privileges(req,res){
 res.setHeader('Cache-Control','no-store')
 const fail=n=>res.status(n).json({error:'UNAVAILABLE'})
 try{
 const db=productionStore()
 if(req.method==='GET'){
 const p=await current(db)
 res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=15')
 return res.status(200).json(p)
 }
 if(req.method!=='POST')return fail(405)
 const env=process.env
 const h=req.headers.authorization
 if(!h?.startsWith('Bearer '))return fail(401)
 try{await checkGoogleIdentity(h.slice(7),{aud:env.INFINITY_PRIVATE_PILOT_READ_AUDIENCE||env.INFINITY_PROD_GOOGLE_AUDIENCE,sub:env.INFINITY_PROD_GOOGLE_SUBJECT})}catch{return fail(401)}
 if(req.body?.read===true)return res.status(200).json(await current(db))
 let p
 try{p=policy(req.body)}catch{return fail(400)}
 if(!await publish(db,p))return fail(409)
 return res.status(200).json(p)
 }catch{return fail(503)}
}
