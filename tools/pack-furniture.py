# packs a simplified scan into one small file: 16-bit geometry and WebP pictures
import json,sys,io,struct,numpy as np,os
from PIL import Image,ImageFilter
from skimage.color import rgb2lab
Image.MAX_IMAGE_PIXELS=None
# reference colour of what a palette may repaint, and how far from it still counts
T=dict(sofa4=[('#84542a',40)],sofa5=[('#a8620f',34)],sofa6=[('#e4e6e4',12)],sofa7=[('#bdad9f',20)],sofa8=[('#2f3e34',14)],sofa9=[('#10283f',20)],sofa10=[('#94782c',34)],sofa11=[('#ccc0b4',12)],shelf1=[('#b39a7c',40)],shelf2=[('#d9bd8c',34)],shelf3=[('#6a3717',48)],shelf4=[('#a3864c',44)],shelf5=[('#eaeae8',16)],shelf6=[('#3f3324',30)],sofa3=[('#845a28',34)],arm2=[('#a35626',40)],coffeeR2=[('#9a744c',46)],bed3=[('#7a4522',40)],bean=[('#62c81e',60)],arm=[('#969696',24)],bed=[('#7a3a10',42)],bed2=[('#24524a',26)],chair=[('#e3d6ce',14)],coffee=[('#c9a268',40)],coffeeR=[('#a06a2a',48)],console=[('#37332d',14)],dchair=[('#b5752c',48)],dchair2=[('#0b3a5c',26)],desk=[('#b37a52',36)],dresser=[('#a98462',26)],night=[('#a98462',26)],gchair=[('#999a9e',18)],lounge=[('#4e525c',17)],pendant=[('#6e6e6e',10),('#c0c0c0',10)],pouf=[('#cdb9a5',18)],sideboard=[('#7a481a',34)],sofa=[('#e3d5c0',16)],sofa2=[('#30423f',18)],stool=[('#5f615c',22)],table=[('#a08056',40)],vase=[('#e8e8e8',12)])
SZ=dict(sofa4=1024,sofa5=1024,sofa6=1024,sofa7=1024,sofa8=1024,sofa9=1024,sofa10=1024,sofa11=1024,shelf1=1024,shelf3=1024,sofa3=1024,bed3=1024,sofa=1024,sofa2=1024,bed=1024,bed2=1024,sideboard=1024,table=1024,coffee=1024,coffeeR=1024,desk=1024)
BIG=set(SZ)
# pieces listed in pieces.txt: their picture size comes from there, and the colour to repaint is found on the piece itself
AUTO={}
for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'pieces.txt')):
    k,_,_,z=l.split();AUTO[k]=1;SZ[k]=int(z)
PLAIN=('clock','basket','lantern','heater','dehum','pac','deskfan','bin','steps','shoer','sconce','pend')
# the colour that covers most of the surface (beds: apart from the white sheets), and how widely it varies
def mainColour(P,im,bed):
    v=np.array(P['p']).reshape(-1,3);u=np.array(P['u']).reshape(-1,2);t=np.array(P['i']).reshape(-1,3);r=np.random.default_rng(1)
    A=np.linalg.norm(np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]),axis=1);q=r.choice(len(t),20000,p=A/A.sum());w=r.dirichlet((1,1,1),20000)
    c=(u[t[q]]*w[...,None]).sum(1)%1;a=np.asarray(im.convert('RGB'),float)/255;h,z=a.shape[:2];L=rgb2lab(a[(c[:,1]*(h-1)).astype(int),(c[:,0]*(z-1)).astype(int)].reshape(1,-1,3))[0]
    if bed:L=L[~((L[:,0]>78)&(np.hypot(L[:,1],L[:,2])<9))]
    S=L*[.5,1,1];C=S[r.choice(len(S),5)]
    for _ in range(25):
        n=((S[:,None]-C)**2).sum(2).argmin(1);C=np.array([S[n==i].mean(0) if (n==i).any() else C[i] for i in range(5)])
    n=((S[:,None]-C)**2).sum(2).argmin(1);m=C[np.bincount(n,minlength=5).argmax()]
    # shades of one cloth fall into several groups: count the neighbours in
    near=np.linalg.norm(S-m,axis=1);sel=near<16;m=np.median(S[sel],0);d=np.linalg.norm(S[sel]-m,axis=1);return m/[.5,1,1],float(np.clip(np.percentile(d,96)*1.35,13,34))
