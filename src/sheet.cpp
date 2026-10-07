#include <bits/stdc++.h>
using namespace std;

/* ===================== ARRAYS / STRINGS ===================== */

// Use: sorted array, find pair/triplet with target sum. 
bool twoPointerPairSum(vector<int>& a, int target){
    sort(a.begin(), a.end());
    int l=0, r=a.size()-1;
    while(l<r){
        int s=a[l]+a[r];
        if(s==target) return true;
        s<target ? l++ : r--;
    }
    return false;
}

// Use: fixed-size window aggregate (max sum of size k)
int slidingWindowFixed(vector<int>& a, int k){
    int sum=0;
    for(int i=0;i<k;i++) sum+=a[i];
    int best=sum;
    for(int i=k;i<(int)a.size();i++){
        sum += a[i]-a[i-k];
        best=max(best,sum);
    }
    return best;
}

// Use: variable window (longest substring without repeat chars)
int slidingWindowVariable(string s){
    unordered_map<char,int> last;
    int best=0, start=0;
    for(int i=0;i<(int)s.size();i++){
        if(last.count(s[i]) && last[s[i]]>=start) start=last[s[i]]+1;
        last[s[i]]=i;
        best=max(best,i-start+1);
    }
    return best;
}

// Use: many range-sum queries on static array -> O(1) per query
vector<int> buildPrefix(vector<int>& a){
    vector<int> p(a.size()+1,0);
    for(int i=0;i<(int)a.size();i++) p[i+1]=p[i]+a[i];
    return p;
}
int rangeSum(vector<int>& p, int l, int r){ return p[r+1]-p[l]; } // inclusive

// Use: many range-update, single final read (e.g. add v to [l,r] many times)
vector<int> diffArray(int n){ return vector<int>(n+1,0); }
void rangeUpdate(vector<int>& d, int l, int r, int v){ d[l]+=v; d[r+1]-=v; }
vector<int> applyDiff(vector<int>& d){
    vector<int> res(d.size()-1);
    int cur=0;
    for(int i=0;i<(int)res.size();i++){ cur+=d[i]; res[i]=cur; }
    return res;
}

// Use: frequency count / existence check / grouping in O(1) avg
unordered_map<int,int> freqCount(vector<int>& a){
    unordered_map<int,int> m;
    for(int x:a) m[x]++;
    return m;
}

/* ===================== LINKED LISTS ===================== */

struct ListNode{ int val; ListNode* next; ListNode(int v):val(v),next(nullptr){} };

// Use: find middle, detect cycle, find kth-from-end
ListNode* findMiddle(ListNode* head){
    ListNode *slow=head,*fast=head;
    while(fast && fast->next){ slow=slow->next; fast=fast->next->next; }
    return slow;
}

// Use: reverse whole list or sublist
ListNode* reverseList(ListNode* head){
    ListNode* prev=nullptr;
    while(head){
        ListNode* nxt=head->next;
        head->next=prev;
        prev=head;
        head=nxt;
    }
    return prev;
}

// Use: detect cycle + find cycle start node (Floyd's)
ListNode* detectCycle(ListNode* head){
    ListNode *slow=head,*fast=head;
    while(fast && fast->next){
        slow=slow->next; fast=fast->next->next;
        if(slow==fast){
            slow=head;
            while(slow!=fast){ slow=slow->next; fast=fast->next; }
            return slow; // cycle start, nullptr means no cycle found earlier
        }
    }
    return nullptr;
}

/* ===================== TREES ===================== */

struct TreeNode{ int val; TreeNode *left,*right; TreeNode(int v):val(v),left(nullptr),right(nullptr){} };

// Use: explore all paths / subtree computations
void dfsPreorder(TreeNode* root, vector<int>& out){
    if(!root) return;
    out.push_back(root->val);
    dfsPreorder(root->left,out);
    dfsPreorder(root->right,out);
}

