import math, json
N=16
def new(n=N): return [['.']*n for _ in range(n)]
def put(g,x,y,c):
    if 0<=y<len(g) and 0<=x<len(g[0]): g[y][x]=c
def ell(g,cx,cy,rx,ry,c,ang=0):
    for y in range(len(g)):
        for x in range(len(g[0])):
            dx,dy=x+.5-cx,y+.5-cy
            a=math.radians(ang); u=dx*math.cos(a)+dy*math.sin(a); v=-dx*math.sin(a)+dy*math.cos(a)
            if (u/rx)**2+(v/ry)**2<=1: g[y][x]=c
def ring(g,cx,cy,rx,ry,c,ang=0,w=.55):
    for y in range(len(g)):
        for x in range(len(g[0])):
            dx,dy=x+.5-cx,y+.5-cy
            a=math.radians(ang); u=dx*math.cos(a)+dy*math.sin(a); v=-dx*math.sin(a)+dy*math.cos(a)
            d=math.hypot(u/rx,v/ry)
            if abs(d-1)*min(rx,ry)<=w: g[y][x]=c
def rect(g,x0,y0,x1,y1,c):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1): put(g,x,y,c)
def line(g,x0,y0,x1,y1,c,t=0):
    n=int(max(abs(x1-x0),abs(y1-y0))*2)+1
    for i in range(n+1):
        x=x0+(x1-x0)*i/n; y=y0+(y1-y0)*i/n
        for dx in range(-t,t+1):
            for dy in range(-t,t+1): put(g,int(round(x))+dx,int(round(y))+dy,c)
def S(g): return [''.join(r) for r in g]
I={}
# celula
g=new(); ell(g,8,8,7.6,7.2,'p'); ell(g,8,8,6.4,6.0,'g'); ell(g,9.5,8.5,2.8,2.6,'p'); put(g,9,8,'w'); put(g,4,5,'w');put(g,5,11,'w');put(g,12,4,'P');put(g,13,4,'P');put(g,4,9,'G');put(g,5,9,'G'); I['celula']=S(g)
# tecido
g=new(); rect(g,0,1,15,14,'p')
for cy in (4,10):
    for cx in (3,8,13):
        ox=0 if cy==4 else -2
        ell(g,cx+ox,cy,2.6,2.6,'g'); put(g,int(cx+ox),cy,'p')
for cx in (11,): ell(g,cx+3,10,2.6,2.6,'g'); put(g,14,10,'p')
I['tecido']=S(g)
# femur
g=new(); line(g,4,3,11,12,'w',1); ell(g,3.5,2.8,2.2,2.2,'w'); ell(g,2.2,5,1.6,1.6,'w'); ell(g,12.7,13.4,2.3,2.0,'w'); ell(g,13.8,11,1.5,1.5,'w'); put(g,3,3,'g'); put(g,13,13,'p'); I['femur']=S(g)
# coracao
g=new(); ell(g,6,7,4.2,4,'p'); ell(g,10.5,7.5,3.6,3.8,'p'); 
for y in range(8,15):
    w=(15-y)*0.9
    for x in range(16):
        if abs(x+.5-8)<=w: put(g,x,y,'p')
ell(g,6,6.5,1.5,1.5,'P'); line(g,7,1,7,4,'g',0); line(g,8,1,8,4,'g',0); line(g,9,0,12,0,'g'); line(g,12,0,12,3,'g'); line(g,5,1,3,3,'g'); put(g,6,1,'g'); put(g,5,9,'w'); I['coracao']=S(g)
# molecula
g=new(); line(g,4,4,8,8,'w'); line(g,8,8,12,4,'w'); line(g,8,8,8,12,'w'); line(g,12,4,14,9,'w'); ell(g,8,8,2.4,2.4,'p'); ell(g,4,4,2.2,2.2,'g'); ell(g,12,4,2,2,'g'); ell(g,8,13,2,2,'w'); ell(g,14,10,1.6,1.6,'p'); put(g,7,7,'w'); put(g,3,3,'w'); I['molecula']=S(g)
# mitocondria
g=new(); ell(g,8,8,7.6,4.8,'p',-20); ell(g,8,8,6.2,3.5,'g',-20)
for i,x in enumerate(range(3,14,2)):
    # cristae
    a=math.radians(-20); 
    cx=x; cy=8+(x-8)*math.tan(a)
    for k in (-2,-1,0,1,2)[ (i%2): 4+(i%2)]:
        put(g,x,int(round(cy+k)),'p')
