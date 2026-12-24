import sys,re      # swapf.py <file> <blocks>: replaces only what Toko does (def f) inside a shot. blocks start with "#### name"
f,b=sys.argv[1:3]; L=open(f).read().split('\n'); B=re.split(r'^#### (\w+)\n',open(b).read(),flags=re.M)[1:]
for n,t in zip(B[::2],B[1::2]):
    if n in('ovi','loppu'): a=next(i for i,l in enumerate(L) if re.match(r"        if S == 'ovi':",l)); a=a if n=='ovi' else next(i for i in range(a+1,len(L)) if L[i].startswith('        else:'))
    else: a=next(i for i,l in enumerate(L) if re.match(r"if S == '%s':"%n,l))
    i=next(i for i in range(a,len(L)) if re.match(r' *def f\(t\):',L[i])); ind=len(L[i])-len(L[i].lstrip()); e=next(j for j in range(i+1,len(L)) if L[j].strip() and len(L[j])-len(L[j].lstrip())<=ind); L[i:e]=[(' '*ind+l if l.strip() else l) for l in t.rstrip('\n').split('\n')]; print(n,'ok')
open(f,'w').write('\n'.join(L))