// Use: level-order / shortest path in unweighted tree/graph
vector<vector<int>> bfsLevels(TreeNode* root){
    vector<vector<int>> res;
    if(!root) return res;
    queue<TreeNode*> q; q.push(root);
    while(!q.empty()){
        int sz=q.size(); vector<int> level;
        while(sz--){
            TreeNode* n=q.front(); q.pop();
            level.push_back(n->val);
            if(n->left) q.push(n->left);
            if(n->right) q.push(n->right);
        }
        res.push_back(level);
    }
    return res;
}

// Use: any bottom-up tree computation (height, diameter, sum)
int treeHeight(TreeNode* root){
    if(!root) return 0;
    return 1+max(treeHeight(root->left), treeHeight(root->right));
}

// Use: BST insert / search exploiting order property, O(log n) avg
TreeNode* bstInsert(TreeNode* root, int val){
    if(!root) return new TreeNode(val);
    if(val<root->val) root->left=bstInsert(root->left,val);
    else root->right=bstInsert(root->right,val);
    return root;
}
bool bstSearch(TreeNode* root, int val){
    if(!root) return false;
    if(root->val==val) return true;
    return val<root->val ? bstSearch(root->left,val) : bstSearch(root->right,val);
}

// Use: find lowest common ancestor of two nodes
TreeNode* lca(TreeNode* root, TreeNode* p, TreeNode* q){
    if(!root || root==p || root==q) return root;
    TreeNode* l=lca(root->left,p,q);
    TreeNode* r=lca(root->right,p,q);
    if(l && r) return root;
    return l ? l : r;
}
// LCA in BST (faster, uses order property)
TreeNode* lcaBST(TreeNode* root, int p, int q){
    while(root){
        if(p<root->val && q<root->val) root=root->left;
        else if(p>root->val && q>root->val) root=root->right;
        else return root;
    }
    return nullptr;
}

/* ===================== GRAPHS ===================== */
// adjacency list: vector<vector<pair<int,int>>> adj(n); // {neighbor, weight}

// Use: shortest path / connectivity in unweighted graph
vector<int> graphBFS(int src, vector<vector<int>>& adj){
    vector<int> dist(adj.size(),-1);
    queue<int> q; q.push(src); dist[src]=0;
    while(!q.empty()){
        int u=q.front(); q.pop();
        for(int v:adj[u]) if(dist[v]==-1){ dist[v]=dist[u]+1; q.push(v); }
    }
    return dist;
}

// Use: connectivity, path existence, cycle detection, backtracking on graphs
void graphDFS(int u, vector<vector<int>>& adj, vector<bool>& vis){
    vis[u]=true;
    for(int v:adj[u]) if(!vis[v]) graphDFS(v,adj,vis);
}

// Use: ordering with dependencies (DAG only), e.g. course schedule
vector<int> topoSortKahn(int n, vector<vector<int>>& adj){
    vector<int> indeg(n,0);
    for(int u=0;u<n;u++) for(int v:adj[u]) indeg[v]++;
    queue<int> q;
    for(int i=0;i<n;i++) if(indeg[i]==0) q.push(i);
    vector<int> order;
    while(!q.empty()){
        int u=q.front(); q.pop(); order.push_back(u);
        for(int v:adj[u]) if(--indeg[v]==0) q.push(v);
    }
    return order; // size<n means cycle exists
}

// Use: dynamic connectivity, cycle detection in undirected graph, Kruskal MST
struct DSU{
    vector<int> parent, rank_;
    DSU(int n):parent(n),rank_(n,0){ iota(parent.begin(),parent.end(),0); }
    int find(int x){ return parent[x]==x ? x : parent[x]=find(parent[x]); }
    bool unite(int a,int b){
        a=find(a); b=find(b);
        if(a==b) return false;
        if(rank_[a]<rank_[b]) swap(a,b);
        parent[b]=a;
        if(rank_[a]==rank_[b]) rank_[a]++;
        return true;
    }
};

// Use: shortest path, weighted graph, non-negative weights
vector<long long> dijkstra(int src, int n, vector<vector<pair<int,int>>>& adj){
    vector<long long> dist(n, LLONG_MAX);
    priority_queue<pair<long long,int>, vector<pair<long long,int>>, greater<>> pq;
    dist[src]=0; pq.push({0,src});
    while(!pq.empty()){
        auto [d,u]=pq.top(); pq.pop();
        if(d>dist[u]) continue;
        for(auto [v,w]:adj[u]){
            if(dist[u]+w<dist[v]){ dist[v]=dist[u]+w; pq.push({dist[v],v}); }
        }
    }
    return dist;
}

