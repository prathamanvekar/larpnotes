import sys,re,json,copy,math,random
from pathlib import Path
from collections import deque
sys.path.insert(0,'scripts')
import runpy
load=runpy.run_path('scripts/verify-dsa-examples.py')['load']
c,_=load('src/content/dsa')
out=Path('public/dsa');out.mkdir(parents=True,exist_ok=True)
def clean(v,depth=0):
 if depth>6:return '…'
 if v is None or isinstance(v,(str,bool,int)):return v
 if isinstance(v,float):return v if math.isfinite(v) else str(v)
 if isinstance(v,(list,tuple,deque,set)):
  return [clean(x,depth+1) for x in list(v)[:20]]
 if isinstance(v,dict):return {str(k) if isinstance(k,(str,int)) else '$terminal':clean(x,depth+1) for k,x in list(v.items())[:20]}
 if hasattr(v,'value'):return {'node':v.value,'next':getattr(getattr(v,'next',None),'value',None)}
 if hasattr(v,'tree'):return {'tree':clean(v.tree,depth+1)}
 if hasattr(v,'parent'):return {'parent':clean(v.parent,depth+1)}
 return None
sources={}
for p in Path('src/content/dsa').glob('*.md'):
 for i,block in enumerate(re.findall(r'```python\n([\s\S]*?)```',p.read_text(encoding='utf-8'))):sources[str(p)+f':block{i}']=block.splitlines()
catalogue={}
def trace(kind,title,n,fn,args,mode='array',context=None):
 frames=[]
 parameters=copy.deepcopy(args)
 linked=[]
 tree_ids={}
 if mode=='linked':
  node=parameters[0]
  while node and all(node is not old for old in linked):
   linked.append(node);node=node.next
 def record(frame,event,arg):
  if frame.f_code.co_filename not in sources or event not in ('line','return') or frame.f_code.co_name.startswith('<'):return record
  local={k:clean(v) for k,v in frame.f_locals.items() if k!='self' and not callable(v) and not k.startswith('_')}
  if 'self' in frame.f_locals:
   obj=frame.f_locals['self']
   if hasattr(obj,'__dict__'):
    local.update({k:clean(v) for k,v in vars(obj).items() if k in ['tree','parent','size','data','head','root','table','used']})
  depth=0;parent=frame.f_back
  while parent:
   if parent.f_code.co_filename in sources:depth+=1
   parent=parent.f_back
  line=sources[frame.f_code.co_filename][frame.f_lineno-1].strip()
  item={'vars':local,'operation':('Return '+str(clean(arg))) if event=='return' else 'Next: '+line,'function':frame.f_code.co_name,'depth':depth}
  if linked:item['links']=[[node.value,getattr(node.next,'value',None)] for node in linked]
  if mode=='bst':
   nodes,edges,labels,children=[],[],{},{}
   def identity(node):
    if id(node) not in tree_ids:tree_ids[id(node)]=len(tree_ids)
    return tree_ids[id(node)]
   def walk(node):
    if node is None:return
    uid=identity(node);nodes.append(uid);labels[uid]=node.value
    children[uid]=[identity(node.left) if node.left else None,identity(node.right) if node.right else None]
    for child in [node.left,node.right]:
     if child:edges.append([uid,identity(child)]);walk(child)
   walk(parameters[0])
   item['layout']={'nodes':nodes,'edges':edges,'labels':labels,'children':children}
   active=frame.f_locals.get('root')
   if active:item['vars']['active']=identity(active)
  if not frames or item!=frames[-1]:frames.append(item)
  return record
 random.seed(27)
 sys.settrace(record)
 try:result=c[n][fn](*parameters)
 finally:sys.settrace(None)
 frames.append({**(frames[-1] if frames else {'vars':{}}),'operation':'Complete. Result: '+str(clean(result)),'function':fn,'depth':0})
 scenario={'title':title,'mode':mode,'context':context or {},'frames':frames,'result':clean(result)}
 catalogue.setdefault(kind,[]).append(scenario)

trace('sieve','Sieve up to 16',2,'sieve',[16])
trace('sieve','Euclid: gcd(48,18)',2,'gcd',[48,18],'numbers')
trace('sieve','Modular exponentiation',2,'power_mod',[3,5,7],'bits')
trace('bits','Clear the lowest set bit',3,'count_bits',[13],'bits')
trace('bits','XOR cancels pairs',3,'single_number',[[4,1,4]],'bits')
trace('rotation','Rotate right by two',4,'rotate',[[1,2,3,4,5],2])
trace('kadane','Extend or restart',4,'kadane',[[-2,1,-3,4,-1,2,1]])
trace('kadane','All-negative input',4,'kadane',[[-5,-2,-7]])
trace('kmp','Overlapping matches',5,'kmp',['abababa','aba'],'string')
trace('kmp','Prefix fallback',5,'prefix_function',['ababaca'],'string')
trace('string-matching','Rolling hash',5,'rabin_karp',['ababa','aba'],'string')
trace('string-matching','Z-box reuse',5,'z_function',['aabcaabxaaaz'],'string')
for fn in ['bubble_sort','selection_sort','insertion_sort','merge_sort','quick_sort','heap_sort','counting_sort','radix_sort']:
 trace('sorting',fn.replace('_',' ').title(),6,fn,[[5,1,4,2,3]])
