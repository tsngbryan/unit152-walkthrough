# finds the spaces on a scanned bookcase where things can stand: x0,x1,floor,clear height (metres, before scaling)
import json,sys,numpy as np
for k in sys.argv[1:]:
    P=json.load(open(f'raw/{k}.json'));V=np.concatenate([np.array(p['p']).reshape(-1,3) for p in P]);T=[];o=0
    for p in P:T.append(np.array(p['i']).reshape(-1,3)+o);o+=len(p['p'])//3
    T=np.concatenate(T);lo,hi=V.min(0),V.max(0);V=V-[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2];S=hi-lo
    A,B,C=V[T[:,0]],V[T[:,1]],V[T[:,2]];nx=128;ny=int(nx*S[1]/S[0]);out=np.zeros((ny,nx),bool)
    # cut the model at several depths: a cell is filled if any triangle passes near it there
    xs=(np.arange(nx)+.5)/nx*S[0]-S[0]/2
    def down(z):
        res=[]
        for x in xs:
            d=(B[:,2]-C[:,2])*(A[:,0]-C[:,0])+(C[:,0]-B[:,0])*(A[:,2]-C[:,2]);d=np.where(abs(d)<1e-12,1e-12,d)
            a=((B[:,2]-C[:,2])*(x-C[:,0])+(C[:,0]-B[:,0])*(z-C[:,2]))/d;b=((C[:,2]-A[:,2])*(x-C[:,0])+(A[:,0]-C[:,0])*(z-C[:,2]))/d;c=1-a-b
            m=(a>=0)&(b>=0)&(c>=0);res.append(np.sort((a*A[:,1]+b*B[:,1]+c*C[:,1])[m]))
        return res
    R=[down(z*S[2]) for z in(-.2,0,.25)];spans=[]
    for i,x in enumerate(xs):
        occ=np.zeros(1000,bool)
        for r in R:
            for j in range(0,len(r[i])-1,2):occ[int(r[i][j]/S[1]*990):int(r[i][j+1]/S[1]*990)+1]=1
            for y in r[i]:occ[int(y/S[1]*990)]=1
        f=[];p=None;ys=np.where(occ)[0]
        for a,b in zip(ys,list(ys[1:])+[1400]):
            if (b-a)/990*S[1]>.12:f.append((round(a/990*S[1],2),round((b-a)/990*S[1],2)))
        spans.append(f)
    bays=[];open_=[]
    for i,x in enumerate(xs):
        n=[]
        for y,h in spans[i]:
            q=next((o for o in open_ if abs(o[2]-y)<.025 and abs(o[3]-h)<.04),None)
            if q:q[1]=x;n.append(q)
            else:q=[x,x,y,h];bays.append(q);n.append(q)
        open_=n
    print(k,[round(float(s),2) for s in S],[[round(float(v),3) for v in b] for b in bays if b[1]-b[0]>.12])
