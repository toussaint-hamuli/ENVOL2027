require('dotenv').config();
const {Pool}=require('pg');
const p=new Pool({connectionString:process.env.DATABASE_URL, ssl:{rejectUnauthorized:false}});
(async()=>{
 await p.query('ALTER TABLE registrations ALTER COLUMN activity_id DROP NOT NULL');
 await p.query("delete from registrations where ticket_code = 'ENV-DIAG001'");
 console.log('COLONNE activity_id : NOT NULL RETIRE');
 process.exit(0);
})().catch(e=>{console.error('ERREUR:',e.message);process.exit(1)});