trace('binary-search','First occurrence of 2',7,'lower_bound',[[1,2,2,4,7],2])
trace('binary-search','Absent target 6',7,'lower_bound',[[1,2,2,4,7],6])
trace('binary-search','Rotated array',7,'rotated_search',[[4,5,6,1,2,3],2])
trace('binary-search','Search shipping capacity',7,'minimum_capacity',[[1,2,3,4,5],2])
trace('hashing','Two Sum: earlier keys',8,'two_sum',[[2,7,11,15],9])
trace('two-pointers','Opposite endpoints',9,'sorted_pair',[[1,2,4,7],6])
trace('two-pointers','Read and write positions',9,'compact_nonzero',[[0,2,0,3]])
trace('window','Fixed window sum',10,'max_window_sum',[[2,1,5,1,3],3])
trace('window','Shrink to remove duplicates',10,'longest_unique',['abcaeb'],'string')
trace('prefix','Build prefix sums',11,'prefix_sums',[[2,-1,4,3]])
trace('prefix','Range additions',11,'range_additions',[4,[(1,4,2),(2,3,1)]])
trace('recursion','Factorial call stack',12,'factorial',[5],'recursion')
trace('backtracking','Choose and undo combinations',13,'combinations',[4,2],'recursion')
trace('backtracking','N-Queens: reject attacking squares',13,'n_queens',[4],'queens')
Node=c[14]['Node'];head=Node(1,Node(2,Node(3)))
trace('linked-list','Reverse links',14,'reverse_list',[head],'linked',{'nodes':[1,2,3]})
trace('linked-list','Find the middle and detect no cycle',14,'cycle_entry',[head],'linked',{'nodes':[1,2,3]})
trace('monotonic-stack','Balanced brackets',15,'balanced',['([])'],'string')
trace('monotonic-stack','Resolve next greater indices',15,'next_greater',[[2,1,2,4]])
trace('queue','Expire and discard candidates',16,'window_max',[[1,3,-1,-3,5],3])
T=c[17]['TreeNode'];root=T(4,T(2,T(1),T(3)),T(6,T(5),T(7)))
tree={'nodes':[4,2,6,1,3,5,7],'edges':[[4,2],[4,6],[2,1],[2,3],[6,5],[6,7]]}
for order in ['preorder','inorder','postorder']:trace('tree-traversal',order.title(),17,'traversal',[root,order],'tree',tree)
trace('tree-traversal','Bottom-up diameter',17,'diameter',[root],'tree',tree)
trace('heap','Heap construction and extraction',6,'heap_sort',[[5,1,4,2,3]],'heap')
trace('heap','Retain Top-3',19,'top_k',[[5,1,7,7,2],3],'heap')
trace('heap','Balance median heaps',19,'running_medians',[[5,1,8,2]],'heap')
trace('greedy','Earliest-finish activity selection',21,'activities',[[(0,3),(1,2),(2,4),(3,5)]],'intervals')
trace('intervals','Merge closed intervals',22,'merge_intervals',[[(1,3),(2,4),(7,8)]],'intervals')
trace('intervals','Meeting-room sweep',22,'meeting_rooms',[[(0,3),(1,2),(3,4)]],'intervals')
g=[[1,2],[0,3],[0,3],[1,2],[]];graph={'nodes':[0,1,2,3,4],'edges':[[0,1],[0,2],[1,3],[2,3]]}
trace('graph-bfs','BFS layers',23,'bfs',[g,0],'graph',graph)
trace('graph-bfs','DFS reachability',23,'dfs',[g,0],'graph',graph)
trace('graph-bfs','Kahn: remove indegree-zero nodes',24,'topological',[[[1,2],[3],[3],[]]],'graph',{'nodes':[0,1,2,3],'edges':[[0,1],[0,2],[1,3],[2,3]],'directed':True})
weighted={'nodes':[0,1,2],'edges':[[0,1,4],[0,2,1],[2,1,2]],'directed':True}
trace('shortest-path','Dijkstra relaxation',24,'dijkstra',[[[(1,4),(2,1)],[],[(1,2)]],0],'graph',weighted)
trace('shortest-path','Bellman-Ford with negative edge',24,'bellman_ford',[3,[(0,1,4),(1,2,-2)],0],'graph',{'nodes':[0,1,2],'edges':[[0,1,4],[1,2,-2]],'directed':True})
trace('mst','Kruskal: accept only component joins',24,'kruskal',[3,[(4,0,1),(1,0,2),(2,2,1)]],'graph',{'nodes':[0,1,2],'edges':[[0,1,4],[0,2,1],[2,1,2]]})
trace('dp-table','LCS prefix dependencies',25,'lcs',['abc','ac'],'matrix')
trace('dp-table','Edit-distance rolling rows',25,'edit_distance',['horse','ros'],'matrix')
trace('dp-table','Grid paths around an obstacle',25,'grid_paths',[[[0,0,0],[0,1,0],[0,0,0]]],'matrix')
trace('dp-table','0/1 knapsack: capacities descend',25,'knapsack',[[(2,3),(3,4),(4,5)],5])
trace('dp-table','LIS tails',25,'lis_length',[[3,1,4,2,5]])
trace('dp-table','Nonadjacent choices',25,'nonadjacent',[[2,7,9,3,1]])
trace('dp-table','Stock holding state',25,'stock_profit',[[7,1,5,3,6,4]])
trace('segment-tree','Build bottom-up sums',26,'SegmentTree',[[2,1,4,3]],'heap')
trace('hashing','Separate chaining: 1,5,9 collide',8,'chained_buckets',[[1,5,9]],'hash')
def probing_demo():
 table=c[8]['LinearSet']()
 for key in [1,5,9]:table.add(key)
 return 9 in table
