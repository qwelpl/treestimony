Animated video with music made in code and no narration. Serve `web/`, then:
```
node video/capture.mjs http://127.0.0.1:8099/   # pictures of the real app
python video/grid.py FOLDER                      # sheet of test photos
node video/data.mjs                              # numbers and rings from the test results
python video/music.py music.wav 162.94
node video/record.cjs treestimony.mp4 music.wav
```
