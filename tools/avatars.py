import math, json, sys
sys.path.insert(0,'/home/claude/tools')
N=16
def new(): return [['.']*N for _ in range(N)]
def put(g,x,y,c):
    if 0<=y<N and 0<=x<N: g[y][x]=c
def ell(g,cx,cy,rx,ry,c):
    for y in range(N):
        for x in range(N):
            if ((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2<=1: g[y][x]=c
def rect(g,x0,y0,x1,y1,c):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1): put(g,x,y,c)
def rr(g,x0,y0,x1,y1,c):  # rounded rect
    rect(g,x0+1,y0,x1-1,y1,c); rect(g,x0,y0+1,x1,y1-1,c)
def line(g,x0,y0,x1,y1,c):
    n=int(max(abs(x1-x0),abs(y1-y0))*2)+1
    for i in range(n+1): put(g,int(round(x0+(x1-x0)*i/n)),int(round(y0+(y1-y0)*i/n)),c)
def tri(g,pts,c):
    def inside(x,y):
        cc=False;j=len(pts)-1
        for i in range(len(pts)):
            xi,yi=pts[i];xj,yj=pts[j]
            if ((yi>y)!=(yj>y)) and (x<(xj-xi)*(y-yi)/(yj-yi)+xi): cc=not cc
            j=i
        return cc
    for y in range(N):
        for x in range(N):
            if inside(x+.5,y+.5): g[y][x]=c
def S(g): return [''.join(r) for r in g]
A={}
# dado
g=new(); rr(g,1,1,14,14,'P'); rr(g,1,1,13,13,'w'); 
for (x,y) in [(3,3),(10,3),(6,6),(10,10),(3,10)]: rect(g,x,y,x+1,y+1,'k')
A['dado']=S(g)
# carta (ás de copas)
g=new(); rr(g,3,0,13,15,'d'); rr(g,3,0,12,14,'w'); 
heart=[".pp.pp.","ppppppp","ppppppp",".ppppp.","..ppp..","...p..."]
for y,row in enumerate(heart):
    for x,c in enumerate(row):
        if c=='p': put(g,5+x,6+y,'p')
put(g,4,1,'p');put(g,5,1,'p');put(g,4,2,'p'); put(g,11,13,'p');put(g,10,13,'p');put(g,11,12,'p')
A['carta']=S(g)
# pino
g=new(); ell(g,8,3.5,2.8,2.8,'g'); rect(g,6,6,9,7,'g'); tri(g,[(5,8),(11,8),(12.5,13),(3.5,13)],'g'); rect(g,2,13,13,15,'G'); rect(g,3,13,12,13,'g'); put(g,7,2,'w'); put(g,6,3,'w')
A['pino']=S(g)
# controle
g=new(); rr(g,0,4,15,12,'d'); rr(g,1,5,14,11,'w'); ell(g,3,12,2.6,2.6,'w'); ell(g,12.5,12,2.6,2.6,'w'); 
rect(g,3,7,3,10,'k'); rect(g,2,8,4,9,'k'); rect(g,2,8,4,8,'k'); rect(g,3,7,3,10,'k')
put(g,11,7,'p'); put(g,12,8,'g'); put(g,10,8,'b'); put(g,11,9,'y'); rect(g,6,8,7,8,'d'); rect(g,8,8,9,8,'d')
A['controle']=S(g)
# robo
g=new(); rect(g,7,0,8,2,'d'); ell(g,7.5,0.8,1.3,1.1,'p'); rr(g,2,3,13,13,'d'); rr(g,3,4,12,12,'w'); rect(g,4,6,6,8,'g'); rect(g,9,6,11,8,'g'); put(g,5,7,'k'); put(g,10,7,'k'); rect(g,5,10,10,11,'d'); put(g,6,10,'w');put(g,8,10,'w'); rect(g,0,6,1,9,'d'); rect(g,14,6,15,9,'d'); rect(g,5,14,10,15,'d')
A['robo']=S(g)
# ninja
g=new(); ell(g,8,8,7,7,'k'); ell(g,8,8,6.2,6.2,'v'); rect(g,2,6,13,9,'s'); rect(g,4,7,6,8,'k'); rect(g,9,7,11,8,'k'); put(g,5,7,'w'); put(g,10,7,'w'); rect(g,2,4,13,4,'p'); line(g,14,4,15,7,'p'); line(g,14,5,15,9,'p')
A['ninja']=S(g)
# mago
g=new(); tri(g,[(8,0),(13,8),(3,8)],'v'); rect(g,1,8,14,9,'v'); put(g,7,3,'y'); put(g,10,6,'y'); put(g,5,6,'y'); rect(g,4,10,11,11,'s'); put(g,5,10,'k'); put(g,10,10,'k'); tri(g,[(3,12),(12.5,12),(8,16.5)],'w'); rect(g,3,11,12,12,'w'); rect(g,6,12,9,12,'p')
A['mago']=S(g)
# cavaleiro
g=new(); rr(g,3,3,12,14,'d'); rr(g,4,4,11,13,'w'); rect(g,4,7,11,8,'k'); rect(g,7,9,8,13,'d'); line(g,8,3,8,0,'p'); line(g,9,3,11,0,'p'); line(g,9,2,12,1,'p'); rect(g,4,12,11,13,'d')
A['cavaleiro']=S(g)
# gato
g=new(); tri(g,[(1,1),(6,4),(2,7)],'w'); tri(g,[(15,1),(10,4),(14,7)],'w'); put(g,3,4,'p'); put(g,12,4,'p'); ell(g,8,9,6.5,5.8,'w'); rect(g,4,8,6,9,'g'); rect(g,10,8,12,9,'g'); put(g,5,8,'k'); put(g,11,8,'k'); put(g,8,11,'p'); put(g,7,12,'k'); put(g,9,12,'k'); line(g,0,10,3,11,'d'); line(g,13,11,15,10,'d')
A['gato']=S(g)
# sapo
g=new(); ell(g,8,10,7.4,5,'g'); ell(g,4,5,3,3,'g'); ell(g,12,5,3,3,'g'); ell(g,4,5,2,2,'w'); ell(g,12,5,2,2,'w'); rect(g,4,5,4,6,'k'); rect(g,12,5,12,6,'k'); line(g,3,11,12,11,'G'); rect(g,5,12,10,12,'p'); put(g,2,9,'p'); put(g,13,9,'p')
A['sapo']=S(g)
# caveira pirata
g=new(); ell(g,8,7,6.5,6,'w'); rect(g,5,12,10,15,'w'); rect(g,6,13,6,15,'k'); rect(g,8,13,8,15,'k'); ell(g,5.5,8,1.8,1.8,'k'); ell(g,10.5,8,1.8,1.8,'k'); put(g,8,10,'k'); rect(g,1,1,14,3,'p'); rect(g,2,0,13,0,'p'); put(g,13,3,'w'); put(g,4,2,'w'); line(g,15,3,15,6,'p')
A['caveira']=S(g)
# astronauta
g=new(); ell(g,8,8,7.4,7.4,'w'); ell(g,8,7.5,5,4.2,'k'); line(g,5,5,7,4,'g'); put(g,5,6,'g'); put(g,11,9,'b'); rect(g,3,13,12,15,'w'); rect(g,6,14,9,14,'p'); put(g,1,8,'d'); put(g,14,8,'d')
A['astronauta']=S(g)
# dino
g=new(); rr(g,4,1,14,8,'g'); rect(g,4,8,9,15,'g'); rect(g,9,9,11,10,'g'); rect(g,11,10,11,11,'g'); put(g,7,3,'k'); put(g,7,2,'w'); rect(g,10,6,14,6,'G'); put(g,11,7,'w'); put(g,13,7,'w'); rect(g,1,9,3,10,'g'); rect(g,4,12,1,12,'g'); put(g,3,13,'p'); put(g,6,10,'G'); put(g,6,12,'G')
A['dino']=S(g)
# polvo
g=new(); ell(g,8,5.5,6,5,'p'); 
for x in (2,5,8,11,13): line(g,x,9,x+(1 if x<8 else -1),14,'p'); 
for x in (2,5,8,11,13): put(g,x+(1 if x<8 else -1),15,'p')
ell(g,5.5,5.5,1.6,1.8,'w'); ell(g,10.5,5.5,1.6,1.8,'w'); put(g,6,6,'k'); put(g,11,6,'k'); put(g,8,8,'P')
A['polvo']=S(g)
# coruja
g=new(); ell(g,8,9,6.8,6.5,'n'); tri(g,[(1,1),(5,4),(2,5)],'n'); tri(g,[(15,1),(11,4),(14,5)],'n'); ell(g,5,7,2.7,2.7,'w'); ell(g,11,7,2.7,2.7,'w'); ell(g,5,7,1.2,1.2,'k'); ell(g,11,7,1.2,1.2,'k'); tri(g,[(7,9),(9.5,9),(8.2,11.5)],'y'); ell(g,8,13,3.2,2,'o')
for x in (6,8,10): put(g,x,13,'n')
A['coruja']=S(g)
# cerebro
g=new(); ell(g,8,7.5,7.4,6,'p'); line(g,8,2,8,13,'P'); line(g,3,6,6,8,'P'); line(g,10,5,13,7,'P'); line(g,4,10,7,10,'P'); line(g,10,10,12,9,'P'); line(g,5,3,6,5,'P'); put(g,4,5,'w'); put(g,11,3,'w'); rect(g,9,13,10,15,'p')
A['cerebro']=S(g)
# virus
g=new(); ell(g,8,8,5,5,'g'); 
for a in range(0,360,45):
    r=math.radians(a); x=8+6.5*math.cos(r); y=8+6.5*math.sin(r); line(g,8+4.5*math.cos(r),8+4.5*math.sin(r),x,y,'G'); put(g,int(round(x)),int(round(y)),'p')
rect(g,5,7,6,8,'k'); rect(g,9,7,10,8,'k'); put(g,5,7,'w'); put(g,9,7,'w'); rect(g,6,10,9,10,'k')
A['virus']=S(g)
# dente
g=new(); rr(g,2,1,13,9,'w'); tri(g,[(2,8),(7,8),(5,15)],'w'); tri(g,[(8,8),(13,8),(11,15)],'w'); rect(g,4,4,5,5,'k'); rect(g,10,4,11,5,'k'); rect(g,6,7,9,7,'p'); put(g,3,2,'g')
A['dente']=S(g)
# ----- padrões (sorteio)
# alien original
g=new(); ell(g,8,7,6.8,6.2,'g'); tri(g,[(4,11),(12,11),(8,15.5)],'g'); ell(g,5,8,2.2,1.5,'k'); ell(g,11,8,2.2,1.5,'k'); put(g,4,7,'w'); put(g,10,7,'w'); rect(g,7,12,8,12,'G'); line(g,5,1,3,0,'g'); line(g,11,1,13,0,'g')
A['et']=S(g)
# goblin
g=new(); ell(g,8,8.5,5.3,5.5,'G'); tri(g,[(0,4),(4,6.5),(3.5,9)],'G'); tri(g,[(16,4),(12,6.5),(12.5,9)],'G'); ell(g,6,7.5,1.5,1.5,'y'); ell(g,10,7.5,1.5,1.5,'y'); put(g,6,7,'k'); put(g,10,7,'k'); rect(g,5,11,11,12,'k'); put(g,6,11,'w'); put(g,8,11,'w'); put(g,10,11,'w'); put(g,8,9,'g'); rect(g,6,2,7,3,'G'); put(g,9,3,'G')
A['goblin']=S(g)
# fantasma
g=new(); ell(g,8,7,6.5,6.5,'w'); rect(g,2,7,14,13,'w'); 
for x in range(2,15):
    if (x//2)%2==0: put(g,x,14,'w')
ell(g,5.5,6.5,1.4,1.8,'k'); ell(g,10.5,6.5,1.4,1.8,'k'); ell(g,8,10.5,1.3,1.1,'p')
A['fantasma']=S(g)
# monstro
g=new(); ell(g,8,9,7.2,6.8,'v'); 
for x in range(1,15,2): put(g,x,2+((x//2)%2),'v')
ell(g,8,7,3,3,'w'); ell(g,8.5,7.5,1.3,1.3,'k'); rect(g,4,11,11,13,'k'); put(g,5,11,'w'); put(g,10,11,'w'); put(g,7,13,'p');put(g,8,13,'p'); rect(g,0,8,0,10,'v'); rect(g,15,8,15,10,'v')
A['monstro']=S(g)
json.dump(A,open('/home/claude/tools/avatars.json','w'))
# preview
from PIL import Image
PAL={'g':(140,245,60),'G':(63,122,23),'p':(255,31,122),'P':(168,16,77),'w':(255,255,255),'k':(0,0,0),'y':(255,210,60),'b':(60,200,255),'o':(255,138,31),'n':(150,96,50),'s':(242,194,155),'r':(232,37,58),'d':(120,120,120),'v':(155,92,255)}
keys=list(A); cols=8; sc=8
im=Image.new('RGB',(cols*(N+2)*sc,((len(keys)+cols-1)//cols)*(N+2)*sc),(20,20,20))
for i,k in enumerate(keys):
    ox=(i%cols)*(N+2)*sc+sc; oy=(i//cols)*(N+2)*sc+sc
    for y,row in enumerate(A[k]):
        for x,c in enumerate(row):
            if c in PAL:
                for dy in range(sc):
                    for dx in range(sc): im.putpixel((ox+x*sc+dx,oy+y*sc+dy),PAL[c])
im.save('/home/claude/tools/avatars.png'); print(keys)
