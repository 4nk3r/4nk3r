"""Drehzahlspur echter Aufnahmen: Kamm aus Ordnungen auf geweißtem Spektrum, stetiger Pfad"""
import numpy as np,soundfile as sf
from math import gcd
from scipy.signal import resample_poly,butter,sosfiltfilt
from scipy.ndimage import median_filter,gaussian_filter1d
FS=24000
def lade(i):
    x,sr=sf.read(f'w/{i}.wav'); x=x if x.ndim==1 else x.mean(1); g=gcd(sr,FS); x=resample_poly(x,FS//g,sr//g); return sosfiltfilt(butter(2,22/(FS/2),'high',output='sos'),x)
def spur(x,cyl,lo,hi,win=.14,hop=.01,H=7,halb=.35,steig=9000,step=12,p=1.1,roh=.5,fuehr=None):
    """steig: höchste Drehzahländerung in 1/min je s"""
    dn=6; y=resample_poly(x,1,dn); fs=FS/dn; n=int(win*fs); N=1<<13; h=int(hop*fs); R=np.arange(lo,hi,step); f=np.arange(N//2+1)*fs/N; W=np.hanning(n); E=[]
    for a in range(0,len(y)-n,h):
        X=20*np.log10(np.abs(np.fft.rfft(y[a:a+n]*W,N))+1e-5); Z=np.clip(X-X[f<650].max()+30,0,30); X=X-median_filter(X,int(70/(fs/N))|1); X=np.clip(X,-6,18); s=np.zeros(len(R)); g=0
        for k in range(1,H+1): v=np.interp(R*cyl/120*k,f,X)-.5*(np.interp(R*cyl/120*(k-.5),f,X)+np.interp(R*cyl/120*(k+.5),f,X))*(1 if cyl==4 else .6); s+=v/k**p
        if halb:
            for k in range(2,cyl*3): 
                if k%cyl: s+=halb*np.interp(R/120*k,f,X)/3
        s+=roh*np.interp(R*cyl/120,f,Z)
        if fuehr: g=np.interp(a/fs+win/2,[q[0] for q in fuehr],[q[1] for q in fuehr]); s=s-60*np.clip(np.abs(np.log(R/g))-.16,0,1)/.05
        E.append(s)
    E=np.array(E); r=max(1,int(steig*hop/step)); C=E[0].copy(); B=[]
    from numpy.lib.stride_tricks import sliding_window_view as sw
    pen=.25*np.abs(np.arange(-r,r+1))/r*6
    for e in E[1:]:
        P=np.pad(C,r,constant_values=-1e9); w=sw(P,2*r+1)-pen; j=w.argmax(1); B.append(j-r); C=w[np.arange(len(R)),j]+e
    j=int(C.argmax()); p=[j]
    for b in B[::-1]: j=int(np.clip(j+b[j],0,len(R)-1)); p.append(j)
    p=np.array(p[::-1]); return np.arange(len(p))*h/fs+win/2,gaussian_filter1d(R[p].astype(float),1.2),E[np.arange(len(p)),p]
def bild(T,ziel,sp=4):
    from PIL import Image,ImageDraw
    B=[]
    for name,x,cyl,sg in T:
        y=resample_poly(x,1,20); fs=1200; n=220; h=max(1,len(y)//620); F=np.array([np.abs(np.fft.rfft(y[a:a+n]*np.hanning(n),1024)) for a in range(0,len(y)-n,h)]).T; G=20*np.log10(F+1e-5); G=np.clip((G-G.max()+55)/55,0,1); im=Image.fromarray((G[::-1]*255).astype('uint8')).convert('RGB').resize((500,360)); D=ImageDraw.Draw(im); D.text((4,4),name,fill=(255,255,0)); L=len(x)/FS
        for t,r,_ in sg:
            D.line([(a/L*500,360-b*cyl/120/600*360) for a,b in zip(t,r)],fill=(255,60,60))
        B.append(im)
    S=Image.new('RGB',(500*sp,360*((len(B)+sp-1)//sp)))
    for i,b in enumerate(B): S.paste(b,(i%sp*500,i//sp*360))
    S.save(ziel)
