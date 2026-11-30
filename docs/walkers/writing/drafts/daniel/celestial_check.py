from math import *
def n(x): return x%360
R=radians
def jd(Y,M,D):
    y,m=Y,M
    if M<=2: y-=1;m+=12
    A=floor(y/100);B=2-A+floor(A/4)
    return floor(365.25*(y+4716))+floor(30.6001*(m+1))+D+B-1524.5
def sun(T):
    L0=280.46646+36000.76983*T;M=357.52911+35999.05029*T;Mr=R(M)
    return n(L0+(1.914602-0.004817*T)*sin(Mr)+0.019993*sin(2*Mr)+0.000289*sin(3*Mr))
def moon(T):
    Lm=218.3165+481267.8813*T;D=297.8502+445267.1115*T;M=357.5291+35999.0503*T;Mm=134.9634+477198.8676*T;F=93.2720+483202.0175*T
    return n(Lm+6.289*sin(R(Mm))-1.274*sin(R(2*D-Mm))+0.658*sin(R(2*D))+0.214*sin(R(2*Mm))-0.186*sin(R(M))-0.114*sin(R(2*F)))
def ma(L,p): return n(L-p)
def inner(h,d,T):
    s=sun(T);e=n(s+180);df=R(h-e);return n(s+degrees(atan2(sin(df)*d,cos(df)*d-1)))
def outer(h,d,T):
    s=sun(T);e=n(s+180);dd=h-e;dr=R(dd);return n(h+degrees(atan2(sin(dr),cos(dr)*d-1))-dd)
def planet(p,T):
    tbl={'mercury':(252.2509,149472.6746,77.4561,23.44,2.9818,.387,'i'),'venus':(181.9798,58517.8157,131.5637,.7758,.0033,.723,'i'),
    'mars':(355.4330,19140.2993,336.0602,10.6912,.6228,1.524,'o'),'jupiter':(34.3515,3034.9057,14.3312,5.5549,.1683,5.203,'o'),
    'saturn':(50.0774,1222.1138,93.0572,6.3585,.2204,9.537,'o')}
    a,b,pp,c1,c2,d,k=tbl[p];L=n(a+b*T);M=ma(L,pp);h=n(L+c1*sin(R(M))+c2*sin(R(2*M)))
    return inner(h,d,T) if k=='i' else outer(h,d,T)
signs='Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split()
for hh,mm in [(7,10),(8,0)]:
    J=jd(2026,8,13+hh/24+mm/1440);T=(J-2451545)/36525;dT=1/36525
    s=sun(T);mo=moon(T);ay=23.85+0.01396*(T*100)
    print('UTC',hh,mm,'sun',round(s,2),'moon trop',round(mo,2),signs[int(mo//30)],'sidereal',signs[int(n(mo-ay)//30)],'elong',round(n(mo-s),1))
    for p in ['mercury','venus','mars','jupiter','saturn']:
        dl=(planet(p,T)-planet(p,T-dT)+540)%360-180
        print(' ',p,round(planet(p,T),2),'RETRO' if dl<0 else 'direct')
