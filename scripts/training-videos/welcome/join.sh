# the four parts + the voice → videos/welcome.mp4 (H.264 + AAC, ready to play before it has all arrived)
printf "file 'seg/%s.mp4'\n" 0 1 2 3 > seg.txt
ffmpeg -y -v error -f concat -safe 0 -i seg.txt -i voice.wav -map 0:v -map 1:a -c:v libx264 -preset faster -crf 25 -maxrate 900k -bufsize 1800k -profile:v high -pix_fmt yuv420p -g 125 -af loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100 -c:a aac -b:a 96k -ac 1 -movflags +faststart -shortest welcome.mp4
