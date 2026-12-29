Animated video with an original piano piece and no narration. The piano is the Salamander Grand by Alexander Holm (CC BY 3.0). Serve `web/`, then:
```
node video/capture.mjs http://127.0.0.1:8099/   # pictures of the real app
python video/grid.py FOLDER                      # sheet of test photos
node video/data.mjs                              # numbers and rings from the test results
python video/music.py music.wav SAMPLES          # needs the four piano packages named in the file
node video/record.cjs treestimony.mp4 music.wav
```
