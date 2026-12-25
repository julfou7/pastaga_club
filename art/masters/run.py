"""Runs a script made for the `bpy` module inside an installed Blender, which has the graphics card ready:
blender -b --factory-startup -P run.py -- script.py arguments"""
import os, sys
sys.argv = sys.argv[sys.argv.index("--") + 1:]
sys.path[:0] = [os.getcwd(), os.path.dirname(os.path.abspath(sys.argv[0]))]
exec(compile(open(sys.argv[0], encoding="utf-8").read(), sys.argv[0], "exec"))
