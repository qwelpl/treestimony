import sys,pickle,time;sys.path.insert(0,'/tmp/ring/src')
from net import *
torch.set_num_threads(2);test=sys.argv[1];mins=float(sys.argv[2]);rng=np.random.default_rng(3)
D=[(n,im,P,center(n,P,p)) for n,im,P,p in pickle.load(open('/tmp/ring/data/cache.pkl','rb')) if not n.startswith(test) or test=='none']
print(len(D),flush=True)
def sample():
    n,im,P,p=D[rng.integers(len(D))];ext=max(np.hypot(*(q-p).T).max() for q in P)*rng.uniform(1.0,1.9) if rng.random()<.6 else np.hypot(*(max(P,key=lambda q:np.ptp(q))-p).T).mean()*rng.uniform(.95,1.2)
    in0=min(np.hypot(*(q-p).T).min() for q in P);p=p+rng.normal(0,1,2)*min(in0*.3,8)
    rot=rng.uniform(0,6.28);fl=rng.random()<.5
    x=polar(im,p,ext,rot,flip=fl).astype('f4')/255;r=radii(P,p,rot,flip=fl)/ext*Rr
    g=np.arange(Rr)+.5;y=np.zeros((A,Rr),'f4')
    for q in r: y=np.maximum(y,np.exp(-((g-q[:,None])/1.8)**2/2))
    m=(g<r[-1][:,None]).astype('f4')
    x=np.clip(x,0,1)**rng.uniform(.6,1.6);x=x*rng.uniform(.75,1.25,3)*rng.uniform(.7,1.2)
    if rng.random()<.3: x=x*.3+x.mean(2,keepdims=True)*.7
    if rng.random()<.5: x=x*(1+rng.uniform(0,.35)*np.sin(np.arange(A)/A*6.283+rng.uniform(0,6))[:,None,None])
    if rng.random()<.35: x=cv2.GaussianBlur(x,(0,0),rng.uniform(.4,1.6))
    x=x+rng.normal(0,rng.uniform(0,.05),x.shape)
    if rng.random()<.4:
        for _ in range(3): a=rng.integers(A);b=rng.integers(Rr);x[a:a+rng.integers(2,20),b:b+rng.integers(10,150)]*=rng.uniform(.2,1.5)
    x=np.clip(x,0,1.2).astype('f4')
    return [wrap(v) for v in (x,y,m)]
net=Net();net=net.to(memory_format=torch.channels_last);opt=torch.optim.AdamW(net.parameters(),2e-3,weight_decay=1e-3);t0=time.time();i=0;L=[]
while (t:=(time.time()-t0)/60/mins)<1:
    for g in opt.param_groups: g['lr']=3e-3*min(1,(i+1)/100)*(.5+.5*np.cos(np.pi*t))+1e-5
    b=[sample() for _ in range(4)];x=torch.tensor(np.stack([v[0] for v in b])).permute(0,3,1,2).contiguous(memory_format=torch.channels_last)-.5
    y=torch.tensor(np.stack([v[1] for v in b]));m=torch.tensor(np.stack([v[2] for v in b]));o=net(x)
    w=1+7*y;l=(Fn.binary_cross_entropy_with_logits(o[:,0],y,reduction='none')*w).mean()+.3*Fn.binary_cross_entropy_with_logits(o[:,1],m)
    opt.zero_grad();l.backward();nn.utils.clip_grad_norm_(net.parameters(),2);opt.step();L.append(l.item());i+=1
    if i%100==0: print(i,round((time.time()-t0)/60,1),round(np.mean(L[-100:]),4),flush=True);torch.save(net.state_dict(),f'/tmp/ring/m_{test}.pt')
torch.save(net.state_dict(),f'/tmp/ring/m_{test}.pt');print('done')
