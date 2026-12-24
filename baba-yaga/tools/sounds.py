# python3 sounds.py <workdir> : laedt FSD50K-Clips, schneidet, mischt, erzeugt Stimmen -> ../snd/*.ogg + sounds_credits.json
import sys,os,json,subprocess,urllib.request,numpy as np,soundfile as sf
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
S=sys.argv[1];O=os.path.dirname(os.path.abspath(__file__))+'/../snd/';W=S+'/snd/';SR=32000
C=json.load(open(W+'idx.json'))
# name: id, max. Laenge, start, Pegel, optionen(loop, slice=n einzelne Anschlaege, rate)
D={
'door_open':(219499,3,0,.8,{}),'door_open2':(125956,3,0,.8,{}),'door_open3':(273466,3.5,0,.8,{}),'door_close':(104529,2.5,0,.9,{}),'door_heavy':(402465,5,0,.9,{}),'gate':(399449,6,0,.9,{}),
'knock':(342551,5,0,.8,{}),'pound':(336391,4,0,1,{}),'floorwalk':(379288,30,0,.7,{'slice':8,'sl':.7}),'stepw':(168258,30,0,.6,{'slice':5,'sl':.38}),'stepy':(119914,30,0,.9,{'slice':5,'sl':.45,'rate':.8}),
'stepg':(48248,30,0,.6,{'slice':5,'sl':.45}),'stepl':(379175,30,0,.6,{'slice':4,'sl':.5}),
'scream1':(110139,4,0,1,{}),'scream2':(110140,4,0,1,{}),'scream3':(219663,3,0,.95,{'rate':.8}),'laugh1':(36937,5,0,.8,{'rate':1.15}),'laugh2':(333861,6,0,.8,{'rate':.82}),'growl':(341178,4,0,.8,{'rate':.8}),
'breath_y':(426229,5,0,.6,{}),'breath_p':(434548,8,0,.4,{'loop':1}),'sniff':(118965,4,0,.7,{'rate':.72}),
'wind':(327771,16,0,.5,{'loop':1}),'fly':(276549,10,0,.4,{'loop':1}),'rat1':(143125,2,0,.6,{}),'rat2':(217767,3,0,.6,{}),'rats':(134791,6,0,.4,{}),
'gun':(184418,2.6,0,1,{}),'tick':(429112,8,0,.35,{'loop':1}),'chime':(125968,9,0,.7,{}),'phone':(344178,6,0,.7,{}),'fire':(264312,12,0,.5,{'loop':1}),'match':(248236,2,0,.6,{}),
'meow1':(192046,2.5,0,.7,{}),'meow2':(51809,3,0,.7,{}),'hiss':(146960,2,0,.8,{}),'dog':(328728,5,0,.8,{'rate':.85}),'crow':(180733,6,0,.5,{}),'owl':(115608,5,0,.5,{}),
'glass':(249873,3,0,.8,{}),'keys':(319808,2,0,.6,{}),'click':(366897,.5,0,.5,{}),'drawer':(364106,2,0,.6,{}),'mbox':(179928,24,0,.4,{'loop':1,'rate':.86}),'mwind':(336607,3,0,.5,{}),
'thump1':(164582,1.6,0,.9,{}),'thump2':(164583,1.6,0,.9,{}),'drip':(422873,10,0,.3,{'loop':1}),'crickets':(159727,14,0,.3,{'loop':1}),'baby':(346663,6,0,.5,{'rate':.85}),
'crack':(164472,1.5,0,.9,{}),'clatter':(349264,2,0,.8,{}),'whoosh':(274693,2.5,0,.7,{}),'eat':(429111,4,0,.6,{}),'crank':(395041,5,0,.7,{}),'splash':(189504,2.5,0,.7,{}),'steam':(21066,6,0,.6,{}),
'whisp1':(143902,7,0,.5,{'rate':.9}),'whisp2':(193809,7,0,.5,{'rate':.9}),'cry':(151081,8,0,.4,{'rate':.8}),'wings':(263483,3,0,.6,{}),'night':(157870,14,0,.35,{'loop':1}),'chew':(389654,4,0,.7,{'rate':.8}),
}
def ff(*a):subprocess.run(['ffmpeg','-y','-loglevel','error',*a],check=True)
def rd(p):
    ff('-i',p,'-ac','1','-ar',str(SR),W+'t_%s.wav'%os.path.basename(p));return sf.read(W+'t_%s.wav'%os.path.basename(p),dtype='float32')[0]
