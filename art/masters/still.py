"""A still picture to judge the hall, without its public: run.py -- still.py x y z yaw pitch fov wide high file"""
exec(open("hall.py", encoding="utf-8").read())
x, y, z, yaw, pitch, fov, w, h = map(float, sys.argv[1:9]); faces(); camera(x, y, z, yaw, pitch, fov); render(sys.argv[9], int(w), int(h), 64)
