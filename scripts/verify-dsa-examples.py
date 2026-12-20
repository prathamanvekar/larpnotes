"""Execute each independent chapter, then test implementations against small oracles."""
from pathlib import Path
import re,random,itertools,collections
def load(folder):
    chapters={}
    blocks=0
    for p in sorted(Path(folder).glob('[0-9]*.md')):
        ns={}
        for i,code in enumerate(re.findall(r'```python\n([\s\S]*?)```',p.read_text(encoding='utf-8'))):
            exec(compile(code,str(p)+f':block{i}', 'exec'),ns)
            blocks+=1
        chapters[int(p.name[:2])]=ns
    return chapters,blocks
def verify(folder):
    c,blocks=load(folder)
    rng=random.Random(27)
    checks=0
    for n in range(9):
        for _ in range(20):
            a=[rng.randrange(-5,6) for _ in range(n)]
            for name in ['bubble_sort','selection_sort','insertion_sort','merge_sort','quick_sort','heap_sort']:
                assert c[6][name](a.copy())==sorted(a),(name,a)
                checks+=1
            positive=[abs(x) for x in a]
            for name in ['counting_sort','radix_sort']:
                assert c[6][name](positive)==sorted(positive);checks+=1
            for target in range(-6,7):
                ordered=sorted(a)
                expected=sum(x<target for x in ordered)
                assert c[7]['lower_bound'](ordered,target)==expected;checks+=1
            if a:
                expected=max(sum(a[i:j]) for i in range(n) for j in range(i+1,n+1))
                assert c[4]['kadane'](a)==expected;checks+=1
                for k in range(1,n+1):
                    assert c[16]['window_max'](a,k)==[max(a[i:i+k]) for i in range(n-k+1)];checks+=1
            if n:
                st=c[26]['SegmentTree'](a);fw=c[26]['Fenwick'](n)
                for i,x in enumerate(a):fw.add(i,x)
                for left in range(n+1):
                    for right in range(left,n+1):
                        assert st.query(left,right)==sum(a[left:right])
                        assert fw.prefix(right)-fw.prefix(left)==sum(a[left:right]);checks+=2
    for n in range(7):
        for chars in itertools.product('ab',repeat=n):
            text=''.join(chars)
            for pattern in ['','a','b','ab','aa','aba']:
                expected=[i for i in range(len(text)+1) if text.startswith(pattern,i)]
                for name in ['kmp','rabin_karp']:
                    assert c[5][name](text,pattern)==expected;checks+=1
    for a,b in [('',''),('ab','ba'),('abc','abc')]:
        assert c[25]['edit_distance'](a,b)==c[25]['edit_distance'](b,a);checks+=1
    table=c[8]['LinearSet']();expected=set()
    root=None;keys=set()
    def inorder(node):
        return inorder(node.left)+[node.value]+inorder(node.right) if node else []
    for _ in range(150):
        key=rng.randrange(-20,21);table.add(key);expected.add(key)
        assert all((x in table)==(x in expected) for x in range(-21,22));checks+=43
        if rng.randrange(2):root=c[18]['bst_insert'](root,key);keys.add(key)
        else:root=c[18]['bst_delete'](root,key);keys.discard(key)
        assert inorder(root)==sorted(keys);checks+=1
    for _ in range(20):
        n=5;edges=[(u,v,rng.randrange(7)) for u in range(n) for v in range(n) if u!=v and rng.randrange(3)==0]
        graph=[[] for _ in range(n)]
        for u,v,w in edges:graph[u].append((v,w))
        assert c[24]['dijkstra'](graph,0)==c[24]['bellman_ford'](n,edges,0)[0]==c[24]['floyd_warshall'](n,edges)[0];checks+=1
    print(f'{folder}: {blocks} Python blocks executed; {checks} oracle comparisons passed')
    return c
if __name__=='__main__':
    verify('knowledge/data-structures-and-algorithms')
    if list(Path('src/content/dsa').glob('*.md')):verify('src/content/dsa')
