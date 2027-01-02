"""sound for the moving test: a log drum for every twig that lands, a harp and a low flute when he bows. VSCO 2 CE, CC0"""
import numpy as np, subprocess, sys
W='../vsco/w/'; SR=48000; N=int(6.2*SR); m=np.zeros((N,2),np.float32); rng=np.random.default_rng(3)
def L(n,rate=1.): r=subprocess.run(['ffmpeg','-v','error','-i',W+n,'-af','silenceremove=start_periods=1:start_threshold=-50dB','-f','f32le','-ac','2','-ar',str(int(SR/rate)),'-'],capture_output=True).stdout; return np.frombuffer(r,np.float32).reshape(-1,2).copy()
def put(y,t,g,pan=0.,cut=None):
    if cut: k=int(cut*SR); y=y[:k]; f=min(len(y),int(.5*SR)); y[-f:]*=np.linspace(1,0,f)[:,None]
    k=int(t*SR); y=y[:N-k]; m[k:k+len(y)]+=y/max(.05,np.abs(y).max())*g*np.array([1-max(0,pan),1+min(0,pan)])
T=lambda f:f/12
for i,f in enumerate([7,9,12,14,16,18,20,22,24,26,28,30]): put(L(('LogDrumLo' if i%3!=1 else 'LogDrumHi')+'_MedM_v%d_rr%d_Sum.wav'%(1+(i%4==0),1+i%2),2**(rng.integers(-2,3)/12)),T(f),.20+.02*i*(i%2),pan=.45*(-1)**i)
for n,f,g in (('KSHarp_A2_mf.wav',7,.24),('KSHarp_E3_mf.wav',19,.24),('KSHarp_A2_mf.wav',31,.34),('KSHarp_C5_mf.wav',33,.22),('KSHarp_E5_mf.wav',36,.20)): put(L(n),T(f),g,cut=3.2)
put(L('LDFlute_susNV_A3_v1_1.wav'),T(33),.16,cut=2.6); m*=np.minimum(1,(N-np.arange(N))/(SR*.9))[:,None]; m/=np.abs(m).max()/.8; open('out/mix.f32','wb').write(m.tobytes())
subprocess.run('ffmpeg -y -v error -f f32le -ac 2 -ar 48000 -i out/mix.f32 -af loudnorm=I=-16:TP=-1.5 -ar 48000 out/mix.wav',shell=True,check=True)
