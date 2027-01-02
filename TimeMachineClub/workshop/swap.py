import sys,re      # swap.py <file> <blocks>: replaces whole shots. blocks start with a line "#### name"
f,b=sys.argv[1:3]; L=open(f).read().split('\n'); B=re.split(r'^#### (\w+)\n',open(b).read(),flags=re.M)[1:]
for n,t in zip(B[::2],B[1::2]):
    a=next(i for i,l in enumerate(L) if re.match(r"if S == '%s':"%n,l)); e=next((i for i in range(a+1,len(L)) if L[i] and not L[i].startswith(' ')),len(L)); L[a:e]=t.rstrip('\n').split('\n'); print(n,'ok')
open(f,'w').write('\n'.join(L))
