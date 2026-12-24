import sys,pickle,json,base64; from spur import *; from quellen import Q
from concurrent.futures import ProcessPoolExecutor
def phase(x,t,f,bws=(6,9,12)):
    T=np.arange(len(x))/FS; F=np.interp(T,t,f); ph=2*np.pi*np.cumsum(F)/FS
    for bw in bws:
        z=x*np.exp(-1j*ph); s=butter(2,bw/(FS/2),output='sos'); z=sosfiltfilt(s,z.real)+1j*sosfiltfilt(s,z.imag); ph=ph+np.unwrap(np.angle(z))
    return ph/2/np.pi,F
def eins(k):
    i,c,zug,S=Q[k]; X=lade(i); O=[]
    for a,b,lo,hi,pa in S:
        t,r,g=spur(X[int(a*FS):int(b*FS)],c,lo,hi,halb=.35 if c!=4 else .1,**pa); x=X[int(a*FS):int(b*FS)]; ph,F=phase(x,t,r*c/120)
        ph=np.maximum.accumulate(ph); n0=int(np.ceil(ph[0])); q=np.arange(n0,int(ph[-1])-c,c); m=np.interp(q,ph,np.arange(len(x))); m=m[(m>0)&(m<len(x)-2)]; T=np.diff(m); rpm=120*FS/np.maximum(T,1); soll=np.interp((m[:-1]+m[1:])/2,np.arange(len(x)),F)*120/c
        # Güte: Tiefton benachbarter Spiele muss sich gleichen
        tp=sosfiltfilt(butter(3,min(.9,900/(FS/2)),output='sos'),x); P=np.linspace(0,1,128,endpoint=False); Z=np.array([np.interp(m[j]+P*T[j],np.arange(len(x)),tp) for j in range(len(T))]); Z=(Z-Z.mean(1,keepdims=True)); Z/=Z.std(1,keepdims=True)+1e-9; gl=np.r_[(Z[1:]*Z[:-1]).mean(1),1]; gl=np.minimum(gl,np.r_[1,gl[:-1]])
        ok=(np.abs(np.log(rpm/soll))<.09)&(np.r_[0,np.abs(np.diff(np.log(rpm)))]<.09)
        O.append(dict(a=a,m=m,rpm=rpm,ok=ok,gl=gl,x=x,t=t,r=r))
    return k,c,zug,O,X
if __name__=='__main__':
    with ProcessPoolExecutor(4) as P: R=list(P.map(eins,sys.argv[1:] or Q))
    pickle.dump([(k,c,z,O) for k,c,z,O,X in R],open('schnitt.pkl','wb'))
    bild([(k,X,c,[(o['t']+o['a'],o['r'],0) for o in O]) for k,c,z,O,X in R],'spur3.png',6)
    for k,c,z,O,X in R: print(k.ljust(10),' '.join(f"{len(o['ok'])} Spiele, gut {o['ok'].mean()*100:.0f}%, gleich {np.median(o['gl']):.2f}, {o['rpm'][o['ok']].min():.0f}-{o['rpm'][o['ok']].max():.0f} |" for o in O if o['ok'].any()))
