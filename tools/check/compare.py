# lists the pictures and states that differ between two output folders
import sys,os,numpy as np
from PIL import Image
a,b=sys.argv[1:3];n=0
for f in sorted(os.listdir(a)):
    if not os.path.exists(b+'/'+f): 
        continue
    if f.endswith('.json'):
        s=open(a+'/'+f).read()==open(b+'/'+f).read()
        if not s: print('STATE DIFF',f)
        n+=1;continue
    A,B=[np.asarray(Image.open(d+'/'+f).convert('RGB')).astype(int) for d in(a,b)]
    d=np.abs(A-B).max(2);n+=1
    if (d>12).mean()>1e-4: print(f, 'px>12: %.4f%%'%((d>12).mean()*100),'max',d.max())
print(n,'compared')
