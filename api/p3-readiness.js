// Public, constant-only preview readiness response. It never reads environment secrets,
// database identifiers, customer data, order data, or performs a write.
export default function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='GET'){
    res.setHeader('Allow','GET');
    return res.status(405).json({status:'METHOD_NOT_ALLOWED'});
  }
  return res.status(200).json({
    component:'infinity-p3-web-preview',
    version:'p3-locked-v81',
    state:'LOCKED_PREVIEW',
    intakeEnabled:false,
    formalWriteEnabled:false,
    formalSerialEnabled:false,
    cloudHandoffVerified:false
  });
}