c[8]['probing_demo']=probing_demo
trace('hashing','Linear probing and doubling capacity',8,'probing_demo',[],'hash')
T2=c[18]['TreeNode'];bst=T2(4,T2(2,T2(1),T2(3)),T2(6,T2(5),T2(7)))
trace('bst-rotation','BST search for 5',18,'bst_search',[bst,5],'bst')
trace('bst-rotation','Insert a new leaf 8',18,'bst_insert',[bst,8],'bst')
trace('bst-rotation','Delete leaf 1',18,'bst_delete',[bst,1],'bst')
trace('bst-rotation','Delete a node with two children',18,'bst_delete',[bst,2],'bst')

trace('matrix','Spiral boundaries',4,'spiral',[[[1,2,3],[4,5,6],[7,8,9]]],'matrix')
trace('shortest-path','Floyd-Warshall intermediate vertices',24,'floyd_warshall',[3,[(0,1,4),(1,2,-2)]],'matrix')
trace('mst','Prim crossing edges',24,'prim_forest',[[[(1,4),(2,1)],[(0,4),(2,2)],[(0,1),(1,2)]]],'graph',{'nodes':[0,1,2],'edges':[[0,1,4],[0,2,1],[2,1,2]]})
trace('graph-bfs','Strongly connected components',24,'strongly_connected',[[[1],[0,2],[]]],'graph',{'nodes':[0,1,2],'edges':[[0,1],[1,0],[1,2]],'directed':True})
trace('dp-table','Unbounded knapsack: capacities ascend',25,'unbounded_knapsack',[[(2,3),(3,4)],5])
trace('dp-table','Matrix-chain partition costs',25,'matrix_chain',[[10,30,5,60]],'matrix')
def fenwick_demo():
 tree=c[26]['Fenwick'](4)
 for i,x in enumerate([2,1,4,3]):tree.add(i,x)
 tree.add(2,3)
 return tree.prefix(3)
c[26]['fenwick_demo']=fenwick_demo
trace('fenwick','Point additions and prefix query',26,'fenwick_demo',[],'array')
def segment_demo():
 tree=c[26]['SegmentTree']([2,1,4,3]);tree.update(2,7)
 return tree.query(1,4)
c[26]['segment_demo']=segment_demo
trace('segment-tree','Replace a point and query [1,4)',26,'segment_demo',[],'heap')
def trie_demo():
 t=c[20]['Trie']()
 for word in ['cat','car','dog']:t.insert(word)
 return t.search('car')
c[20]['trie_demo']=trie_demo
trace('trie','Insert words, then search car',20,'trie_demo',[],'trie',{'words':['cat','car','dog']})
catalogue['growth']=[{'title':'Operation counts, not elapsed time','mode':'growth','context':{},'frames':[{'vars':{'n':n},'operation':f'n = {n}: compare growth as input size increases','function':'growth','depth':0} for n in range(1,17)],'result':16}]
# Actual link changes for an AVL-style right rotation, without height metadata.
rotation=[{'nodes':[3,2,1],'edges':[[3,2],[2,1]]},{'nodes':[2,1,3],'edges':[[2,1],[2,3]]}]
catalogue.setdefault('bst-rotation',[]).append({'title':'Right rotation: left-left imbalance','mode':'tree','context':rotation[0],'frames':[{'vars':{'node':{'node':3}},'operation':'Before: 3 has left child 2, which has left child 1.','function':'rotate_right','depth':0},{'vars':{'node':{'node':2}},'layout':rotation[1],'operation':'After: 2 becomes root; 1 stays left, 3 becomes right. Inorder stays 1,2,3.','function':'rotate_right','depth':0}],'result':[1,2,3]})
# Each independent JSON file is fetched only when its figure is visible.
for scene in catalogue['segment-tree']:scene['context']['oneBased']=True
for kind,scenarios in catalogue.items():
 (out/f'{kind}.json').write_text(json.dumps(scenarios,separators=(',',':')),encoding='utf-8')
Path('src/data/dsa-traces.json').write_text(json.dumps(catalogue,separators=(',',':')),encoding='utf-8')
print(len(catalogue),'figure groups;',sum(map(len,catalogue.values())),'executed scenarios')