I['mitocondria']=S(g)
# atomo
g=new(); ring(g,8,8,7.3,2.8,'g',0); ring(g,8,8,7.3,2.8,'g',60); ring(g,8,8,7.3,2.8,'g',-60); ell(g,8,8,1.8,1.8,'p'); put(g,1,8,'w'); put(g,12,2,'w'); put(g,12,13,'w'); I['atomo']=S(g)
# pulmoes
g=new(); ell(g,4.5,9.5,3.6,5.6,'p'); ell(g,11.5,9.5,3.6,5.6,'p'); rect(g,7,0,8,6,'g'); line(g,7,6,4,9,'g'); line(g,8,6,11,9,'g'); line(g,4,9,3,12,'G'); line(g,11,9,12,12,'G'); put(g,7,0,'g'); I['pulmoes']=S(g)
# dna
g=new()
for y in range(16):
    xa=8+5.5*math.sin(y/15*2*math.pi*1.25); xb=8-5.5*math.sin(y/15*2*math.pi*1.25)
    if y%3==1:
        line(g,int(round(min(xa,xb)))+1,y,int(round(max(xa,xb)))-1,y,'w')
    put(g,int(round(xa)),y,'p'); put(g,int(round(xa))+1,y,'p'); put(g,int(round(xb)),y,'g'); put(g,int(round(xb))-1,y,'g')
I['dna']=S(g)
# cromossomo
g=new(); line(g,3,1,7,7,'p',1); line(g,7,8,3,14,'p',1); line(g,12,1,8,7,'g',1); line(g,8,8,12,14,'g',1); rect(g,6,7,9,8,'w'); I['cromossomo']=S(g)
# bacteria
g=new(); ell(g,7,8,6.5,3.8,'p',-15); ell(g,7,8,5.2,2.5,'g',-15); put(g,5,8,'p');put(g,8,7,'p');put(g,10,8,'w'); line(g,13,6,15,4,'g'); put(g,14,7,'g');put(g,15,8,'g'); put(g,1,11,'p');put(g,0,12,'p'); I['bacteria']=S(g)
# torax
g=new(); rect(g,7,1,8,14,'g')
for i,y in enumerate((3,6,9,12)):
    w=6-0.4*i
    for s in (-1,1):
        for t in range(0,9):
            x=7.5+s*(1+t*w/8); yy=y-1+ (t/8)**2*3 - (1 if t<3 else 0)*0
            put(g,int(round(x)),int(round(y+ (t/8)*2 -1)),'w')
I['torax']=S(g)
# ecg
g=new(); pts=[(0,9),(4,9),(5,7),(6,9),(7,9),(8,2),(9,14),(10,9),(12,9),(13,7),(14,9),(15,9)]
for a,b in zip(pts,pts[1:]): line(g,a[0],a[1],b[0],b[1],'g')
put(g,2,3,'p');put(g,3,3,'p');put(g,4,3,'p') ; put(g,1,2,'p');put(g,1,3,'p');put(g,2,2,'p');put(g,3,4,'p'); I['ecg']=S(g)
# alien
g=new(); ell(g,8,8.5,6.5,5.8,'g'); ell(g,5,8,1.9,1.4,'k',25); ell(g,11,8,1.9,1.4,'k',-25); put(g,5,7,'w'); put(g,10,7,'w'); rect(g,7,12,8,12,'G'); line(g,5,3,3,0,'g'); line(g,11,3,13,0,'g'); put(g,3,0,'p'); put(g,13,0,'p'); I['alien']=S(g)
# capelo
g=new()
for y in range(3,9):
    w=7-abs(y-5.5)*2.2
    for x in range(16):
        if abs(x+.5-8)<=w+0.5 and abs(x+.5-8)<=7.5: put(g,x,y,'w')
