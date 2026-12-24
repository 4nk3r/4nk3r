import pickle,numpy as np; from lagen import *; FS=24000
for k,c,z,O in R:
    zf=ZYL.get(k,c); L=[]
    for o in O:
        A,g=fenster(o,spann=.12,mind=.45,frei=.6)
        for a in A:
            m=o['m'][a[1]:a[2]+1]; c_=np.interp(np.arange(int(m[0]),int(m[-1])),m,np.arange(len(m))); x_=o['x'][int(m[0]):int(m[0])+len(c_)]; v=[]
            for h in (1,2): n_=int(.12*FS); d_=np.convolve(x_*np.exp(-2j*np.pi*c_*zf*h),np.ones(n_)/n_,'valid'); q_=np.abs(d_); v.append((q_.mean(),np.std(20*np.log10(q_/q_.mean()+1e-3))))
            L.append((a[3],a[0],sum(p*q for p,q in v)/sum(p for p,q in v)))
    L.sort(); print(k.ljust(9),zf,' '.join(f"{r:.0f}({r*zf/120:.0f}Hz)/{l:.1f}s/{s:.1f}" for r,l,s in L))
