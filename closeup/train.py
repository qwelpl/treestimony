"""Trains the close-up reader from the log reader. About two thirds of what it sees are photos of core pieces
from Zenodo record 7981462 and one third are strips cut from the pine discs, without the 18 test trees.
python closeup/train.py MINUTES OUT.pt START.pt TILES_FOLDER PINES.pkl"""
import sys, os, glob, pickle, time; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../ml'))
from net import *
torch.set_num_threads(4);rng=np.random.default_rng(5);RO=64;mins=float(sys.argv[1]);out=sys.argv[2]
def tiles():
    T=[]
    for f in sorted(glob.glob(sys.argv[4] + '/*.npz')):
        z=np.load(f,allow_pickle=True);im=z['im'];h,w=im.shape[:2];X=[];p=0
        if im.std()<5: continue
        for nm,n in zip(z['names'],z['n']):
            q=z['pts'][p:p+n];p+=n
            if 'RingBndy' not in nm or np.ptp(q[:,1])<np.ptp(q[:,0]): continue
            m=np.zeros((h,w),'u1');cv2.fillPoly(m,[q.round().astype('i4')],1);c=m.sum(1);x=np.where(c>0,(m*np.arange(w)).sum(1)/np.maximum(c,1),np.nan)+.5
            ok=np.isfinite(x)
            if ok.sum()>h*.25: X.append(np.interp(np.arange(h),np.where(ok)[0],x[ok]))
        if not X: continue
        X=np.array(X);X=X[np.argsort(np.nanmean(X,1))];g=im.mean(2);d=[]
        for x in X:
            ys=np.where(np.isfinite(x))[0];
            for y in ys[::6]:
                a=int(x[y]);
                if 8<=a<w-8: d.append(g[y,a-7:a-1].mean()-g[y,a+2:a+8].mean())
        s=np.mean(d) if d else 0
        if s>0: im=im[:,::-1];X=w-X[::-1]      # the dark late wood ends a ring, so it belongs on the inner side
        T.append((im.copy(),X,abs(s)))
    return T
def seg_tile(T,n,step):
    im,X,_=T[rng.integers(len(T))];h,w=im.shape[:2];bh=int(rng.integers(min(h-1,70),min(h,360)));y=int(rng.integers(0,h-bh+1));m=max(4,round(w*9.83/step))
    a=cv2.resize(im[y:y+bh],(m,RO),interpolation=cv2.INTER_AREA).astype('f4')/255;ys=np.clip(y+((np.arange(RO)+.5)/RO*bh).astype(int),0,h-1);r=X[:,ys]*m/w
    if rng.random()<.5: a=a[::-1];r=r[:,::-1]
    k=np.ones((RO,m),'f4');k[:,:3]=0;k[:,-3:]=0;return a,r,k,np.ones((RO,m),'f4'),False
def disc(D,step):
    n,im,P,p=D[rng.integers(len(D))];ext=max(np.hypot(*(q-p).T).max() for q in P)*rng.uniform(1.02,1.25);wd=rng.uniform(.06,.35);t0=rng.uniform(0,6.28);sg=rng.choice([-1,1])
    R=int(rng.uniform(300,900));t=t0+sg*np.linspace(-wd,wd,RO);r=(np.arange(R)+.5)/R*ext
    # straight strip: parallel lines, not rays
    c,s=np.cos(t0),np.sin(t0);off=np.linspace(-1,1,RO)*wd*ext*.35*sg;mx=(p[0]+c*r[None]-s*off[:,None]).astype('f4');my=(p[1]+s*r[None]+c*off[:,None]).astype('f4')
    a=cv2.remap(cv2.GaussianBlur(im,(0,0),max(.01,ext/R*.4)) if ext/R>1.5 else im,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).astype('f4')/255
    rr=[]
    for q in P:
        d=q-p;al=d@np.array([c,s]);ac=(d@np.array([-s,c]));ok=al>0;al,ac=al[ok],ac[ok];v=np.full(RO,np.nan)
        if len(al)>3:
            i=np.argsort(ac);ac,al=ac[i],al[i];inn=(off>=ac[0])&(off<=ac[-1]);v[inn]=np.interp(off[inn],ac,al)
        rr.append(v/ext*R)
    rr=np.array(rr);rr=rr[np.argsort(np.nan_to_num(np.nanmean(rr,1),nan=-1))];g=np.arange(R)+.5;last=np.nanmax(rr,0);last=np.where(np.isfinite(last),last,R);w=(g<last[:,None]).astype('f4');k=np.ones((RO,R),'f4');k[:,:int(R*.12)]=0
    if n.startswith('u1'): k*=(g<last[:,None]+2)
    return a,rr,k,w,True
