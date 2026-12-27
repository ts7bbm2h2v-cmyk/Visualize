"""Bake the Cuba theatre textures.
Inputs (scratch): ESA WorldCover Sentinel-2 2021 composites, AWS Terrain Tiles (SRTM/ETOPO1), GSHHS coastline, NASA Blue Marble.
usage: bake.py <geo-dir> <out-dir> <target>   target: global | region | inc | hav | gtm | key | near
Each target writes <t>.jpg (colour), <t>_aux.jpg (R,G = slope east/north, B = land) and, except near/global, <t>_h.png (height, 16 bit in R,G)."""
import sys,json,math,pickle,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS=None
G,O,T=sys.argv[1:4]
def merc_sample(f,w,s,e,n,W,H,order=1):
    d=np.load(f);a=d['a'];z=int(d['z']);N=2**z
    lon=w+(np.arange(W)+.5)/W*(e-w);lat=n-(np.arange(H)+.5)/H*(n-s)
    x=((lon+180)/360*N-int(d['x0']))*256-.5; y=((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*N-int(d['y0']))*256-.5
    x=np.clip(x,0,a.shape[1]-1.001);y=np.clip(y,0,a.shape[0]-1.001)
    xi=x.astype(int);fx=(x-xi).astype(np.float32);yi=y.astype(int);fy=(y-yi).astype(np.float32)[:,None]
    A=a[yi][:,xi]*(1-fx)+a[yi][:,xi+1]*fx;B=a[yi+1][:,xi]*(1-fx)+a[yi+1][:,xi+1]*fx
    return A*(1-fy)+B*fy
def landmask(w,s,e,n,W,H):
    im=Image.new('L',(W,H),0);dr=ImageDraw.Draw(im)
    def ring(c,v): dr.polygon([((x-w)/(e-w)*W,(n-y)/(n-s)*H) for x,y in c],fill=v)
    for _,p in sorted(pickle.load(open(G+'/coast_f.pkl','rb')),key=lambda t:-t[0]):
        x0,y0,x1,y1=p.bounds
        if x1<w or x0>e or y1<s or y0>n: continue
        for q in getattr(p,'geoms',[p]):
            if q.geom_type!='Polygon': continue
            ring(q.exterior.coords,255)
    return np.asarray(im)>127
DEP=np.array([0,3,8,20,60,200,800,2000,4000,6500],float)
COL=np.array([[52,130,136],[38,108,122],[25,84,108],[18,66,96],[11,44,76],[8,33,63],[6,25,52],[4,18,41],[3,12,31],[2,8,22]],float)
LUT=np.stack([np.interp(np.linspace(0,np.sqrt(8000),4096),np.sqrt(DEP),COL[:,i]) for i in range(3)],-1).astype(np.float32)
def ocean(dep): return LUT[(np.sqrt(np.clip(dep,0,7999)).astype(np.float32)*(4095/np.sqrt(8000))).astype(np.uint16)]
def grade(A):   # reflectance -> display colour, haze removed, slightly cool and dense
    r=A.astype(np.float32)/10000.
    r=np.clip(r-np.array([.012,.018,.020],np.float32)[:,None,None],0,None)
    d=np.clip(r/.205,0,1)**.62
    l=(d*np.array([.3,.59,.11],np.float32)[:,None,None]).sum(0,keepdims=True)
    d=l+(d-l)*np.array([1.02,.92,.96],np.float32)[:,None,None]
    d=d*(.80+.24*d)
    return (d.transpose(1,2,0)*235)
def slope(h,w,s,e,n):
    H,W=h.shape; la=np.radians((s+n)/2); dy=(n-s)/H*111132; dx=(e-w)/W*111320*np.cos(la)
    gy,gx=np.gradient(h); return gx/dx,-gy/dy
def enc(g): return np.clip(127.5+127.5*np.sign(g)*np.sqrt(np.abs(g)),0,255)
def ao(h,px):   # sky openness from blurred height
    o=np.ones_like(h)
    for s in (px,px*4): o-=np.clip((nd.gaussian_filter(h,s)-h)/(s*110),0,.16)
    return o
def write(name,rgb,h,land,box,q,full=True):
    gx,gy=slope(h,*box); hs=1+np.clip((-gx*.8+gy*.6)*6,-.30,.42)*(~land)
    rgb=rgb*np.where(land,ao(h,3),hs)[...,None]
    Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)).save(f'{O}/{name}.jpg',quality=q,optimize=True,progressive=True,subsampling=2)
    lm=nd.gaussian_filter(land.astype(np.float32),.7)*255
    aux=np.stack([enc(gx),enc(gy),lm],-1).astype(np.uint8); im=Image.fromarray(aux)
    if im.width>4096: im=im.resize((4096,round(4096*im.height/im.width)),Image.LANCZOS)
    im.save(f'{O}/{name}_aux.jpg',quality=80,subsampling=0,optimize=True)
