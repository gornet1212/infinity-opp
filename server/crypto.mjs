import {createCipheriv,createDecipheriv,createHmac,hkdfSync,randomBytes} from 'node:crypto';
export class RecordCipher{
 constructor(secret){
  if(typeof secret!=='string'||!(/^[0-9a-f]{64}$/i.test(secret)))throw Error('INTAKE_KEY_REQUIRED');
  const root=Buffer.from(secret,'hex');
  this.encryption=Buffer.from(hkdfSync('sha256',root,Buffer.alloc(0),'infinity-intake-v103/aes',32));
  this.dedup=Buffer.from(hkdfSync('sha256',root,Buffer.alloc(0),'infinity-intake-v103/hmac',32));
 }
 aad(requestId,ref){return Buffer.from(JSON.stringify(['infinity-intake-v103',requestId,ref]));}
 digest(rawDigest){return createHmac('sha256',this.dedup).update(rawDigest).digest('hex')}
 seal(requestId,record){
  const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',this.encryption,iv);
  c.setAAD(this.aad(requestId,record.receiptReference));
  const data=Buffer.concat([c.update(JSON.stringify(record),'utf8'),c.final()]);
  return JSON.stringify({v:1,iv:iv.toString('base64'),tag:c.getAuthTag().toString('base64'),data:data.toString('base64')});
 }
 open(requestId,ref,sealed){
  const p=JSON.parse(sealed);if(p.v!==1)throw Error('ENVELOPE_INVALID');
  const iv=Buffer.from(p.iv,'base64'),tag=Buffer.from(p.tag,'base64');if(iv.length!==12||tag.length!==16)throw Error('ENVELOPE_INVALID');
  const c=createDecipheriv('aes-256-gcm',this.encryption,iv);c.setAAD(this.aad(requestId,ref));c.setAuthTag(tag);
  const r=JSON.parse(Buffer.concat([c.update(Buffer.from(p.data,'base64')),c.final()]).toString('utf8'));
  if(r.receiptReference!==ref||r.state!=='PENDING_OWNER_REVIEW')throw Error('RECORD_INVALID');return r;
 }
}
