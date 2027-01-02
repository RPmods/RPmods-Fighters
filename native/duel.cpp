// RPmods Fighters. Fixed 60 Hz combat kernel used by Android and the host tests.
// Inputs, attack definitions and presentation are outside the solver.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include "table.hpp"
#ifdef __ANDROID__
#include <jni.h>
#include <android/log.h>
#endif

namespace duel {
using std::min;
using std::max;
using std::clamp;
constexpr double width=2740, span=908;
constexpr int maxShots=12, maxEvents=40;
constexpr bool aerial(int a) {
 return (a>=M_airA && a<=M_airD)||a==M_airBlow||a==M_airDive||a==M_airFan||a==M_airPetal;
}
// Bound every integer, array length and index at the JNI boundary. The wire
// format is integral, with positions and velocities in 1/1000 of a world unit.
struct Reader {
 const char *s; bool valid=true;
 int next() {
  bool neg=*s=='-'; if(neg)++s;
  int x=0;
  if(*s<'0'||*s>'9') valid=false;
  while(*s>='0'&&*s<='9'){
   if(x>=10000000){valid=false;return 0;}
   x=x*10+(*s++-'0');
  }
  if(*s==',')++s;else if(*s)valid=false;
  return neg?-x:x;
 }
 void operator()(int &v){v=next();}
 void operator()(double &v){v=next()*.001;}
};
struct Writer {
 char data[8192];int n=0;bool valid=true;
 void operator()(int x){
  if(n>8160){valid=false;return;}
  if(n)data[n++]=',';
  std::int64_t val=x;if(val<0){data[n++]='-';val=-val;}
  const int start=n;
  do {data[n++]=char('0'+val%10);val/=10;}while(val);
  std::reverse(data+start,data+n);
 }
 void operator()(double x){(*this)(int(std::round(clamp(x,-99999.,99999.)*1000)));}
 const char* finish(){data[n]=0;return valid?data:"";}
};
struct Body:State {
 int key,active,extra,queued,from,until,axis,down,hold,sprint;
 void read(Reader &in){
  transfer(in);
  in(key);in(active);in(extra);in(queued);in(from);in(until);in(axis);in(down);in(hold);in(sprint);
  if(id<0||id>=5||key<0||key>=COUNT||queued<0||queued>=COUNT||std::abs(axis)>1||
     std::abs(facing)!=1||std::abs(rollDir)>1||extra<0||extra>100||combo<0||combo>10000)in.valid=false;
 }
 void write(Writer &out){
  transfer(out);out(key);out(active);out(extra);out(queued);
 }
 Stats skill() const {
  Stats m=skills[active?key:0];m.active+=extra;m.end+=extra;return m;
 }
};
struct Shot {
 int owner,code; double x,y,vx,vy;
 template<class IO> void transfer(IO &io){io(owner);io(code);io(x);io(y);io(vx);io(vy);}
};
struct Event {
 int kind,side,action;double x,y;int dir,damage,combo,flag;
 void write(Writer &out){out(kind);out(side);out(action);out(x);out(y);out(dir);out(damage);out(combo);out(flag);}
};
struct Battle {
 Body p[2];int tick,freeze=0;
 Shot shots[maxShots];int count=0;
 Event events[maxEvents];int size=0;
 void emit(int type,int i,int flag=0){
  if(size<maxEvents)events[size++]={type,i,p[i].key,p[i].x,p[i].y,0,0,0,flag};
 }
 void start(int i){
  Body &a=p[i]; const int k=a.queued;
  const Stats m=skills[k],old=a.skill();
  const bool chain=a.active&&a.hit&&!old.grab&&a.t<=old.start+old.active+5&&
    (m.level>old.level||(k!=a.key&&((old.level==1&&m.level==1&&a.chain<1)||
     (a.max&&old.level==3&&m.level==3))));
  if(k==M_max&&!a.max&&!a.y&&a.power>=100&&(!a.active||(a.hit&&old.level<=2))){
   a.power-=100;a.max=480;a.active=a.queued=a.run=a.extra=0;freeze=max(freeze,9);emit(E_max,i);
  }else if(k==M_roll&&!a.y&&!a.active){
   a.roll=24;a.rollDir=a.axis?a.axis:a.facing;a.queued=0;emit(E_roll,i);
  }else if(m.level&&(m.level<4||a.power>=100)&&(!m.hidden||(a.id==2&&a.hp<=250&&a.max))&&
     (!m.boosted||a.max)&&(!a.active||chain||(m.hidden&&old.level<=2&&!old.grab))&&
     aerial(k)==(a.y>0)){
   if(chain&&m.level==3&&old.level==3)a.max=max(0,a.max-90);
   a.chain=chain?a.chain+1:0;
   a.key=k;a.active=1;a.extra=a.t=a.contacts=a.nextHit=a.hit=a.queued=a.run=0;
   if(m.level>=4){
    a.power-=100;freeze=max(freeze,m.hidden?26:17);
    if(m.hidden){a.max=a.jump=0;a.targetX=p[1-i].x;}
    if(m.boosted)a.max=0;
    emit(E_super,i);
   }else emit(E_swing,i);
  }
 }
 void action(int i){
  Body &a=p[i],&b=p[1-i];const Stats m=a.skill();
  ++a.t;a.inv=a.t<=m.inv;
  if(m.lunge&&(!a.hit||(m.hits&&a.contacts<m.hits))&&a.t<=(m.hits?m.start+m.active-4:m.start+2)){
   a.x+=a.facing*clamp((b.x-a.x)*a.facing-(m.grab?98:158),0.,double(m.lunge));
  }
  if(m.dive&&a.t==3){a.vy=m.dive==2?-13:-10;a.drift=a.facing*(m.dive==2?13:10);}
  if(m.hidden){
   if(a.t==4){a.vy=22;a.drift=0;}
   if(a.t>=5&&a.t<=25)a.x+=clamp((a.targetX-a.facing*73-a.x)/(26-a.t),-19.,19.);
   if(a.t==22)a.vy=-23;
  }
  if(m.blink&&a.t==6){
   a.ghost=17;a.x+=a.facing*min(242.,std::abs(b.x-a.x)+84);a.facing=b.x>=a.x?1:-1;
  }
  if(a.t==m.start){
   if(m.rise){a.vy=12;a.drift=0;}
   if(m.shot&&count<maxShots){
    shots[count++]={i,a.key,a.x+100*a.facing,a.y+145,a.facing*(m.fan?14.:12.),m.angled?-7.:0.};
    emit(E_cast,i);
   }
  }
  if(a.t>=m.end)a.active=a.contacts=a.extra=0;
 }
 void update(int i){
  Body &a=p[i],&b=p[1-i];
  for(int *timer:{&a.max,&a.chill,&a.land,&a.wakeup,&a.recoil,&a.ghost})if(*timer>0)--*timer;
  a.trail=max(double(a.hp),a.trail-4);a.walk=a.block=a.duck=a.inv=0;
  a.x+=a.vx;a.vx*=.77;
  if(a.y||a.vy){
   a.y+=a.vy;a.vy-=.95;
   const bool air=a.active&&aerial(a.key);
   if(air)a.x+=a.drift;
   if(a.y<=0){
    a.y=a.vy=0;a.land=5;
    if(air&&a.key==M_airDive){a.land=10;a.recovery=a.hit?4:10;}
    if(air)a.active=a.extra=0;
    emit(E_land,i,a.fall);
   }
  }
  if(!a.stun&&!a.active&&!a.roll&&!a.hop)a.facing=b.x>=a.x?1:-1;
  if(a.queued&&tick>a.until)a.queued=0;
  if(a.fall){
   a.stun=max(1,a.stun-1);
   if(!a.y&&!a.vy&&++a.downTime>=19){a.fall=a.stun=a.downTime=0;a.wakeup=7;a.inv=1;}
   return;
  }
  a.inv=a.wakeup>3;
  if(a.guard&&a.queued==M_blow&&a.power>=100&&!a.y&&!a.stun){
   a.power-=100;a.guard=0;a.vx=0;a.queued=M_repel;emit(E_reversal,i);
  }
  if(a.guard&&a.queued==M_roll&&a.power>=100){
   a.guard=0;a.power-=100;a.vx=0;emit(E_escape,i);
  }
  if(a.stun||a.guard){
   if(a.stun)--a.stun;
   if(a.guard)--a.guard;
   a.duck=a.guard&&a.down;return;
  }
  if(a.recovery){--a.recovery;return;}
  if(a.hop){
   if(a.hop==20){a.vy=7;a.drift=-a.facing*8.4;a.run=0;emit(E_jump,i);}
   if(a.hop>4)a.x+=a.drift;
   --a.hop;return;
  }
  if(!a.roll)a.guardGauge=min(100.,a.guardGauge+.17);
  if(a.queued&&tick>=a.from&&!a.roll)start(i);
  if(a.roll){--a.roll;a.inv=a.roll>4;a.x+=a.rollDir*12;}
  else if(a.active)action(i);
  else{
   if(a.jump>=tick&&!a.y){a.vy=19.5;a.drift=a.axis*7;a.jump=0;emit(E_jump,i);}
   if(a.axis!=a.facing)a.run=0;
   if(a.y||a.vy)a.x+=a.drift;
   else{
    a.duck=a.down;a.block=a.axis==-a.facing||a.hold;
    if(!a.duck&&!a.hold&&a.axis){
     a.walk=a.axis;a.x+=a.axis*speed[a.id]*(a.chill?.59:1)*(a.run||a.sprint?1.68:a.block?.69:1);
    }
   }
  }
 }
 void impact(int i,int k,bool shot){
  Body &a=p[i],&b=p[1-i];
  if(b.inv||b.fall)return;
  Stats m=skills[k];
  const bool counter=b.active&&b.t<b.skill().start&&!m.grab;
  const bool punish=b.active&&!b.hit&&b.t>=b.skill().start+b.skill().active&&!m.grab;
  if(m.hidden&&b.y){m.damage=160;m.lift=8;m.push=136;m.stun=30;}
  if(!shot||(a.active&&a.key==k))a.hit=1;
  bool flurry=false;
  if(m.hits){
   if(!a.contacts)a.extra=a.t-m.start;
   ++a.contacts;a.nextHit=a.t+m.gap;
   flurry=a.contacts<m.hits;
   if(flurry){m.fall=m.lift=0;m.push=10;m.stun=m.gap+9;}
  }
  const int dir=b.x>a.x?1:-1;
  bool guard=(b.block||b.guard)&&!b.y&&!m.grab&&!m.hidden&&(!m.low||b.duck)&&(!m.high||!b.duck);
  const bool precise=guard&&tick-b.guardAt<=4;
  if(precise)b.guardAt=-99;
  if(guard&&!precise){
   b.guardGauge-=m.level*8+3;
   if(b.guardGauge<=0){b.guardGauge=100;guard=false;emit(E_break,1-i);}
  }
  a.combo=guard?0:b.stun?a.combo+1:1;
  const int damage=precise?0:guard?(m.level>2?m.damage/10:0):
   int(std::round(m.damage*(counter?1.12:punish?1.08:1)*(a.max&&m.level<4?1.12:1)*max(.47,1.-.11*(a.combo-1))));
  b.hp=max(guard?1:0,b.hp-damage);
  b.active=b.extra=b.roll=b.hop=b.run=0;b.vx=dir*(guard?7:m.push*.27);
  if(guard)b.guard=(precise?4:8)+2*m.level;
  else{
   if(m.chill)b.chill=96;
   b.guard=0;b.stun=m.stun+(counter?5:0);b.fall=m.fall;b.downTime=0;b.recoil=9;b.land=b.jump=b.queued=b.recovery=0;
   if(m.lift||b.y){b.vy=m.lift?m.lift:5;b.drift=0;}
  }
  freeze=max(freeze,flurry?4:guard?6:5+m.level*2+(m.level==2?2:0));
  if(m.level<4&&k!=M_repel)a.power=min(300,a.power+(guard?6:11+4*m.level));
  b.power=min(300,b.power+int(std::round(damage*.18))+(precise?15:3));
  if(size<maxEvents)events[size++]={precise?E_perfect:guard?E_guard:E_strike,i,k,b.x-dir*32,b.y+(m.low?57:153),dir,damage,a.combo,punish?2:int(counter)};
 }
 void step(){
  for(int i=0;i<2;i++){update(i);p[i].x=clamp(p[i].x,82.,width-82);}
  Body &a=p[0],&b=p[1];
  const double dist=std::abs(b.x-a.x),mid=(a.x+b.x)/2;
  const int sign=b.x>=a.x?1:-1;
  if(dist<102&&!a.roll&&!b.roll&&std::abs(a.y-b.y)<125){
   const double center=clamp(mid,133.,width-133);
   a.x=center-sign*51;b.x=center+sign*51;
  }else if(dist>span){a.x=mid-sign*span/2;b.x=mid+sign*span/2;}
  // Collect both contacts before applying reactions so trades are symmetric.
  int hits[2]={};
  for(int i=0;i<2;i++){
   const Body &u=p[i],&v=p[1-i];const Stats m=u.skill();
   if(!u.active||(u.hit&&(!m.hits||u.contacts>=m.hits||u.t<u.nextHit))||m.shot||
      u.t<m.start||u.t>=m.start+m.active)continue;
   const double dx=(v.x-u.x)*u.facing;
   const int height=m.dive&&u.y>=v.y?(v.duck?116:169):m.rise?260:m.hidden?182:m.low?40:135;
   if(dx< -20||dx>m.reach+(u.id==1&&m.level<=2&&!m.low?37:0)||
      std::abs(v.y-u.y)>height||
      (m.grab&&(v.y||v.stun||v.guard))||(v.duck&&u.key==M_A))continue;
   hits[i]=u.key;
  }
  for(int i=0;i<2;i++){
   const Body &v=p[1-i];
   if(hits[i]!=M_grab||!v.active||v.t>4||v.inv||v.fall||
      (v.key!=M_C&&v.key!=M_D&&v.key!=M_grab))continue;
   for(int n=0;n<2;n++){
    Body &u=p[n];
    u.active=u.queued=u.hit=u.extra=u.chain=u.combo=u.jump=0;
    u.recovery=11;u.vx=u.x<p[1-n].x?-12:12;
   }
   freeze=7;emit(E_tech,1-i);hits[0]=hits[1]=0;break;
  }
  for(int i=0;i<2;i++)if(hits[i])impact(i,hits[i],false);
  int live=0;
  for(int j=0;j<count;j++){
   Shot s=shots[j];s.x+=s.vx;s.y+=s.vy;const Body &v=p[1-s.owner];
   if(std::abs(s.x-v.x)<54&&s.y>=v.y+10&&s.y<=v.y+(v.duck?162:258)&&!v.inv&&!v.fall)impact(s.owner,s.code,true);
   else if(s.y>0&&s.x>-100&&s.x<width+100)shots[live++]=s;
  }
  count=live;
 }
 bool run(Reader &in,Writer &out){
  in(tick);
  for(auto &b:p)b.read(in);
  in(count);if(!in.valid||count<0||count>maxShots)return false;
  for(int i=0;i<count;i++){
   Shot &s=shots[i];s.transfer(in);
   if(s.owner<0||s.owner>1||s.code<0||s.code>=COUNT||!skills[s.code].shot)return false;
  }
  if(!in.valid||*in.s)return false;
  step();
  out(501);out(freeze);
  for(auto &b:p)b.write(out);
  out(count);for(int i=0;i<count;i++)shots[i].transfer(out);
  out(size);for(int i=0;i<size;i++)events[i].write(out);
  return out.valid;
 }
};
const char* simulate(const char *s,Writer &out){
 Reader in{s};Battle fight{};
 return fight.run(in,out)?out.finish():"";
}
}
#ifdef __ANDROID__
extern "C" JNIEXPORT jstring JNICALL
Java_games_rpmods_fighters_MainActivity_00024DuelBridge_tick(JNIEnv* env,jobject,jstring payload){
 if(!payload||env->GetStringUTFLength(payload)>4096)return env->NewStringUTF("");
 const char* raw=env->GetStringUTFChars(payload,nullptr);
 if(!raw)return nullptr;
 duel::Writer out;
 const char* result=duel::simulate(raw,out);
 env->ReleaseStringUTFChars(payload,raw);
 static thread_local bool announced=false;
 if(!announced&&*result){__android_log_print(ANDROID_LOG_INFO,"RPCombat","C++ tick OK");announced=true;}
 return env->NewStringUTF(result);
}
#else
int main(){
 char line[4098];
 while(std::fgets(line,sizeof line,stdin)){
  for(char *s=line;*s;++s)if(*s=='\n')*s=0;
  duel::Writer out;std::puts(duel::simulate(line,out));std::fflush(stdout);
 }
}
#endif
