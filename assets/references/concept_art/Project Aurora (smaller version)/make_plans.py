import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, FancyArrowPatch, Circle
from matplotlib.lines import Line2D
from pathlib import Path
P=Path(__file__).parent
BG='#111a22'; INK='#e8edf0'; MUT='#9daeba'; WALL='#a9b8bf'; ROUTE='#edbb58'
COL={'activation':'#244d60','service':'#34444e','maintenance':'#5b4a32','manufacturing':'#59442e','atrium':'#285363','storage':'#3a4650','security':'#563d49','exit':'#6b5231','garden':'#34583e','research':'#3a506c','control':'#4b465d','core':'#3c5273','power':'#624e35','void':'#19252d','stairs':'#51616b'}

def base(ax,title,sub):
 ax.set_facecolor(BG); ax.set_aspect('equal'); ax.set_xlim(-4,64); ax.set_ylim(-5,45); ax.axis('off'); ax.set_title(title,loc='left',color=INK,fontsize=17,fontweight='bold',pad=17); ax.text(0,42.7,sub,color=MUT,fontsize=9)
 for x in range(0,61,6): ax.plot([x,x],[0,40],color='#34454f',lw=.45,zorder=0)
 for y in range(0,41,4): ax.plot([0,60],[y,y],color='#34454f',lw=.45,zorder=0)
 ax.annotate('',xy=(60,-2.2),xytext=(0,-2.2),arrowprops=dict(arrowstyle='|-|',color=MUT,lw=.8)); ax.text(30,-3.5,'60 m',color=MUT,ha='center',fontsize=9)
 ax.annotate('',xy=(-2,40),xytext=(-2,0),arrowprops=dict(arrowstyle='|-|',color=MUT,lw=.8)); ax.text(-3,20,'40 m',color=MUT,rotation=90,ha='center',va='center',fontsize=9)
 ax.annotate('N',xy=(62,40),xytext=(62,34),ha='center',color=INK,fontsize=9,arrowprops=dict(arrowstyle='-|>',color=INK,lw=1))

def room(ax,x,y,w,h,k,label='',pos=None,fs=9):
 ax.add_patch(Rectangle((x,y),w,h,facecolor=COL[k],edgecolor=WALL,lw=1.6,zorder=2));
 if label: ax.text(*(pos or (x+w/2,y+h/2)),label,ha='center',va='center',color=INK,fontsize=fs,fontweight='semibold',zorder=6,linespacing=1.25)

def door(ax,x,y,orientation,w=3,locked=False):
 a,b=((x-w/2,y),(x+w/2,y)) if orientation=='h' else ((x,y-w/2),(x,y+w/2))
 ax.plot([a[0],b[0]],[a[1],b[1]],color=BG,lw=4.3,solid_capstyle='butt',zorder=7)
 ax.plot([a[0],b[0]],[a[1],b[1]],color='#e68b78' if locked else '#7dd7c4',lw=2,solid_capstyle='butt',zorder=8,ls='--' if locked else '-')

def stair(ax,x,y,w,h,tag):
 room(ax,x,y,w,h,'stairs');
 for i in range(1,9): ax.plot([x+.5,x+w-.5],[y+h*i/10]*2,color='#acbbc3',lw=.6,zorder=3)
 ax.annotate('',xy=(x+w/2,y+h-.8),xytext=(x+w/2,y+.8),arrowprops=dict(arrowstyle='->',color=INK,lw=1),zorder=4)
 ax.text(x+w/2,y+h/2,tag,ha='center',va='center',color=INK,fontsize=8,fontweight='bold',bbox=dict(fc=COL['stairs'],ec='none',pad=2),zorder=6)

def prop(ax,x,y,w,h): ax.add_patch(Rectangle((x,y),w,h,fc='#a7b2b4',ec='#d5dddd',lw=.6,alpha=.35,zorder=3))
def path(ax,points):
 for a,b in zip(points,points[1:]): ax.add_patch(FancyArrowPatch(a,b,arrowstyle='-|>',mutation_scale=9,color=ROUTE,lw=1.3,ls='--',zorder=5,shrinkA=0,shrinkB=0))
