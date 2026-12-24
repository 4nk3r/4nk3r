"""Rechenspiele packen: Klang angleichen, Pegel glätten, mu-law, je Quelle eine Datei js/ton/<name>.js"""
import pickle,json,base64,os,sys; from spur import *; from quellen import Q
R=pickle.load(open('schnitt.pkl','rb')); Z=sys.argv[1]; os.makedirs(Z,exist_ok=True); META={e['id']:(e['id'],'',e['t'],e['by'],'cc0' if e['lic'][:3]=='CC0' else 'by') for e in json.load(open('../ton_quellen.json'))}
BM=np.array([40,80,160,320,640,1280,2560,5120,9000.]); BE=[(28,56),(56,113),(113,226),(226,452),(452,905),(905,1810),(1810,3620),(3620,7240),(7240,11800)]
def baender(x): A=np.abs(np.fft.rfft(x))**2; f=np.fft.rfftfreq(len(x),1/FS); return np.array([10*np.log10(A[(f>=a)&(f<b)].sum()/A.sum()+1e-7) for a,b in BE])
V={k:np.concatenate([o['x'] for o in O]) for k,c,z,O in R}; B={k:baender(x) for k,x in V.items()}; diesel={'master','bmwd0','bmwd1','bmwd2','dheck','lkwus','lkwrus','jcb','zetor'}
ziel={d:np.median([B[k] for k in B if (k in diesel)==d],0) for d in (True,False)}; print('Ziel Otto',ziel[False].round(),'Diesel',ziel[True].round()); ges=0; quel=[]
for k,c,zug,O in R:
    d=np.clip((ziel[k in diesel]-B[k])*.5,-7,7); d[-1]=min(d[-1],0); d[-2]=min(d[-2],4)
    # Bandbreite der Aufnahme entscheidet über die Abtastrate
    fs=24000 if B[k][-2]>-34 else 16000; L=[]; M=[]; pos=0; n=0
    for o in O:
        x=o['x']; X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/FS); x=np.fft.irfft(X*10**(np.interp(np.log2(np.maximum(f,20)),np.log2(BM),d)/20),len(x))
        m=o['m']; T=np.diff(m); lp=max(int(np.median(T)*3),2400); e=np.sqrt(np.convolve(x**2,np.ones(lp)/lp,'same'))+1e-5; x=x*.16/e
        ok=o['ok']&((o['gl']>-.3)|True); i=0; r=np.log(o['rpm']); r=np.convolve(np.pad(r,3,mode='edge'),np.ones(7)/7,'valid')
        while i<len(ok):
            if not ok[i]: i+=1; continue
            j=i
            while j<len(ok) and ok[j]: j+=1
            if j-i>=4:
                a=int(max(0,m[i]-80)); b=int(min(len(x),m[j]+80)); y=x[a:b]
                if fs!=FS: y=resample_poly(y,2,3)
                q=fs/FS; mk=[(v-a)*q+pos for v in m[i:j+1]]; up=[int(np.sign(r[min(v+1,len(r)-1)]-r[max(v-1,0)])*(abs(r[min(v+1,len(r)-1)]-r[max(v-1,0)])>.006)) for v in range(i,j)]
                M.append([round(mk[0],1)]+[round(v,1) for v in np.diff(mk)]); M[-1]={'m':M[-1],'u':''.join('-0+'[u+1] for u in up)}; L.append(y); pos+=len(y); n+=j-i
            i=j
    if n<12: print(k,'zu kurz'); continue
    y=np.concatenate(L); y=np.clip(y,-1,1); u=np.sign(y)*np.log1p(255*np.abs(y))/np.log(256); b=np.round((u+1)*127.5).astype('uint8').tobytes(); s=json.dumps(dict(z=c,fs=fs,zug=zug,s=M,d=base64.b64encode(b).decode()),separators=(',',':')); i=Q[k][0]; me=META.get(i) or ['']*7
    open(f'{Z}/{k}.js','w').write(f"/* {me[2]} von {me[3]}, {'CC0' if me[4]=='cc0' else 'CC BY 3.0'}, https://freesound.org/s/{i}/ */\n(globalThis.KFZ.TON=globalThis.KFZ.TON||{{}}).{k}={s};\n"); ges+=len(s); quel.append(dict(n=k,id=i,t=me[2],by=me[3],lic='CC0 1.0' if me[4]=='cc0' else 'CC BY 3.0',u=f'https://freesound.org/s/{i}/'))
    print(k.ljust(10),fs,len(M),'Läufe',n,'Spiele','%.1f s'%(len(y)/fs),'%d kB'%(len(s)//1024),'Anhebung',d.round().astype(int))
json.dump(quel,open('quellen.json','w'),ensure_ascii=False,indent=1); print('gesamt %.1f MB'%(ges/1e6))