// Use: minimum cost to connect all nodes (Kruskal)
long long kruskalMST(int n, vector<array<int,3>>& edges /*{w,u,v}*/){
    sort(edges.begin(), edges.end());
    DSU dsu(n);
    long long cost=0;
    for(auto& e:edges) if(dsu.unite(e[1],e[2])) cost+=e[0];
    return cost;
}

/* ===================== ADVANCED ===================== */

// Use: k-largest/smallest, top-k, running median, priority scheduling
vector<int> kLargest(vector<int>& a, int k){
    priority_queue<int, vector<int>, greater<>> minHeap; // min-heap of size k
    for(int x:a){
        minHeap.push(x);
        if((int)minHeap.size()>k) minHeap.pop();
    }
    vector<int> res;
    while(!minHeap.empty()){ res.push_back(minHeap.top()); minHeap.pop(); }
    return res;
}

// Use: prefix matching, autocomplete, word search dictionaries
struct Trie{
    struct Node{ Node* ch[26]={}; bool end=false; };
    Node* root=new Node();
    void insert(const string& w){
        Node* cur=root;
        for(char c:w){ int i=c-'a'; if(!cur->ch[i]) cur->ch[i]=new Node(); cur=cur->ch[i]; }
        cur->end=true;
    }
    bool search(const string& w){
        Node* cur=root;
        for(char c:w){ int i=c-'a'; if(!cur->ch[i]) return false; cur=cur->ch[i]; }
        return cur->end;
    }
};

// Use: next greater/smaller element, histogram max rectangle, span problems
vector<int> nextGreaterElement(vector<int>& a){
    int n=a.size();
    vector<int> res(n,-1);
    stack<int> st; // indices, decreasing values
    for(int i=0;i<n;i++){
        while(!st.empty() && a[st.top()]<a[i]){ res[st.top()]=a[i]; st.pop(); }
        st.push(i);
    }
    return res;
}

// Use: answer is monotonic over a range (min feasible / max feasible value)
bool feasible(int x){ /* problem-specific check */ return true; }
int binarySearchOnAnswer(int lo, int hi){
    while(lo<hi){
        int mid=lo+(hi-lo)/2;
        if(feasible(mid)) hi=mid; else lo=mid+1;
    }
    return lo;
}

// Use: explore all combinations/permutations/subsets with pruning
void backtrackSubsets(vector<int>& a, int idx, vector<int>& cur, vector<vector<int>>& res){
    if(idx==(int)a.size()){ res.push_back(cur); return; }
    backtrackSubsets(a, idx+1, cur, res); // exclude
    cur.push_back(a[idx]);
    backtrackSubsets(a, idx+1, cur, res); // include
    cur.pop_back();
}
void permute(vector<int>& a, int idx, vector<vector<int>>& res){
    if(idx==(int)a.size()){ res.push_back(a); return; }
    for(int i=idx;i<(int)a.size();i++){
        swap(a[idx],a[i]);
        permute(a, idx+1, res);
        swap(a[idx],a[i]);
    }
}

// Use: optimal substructure + overlapping subproblems (min/max/count ways)
int fibMemo(int n, vector<int>& memo){
    if(n<=1) return n;
    if(memo[n]!=-1) return memo[n];
    return memo[n]=fibMemo(n-1,memo)+fibMemo(n-2,memo);
}
// 0/1 knapsack
int knapsack(vector<int>& wt, vector<int>& val, int W){
    int n=wt.size(); 

    vector<vector<int>> dp(n+1, vector<int>(W+1,0));
   // loop intregation of the code...  
    for(int i=1;i<=n;i++)
        for(int w=0;w<=W;w++){
            dp[i][w]=dp[i-1][w];
            if(wt[i-1]<=w) dp[i][w]=max(dp[i][w], dp[i-1][w-wt[i-1]]+val[i-1]);
        }
    return dp[n][W];
}

int main(){ return 0; }