def mark(ax,x,y,n):
 ax.add_patch(Circle((x,y),.9,fc=ROUTE,ec=BG,lw=1,zorder=9)); ax.text(x,y,str(n),ha='center',va='center',fontsize=8,color=BG,fontweight='bold',zorder=10)

def ground(ax):
 base(ax,'L01  /  Main factory','Elevation ±0 m · principal playable floor')
 room(ax,0,28,12,12,'activation','Activation\nchamber',(6,37)); room(ax,12,28,6,12,'service','Service\npassage',(15,38),7)
 room(ax,18,28,18,12,'maintenance','Maintenance',(27,38)); room(ax,36,12,24,28,'manufacturing','Manufacturing hall\n(double height)',(48,36))
 room(ax,0,12,12,16,'storage','Storage',(6,25)); room(ax,12,12,6,16,'service','Service\npassage',(15,15),7)
 room(ax,18,12,18,16,'atrium','Central atrium',(27,25)); room(ax,0,0,12,12,'storage','Loading /\nutilities',(6,6)); stair(ax,12,0,6,12,'B'); room(ax,18,0,18,12,'exit','Exit lobby',(27,4)); room(ax,36,0,24,12,'security','Security / testing',(44,9)); stair(ax,52,0,8,8,'A')
 ax.add_patch(Circle((6,32),2.0,fc='none',ec='#72c6d9',lw=1.5,zorder=3)); ax.add_patch(Circle((6,32),1,fc='#72c6d9',alpha=.25,zorder=3))
 for x in [20,25,30]: prop(ax,x,35,3,2)
 for y in [17,25,30]: prop(ax,42,y,12,2)
 for x in [2,7]: prop(ax,x,16,3,5)
 ax.add_patch(Circle((27,19),2.3,fc='none',ec='#7ca4b2',lw=1,zorder=3))
 for x,y,o,lock in [(12,34,'v',False),(15,28,'h',False),(18,21,'v',False),(27,28,'h',True),(36,34,'v',False),(48,12,'h',False),(56,8,'h',False),(18,6,'v',False),(27,12,'h',True),(36,6,'v',True),(12,20,'v',False),(6,12,'h',True),(12,6,'v',True),(15,12,'h',True),(27,0,'h',True)]: door(ax,x,y,o,locked=lock)
 path(ax,[(6,34),(15,34),(15,21),(24,21),(27,28),(27,34),(36,34),(39,34),(39,15),(48,15),(48,6),(48,9.5),(56,9.5),(56,6)])
 path(ax,[(15,6),(27,6),(27,0)])
 for x,y,n in [(6,34,1),(24,21,2),(27,34,3),(39,29,4),(48,6,5),(27,6,10)]: mark(ax,x,y,n)
 ax.text(29,-.8,'FINAL EXIT',color=ROUTE,fontsize=7,va='top')

def upper(ax):
 base(ax,'L02  /  Research level','Elevation +6 m · balcony and observation floor')
 room(ax,0,12,18,28,'garden','Botanical research\n& forgotten gardens',(8,35)); room(ax,18,28,18,12,'research','Restricted research\n& archives',(27,37)); room(ax,18,12,18,16,'atrium'); room(ax,21,15,12,10,'void','OPEN TO\nATRIUM',(27,20),8)
 room(ax,36,12,24,28,'void','OPEN TO\nMANUFACTURING\nBELOW',(48,25),10); room(ax,36,12,3,28,'service'); room(ax,57,12,3,28,'service'); room(ax,39,37,18,3,'service')
 room(ax,0,0,18,12,'service','Service landing',(6,7)); stair(ax,12,0,6,12,'B'); room(ax,18,0,18,12,'control','Observation gallery',(27,8)); room(ax,36,0,24,12,'control','Security control',(44,9)); stair(ax,52,0,8,8,'A')
 for x in [3,9,14]:
  for y in [17,24,30]: ax.add_patch(Circle((x,y),1.35,fc='#83a56a',ec='#a6c28b',alpha=.5,zorder=3))
 for x in [20,25,30]: prop(ax,x,30,3,2)
 for x,y,o,lock in [(56,8,'h',False),(36,6,'v',False),(27,12,'h',False),(18,21,'v',False),(18,34,'v',True),(27,28,'h',True),(9,12,'h',True),(12,6,'v',False),(37.5,12,'h',True),(36,20,'v',True)]: door(ax,x,y,o,locked=lock)
 path(ax,[(56,6),(56,9.5),(48,9.5),(44,6),(27,6),(27,13.5),(19.5,13.5),(19.5,21),(14,21),(8,21),(8,34),(18,34),(25,34)])
 path(ax,[(25,34),(18,34),(8,34),(8,12),(8,6),(15,6)])
 mark(ax,8,21,6); mark(ax,25,34,7)
 ax.text(37.5,28,'CATWALK',rotation=90,ha='center',va='center',color=MUT,fontsize=7,zorder=4)

