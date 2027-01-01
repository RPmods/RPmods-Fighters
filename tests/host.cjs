// Route the same 60 Hz fight tests through the native kernel on Linux.
const fs=require('node:fs');
const child=require('node:child_process').spawn('./build/sim',[],{stdio:['pipe','pipe','inherit']});
for(const sock of [child.stdin,child.stdout]){
 sock._handle.setBlocking(true);sock.unref()
}
child.unref();
const buf=Buffer.alloc(8192);
let calls=0;
global.RPCombat={tick(payload){
 const data=payload+'\n';
 if(fs.writeSync(child.stdin._handle.fd,data)!==data.length)throw Error('short write');
 let used=0;
 while(!used||buf[used-1]!==10){
  const n=fs.readSync(child.stdout._handle.fd,buf,used,buf.length-used,null);
  if(!n)throw Error('native kernel stopped');
  used+=n
 }
 calls++;
 return buf.toString('ascii',0,used-1)
}};
global.connectSimulation=require('../game/native.js').connectSimulation;
process.on('exit',()=>{console.log('Native ticks',calls);child.kill();if(calls<1000)process.exitCode=1});
