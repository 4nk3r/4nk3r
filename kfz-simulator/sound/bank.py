from prep import *
import base64
def sweep(i,a,b,f0,f1):
    x=load(i); y=x[int(a*FS):int(b*FS)]; t,g=track(y,f0/4,f1/4,H=14,up=True,slope=.03,win=.2); f=4*medfilt(g,9); s=np.linspace(0,len(f)-1,10).astype(int); print('Anstieg',i,[round(float(q)) for q in f[s]]); return t+a,f
B={}
def add(fam,**k): B.setdefault(fam,[]).append(layer(name=fam,**k))
def win(sw,c,d):
    t,f=sw; j=int(np.abs(f-c).argmin()); return max(t[0]+.1,t[j]-d/2),min(t[-1]-.1,t[j]+d/2)
S1=sweep(162499,.9,4.25,48,250); S2=sweep(162501,0,2.36,48,250)
for fam,i,sw,ida in (('bm',162499,S1,162526),('bx',162501,S2,162525)):
    add(fam,i=ida,t0=3.9,t1=6.6,f0=34,f1=46)
    for c in (75,105,145,195): a,b=win(sw,c,.62); add(fam,i=i,t0=a,t1=b,f0=0,f1=0,full=sw,hp=35)
add('mm',i=370323,t0=4.6,t1=8.0,f0=18,f1=24); add('mm',i=345557,t0=1,t1=4.4,f0=23,f1=30); add('mm',i=381776,t0=.6,t1=3.3,f0=62,f1=76); add('mm',i=370320,t0=1,t1=3.5,f0=68,f1=82)
add('dm',i=386793,t0=1,t1=4.5,f0=25,f1=33); add('dx',i=401552,t0=.25,t1=2.8,f0=24,f1=31); add('dx',i=401555,t0=.25,t1=2.5,f0=62,f1=75); add('dx',i=401551,t0=.2,t1=1.75,f0=98,f1=112)
import pickle; pickle.dump(B,open('bank.pkl','wb'))
