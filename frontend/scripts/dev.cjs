// Back up only the dedicated local development instance, never a remote database.
const {spawn,execFile}=require('node:child_process');
const {existsSync}=require('node:fs');
let running=false;
function daily(){
  if(running || !existsSync('.local-mysql/admin.cnf')) return;
  running=true;
  execFile('python3',['scripts/local-backup.py','daily'],(err,out)=>{
    running=false;
    if(err) console.error('Local backup failed. Check MySQL and run npm run db:backup.');
    else console.log(out.trim());
  });
}
const server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'dev','--webpack',...process.argv.slice(2)],{stdio:'inherit'});
daily();
const timer=setInterval(daily,60*60*1000);
for(const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>server.kill(signal));
server.on('exit',code=>{clearInterval(timer);process.exitCode=code??0;});
