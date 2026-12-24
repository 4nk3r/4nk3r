"""Schichten packen: Drehzahltrend herausrechnen (das natürliche Schwanken bleibt), Pegel langsam angleichen, gute Rücksprünge suchen, mu-law, js/ton/<quelle>.js"""
import pickle,json,base64,os,sys; from spur import *; from quellen import Q; from familien import F; from lagen import fenster,ZYL
R={k:(c,z,O) for k,c,z,O in pickle.load(open('schnitt.pkl','rb'))}; Z=sys.argv[1]; os.makedirs(Z,exist_ok=True); META=None
META={i:(i,'',c['title'],c['uploader'],'cc0' if 'zero' in c['license'] else 'by') for f in ('dev','eval') for i,c in json.load(open(f'meta/{f}.json')).items()}
W=sorted({w for f in F.values() for l in f.values() for w in l.replace('*2','').split()}); D={}; quel={}; ges=0
BM=np.array([40,80,160,320,640,1280,2560,5120,9000.]); BE=[(28,56),(56,113),(113,226),(226,452),(452,905),(905,1810),(1810,3620),(3620,7240),(7240,11800)]
def baender(x): A=np.abs(np.fft.rfft(x))**2; f=np.fft.rfftfreq(len(x),1/FS); return np.array([10*np.log10(A[(f>=a)&(f<b)].sum()/A.sum()+1e-7) for a,b in BE])
S={}
for w in W:
    k,rp=w.split('@'); rp=float(rp); c,z,O=R[k]; best=None; zf=ZYL.get(k,c)
    for o in O:
        A,g=fenster(o,spann=.12,mind=.45,frei=.6)
        for a in A:
            e=abs(np.log(a[3]/rp))
            if e>.1: continue
            m=o['m'][a[1]:a[2]+1]; c_=np.interp(np.arange(int(m[0]),int(m[-1])),m,np.arange(len(m))); x_=o['x'][int(m[0]):int(m[0])+len(c_)]; v=[]
            for h in (1,2): n_=max(int(.12*FS),1); d_=x_*np.exp(-2j*np.pi*c_*zf*h); d_=np.convolve(d_,np.ones(n_)/n_,'valid'); q_=np.abs(d_); v.append((q_.mean(),np.std(20*np.log10(q_/q_.mean()+1e-3))))
            st=sum(p*q for p,q in v)/sum(p for p,q in v); K=e*60+st*.1
            if best is None or K<best[0]: best=(K,st,a,o,g)
    assert best,w; _,st,a,o,g=best; i,j=a[1],a[2]; m=o['m'][i:j+1]; x=o['x']; r0=a[3]; T0=120*FS/r0
    # Zeitachse: Trenddrehzahl auf r0 bringen. ziel = geglättete Stellung in Spielen
    tr=np.exp(np.interp(np.arange(len(x)),(o['m'][:-1]+o['m'][1:])/2,g)); a0=int(max(0,m[0]-T0*.6)); b0=int(min(len(x)-1,m[-1]+T0*.6)); q=np.cumsum(tr[a0:b0])/(120*FS); q-=np.interp(m[0],np.arange(a0,b0),q)
    # langsame Abweichung zwischen Trend und wirklicher Kurbelstellung ausgleichen, schnelle bleibt
    ab=np.arange(len(m))-np.interp(m,np.arange(a0,b0),q); n=max(3,int(.5*FS/T0))|1; ab=np.convolve(np.pad(ab,n//2,mode='edge'),np.ones(n)/n,'valid'); q=q+np.interp(q,np.arange(len(m)),ab); q=np.maximum.accumulate(q+np.arange(len(q))*1e-9)
    C=len(m)-1; N=int(round(T0)); u=np.arange(-int(.3*N),int((C+.3)*N))/N; y=np.interp(u,q,x[a0:b0]) if False else None
    pos=np.interp(u,q,np.arange(a0,b0)); ip=pos.astype(int); t=pos-ip; ip=np.clip(ip,1,len(x)-3); A_,B_,C_,D_=x[ip-1],x[ip],x[ip+1],x[ip+2]; y=B_+.5*t*(C_-A_+t*(2*A_-5*B_+4*C_-D_+t*(3*(B_-C_)+D_-A_)))
    lp=int(FS*.45); e=np.sqrt(np.convolve(np.pad(y**2,lp//2,mode='reflect'),np.ones(lp)/lp,'same'))[lp//2:lp//2+len(y)]; y=y/e*.16; S[w]=dict(k=k,z=ZYL.get(k,c),r=r0,C=C,N=N,y=y,off=int(.3*N),st=st)
di={'master','bmwd0','bmwd1','bmwd2','dkonst','dkonst2','lkwus','lkwrus','jcb','zetor'}; B={w:baender(s['y']) for w,s in S.items()}
for f,l in F.items():
    P=[w for w in l['u'].replace('*2','').split()]; print(f,' '.join(f"{S[w]['r']*S[w]['z']/120:.0f}Hz/{len(S[w]['y'])/FS:.1f}s" for w in P),'| Tiefton/Höhen',' '.join('%.0f'%B[w][5:8].max() for w in P))
OUT={}
for w,s in S.items():
    # Nachbarschichten der Familien geben die Zielfarbe: Mittel über alle Schichten ähnlicher Zündfrequenz, nur zur Hälfte, höchstens 5 dB
    f0=s['r']*s['z']/120; N_=[B[v] for v in S if (S[v]['k'] in di)==(s['k'] in di) and abs(np.log(S[v]['r']*S[v]['z']/120/f0))<.35]; d=np.clip((np.median(N_,0)-B[w])*.5,-5,2); d[-1]=min(d[-1],0)
    y=s['y']; X=np.fft.rfft(y); f=np.fft.rfftfreq(len(y),1/FS); y=np.fft.irfft(X*10**(np.interp(np.log2(np.maximum(f,20)),np.log2(BM),d)/20),len(y)); y*=.16/y.std(); N=s['N']; C=s['C']; o=s['off']
    # Rücksprünge: Spiel e -> Spiel a mit größter Ähnlichkeit über die Überblendung
    fl=max(2,int(round(.14*FS/N))); fl=min(fl,max(2,C//4)); bp=sosfiltfilt(butter(2,[60/(FS/2),2500/(FS/2)],'band',output='sos'),y); J=[]
    seg=lambda c:bp[o+c*N:o+(c+fl)*N]
    for e in range(int(C*.55),C-fl+1):
        for a in range(0,max(1,C-fl-int(C*.45))):
            if e-a<max(4,int(C*.45)): continue
            p,q=seg(a),seg(e); J.append((float((p*q).sum()/np.sqrt((p*p).sum()*(q*q).sum()+1e-9)),e,a))
    J.sort(reverse=True); K_=[]
    for r_,e,a in J:
        if all(abs(e-x[1])+abs(a-x[2])>2 for x in K_): K_.append((r_,e,a))
        if len(K_)==4: break
    print(w.ljust(16),'%.0f U/min, Ton ±%.1f dB, %.0f Spiele %.1f s'%(s['r'],s['st'],C,len(y)/FS),'Sprung',' '.join(f'{r_:.2f}:{e}>{a}' for r_,e,a in K_),'Farbe',d.round().astype(int))
    b=np.clip(y,-1,1); b=np.sign(b)*np.log1p(255*np.abs(b))/np.log(256); b=np.round((b+1)*127.5).astype('uint8').tobytes(); OUT.setdefault(s['k'],{})[w.split('@')[1]]=dict(z=s['z'],r=round(s['r'],1),n=N,c=C,o=o,x=fl,j=[[e,a,round(r_,2)] for r_,e,a in K_],d=base64.b64encode(b).decode())
for k,L in OUT.items():
    i=Q[k][0]; me=META[i]; lic='CC0 1.0' if me[4]=='cc0' else 'CC BY 3.0'; s=json.dumps(L,separators=(',',':')); ges+=len(s)
    open(f'{Z}/{k}.js','w').write(f"/* {me[2]} von {me[3]}, {lic}, https://freesound.org/s/{i}/ */\n(globalThis.KFZ.TON=globalThis.KFZ.TON||{{}}).{k}={s};\n"); quel[k]=dict(n=k,id=i,t=me[2],by=me[3],lic=lic,u=f'https://freesound.org/s/{i}/')
json.dump(list(quel.values()),open('quellen.json','w'),ensure_ascii=False,indent=1); json.dump(F,open('fam.json','w')); print('gesamt %.1f MB'%(ges/1e6),len(S),'Schichten')
