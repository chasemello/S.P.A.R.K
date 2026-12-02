#include "SparkEngine.h"
#include <cstdlib>
#include <iostream>
static void require(bool ok,const char* text){if(!ok){std::cerr<<text<<'\n';std::exit(1);}}
int main(){
    spark::Engine e;e.prepare(48000);
    require(e.render(.7f,.4f)==0,"Initial output must be silent");
    spark::Pattern p;p.count=1;p.notes[0]={69,0,2,0,.8f};e.setPattern(p);
    e.advance(0,true);require(e.activeVoices()==1,"Step zero must start note");
    double energy=0;for(int i=0;i<24000;++i){float x=e.render(.7f,.4f);require(std::isfinite(x)&&std::abs(x)<=1,"Output must be bounded and finite");energy+=x*x;}
    require(energy>1,"Native voice must produce audio");
    e.advance(2,true);for(int i=0;i<48000;++i)e.render(.7f,.4f);
    require(e.activeVoices()==0,"Generated note must release at end step");
    e.advance(0,true);e.advance(1,false);for(int i=0;i<48000;++i)e.render(.7f,.4f);
    require(e.activeVoices()==0,"Transport stop must release pattern voices");
    spark::Pattern overlap;overlap.count=2;overlap.notes[0]={69,0,8,2,.6f};overlap.notes[1]={69,1,1,0,.8f};
    e.setPattern(overlap);e.advance(0,true);for(int i=0;i<1000;++i)e.render(.7f,.4f);
    e.advance(1,true);for(int i=0;i<1000;++i)e.render(.7f,.4f);e.advance(2,true);
    for(int i=0;i<48000;++i)e.render(.7f,.4f);require(e.activeVoices()==1,"Short overlapping note must not release held chord of same pitch");
    e.reset();
    e.noteOn(60,.8f,0,2);for(int i=0;i<96000;++i)e.render(.7f,.4f);require(e.activeVoices()==0,"Audition must auto-release");
    for(int i=0;i<100;++i)e.noteOn(30+i%70,.9f);require(e.activeVoices()==48,"Voice count must stay fixed");
    e.panic();for(int i=0;i<96000;++i)e.render(.7f,.4f);require(e.activeVoices()==0,"Panic must release all voices");
    e.noteOn(36,.9f,3);for(int i=0;i<48000;++i)e.render(.7f,.4f);require(e.activeVoices()==0,"Percussion must self-terminate");
    std::cout<<"Native engine tests passed\n";
}
