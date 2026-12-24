"""Still pictures, to judge the scene: python still.py 24 '[["out.png", 960, 600, x, y, z, yaw, pitch, fov], ...]'"""
import os; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "vague.py")).read())
import json; print("built", round(time.process_time()), "s", flush=True)
for path, wide, high_, *view in json.loads(sys.argv[2]): camera(*view); render(path, wide, high_, int(sys.argv[1]))