def heightpng(name,h,W,H):
    im=nd.zoom(nd.uniform_filter(h,max(1,h.shape[0]//H)),(H/h.shape[0],W/h.shape[1]),order=1)
    v=np.clip(im+12000,0,65535).astype(np.uint16)
    Image.fromarray(np.stack([v>>8,v&255,np.zeros_like(v)],-1).astype(np.uint8)).save(f'{O}/{name}_h.png',optimize=True)
def bluemarble(box,W,H):
    bm=Image.open(G+'/../pk/package/example/img/earth-blue-marble.jpg').convert('RGB'); w,s,e,n=box
    k=bm.width/360
    c=bm.transform((W,H),Image.EXTENT,((w+180)*k,(90-n)*k,(e+180)*k,(90-s)*k),Image.BICUBIC)
    a=np.asarray(c).astype(np.float32); return a
def bmgrade(a):
    l=a.mean(-1,keepdims=True); a=l+(a-l)*.85; return np.clip((a/255)**.86*255*.86,0,255)
if T=='global':
    W,H=4096,2048; h=merc_sample(G+'/dem4.npz',-180,-90,180,90,W,H); bm=bluemarble((-180,-90,180,90),W,H)
    # blue marble water test: dark, blue dominant
    water=(h<=0)&((bm[...,2]>bm[...,0]*1.05)|(bm.sum(-1)<70)); water=nd.binary_opening(water)
    h=nd.gaussian_filter(h,.6); rgb=np.where(water[...,None],ocean(np.clip(-h,60,None)),bmgrade(bm))
    lat=90-(np.arange(H)+.5)/H*180
    gx,gy=np.gradient(h)[1],-np.gradient(h)[0]; rgb*=(1+np.clip((-gx*.8+gy*.6)*6/9000,-.3,.4))[...,None]
    im=np.concatenate([np.clip(rgb,0,255)],-1).astype(np.uint8); Image.fromarray(im).save(O+'/global.jpg',quality=84,optimize=True,progressive=True)
    Image.fromarray(((~water)*255).astype(np.uint8)).resize((2048,1024),Image.LANCZOS).save(O+'/global_land.png',optimize=True); sys.exit()
if T=='region':
    box=(-89,16,-70,31); W=8192;H=round(W*15/19); S=np.load(G+'/s2_reg.npy',mmap_mode='r'); demf=G+'/dem9.npz'; q=80
    # resample 750 ppd -> 431 ppd
    A=np.stack([np.asarray(Image.fromarray(np.asarray(S[i]).astype(np.float32)).resize((W,H),Image.BOX)) for i in range(4)]); sm=2.2
else:
    D=json.load(open(G+'/details.json'))[T]; box=tuple(D[:4]); A=np.load(G+f'/s2_{T}.npy').astype(np.float32); H,W=A.shape[1:]
    demf=G+{'inc':'/dem_inc.npz','near':'/dem_inc.npz','hav':'/dem_hav.npz','gtm':'/dem_gtm.npz','key':'/dem9.npz'}[T]; q=80; sm=8 if T!='near' else 40
raw=merc_sample(demf,*box,W,H).astype(np.float32); A=A.astype(np.float32)
data=A[2]>0; data=nd.binary_erosion(data,iterations=2,border_value=1)
poly=landmask(*box,W,H)
ndwi=(A[1]-A[3])/(A[1]+A[3]+1)
wat=np.where(data,ndwi>.02,~poly)
if T=='region': wat|=(~poly)&(A[3]<900)
wat=nd.binary_opening(wat,iterations=1)
land=~wat
sea=~poly|((raw<1)&wat)
# depth always comes from the ETOPO1 levels (zoom 8); higher zooms carry no bathymetry
bw=max(1.5,W/(box[2]-box[0])/60*.55)
b8=merc_sample(G+'/dem8.npz',*box,W,H); f=8 if bw>12 else 1
b8=np.minimum(b8,-4.)[::f,::f]; b8=nd.gaussian_filter(b8,bw/f)
if f>1: b8=nd.zoom(b8,(H/b8.shape[0],W/b8.shape[1]),order=1)
h=np.where(land,np.maximum(raw,.4),np.where(poly,np.maximum(raw,.2),b8)); dep=np.clip(-b8,0,None)
g=grade(A[:3])
# optically shallow water: green reflectance above the deep-water baseline keeps the satellite colour
sig=np.clip((A[1]-1.25*A[3]-170)/560,0,1); sig=(sig*sig*(3-2*sig)).astype(np.float32); r={'region':7,'near':90,'inc':40}.get(T,30)
nearshore=nd.zoom(nd.distance_transform_edt(~land[::4,::4]).astype(np.float32)*4*(box[2]-box[0])/W*104,(H/len(range(0,H,4)),W/len(range(0,W,4))),order=1)[:H,:W]
sig*=np.maximum(np.clip((90-dep)/50,0,1),np.clip((3.2-nearshore)/1.2,0,1)); del nearshore
edge=1. if data.all() else np.clip(nd.distance_transform_edt(np.pad(data,1,constant_values=True))[1:-1,1:-1]/(r*3),0,1)
edge=np.float32(edge); clear=np.maximum(dep,70*(1-sig)**2); dep=dep+(clear-dep)*np.where(data,edge,0)
dc=ocean(dep); del clear,b8
wt=np.where(data,np.where(poly,1,sig*edge),0)
wc=g*np.array([.60,.84,.96],np.float32)*np.where(poly,.9,1)[...,None]
rgb=np.where(land[...,None],g,dc*(1-wt[...,None])+wc*wt[...,None])
# holes in the satellite mosaic over shallow banks: carry neighbouring satellite water colour across them
k=8; w8=(wat&data&(dep<60)).astype(np.float32)[::k,::k]; sg=34 if T=='region' else 60; sg=sg*W/8192/k*4
cov=nd.gaussian_filter(w8,sg); fil=np.stack([nd.gaussian_filter(rgb[::k,::k,i]*w8,sg)/(cov+1e-3) for i in range(3)]); cov=np.clip(cov*3.2,0,1)
up=lambda a: np.asarray(Image.fromarray(a.astype(np.float32)).resize((W,H),Image.BICUBIC))
hole=nd.gaussian_filter((~data).astype(np.float32),2.5 if T=='region' else 9); hole=hole*up(cov)*np.clip((45-dep)/30,0,1)*wat*.9
for i in range(3): rgb[...,i]+=(up(fil[i])-rgb[...,i])*hole
del hole
# dissolve the straight edges of the mosaic where they cross water
if T in('region','key','hav'):
    sg=16 if T=='region' else 34; m=nd.gaussian_filter(data.astype(np.float32),sg*.7); m=np.clip(m*(1-m)*4.4,0,1)*wat*np.clip((60-dep)/30,0,1)
    k2=4; ws=wat[::k2,::k2].astype(np.float32); cw=nd.gaussian_filter(ws,sg/k2)+1e-3
    for i in range(3): rgb[...,i]+=(up(nd.gaussian_filter(rgb[::k2,::k2,i]*ws,sg/k2)/cw)-rgb[...,i])*m
    del m
miss=land&~data
if miss.any(): rgb=np.where(miss[...,None],bmgrade(bluemarble(box,W,H)),rgb)
if T=='region':   # melt outer edge into the global sheet
    x=np.arange(W,dtype=np.float32)[None];y=np.arange(H,dtype=np.float32)[:,None]; k=np.clip((np.minimum(np.minimum(x,W-1-x),np.minimum(y,H-1-y))/431.-.05)/1.6,0,1); k=(k*k*(3-2*k))[...,None]
    gl=np.asarray(Image.open(O+'/global.jpg').transform((W,H),Image.EXTENT,((box[0]+180)*4096/360,(90-box[3])*4096/360,(box[2]+180)*4096/360,(90-box[1])*4096/360),Image.BICUBIC)).astype(np.float32)
    rgb*=k; rgb+=gl*(1-k); del gl
write(T,rgb,h,land,box,q)
if T!='near': heightpng(T,h,*({'region':(2048,1617)}.get(T,(1024,round(1024*H/W)))))
if T=='region':
    im=Image.open(O+'/region.jpg'); im.resize((4096,round(H/2)),Image.LANCZOS).save(O+'/region_4k.jpg',quality=80,optimize=True,progressive=True)
print(T,W,H,land.mean())
