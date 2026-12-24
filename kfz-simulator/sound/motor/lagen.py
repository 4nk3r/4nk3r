"""Lange Abschnitte mit fast gleicher Drehzahl suchen"""
import pickle,numpy as np; R=pickle.load(open('schnitt.pkl','rb')); ZYL={'gt500a':8}
def fenster(o,spann=.26,mind=.6,frei=.35):
    m=o['m']; t=m[:-1]/24000; T=np.diff(m)/24000; r=np.log(o['rpm']); w=np.maximum(3,(.35/T).astype(int)); g=np.array([np.average(r[max(0,i-w[i]//2):i+w[i]//2+1]) for i in range(len(r))]); W=[]; n=len(r); j=0
    for i in range(n):
        j=i; lo=hi=g[i]
        while j<n and o['ok'][j]:
            l,h=min(lo,g[j]),max(hi,g[j])
            if h-l>spann: break
            lo,hi=l,h; j+=1
        if j-i>=8 and m[j]/24000-t[i]>=mind: W.append((m[j]/24000-t[i],i,j,np.exp((lo+hi)/2),hi-lo))
    W.sort(reverse=True); A=[]
    for w in W:
        if all(min(w[2],a[2])-max(w[1],a[1])<frei*min(w[2]-w[1],a[2]-a[1]) for a in A): A.append(w)
    return sorted(A,key=lambda a:a[3]),g
if __name__=='__main__':
    for k,c,z,O in R: print(k.ljust(10),ZYL.get(k,c),' '.join(f"{a[3]:.0f}/{a[0]:.1f}s" for o in O for a in fenster(o)[0]))
