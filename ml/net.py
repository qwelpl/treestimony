import torch,torch.nn as nn,torch.nn.functional as Fn,numpy as np,cv2
A,Rr,PAD=256,768,16
def cb(i,o): return nn.Sequential(nn.Conv2d(i,o,3,padding=1,bias=False),nn.BatchNorm2d(o),nn.ReLU(True))
class Net(nn.Module):
    """polar photo (angle x radius) in, two maps out: ring boundary, inside the wood"""
    def __init__(s,c=(12,24,40,64,80)):
        super().__init__();s.d=nn.ModuleList();i=3
        for o in c: s.d.append(nn.Sequential(cb(i,o),cb(o,o)));i=o
        s.u=nn.ModuleList([cb(c[k]+c[k-1],c[k-1]) for k in range(len(c)-1,0,-1)]);s.o=nn.Conv2d(c[0],2,1)
    def forward(s,x):
        k=[]
        for j,d in enumerate(s.d):
            if j: x=Fn.max_pool2d(x,2)
            x=d(x);k.append(x)
        for j,u in enumerate(s.u): x=u(torch.cat([Fn.interpolate(x,scale_factor=2,mode='nearest'),k[-2-j]],1))
        return s.o(x)
POW=.75   # the second look gives the thin outer rings more room
def polar(im,p,ext,rot=0,A=A,flip=False,pw=1):
    """ext is how far to look, one number or one per direction"""
    t=(np.arange(A)/A*2*np.pi+rot)*(-1 if flip else 1);ext=np.broadcast_to(np.asarray(ext,float),(A,));r=((np.arange(Rr)+.5)/Rr)**pw*ext[:,None]
    mx=(p[0]+np.cos(t)[:,None]*r).astype('f4');my=(p[1]+np.sin(t)[:,None]*r).astype('f4')
    k=ext.mean()/Rr
    if k>1.5: im=cv2.GaussianBlur(im,(0,0),k*.4)
    return cv2.remap(im,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
def radii(P,p,rot=0,A=A,flip=False):
    t=((np.arange(A)/A*2*np.pi+rot)*(-1 if flip else 1))%(2*np.pi);o=[]
    for q in P:
        d=q-p;a=np.arctan2(d[:,1],d[:,0])%(2*np.pi);i=np.argsort(a);o.append(np.interp(t,a[i],np.hypot(*d.T)[i],period=2*np.pi))
    o=np.array(o);return o[np.argsort(o.mean(1))]
def center(n,P,p):
    if n.startswith('u1'):
        a=min(P,key=lambda q:np.hypot(*(q-q.mean(0)).T).mean());return a.mean(0)
    return p
def wrap(x): return np.concatenate([x[-PAD:],x,x[:PAD]])