rect(g,4,8,11,11,'w'); rect(g,4,8,11,8,'P'); line(g,8,5,13,7,'p'); rect(g,13,7,13,12,'p'); rect(g,12,12,14,13,'p'); I['capelo']=S(g)
# joystick
g=new(); ell(g,8,3.6,3.2,3.2,'p'); put(g,7,2,'w'); put(g,6,3,'w'); put(g,7,3,'w'); rect(g,7,6,8,9,'g'); rect(g,1,10,14,15,'g'); rect(g,2,11,13,14,'k')
for x in (3,7,11):
    put(g,x,12,'g'); put(g,x+1,12,'g'); put(g,x,13,'g'); put(g,x+1,13,'g')
rect(g,4,9,11,9,'g'); I['joystick']=S(g)
# coroa
g=new(); rect(g,2,8,13,12,'g'); 
for x in (2,7,13):
    rect(g,x if x<13 else 12,3,(x+1) if x<13 else 13,8,'g')
line(g,3,7,5,5,'g'); line(g,12,7,10,5,'g'); line(g,4,8,7,4,'g'); line(g,11,8,8,4,'g'); put(g,2,2,'p');put(g,13,2,'p'); put(g,7,2,'p'); put(g,8,2,'p'); rect(g,4,10,5,10,'p'); rect(g,10,10,11,10,'p'); rect(g,7,10,8,10,'w'); rect(g,2,13,13,13,'G'); I['coroa']=S(g)
# foguete
g=new(); ell(g,8,6,2.8,5.8,'w'); rect(g,6,6,9,11,'w'); ell(g,8,5,1.3,1.3,'p'); rect(g,3,9,5,12,'p'); rect(g,10,9,12,12,'p'); rect(g,6,12,9,12,'G'); rect(g,6,13,9,13,'g'); rect(g,7,14,8,15,'g'); put(g,6,14,'p'); put(g,9,14,'p'); I['foguete']=S(g)
# espadas
g=new(); line(g,2,2,11,11,'w'); line(g,13,2,4,11,'w'); line(g,1,1,2,2,'w'); line(g,14,1,13,2,'w'); line(g,9,13,13,9,'g'); line(g,6,9,2,13,'g'); line(g,11,11,13,13,'p',0); line(g,4,11,2,13,'p'); I['espadas']=S(g)
# estrela
g=new()
P=[(8+7.6*math.cos(math.radians(-90+i*36)), 8.6+7.6*(1 if i%2==0 else .45)*math.sin(math.radians(-90+i*36))) for i in range(10)]
P=[(8+(7.6 if i%2==0 else 3.2)*math.cos(math.radians(-90+i*36)), 8.8+(7.6 if i%2==0 else 3.2)*math.sin(math.radians(-90+i*36))) for i in range(10)]
def inside(x,y,poly):
    c=False; j=len(poly)-1
    for i in range(len(poly)):
        xi,yi=poly[i]; xj,yj=poly[j]
        if ((yi>y)!=(yj>y)) and (x<(xj-xi)*(y-yi)/(yj-yi)+xi): c=not c
        j=i
    return c
for y in range(16):
    for x in range(16):
        if inside(x+.5,y+.5,P): put(g,x,y,'g')
I['estrela']=S(g)
# trofeu
g=new(); rect(g,4,1,11,7,'g'); ell(g,8,7,4,2.5,'g'); ring(g,3,4,2,2,'g',w=.5); ring(g,12.5,4,2,2,'g',w=.5); rect(g,7,9,8,11,'g'); rect(g,4,12,11,14,'G'); rect(g,5,12,10,12,'g'); rect(g,6,3,7,5,'w'); I['trofeu']=S(g)
# heart
g=new(9); 
for y,row in enumerate([".pp...pp.","pppp.pppp","ppppppppp","ppppppppp",".ppppppp.","..ppppp..","...ppp...","....p...."]):
    for x,c in enumerate(row): g[y+0][x]=c
I['coracaozinho']=[ ''.join(r) for r in g[:8]]
print(json.dumps(I,ensure_ascii=False))