def basement(ax):
 base(ax,'B01  /  Infrastructure','Elevation −5 m · partial footprint 36 × 18 m')
 ax.add_patch(Rectangle((0,0),60,40,fill=False,ec='#566672',lw=1,ls='--',zorder=1)); ax.text(30,31,'GROUND FOOTPRINT ABOVE',ha='center',color=MUT,fontsize=10)
 room(ax,12,12,36,6,'service','Infrastructure corridor',(30,16.7)); stair(ax,12,0,6,12,'B'); room(ax,18,0,6,12,'storage','Utility\nroom',(21,3),7); room(ax,24,0,12,12,'power','Power\nsystems',(30,3)); room(ax,36,0,12,12,'core','Intelligence\ncore',(42,3));
 for x in [25,29,33]: prop(ax,x,6,2,4)
 ax.add_patch(Circle((42,8),2.2,fc='#6cbac9',ec='#9ae5ed',alpha=.4,zorder=3)); ax.add_patch(Circle((42,8),1.1,fc='none',ec='#9ae5ed',zorder=3))
 for x,lock in [(15,False),(21,False),(30,False),(42,True)]: door(ax,x,12,'h',locked=lock)
 path(ax,[(15,6),(15,14),(30,14),(30,8),(30,14),(42,14),(42,8)])
 path(ax,[(43,8),(43,15),(15,15),(15,7)])
 mark(ax,30,8,8); mark(ax,42,8,9)

def section(ax):
 ax.set_facecolor(BG); ax.set_xlim(-4,64); ax.set_ylim(-8,16); ax.set_aspect('equal'); ax.axis('off'); ax.set_title('SECTION A–A  /  East–west at Y = 20 m',loc='left',color=INK,fontsize=17,fontweight='bold',pad=12)
 ax.add_patch(Rectangle((0,-5),60,5,fc='#292c2c',ec='none')); ax.plot([-3,63],[0,0],color=MUT,lw=1.2)
 for x,w,k,z,h in [(0,12,'storage',0,6),(12,6,'service',0,6),(0,18,'garden',6,6),(18,18,'atrium',0,12),(36,24,'manufacturing',0,12)]: ax.add_patch(Rectangle((x,z),w,h,fc=COL[k],ec=WALL,lw=1.4))
 for x,w in [(18,3),(33,3),(36,3),(57,3)]: ax.add_patch(Rectangle((x,5.7),w,.3,fc='#b9bfc0',ec=WALL,lw=.5))
 ax.text(9,3,'Storage / service',ha='center',color=INK,fontsize=8); ax.text(9,9,'Gardens',ha='center',color=INK,fontsize=10); ax.text(27,8.5,'Atrium void',ha='center',color=INK,fontsize=10); ax.text(48,8.5,'Manufacturing void',ha='center',color=INK,fontsize=10); ax.text(30,-2.5,'Basement ends at Y = 18 m; not intersected by this section',ha='center',color=MUT,fontsize=8)
 for z,t in [(0,'±0'),(6,'+6'),(12,'+12'),(-5,'−5')]: ax.text(-1,z,t,ha='right',va='center',color=MUT,fontsize=8)
 ax.plot([0,60],[12,12],lw=2.6,color=WALL)
 ax.text(30,14,'Roof / skylight design to be developed',ha='center',color=MUT,fontsize=8)

