import {initial,policy} from '../src/policy.mjs'
const key='{infinity-v109-prod}:privileges'
export async function current(db){
 const raw=await db.command(['GET',key])
 return raw===null?initial:policy(JSON.parse(raw))
}
export async function publish(db,p){
 const value=JSON.stringify(policy(p))
 return db.command(['EVAL',`
 local old=redis.call("GET",KEYS[1])
 if old==ARGV[1] then return 1 end
 local rev=old and cjson.decode(old).rev or 0
 if rev+1~=tonumber(ARGV[2]) then return 0 end
 redis.call("SET",KEYS[1],ARGV[1])
 return 1`,1,key,value,p.rev])
}
