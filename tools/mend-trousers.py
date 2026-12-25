"""Mends the trousers in people/*.bin after tools/build-people.py: the colour areas there cut a strip off one inner thigh, which then showed as a dark patch on anyone who sat down. Run once from the repository after building those figures: python3 tools/mend-trousers.py"""
import json,struct,io
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
CUT={'woman':.712,'chair':.712,'tall':.72,'child':.72,'cook':.72}
for n,cut in CUT.items():
    fn=f'people/{n}.bin';b=open(fn,'rb').read();l=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+l]);at=8+l;get=lambda r:b[at+r[0]:at+r[0]+r[1]]
    q=next(q for q in h['parts'] if q['k']=='legs');im=Image.open(io.BytesIO(get(q['t']))).convert('RGB');S=im.width
    uv=np.frombuffer(get(q['uv']),'<u2').reshape(-1,2)/65535*S;ix=np.frombuffer(get(q['i']),'<u2').reshape(-1,3);best=None
    for flip in(0,1):
        m=Image.new('L',(S,S));d=ImageDraw.Draw(m)
        for t in ix:d.polygon([(uv[k][0],S-uv[k][1] if flip else uv[k][1]) for k in t],fill=255)
        a=np.array(m)>0;low=a[S//2:].mean()
        if best is None or low>best[0]:best=(low,m,flip)
    m=np.array(best[1].filter(ImageFilter.MaxFilter(9)))>0;a=np.array(im);c=int(cut*S)-3;xs=np.arange(c,min(S,c+90));out=a.copy();ys=np.arange(int(.6*S)-2,S)
    src=a[np.ix_(ys,2*c-1-xs)];mk=m[np.ix_(ys,xs)];o=out[np.ix_(ys,xs)];o[mk]=src[mk];out[np.ix_(ys,xs)]=o
    buf=io.BytesIO();Image.fromarray(out).save(buf,'WEBP',quality=80,method=6);new=buf.getvalue()
    old=tuple(q['t']);blob=io.BytesIO();seen={};shared=[p['k'] for p in h['parts'] if tuple(p['t'])==old]
    def put(r):
        k=tuple(r)
        if k not in seen:
            d=new if k==old else get(r);blob.write(b'\0'*(-blob.tell()%4));seen[k]=[blob.tell(),len(d)];blob.write(d)
        return seen[k]
    for p in h['parts']:
        for k,v in p.items():
            if isinstance(v,list) and len(v)==2 and all(isinstance(x,int) for x in v):p[k]=put(v)
            elif k not in('k','c','ms','m') and not isinstance(v,(str,int,float)):print('??',n,k,str(v)[:60])
    H=json.dumps(h,separators=(',',':')).encode();H+=b' '*(-(8+len(H))%4);open(fn,'wb').write(b[:4]+struct.pack('<I',len(H))+H+blob.getvalue());print(n,'flip',best[2],shared,mk.sum(),len(b),8+len(H)+blob.tell(),sorted(h['parts'][0].keys()))
