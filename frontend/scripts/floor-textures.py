"""Procedurally draw the nine 2.4 m material samples, independent of reference photos."""
import cv2
import numpy as np
from pathlib import Path
out=Path(__file__).resolve().parent.parent/'public/floors'
rng=np.random.default_rng(14)
n=768
y,x=np.mgrid[0:n,0:n]
def field(w,h):
    return cv2.resize(rng.normal(size=(h,w)),(n,n),interpolation=cv2.INTER_CUBIC)
bases=['e4d9cb','d1b9a1','b77d4b','dbc9ac','c1a587','797774','dacfc1','939599','82877f']
for k,hexcode in enumerate(bases):
    color=np.array(list(bytes.fromhex(hexcode)),float)
    variation=field(12,12)*3+field(n,n)*2
    if k in (2,3,4):
        row=n//12
        offset=(y//row*128)%(n//2)
        variation+=field(28,380)*5+field(8,150)*5+field(3,40)*5
        variation+=rng.normal(0,9,(12,2))[y//row,((x+offset)%(n))//384]
        variation[(y%row<2)|((x+offset)%384<2)]-=32
    if k in (0,1):
        t=x*.014+y*.021+field(5,5)*.7+field(25,25)*.08+field(100,100)*.025
        variation+=(np.sin(t)*8-55*np.exp(-np.abs(np.sin(t))*23)+18*np.exp(-np.abs(np.sin(t+.08))*15))*(.3 if k==0 else 1)
    if k==7:
        variation+=field(440,440)*26+field(180,180)*11+field(n,n)*18
    if k in (5,8):
        variation+=field(54,54)*4+field(7,7)*6
    rgb=color+variation[:,:,None]
    if k==6:
        for i in range(4200):
            a,b=rng.integers(n,size=2)
            r=rng.integers(2,10)
            col=rng.choice(['62554e','938679','f6efdf','ba8b70','aaa99d'])
            cv2.fillConvexPoly(rgb,np.int32([[a-r,b],[a,b-r],[a+r,b+r//2],[a-r//2,b+r]]),tuple(bytes.fromhex(col)))
    if k in (0,1,5,8):
        w,h={0:(384,192),1:(384,384),5:(192,192),8:(256,192)}[k]
        rgb+=rng.normal(0,4,(n//h,n//w,1))[y//h,x//w]
        if k==8:
            rgb+=rng.choice([[0,0,0],[33,10,-18],[-28,-18,-6]],size=(4,3),axis=0)[y//h,x//w]
        rgb[(x%w<2)|(y%h<2)]*=.68
    cv2.imwrite(str(out/f'texture-{k}.webp'),np.uint8(np.clip(rgb[:,:,::-1],0,255)),[cv2.IMWRITE_WEBP_QUALITY,85])
