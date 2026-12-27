"""Maritime geometry from the GSHHS full-resolution coastline: 12 nm envelope, US-Cuba equidistance line, 12 km locus, distances."""
import sys,json,pickle,numpy as np
from shapely.geometry import Point,LineString,MultiPolygon,box,mapping
from shapely.ops import unary_union,transform,nearest_points
from pyproj import Transformer,Geod
G,O=sys.argv[1:3]; geod=Geod(ellps='WGS84'); NM=1852
f=Transformer.from_crs(4326,'+proj=aeqd +lat_0=22 +lon_0=-79.5 +ellps=WGS84',always_xy=True); fw=f.transform; bk=lambda x,y:f.transform(x,y,direction='INVERSE')
P=pickle.load(open(G+'/coast_f.pkl','rb')); 
cub=max((p for a,p in P if a>9e4 and p.bounds[0]<-80 and p.bounds[3]<24),key=lambda p:p.area)
cx=transform(fw,cub); isl=[]
for a,p in P:
    c=p.centroid
    if p is cub or not(-85.2<c.x<-74 and 19.7<c.y<23.4): continue
    q=transform(fw,p)
    if q.distance(cx)<45e3 or (c.x>-83.6 and c.x<-81 and 21.2<c.y<22.3) or (-79.6<c.x<-77.5 and 20.2<c.y<21.6): isl.append(q)
isl=[q for q in isl if q.area<5e9]
C=unary_union([cx]+isl); print('cuban islands',len(isl))
lim=C.buffer(12*NM,quad_segs=24)
lim=max(getattr(lim,'geoms',[lim]),key=lambda g:g.area).simplify(12)
L=[[round(v,4) for v in bk(*c)] for c in lim.exterior.coords]
# Playa Covarrubias, read off the 10 m Sentinel-2 composite (resort beach)
B=(-76.700,21.360); bp=nearest_points(C.boundary,Point(fw(*B)))[0]; Bc=bk(bp.x,bp.y)
arc=[];
for az in np.arange(-90,150,1.5):
    lo,la,_=geod.fwd(*Bc,az,12000)
    if not C.contains(Point(fw(lo,la))) : arc.append([round(lo,4),round(la,4),round(float(az),1),round(C.distance(Point(fw(lo,la)))/1000,2)])
# 13 nm track line: envelope between Cayo Paredon Grande and Covarrubias
t=C.buffer(13*NM,quad_segs=24); t=max(getattr(t,'geoms',[t]),key=lambda g:g.area).exterior
cp=(-78.165,22.483)
s0=t.project(Point(fw(-78.0,22.72)));s1=t.project(Point(fw(-76.62,21.60)))
rev=s0>s1; ss=np.linspace(s0,s1,260) if abs(s1-s0)<t.length/2 else np.linspace(s0,s0+((s1-s0+t.length)%t.length) if s0>s1 else s0-((s0-s1+t.length)%t.length),260)
trk=[[round(v,4) for v in bk(*t.interpolate(s%t.length).coords[0])] for s in ss]
fl=unary_union([transform(fw,p) for a,p in P if p.centroid.x<-79.9 and 24.3<p.centroid.y or a>1e7]).intersection(transform(fw,box(-84,24.3,-79.8,27)))
# equidistance line
med=[]
from shapely import prepare
fs=fl.simplify(200);cs=C.simplify(200)
for lon in np.arange(-84.6,-80.55,.1):
    a,b=23.0,24.9
    for _ in range(26):
        m=(a+b)/2;p=Point(fw(lon,m))
        if p.distance(cs)<p.distance(fs): a=m
        else: b=m
    med.append([round(float(lon),3),round((a+b)/2,4)])
def near(A,Bg):
    p,q=nearest_points(A,Bg); a=bk(p.x,p.y);b=bk(q.x,q.y); return [list(np.round(a,4)),list(np.round(b,4)),round(geod.inv(*a,*b)[2]/1000,1)]
kw=transform(fw,box(-81.82,24.53,-81.73,24.60)).intersection(fl)
D={'kw_cuba':near(kw,C),'fl_cuba':near(fl,C),'coast_beach':list(np.round(Bc,4))}
def dist(a,b): return round(geod.inv(*a,*b)[2]/1000,1)
PT={'havana':(-82.366,23.137),'miami':(-80.19,25.77),'keywest':(-81.80,24.555),'gtmo':(-75.16,19.92),'mayport':(-81.42,30.39),'washington':(-77.04,38.9),'moscow':(37.62,55.75),'beijing':(116.4,39.9)}
for a,b in [('keywest','havana'),('miami','havana'),('washington','havana'),('moscow','havana'),('beijing','havana'),('mayport','gtmo')]: D[a+'_'+b]=dist(PT[a],PT[b])
D['beach_havana']=dist(Bc,PT['havana']);D['beach_gtmo']=dist(Bc,PT['gtmo']);D['beach_miami']=dist(Bc,PT['miami'])
hai=unary_union([transform(fw,p) for a,p in P if a>5e4 and p.centroid.x>-75 and p.centroid.y<20.5]);D['windward']=near(C,hai)
yuc=unary_union([transform(fw,p) for a,p in P if a>1e7]).intersection(transform(fw,box(-88.5,19,-86,22)));D['yucatan']=near(C,yuc)
bah=unary_union([transform(fw,p) for a,p in P if 21.5<p.centroid.y<23.2 and -76.3<p.centroid.x<-75.4]); D['obc']=near(C,bah) if not bah.is_empty else None
D=json.loads(json.dumps(D,default=float))
json.dump({'limit':L,'arc':arc,'track':trk,'median':med,'d':D},open(O,'w'),separators=(',',':'))
print(len(L),len(arc),arc[0],arc[-1],trk[0],trk[-1]); print(json.dumps(D,indent=0))
print('arc min/max dist to nearest Cuban shore km',min(a[3] for a in arc),max(a[3] for a in arc))
