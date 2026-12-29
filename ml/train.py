"""Trains the ring reader. Usage: python ml/train.py u4/T6 32 WORKDIR [START.pt]
The first argument is the group of test trees held back, u4 for all of them or u4/T2, u4/T4 or u4/T6 for one.
The six T0 trees are never tested on. Each reader in ml/folds held back one group, and web/rings.onnx is the T6 one.
WORKDIR/data/cache.pkl comes from ml/prepare.py. The shipped model was trained in rounds, each starting from the one before.
Every earlier round held back all 18 test trees, so no reader ever learned from the trees it is tested on."""
import sys,pickle,time
from net import *
torch.set_num_threads(4);test=sys.argv[1];mins=float(sys.argv[2]);WORK=sys.argv[3];rng=np.random.default_rng(3)
D=[(n,im,P,center(n,P,p)) for n,im,P,p in pickle.load(open(WORK+'/data/cache.pkl','rb')) if not n.startswith(test) or n.startswith('u4/T0')]
print(len(D),flush=True);TAG=test.replace('/','_')
C={k:sum(d[0][:2]==k for d in D) for k in ('u1','u2','u4')};PR=np.array([{'u1':.2,'u2':.25,'u4':.55}[d[0][:2]]/C[d[0][:2]] for d in D])   # photos like the test ones are drawn most
def sample():
    n,im,P,p=D[rng.choice(len(D),p=PR/PR.sum())];ext=max(np.hypot(*(q-p).T).max() for q in P)*rng.uniform(1.0,1.9) if rng.random()<.6 else np.hypot(*(max(P,key=lambda q:np.ptp(q))-p).T).mean()*rng.uniform(.95,1.2)
    in0=min(np.hypot(*(q-p).T).min() for q in P);p=p+rng.normal(0,1,2)*min(in0*.3,8)
    rot=rng.uniform(0,6.28);fl=rng.random()<.5
    pw=1
    if rng.random()<.72:   # the second look: every direction reaches just past the bark
        pw=POW;e=radii([max(P,key=lambda q:np.ptp(q))],p,rot,flip=fl)[0];w=np.cos(np.arange(A)/A*6.2832*rng.integers(1,6)+rng.uniform(0,6))*rng.uniform(0,.025);ext=e*(1.05+w+rng.normal(0,.012))
    x=polar(im,p,ext,rot,flip=fl,pw=pw).astype('f4')/255;r=(np.clip(radii(P,p,rot,flip=fl)/ext,0,3))**(1/pw)*Rr
    g=np.arange(Rr)+.5;y=np.zeros((A,Rr),'f4')
    for q in r: y=np.maximum(y,np.exp(-((g-q[:,None])/1.8)**2/2))
    m=(g<r[-1][:,None]).astype('f4')
    # UruDendro1 leaves out the half-grown last ring, so nothing past its last line is known
    k=np.ones((A,Rr),'f4') if not n.startswith('u1') else (g<r[-1][:,None]+3).astype('f4')
    if n.startswith('u2') and rng.random()<.6:
        dark=(x.max(2)<.22)&(g>r[-1][:,None]*1.0+4);x[dark]=x[dark]*rng.uniform(.3,1)+rng.uniform(0,.85,3).astype('f4')
    x=np.clip(x,0,1)**rng.uniform(.6,1.6);x=x*rng.uniform(.75,1.25,3)*rng.uniform(.7,1.2)
    if rng.random()<.3: x=x*.3+x.mean(2,keepdims=True)*.7
    if rng.random()<.5: x=x*(1+rng.uniform(0,.35)*np.sin(np.arange(A)/A*6.283+rng.uniform(0,6))[:,None,None])
    if rng.random()<.35: x=cv2.GaussianBlur(x,(0,0),rng.uniform(.4,1.6))
    x=x+rng.normal(0,rng.uniform(0,.05),x.shape)
    if rng.random()<.4:
        for _ in range(3): a=rng.integers(A);b=rng.integers(Rr);x[a:a+rng.integers(2,20),b:b+rng.integers(10,150)]*=rng.uniform(.2,1.5)
    x=np.clip(x,0,1.2).astype('f4')
    return [wrap(v) for v in (x,y,m,k)]
net=Net();
if len(sys.argv)>4: net.load_state_dict(torch.load(sys.argv[4]))
net=net.to(memory_format=torch.channels_last);opt=torch.optim.AdamW(net.parameters(),2e-3,weight_decay=1e-3);t0=time.time();i=0;L=[]
while (t:=(time.time()-t0)/60/mins)<1:
    for g in opt.param_groups: g['lr']=2.5e-3*min(1,(i+1)/100)*(.5+.5*np.cos(np.pi*t))+1e-5
    b=[sample() for _ in range(4)];x=torch.tensor(np.stack([v[0] for v in b])).permute(0,3,1,2).contiguous(memory_format=torch.channels_last)-.5
    y=torch.tensor(np.stack([v[1] for v in b]));m=torch.tensor(np.stack([v[2] for v in b]));k=torch.tensor(np.stack([v[3] for v in b]));o=net(x)
    w=1+7*y;l=(Fn.binary_cross_entropy_with_logits(o[:,0],y,reduction='none')*w*k).mean()+.3*(Fn.binary_cross_entropy_with_logits(o[:,1],m,reduction='none')*k).mean()
    opt.zero_grad();l.backward();nn.utils.clip_grad_norm_(net.parameters(),2);opt.step();L.append(l.item());i+=1
    if i%100==0: print(i,round((time.time()-t0)/60,1),round(np.mean(L[-100:]),4),flush=True);torch.save(net.state_dict(),f'{WORK}/m_{TAG}.pt')
torch.save(net.state_dict(),f'{WORK}/m_{TAG}.pt');print('done')
