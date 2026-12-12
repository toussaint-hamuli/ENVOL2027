require('dotenv').config();
const {Pool}=require('pg');
const p=new Pool({connectionString:process.env.DATABASE_URL, ssl:{rejectUnauthorized:false}});
(async()=>{
 try{
  const r=await p.query(
    'insert into registrations (participant_id, activity_id, announcement_id, ticket_code, qr_token, status, created_at) values ($1,$2,$3,$4,$5,$6,$7) returning id',
    [8, null, 39, 'ENV-DIAG001', 'diagtoken000000000000000000000000', 'valid', Date.now()]
  );
  console.log('INSERT OK, id =', r.rows[0].id);
 }catch(e){
  console.log('CODE       :', e.code);
  console.log('MESSAGE    :', e.message);
  console.log('DETAIL     :', e.detail);
  console.log('CONSTRAINT :', e.constraint);
 }
 process.exit(0);
})();