def aug(x):
    if rng.random()<.35:
        f=rng.uniform(.35,.9);x=cv2.resize(cv2.resize(x,(int(Rr*f),RO),interpolation=cv2.INTER_AREA),(Rr,RO),interpolation=cv2.INTER_LINEAR)
    x=np.clip(x,0,1)**rng.uniform(.6,1.6);x=x*rng.uniform(.75,1.25,3)*rng.uniform(.7,1.2)
    if rng.random()<.3: x=x*.3+x.mean(2,keepdims=True)*.7
    if rng.random()<.3: x=x+cv2.resize(rng.normal(0,rng.uniform(.02,.1),(RO,24,1)).astype('f4'),(Rr,RO))[...,None]
    if rng.random()<.35: # saw or sanding marks
        a=rng.uniform(0,3.14);y_,x_=np.mgrid[:RO,:Rr];x=x+rng.uniform(.01,.08)*np.sin((np.cos(a)*x_+np.sin(a)*y_*3)/rng.uniform(1.5,8)+rng.normal(0,.8,(RO,1)))[...,None]
    if rng.random()<.35: x=cv2.GaussianBlur(x.astype('f4'),(0,0),rng.uniform(.4,1.4))
    x=x+rng.normal(0,rng.uniform(0,.05),x.shape);return np.clip(x,0,1.2).astype('f4')
def sample(T,D):
    A_=np.zeros((RO,0,3),'f4');Y=np.zeros((RO,0),'f4');K=Y.copy();W=Y.copy();KW=Y.copy();step=np.exp(rng.uniform(np.log(18),np.log(90)))
    while A_.shape[1]<Rr:
        a,r,k,w,pine=(disc(D,step) if rng.random()<.35 else seg_tile(T,0,step));m=a.shape[1];g=np.arange(m)+.5;y=np.zeros((RO,m),'f4')
        for q in r: y=np.maximum(y,np.nan_to_num(np.exp(-((g-np.asarray(q)[:,None])/1.5)**2/2)))
        A_=np.concatenate([A_,a],1);Y=np.concatenate([Y,y],1);K=np.concatenate([K,k],1);W=np.concatenate([W,w],1);KW=np.concatenate([KW,k if pine else k*.15],1)
    o=rng.integers(0,A_.shape[1]-Rr+1);s=np.s_[:,o:o+Rr];return aug(A_[s]),Y[s],W[s],K[s],KW[s]
if __name__=='__main__':
    T=tiles();D=[(n,im,P,center(n,P,p)) for n,im,P,p in pickle.load(open(sys.argv[5],'rb')) if not n.startswith('u4') or n.startswith('u4/T0')];print(len(T),len(D),np.mean([t[2] for t in T]),flush=True)
    net=Net();net.load_state_dict(torch.load(sys.argv[3]));net=net.to(memory_format=torch.channels_last);opt=torch.optim.AdamW(net.parameters(),2e-3,weight_decay=1e-3);t0=time.time();i=0;L=[]
    while (t:=(time.time()-t0)/60/mins)<1:
        for g in opt.param_groups: g['lr']=2.5e-3*min(1,(i+1)/100)*(.5+.5*np.cos(np.pi*t))+1e-5
        b=[sample(T,D) for _ in range(8)];f=lambda j:torch.tensor(np.stack([v[j] for v in b]));x=f(0).permute(0,3,1,2).contiguous(memory_format=torch.channels_last)-.5;y,m,k,kw=f(1),f(2),f(3),f(4);o=net(x)
        l=(Fn.binary_cross_entropy_with_logits(o[:,0],y,reduction='none')*(1+7*y)*k).mean()+.3*(Fn.binary_cross_entropy_with_logits(o[:,1],m,reduction='none')*kw).mean()
        opt.zero_grad();l.backward();nn.utils.clip_grad_norm_(net.parameters(),2);opt.step();L.append(l.item());i+=1
        if i%100==0: print(i,round((time.time()-t0)/60,1),round(np.mean(L[-100:]),4),flush=True);torch.save(net.state_dict(),out)
    torch.save(net.state_dict(),out);print('done')
