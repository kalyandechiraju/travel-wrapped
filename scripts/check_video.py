"""Check the sample's decoded video and audio without importing application code."""
import json
import sys
from array import array
from math import sqrt
from statistics import mean
from subprocess import check_output

video = sys.argv[1]
probe = json.loads(check_output(['ffprobe', '-v', 'error','-show_streams','-show_format','-of','json',video]))
v, a = probe['streams']
print(v['codec_name'],v['width'],v['height'],v['pix_fmt'],v['color_range'],v['r_frame_rate'], v['nb_frames'],v['duration'])
print(a['codec_name'],a['profile'],a['sample_rate'],a['duration'],probe['format']['size'],'bytes')
assert (v['codec_name'],v['width'],v['height'],v['pix_fmt'],v['r_frame_rate']) == ('h264',1080,1920,'yuv420p','30/1')
assert int(v['nb_frames']) == 789 and float(v['duration']) == 26.3
assert int(probe['format']['size']) < 45_000_000
assert a['codec_name']=='aac' and a['sample_rate']=='48000'
base=['ffmpeg','-v','error','-xerror','-threads','2','-i',video,'-filter_threads','1','-threads','1']
raw=check_output(base+['-an','-vf','scale=54:96,format=gray','-f','rawvideo','-'])
n=54*96
assert len(raw)==n*789
frames=[raw[i:i+n] for i in range(0,len(raw),n)]
means=[sum(f)/n for f in frames]
changes=[(sum(abs(a-b) for a,b in zip(f,g))/n,i) for i,(f,g) in enumerate(zip(frames,frames[1:]),1)]
print('Luma min/max',min(means),max(means),'largest adjacent differences',sorted(changes,reverse=True)[:12])
assert min(means)>10 and max(means)<245 and all(max(f)-min(f)>50 for f in frames)
pcm=array('f',check_output(base+['-vn','-ac','1','-f','f32le','-']))
print('Peak amplitude',max(map(abs,pcm)))
for frame in (53,180,310,420,535,623,713):
    def rms(i):
        buf=pcm[i*1600:(i+1)*1600]
        return sqrt(mean(x*x for x in buf))
    energy,peak=max((rms(i),i) for i in range(frame-5,frame+6))
    print('Impact',frame,'peak frame',peak,'RMS',round(energy,4))
    assert abs(frame-peak)<=1 and energy>.05
