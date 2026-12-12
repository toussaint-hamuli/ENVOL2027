require('dotenv').config();
const {Pool}=require('pg');
const p=new Pool({connectionString:process.env.DATABASE_URL, ssl:{rejectUnauthorized:false}});
(async()=>{
 await p.query('ALTER TABLE registrations ADD COLUMN IF NOT EXISTS announcement_id integer');
 const cols=await p.query("select column_name from information_schema.columns where table_name='registrations'");
 console.log('REGISTRATIONS:', cols.rows.map(r=>r.column_name).join(', '));
 process.exit(0);
})().catch(e=>{console.error('ERREUR:',e.message);process.exit(1)});
