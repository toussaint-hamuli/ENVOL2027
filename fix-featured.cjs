require('dotenv').config();
const {Pool}=require('pg');
const p=new Pool({connectionString:process.env.DATABASE_URL, ssl:{rejectUnauthorized:false}});
(async()=>{
 const cols=await p.query("select column_name from information_schema.columns where table_name='announcements'");
 console.log('COLONNES:', cols.rows.map(r=>r.column_name).join(', '));
 const has=cols.rows.some(r=>r.column_name==='featured');
 if(!has){
   await p.query('ALTER TABLE announcements ADD COLUMN featured boolean NOT NULL DEFAULT false');
   console.log('COLONNE FEATURED AJOUTEE');
 } else {
   console.log('FEATURED DEJA PRESENTE');
 }
 process.exit(0);
})().catch(e=>{console.error('ERREUR:',e.message);process.exit(1)});
