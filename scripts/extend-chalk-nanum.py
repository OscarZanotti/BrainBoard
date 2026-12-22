"""Extend the bundled, chalk-grain Nanum alphabet for Italian and punctuation.
The accents are transformed from the chalked apostrophe, not another font.
"""
import math,array,unicodedata
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph,GlyphCoordinates
from fontTools.ttLib.tables.ttProgram import Program
p=Path(__file__).resolve().parents[1]/'dist/fonts/chalk-nanum.woff2'
f=TTFont(p); cmap=f.getBestCmap();glyf=f['glyf'];order=list(f.getGlyphOrder())
def contours(g):
    coords,ends,flags=g.getCoordinates(glyf);start=0;out=[]
    for end in ends:
        out.append((list(coords[start:end+1]),list(flags[start:end+1])));start=end+1
    return out
def bounds(cs):
    pts=[p for a,_ in cs for p in a]
    return min(x for x,y in pts),min(y for x,y in pts),max(x for x,y in pts),max(y for x,y in pts)
def transform(cs,fn):
    return [([tuple(round(v) for v in fn(x,y)) for x,y in pts],flags) for pts,flags in cs]
def add(char,cs,adv):
    if ord(char) in cmap:return
    g=Glyph();pts=[];flags=[];ends=[]
    for a,b in cs:pts+=a;flags+=b;ends.append(len(pts)-1)
    g.numberOfContours=len(ends);g.coordinates=GlyphCoordinates(pts);g.endPtsOfContours=ends;g.flags=array.array('B',[v&1 for v in flags]);g.program=Program();g.program.fromBytecode([])
    name='uni%04X'%ord(char);g.recalcBounds(glyf);glyf[name]=g;order.append(name);f['hmtx'][name]=(adv,g.xMin)
    for t in f['cmap'].tables:
        if t.isUnicode() and hasattr(t,'cmap'):t.cmap[ord(char)]=name
    cmap[ord(char)]=name
mark=contours(glyf[cmap[ord("'")]]); l,b,r,t=bounds(mark);mx=(l+r)/2;my=(b+t)/2
for letter in 'àèéìòùÀÈÉÌÒÙáíóúÁÍÓÚ':
    base,accent=unicodedata.normalize('NFD',letter);name=cmap[ord(base)]; cs=contours(glyf[name])
    if base=='i':cs=[(a,b) for a,b in cs if min(y for x,y in a)<470]
    l,b,r,t=bounds(cs);cx=(l+r)/2
    # Positive rotation moves the top of the vertical apostrophe left.
    angle=math.radians(42 if accent=='\u0300' else -42);co=math.cos(angle);si=math.sin(angle)
    rot=transform(mark,lambda x,y:(.78*((x-mx)*co-(y-my)*si),.78*((x-mx)*si+(y-my)*co)))
    ml,mb,mr,mt=bounds(rot);target_bottom=min(t+27,750-(mt-mb))
    accent_cs=transform(rot,lambda x,y:(x+cx-(ml+mr)/2,y+target_bottom-mb))
    add(letter,cs+accent_cs,f['hmtx'][name][0])
# Extra punctuation that appears in the application, using local chalk shapes.
dash=contours(glyf[cmap[ord('-')]]);l,b,r,t=bounds(dash)
for char,width in [('–',450),('—',700)]:
    add(char,transform(dash,lambda x,y:(30+(x-l)*(width-60)/(r-l),y)),width)
dot=contours(glyf[cmap[ord('.')]]);l,b,r,t=bounds(dot)
add('·',transform(dot,lambda x,y:(x-l+32,y-b+300)),150)
add('…',sum([transform(dot,lambda x,y,i=i:(x+i*140,y)) for i in range(3)],[]),440)
f.setGlyphOrder(order);f.save(p)
print('Italian accented characters and chalk punctuation:',len(f.getBestCmap()))