def section_b(ax):
 ax.set_facecolor(BG); ax.set_xlim(-4,44); ax.set_ylim(-8,16); ax.set_aspect('equal'); ax.axis('off'); ax.set_title('SECTION B–B  /  South–north at X = 15 m',loc='left',color=INK,fontsize=17,fontweight='bold',pad=12)
 ax.add_patch(Rectangle((0,-5),40,5,fc='#292c2c',ec='none')); ax.plot([-3,43],[0,0],color=MUT,lw=1.2)
 for y,w,k,z,h in [(0,12,'stairs',-5,5),(12,6,'service',-5,5),(0,12,'stairs',0,6),(12,16,'service',0,6),(28,12,'service',0,6),(0,12,'stairs',6,6),(12,28,'garden',6,6)]: ax.add_patch(Rectangle((y,z),w,h,fc=COL[k],ec=WALL,lw=1.2))
 for z1,z2 in [(-5,0),(0,6)]:
  for j in range(10):
   y=1+j; z=z1+(z2-z1)*j/10; ax.plot([y,y+1,y+1],[z,z,z+(z2-z1)/10],color='#c5d0d4',lw=.8)
 ax.text(6,9,'Stair B',ha='center',color=INK,fontsize=9); ax.text(26,9,'Botanical research / gardens',ha='center',color=INK,fontsize=10); ax.text(20,3,'Service corridor',ha='center',color=INK,fontsize=9); ax.text(34,3,'Activation access',ha='center',color=INK,fontsize=8); ax.text(15,-2.5,'B01',ha='center',color=INK,fontsize=8); ax.text(29,-2.5,'Solid ground',ha='center',color=MUT,fontsize=9)
 for z,t in [(0,'±0'),(6,'+6'),(12,'+12'),(-5,'−5')]: ax.text(-1,z,t,ha='right',va='center',color=MUT,fontsize=8)
 ax.plot([0,40],[12,12],lw=2.6,color=WALL); ax.text(20,14,'South → north  |  stair flights schematic only',ha='center',color=MUT,fontsize=8)

for fn,name in [(ground,'L01_ground'),(upper,'L02_upper'),(basement,'B01_basement'),(section,'section_AA'),(section_b,'section_BB')]:
 fig,ax=plt.subplots(figsize=(10,4.4 if fn in (section,section_b) else 7),facecolor=BG); fn(ax); fig.subplots_adjust(left=.05,right=.95,top=.89,bottom=.05)
 fig.savefig(P/(name+'.png'),dpi=180,facecolor=BG,bbox_inches='tight',pad_inches=.22); fig.savefig(P/(name+'.svg'),facecolor=BG,bbox_inches='tight',pad_inches=.22); plt.close(fig)
fig=plt.figure(figsize=(15,12),facecolor=BG); gs=fig.add_gridspec(2,2,hspace=.26,wspace=.12,left=.05,right=.96,top=.87,bottom=.12)
for f,g in zip([ground,upper,basement,section],gs): pass
for i,f in enumerate([ground,upper,basement,section]): f(fig.add_subplot(gs[i//2,i%2]))
fig.text(.05,.965,'RAVE EXPLORER  /  FACILITY V0.2',fontsize=25,color=INK,fontweight='bold'); fig.text(.05,.93,'PROJECT AURORA  •  CONCEPTUAL GAME ARCHITECTURE  •  METRIC GRID  •  NORTH UP',fontsize=11,color=MUT)
fig.text(.05,.078,'ROUTE   1 Wake  →  2 Atrium  →  3 Maintenance  →  4 Assembly  →  5 Security  →  6 Gardens  →  7 Research  →  8 Power  →  9 Core  →  10 Exit',color=ROUTE,fontsize=10)
fig.text(.05,.052,'A = ground/upper stairs     B = all-level stairs     Cyan = open passage     Red dashed = initially locked / gated     Yellow dashed = suggested progression',color=MUT,fontsize=10)
fig.text(.05,.028,'Concept zones and centerline coordinates; wall thickness, actual stair geometry, roof and collision clearance remain to be validated.',color=MUT,fontsize=9)
fig.savefig(P/'master_plan.png',dpi=160,facecolor=BG); fig.savefig(P/'master_plan.svg',facecolor=BG); plt.close(fig)
