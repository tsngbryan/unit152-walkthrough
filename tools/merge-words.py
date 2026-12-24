# settles a merge conflict word by word, because many lines here are very long. When both sides added something at one spot, both are kept: read what it prints.
# python3 tools/merge-words.py <files with conflicts>; then npm run build
import re,subprocess,sys,tempfile
T=tempfile.mkdtemp()
for p in sys.argv[1:]:
    f=[]
    for n in (2,1,3):
        s=subprocess.run(['git','show',f':{n}:{p}'],capture_output=True,text=True).stdout
        t=re.findall(r'\n|[ ]+|\w+|[^\w\s]+',s); q=f'{T}/wm{n}'; open(q,'w').write('\n'.join('¶' if x=='\n' else x for x in t)+'\n'); f.append(q)
    r=subprocess.run(['git','merge-file','-p','--diff3',*f],capture_output=True,text=True)
    o=r.stdout
    if not o: print(p,r.stderr);continue
    if r.returncode:
        for m in re.finditer(r'<<<<<<<.*?>>>>>>>[^\n]*',o,re.S): print(p,'CONFLICT',repr(m.group(0).replace('\n','')[:700]))
        # both added at the same place: keep both, ours first, when the base is empty
        def fix(m):
            a,b,c=m.group(1),m.group(2),m.group(3)
            return a+c if not b.strip() else m.group(0)
        o=re.sub(r'<<<<<<<[^\n]*\n(.*?)\|\|\|\|\|\|\|[^\n]*\n(.*?)=======\n(.*?)>>>>>>>[^\n]*\n',fix,o,flags=re.S)
        if '<<<<<<<' in o: print(p,'STILL OPEN');continue
    out=''.join('\n' if x=='¶' else x for x in o[:-1].split('\n'))
    open(p,'w').write(out); print(p,'ok')
