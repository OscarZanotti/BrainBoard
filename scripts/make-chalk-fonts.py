"""Generate self-contained, original chalk-grain variants of bundled fonts.
The glyphs preserve their shaping and metrics. Fine, irregular cutouts and a
lightly jittered outline are built into the vector font (no runtime CSS mask).
Original copyright and license metadata remain embedded in the derivatives.
Requires system Python with fontTools, Brotli, Pillow, numpy, scipy.
"""
import math, random, array
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphCoordinates
from fontTools.ttLib.tables.ttProgram import Program
from fontTools.pens.basePen import BasePen

ROOT=Path(__file__).resolve().parents[1]/'fonts'
class Flat(BasePen):
    def __init__(self,gs): super().__init__(gs);self.contours=[];self.points=[]
    def _moveTo(self,p): self.points=[p]
    def _lineTo(self,p): self.points.append(p)
    def _qCurveToOne(self,c,p):
        a=self.points[-1]
        for i in range(1,9):
            t=i/8;u=1-t;self.points.append((u*u*a[0]+2*u*t*c[0]+t*t*p[0],u*u*a[1]+2*u*t*c[1]+t*t*p[1]))
    def _curveToOne(self,c,d,p):
        a=self.points[-1]
        for i in range(1,11):
            t=i/10;u=1-t;self.points.append(tuple(u**3*a[j]+3*u*u*t*c[j]+3*u*t*t*d[j]+t**3*p[j] for j in (0,1)))
    def _closePath(self):
        if len(self.points)>2:self.contours.append(self.points)
    _endPath=_closePath
def area(points):
    return sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(points,points[1:]+points[:1]))/2

def make(src,out,family,style,seed,strength):
    f=TTFont(ROOT/src); glyf=f['glyf']; gs=f.getGlyphSet(); allglyph={}
    for idx,name in enumerate(f.getGlyphOrder()):
        orig=glyf[name]
        if orig.numberOfContours==0:continue
        flat=Flat(gs);gs[name].draw(flat)
        if not flat.contours:continue
        coords,ends,flags=orig.getCoordinates(glyf)
        if not len(coords):continue
        rng=random.Random(seed+idx*1217);pts=[(round(x+rng.uniform(-2.8,2.8)),round(y+rng.uniform(-2.8,2.8))) for x,y in coords];ends=list(ends);flags=list(flags)
        xmin,ymin,xmax,ymax=min(x for x,y in pts),min(y for x,y in pts),max(x for x,y in pts),max(y for x,y in pts)
        S=5;w=int((xmax-xmin)/S)+5;h=int((ymax-ymin)/S)+5
        if w>600 or h>600:continue
        winding=np.zeros((h,w),dtype=np.int16)
        for c in flat.contours:
            img=Image.new('L',(w,h));draw=ImageDraw.Draw(img)
            draw.polygon([((x-xmin)/S+2,(y-ymin)/S+2) for x,y in c],fill=1)
            winding+=np.asarray(img,dtype=np.int16)*(1 if area(c)>0 else -1)
        dist=distance_transform_edt(winding!=0)*S
        options=np.argwhere(dist>=9)
        order=list(range(len(options)));rng.shuffle(order);used=[]
        target=min(150,int(np.sum(winding!=0)*S*S/strength))
        for index in order:
            if len(used)>=target:break
            j,i=map(int,options[index]);r=min(rng.uniform(8,21),dist[j,i]-5)
            if r<6.5:continue
            x=xmin+(i-2)*S;y=ymin+(j-2)*S
            if any((x-xx)**2+(y-yy)**2<(r+rr+6)**2 for xx,yy,rr in used):continue
            sign=-1 if winding[j,i]>0 else 1
            shape=[];angle=rng.random()*math.tau;sides=rng.choice([5,6,7])
            for k in range(sides):
                a=angle+sign*math.tau*k/sides;rr=r*rng.uniform(.65,1.08);shape.append((round(x+math.cos(a)*rr),round(y+math.sin(a)*rr*.74)))
            pts.extend(shape);ends.append(len(pts)-1);flags.extend([1]*len(shape));used.append((x,y,r))
        g=Glyph();g.numberOfContours=len(ends);g.coordinates=GlyphCoordinates(pts);g.endPtsOfContours=ends;g.flags=array.array('B',[v&1 for v in flags]);g.program=Program();g.program.fromBytecode([]);allglyph[name]=g
    for name,g in allglyph.items():glyf[name]=g
    for k in ('fpgm','prep','cvt '):
        if k in f:del f[k]
    nm=f['name'];full=family+' '+style
    for rec in nm.names:
        if rec.nameID in (1,2,3,4,6,16,17):
            val={1:family,2:style,3:full+' 1.0',4:full,6:full.replace(' ',''),16:family,17:style}[rec.nameID]
            rec.string=val.encode(rec.getEncoding(),errors='replace')
    f.flavor='woff2';f.save(ROOT/out)
    print(out,len(allglyph),(ROOT/out).stat().st_size)
make('kalam-latin-700-normal.woff2','chalk-script-700.woff2','BrainBoard Chalk Script','Bold',281,940)
make('patrick-hand-latin-400-normal.woff2','chalk-print-400.woff2','BrainBoard Chalk Print','Regular',512,1400)
make('nanum-pen-script-latin-400-normal.woff2','chalk-nanum.woff2','BrainBoard Chalk Hand','Regular',17,1150)