hexc=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],float)/255
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,1)**(1/2.4)-.055)
def webp(im,q,**k): b=io.BytesIO();im.save(b,'WEBP',quality=q,method=6,**k);return b.getvalue()
# a hanging lamp keeps its shape; only its long cable is made shorter, so that it fits under a home ceiling
def shorten(P,want):
    V=[np.array(p['p']).reshape(-1,3) for p in P];a=np.concatenate(V);lo,hi=a.min(0),a.max(0);y=a[:,1]-lo[1];H=hi[1]-lo[1];mid=(lo+hi)/2;r=np.hypot(a[:,0]-mid[0],a[:,2]-mid[2]);cap=H-.13
    body=y[(r>.05)&(y<cap)];y0=body.max() if len(body) else H*.5;long=cap-y0
    if H<=want or long<.05:return
    f=max(.12,(long-(H-want))/long)
    for p,v in zip(P,V):t=v[:,1]-lo[1];v[:,1]=lo[1]+np.where(t<=y0,t,np.where(t<cap,y0+(t-y0)*f,y0+long*f+t-cap));p['p']=v.reshape(-1).tolist()
def pack(k,out,center=True):
    P=json.load(open(f'raw/{k}.json'))
    if k in('pend5','pend7','pend9','pend10','pend3'):shorten(P,.95)
    allp=np.concatenate([np.array(p['p']).reshape(-1,3) for p in P]);lo,hi=allp.min(0),allp.max(0);off=np.array([(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2])
    blob=b'';H=dict(size=[round(float(v),4) for v in hi-lo],parts=[])
    def put(b):
        nonlocal blob
        while len(blob)%4:blob+=b'\0'
        o=[len(blob),len(b)];blob+=b;return o
    for ix,p in enumerate(P):
        v=np.array(p['p']).reshape(-1,3)-off;n=np.array(p['n']).reshape(-1,3);u=np.array(p['u']).reshape(-1,2);u=u-np.floor(u.min(0));us=float(max(1,u.max()));i=np.array(p['i'])
        s=float(np.abs(v).max())/32767;q=dict(s=s,us=us,p=put(np.round(v/s).astype('<i2').tobytes()),n=put(np.round(n*127).astype('i1').tobytes()),uv=put(np.round(u/us*65535).astype('<u2').tobytes()),i=put(i.astype('<u2').tobytes()),rough=1)
        assert len(v)<65536
        f=f'raw/{k}-{ix}-';b=Image.open(f+'b');alpha=p['alpha']=='MASK' or (p['alpha']=='BLEND' and k!='gchair');sz=SZ.get(k,512);b=b.convert('RGBA' if alpha else 'RGB').resize((sz,sz),Image.LANCZOS)
        if alpha:q['cut']=1;q['b']=put(webp(b,72,alpha_quality=70))
        elif (k in T or k in AUTO and not k.startswith(PLAIN)) and ix==0:
            a=np.asarray(b,float)/255;L=rgb2lab(a);m=np.zeros(a.shape[:2])
            for h,r in [(rgb2lab(hexc(h).reshape(1,1,3)),r) for h,r in T[k]] if k in T else [mainColour(p,b,k.startswith('bed'))]:d=np.linalg.norm((L-h)*[.5,1,1],axis=2);m=np.maximum(m,np.clip((r-d)/(r*.25)+.5,0,1))
            m=np.asarray(Image.fromarray((m*255).astype('u1')).filter(ImageFilter.MedianFilter(5)),float)/255
            y=(lin(a)*[.2126,.7152,.0722]).sum(2);w=m>.5;mean=(y[w].mean() if w.any() else .5);g=srgb(np.clip(y/mean*.42,0,1));rgb=a*(1-m[...,None])+g[...,None]*m[...,None]
            q['tint']=1;q['cov']=round(float(w.mean()),2);q['mean']=['#%02x%02x%02x'%tuple(int(c*255) for c in np.median(a[w],0))][0] if w.any() else None
            q['b']=put(webp(Image.fromarray((np.dstack([rgb,.5+.5*m])*255).round().astype('u1'),'RGBA'),80,alpha_quality=60))
        else:q['b']=put(webp(b,78))
        if os.path.exists(f+'n') and not alpha:q['nm']=put(webp(Image.open(f+'n').convert('RGB').resize((512,512),Image.LANCZOS),70))
        if os.path.exists(f+'r'):
            r=np.asarray(Image.open(f+'r').convert('RGB').resize((128,128)),float)/255;q['rough']=round(float(np.median(r[...,1])),2);q['metal']=round(float(np.mean(r[...,2])),2)
            if r[...,2].max()>.4 and r[...,2].std()>.1 or r[...,1].std()>.12:q['r']=put(webp(Image.open(f+'r').convert('RGB').resize((256,256),Image.LANCZOS),70))
        H['parts'].append(q)
    h=json.dumps(H,separators=(',',':')).encode();h+=b' '*(-len(h)%4)
    open(out,'wb').write(b'FUR1'+struct.pack('<I',len(h))+h+blob);print(k,H['size'],len(h)+len(blob)>>10,'KB',[(q.get('cov'),q.get('mean'),q['rough'],q.get('metal'),bool(q.get('r'))) for q in H['parts']])
os.makedirs('out',exist_ok=True)
for k in sys.argv[1:]:pack(k,f'out/{k}.bin')