def wr(n,x,pk=.9):
    x=x-np.mean(x);x=x/(np.abs(x).max()+1e-9)*pk;sf.write(W+'o_'+n+'.wav',x,SR);ff('-i',W+'o_'+n+'.wav','-c:a','libopus','-b:a','56k',O+n+'.ogg')
def fade(x,a=.004,b=.12):
    x=x.copy();i=min(len(x)//3,int(a*SR));j=min(len(x)//2,int(b*SR));x[:i]*=np.linspace(0,1,i);x[-j:]*=np.linspace(1,0,j);return x
def rate(x,r):n=int(len(x)/r);return np.interp(np.linspace(0,len(x)-1,n),np.arange(len(x)),x).astype('f4')
def trim(x,th=.03):
    e=np.abs(x);k=np.where(e>th*e.max())[0];return x[max(0,k[0]-int(.01*SR)):k[-1]+int(.15*SR)]
def get(id):
    f=W+f'{id}.wav'
    if not os.path.exists(f):
        c=C[str(id)];open(f,'wb').write(urllib.request.urlopen(f"https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/{c['sp']}/{id}.wav",timeout=60).read())
    return rd(f)
def one(it):
    n,(id,mx,st,pk,o)=it
    try:
        x=get(id)
        if o.get('rate'):x=rate(x,o['rate'])
        if o.get('slice'):
            sl=int(o['sl']*SR);e=np.convolve(np.abs(x),np.ones(400)/400,'same');P=[];e2=e.copy()
            for _ in range(o['slice']):
                i=int(e2.argmax());
                if e2[i]<.15*e.max():break
                P.append(i);e2[max(0,i-sl):i+sl]=0
            P.sort();seg=[fade(np.pad(x[max(0,i-int(.03*SR)):i+sl],(0,sl))[:sl]) for i in P]
            seg=[s/(np.abs(s).max()+1e-6) for s in seg]
            for i,s in enumerate(seg):wr(f'{n}{i}',s,pk)
            return f'{n} x{len(seg)}'
        if o.get('loop'):
            x=x[:int(mx*SR)];k=min(len(x)//4,int(1.2*SR));w=np.linspace(0,1,k);y=x[:-k].copy();y[:k]=x[:k]*w+x[-k:]*(1-w);x=y
        else:x=fade(trim(x)[:int(mx*SR)])
        if 20*np.log10(np.sqrt((x**2).mean())/np.abs(x).max()+1e-9)<-27:x=np.tanh(x/(np.sqrt((x**2).mean())*7+1e-9))
        wr(n,x,pk);return f'{n} {len(x)/SR:.1f}s rms{20*np.log10(np.sqrt((x**2).mean())/np.abs(x).max()+1e-9):.0f}'
    except Exception as e:return f'FAIL {n} {e!r}'[:150]
# --- Synthese
def bp(x,a,b,o=2):return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
def lp(x,a,o=2):return sosfilt(butter(o,a,fs=SR,output='sos'),x)
def verb(x,t=2.5,m=.4,r=np.random.default_rng(1)):
    n=int(t*SR);ir=r.normal(size=n)*np.exp(-np.linspace(0,7,n));ir=lp(ir,3500);y=fftconvolve(x,ir)[:len(x)+n//2];y/=np.abs(y).max()+1e-9;x=np.pad(x,(0,len(y)-len(x)));return x*(1-m)+y*m*np.abs(x).max()
def synth():
    r=np.random.default_rng(7);t=lambda d:np.arange(int(d*SR))/SR
    x=np.zeros(int(1.0*SR))
    for at,a in((0,1),(.24,.7)):
        q=t(.22);b=np.sin(2*np.pi*(62-60*q)*q)*np.exp(-q*22)*a;i=int(at*SR);x[i:i+len(b)]+=b
    wr('heart',x,.9)
    # Schreck-Akzente: dissonante Streichercluster
    for k,(base,d) in enumerate(((311,2.6),(233,3.2),(466,2.0))):
        q=t(d);y=np.zeros(len(q))
        for m in(1,1.06,1.122,1.414,1.498,2.12,2.24,2.83):
            f=base*m*(1+.004*np.sin(2*np.pi*(5+m)*q))*(1+.02*q);ph=2*np.pi*np.cumsum(f)/SR;y+=sum(np.sin(h*ph)/h for h in range(1,9))
        y=y*np.minimum(1,q/.015)*np.exp(-q*1.5)+lp(r.normal(size=len(q)),900)*np.exp(-q*9)*14+np.sin(2*np.pi*48*q)*np.exp(-q*4)*12;wr(f'sting{k}',verb(np.tanh(y/9),2.2,.35),.98)
    # Anschwellen
    q=t(3.2);y=(bp(r.normal(size=len(q)),300,2500)*.8+sum(np.sin(2*np.pi*f*q*(1+.05*q)) for f in(170,181,240,255))*.4)*(q/3.2)**3;wr('swell',y,.85)
    # Droehnen (Endlosschleifen, ganze Perioden)
    for n,fs,nz in(('drone0',(41,41.25,61.5,82.25),.5),('drone1',(55,58.25,82.5,87.25,110.25),.35),('drone2',(36.5,38.75,73,77.5,109.75,116),.6)):
        d=16;q=t(d);y=sum(np.sin(2*np.pi*round(f*d)/d*q+i)*(1+.5*np.sin(2*np.pi*(i+1)/d*q))/(1+i*.5) for i,f in enumerate(fs))
        z=lp(r.normal(size=len(q)+SR),260)[SR:];k=SR;w=np.linspace(0,1,k);z=z[:];z[:k]=z[:k]*w+z[-k:]*(1-w);y=y+nz*z/np.abs(z).max()*2;wr(n,y,.6)
    # Jagdmusik 140bpm
    d=60/140*8;q=t(d);y=np.zeros(len(q))
    for i in range(16):
        s=int(i*d/16*SR);e=t(.2);b=np.sin(2*np.pi*(95*np.exp(-e*30)+44)*e)*np.exp(-e*16)*(1 if i%4==0 else .45);y[s:s+len(b)][:len(b)]+=b[:len(y)-s]
        f=[110,110,116.5,110,155.6,110,116.5,103.8][i//2];b=np.sign(np.sin(2*np.pi*f*e))*np.exp(-e*18)*.22;y[s:s+len(b)]+=b[:len(y)-s]
    wr('chase',np.tanh(lp(y,2600)*1.5),.75)
    q=t(6);y=bp(r.normal(size=len(q)),500,3800)*(.6+.4*np.sin(2*np.pi*q*.5))+.12*np.sin(2*np.pi*1200*q)*(np.sin(2*np.pi*q/3)>.5);wr('static',y,.4)
    q=t(4);y=np.sign(np.sin(2*np.pi*50*q))*.3+np.sin(2*np.pi*100*q)*.5+bp(r.normal(size=len(q)),2000,6000)*.12;wr('hum',lp(y,3000),.25)
    q=t(.35);y=bp(r.normal(size=len(q)),1500,9000)*(r.random(len(q))>.985)*8+np.sign(np.sin(2*np.pi*100*q))*.2*np.exp(-q*8);wr('zap',y,.6)
    # Schaben/Trippeln fuer Insekten
    y=np.zeros(int(3*SR));
    for i in range(90):
        s=r.integers(0,len(y)-500);e=np.arange(300)/SR;y[s:s+300]+=r.normal(size=300)*np.exp(-e*900)*r.random()
    wr('scuttle',bp(y,1800,9000),.4)
    y=np.zeros(int(2.2*SR))
    for i in range(26):
        s=int((i*.075+r.random()*.02)*SR);e=np.arange(900)/SR;y[s:s+900]+=bp(r.normal(size=900),250,1400)*np.exp(-e*140)*(.5+r.random())
    wr('scurry',y,.5)
    # Knochenbruch fuer Fang-Szene
    y=np.zeros(int(1.4*SR))
    for at,a in((0,1),(.09,.6),(.32,.8),(.38,.5)):
        s=int(at*SR);e=np.arange(5000)/SR;y[s:s+5000]+=bp(r.normal(size=5000),300,5000)*np.exp(-e*60)*a
    wr('bones',verb(y,1,.2),.9)
# --- Stimmen
Y={'smell':'Фу, фу, фу! Русским духом пахнет!','where':'Где же ты, дитятко?','hear':'Я тебя слышу.','see':'Ах, вот ты где!','run':'Беги, беги. От меня не уйдёшь!','lost':'Куда же ты спрятался?','oven':'Печка уже горячая. Пора обедать.','door':'Кто там дверью скрипит?','stun':'Глаза мои! Проклятый!','caught':'Попался!','hide':'Вылезай. Бабушка не обидит.','come':'Иди ко мне, мой сладкий.','sing':'Баю, баюшки, баю. Не ложися на краю. Придёт серенький волчок, и ухватит за бочок.','bones':'На твоих косточках покатаюсь, поваляюсь.','night':'Спи. Завтра я тебя съем.','gate':'Ворота! Держите его!','forest':'Из моего леса ещё никто не уходил!','end':'Ты вернёшься. Все возвращаются.','rider':'Кто мои свечи зажигал?'}
V={'hide':'Спрячься! Она идёт!','hello':'Не бойся. Я куколка Василисы. Слушай меня.','good':'Молодец.','cat':'Покорми кота. Он злой, когда голодный.','run':'Беги!','behind':'Она за тобой.','light':'Не свети. Она видит свет.'}
N={**{f'n{i}':w for i,w in enumerate('ноль один два три четыре пять шесть семь восемь девять'.split())},'att':'Внимание. Внимание. Слушайте числа.','phone1':'Не ходи в подвал.','phone2':'Она стоит у тебя за спиной.','phone3':'Мы тоже хотели уйти.'}
def lpcwhisper(x,p=22):
    n=640;h=160;w=np.hanning(n);y=np.zeros(len(x)+n);r=np.random.default_rng(3)
    from scipy.linalg import solve_toeplitz;from scipy.signal import lfilter
    for i in range(0,len(x)-n,h):
        f=x[i:i+n]*w;e=np.sqrt((f**2).mean())
        if e<1e-4:continue
        a=np.correlate(f,f,'full')[n-1:n+p];a[0]*=1.001
        c=solve_toeplitz(a[:-1],a[1:]);g=lfilter([1],np.r_[1,-c],r.normal(size=n));g*=e/(np.sqrt((g**2).mean())+1e-9);y[i:i+n]+=g*w
    return y[:len(x)].astype('f4')
def voices():
    from piper import PiperVoice,SynthesisConfig
    import wave
    def say(v,t,ls):
        p=W+'v.wav'
        with wave.open(p,'wb') as f:v.synthesize_wav(t,f,syn_config=SynthesisConfig(length_scale=ls,noise_scale=.8,noise_w_scale=.9))
        return rd(p)
    na=PiperVoice.load(S+'/work/natasha.onnx');dm=PiperVoice.load(S+'/work/dmitri.onnx');r=np.random.default_rng(5)
    for k,t in Y.items():
        x=trim(say(na,t,1.05 if k!='sing' else 1.35),.01);n=len(x)
        # alte, heisere Hexe: tiefer, zittrig, mit Kratzen und Untergrund-Fluestern
        q=np.arange(int(n/.8))/SR;wob=np.cumsum(.80*(1+.028*np.sin(2*np.pi*6.3*q)+.012*np.sin(2*np.pi*11*q)));a=np.interp(np.minimum(wob,n-1),np.arange(n),x)
        lo=rate(x,.56);lo=np.pad(rate(lo,1.4),(0,len(a)))[:len(a)];wh=lpcwhisper(a);env=np.convolve(np.abs(a),np.ones(500)/500,'same')
        rasp=a*(1+.55*np.sign(np.sin(2*np.pi*(38+6*np.sin(2*np.pi*1.7*q[:len(a)]))*q[:len(a)])))
        y=np.tanh(2.6*(rasp*.75+lo*.45+wh*.55));y=bp(y,110,7000,1);wr('y_'+k,verb(y,1.1,.16),.95)
    for k,t in V.items():
        x=trim(say(na,t,1.1),.01);x=rate(x,1.18);wr('d_'+k,verb(x*.5+lpcwhisper(x)*.9,1.6,.3),.7)
    for k,t in N.items():
        x=trim(say(dm,t,1.15),.01)
        if k[0]=='n' or k=='att':y=bp(np.tanh(x*3),420,2900,3);y=y/np.abs(y).max()+bp(r.normal(size=len(y)),500,3000)*.12
        else:x=rate(x,.86);y=bp(x*.3+lpcwhisper(x),300,3200,2)
        wr('r_'+k,y,.8)
if __name__=='__main__':
    m=sys.argv[2]
    if m=='fx':
        with ThreadPoolExecutor(6) as e:print('\n'.join(e.map(one,D.items())))
        json.dump({n:dict(id=v[0],t=C[str(v[0])]['t'],by=C[str(v[0])]['by'],l='CC0' if 'zero' in C[str(v[0])]['lic'] else 'CC-BY') for n,v in D.items()},open(S+'/snd_credits.json','w'),ensure_ascii=False)
    if m=='syn':synth()
    if m=='voice':voices()
