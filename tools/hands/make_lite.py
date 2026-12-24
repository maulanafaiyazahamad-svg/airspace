#!/usr/bin/env python3
"""Makes assets/model/hand_points_lite.tflite: the quick model for the 21 points of the hand.

The app brings hand_landmarker.task (Google, Apache 2.0), whose model for the points is the "full" one. The "lite" one of the same family lies in the npm
package @mediapipe/hands (Apache 2.0), but without the description that the newer library asks for. This takes the description from the full one and puts
it into the lite one. track-worker.js then swaps the two on the phone, so only 2 MB have to come from the internet.

    pip install flatbuffers && pip install --no-deps ai-edge-litert
    python3 tools/hands/make_lite.py <empty folder for the downloads>

Measured on a computer (tools/hands/bench.js, 120 pictures of a hand with known points): full 39 ms, wrong by 12.5 px in 640; lite 21 ms, wrong by 13.3 px. Both tremble the same.
"""
import io, os, subprocess, sys, zipfile
from ai_edge_litert import schema_py_generated as S
import flatbuffers

root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); work = sys.argv[1]; os.makedirs(work, exist_ok=True)
subprocess.run(["npm", "pack", "@mediapipe/hands@0.4.1675469240", "--silent"], cwd=work, check=True); tgz = [f for f in os.listdir(work) if f.endswith(".tgz")][0]
subprocess.run(["tar", "xzf", tgz, "package/hand_landmark_lite.tflite"], cwd=work, check=True)
full = zipfile.ZipFile(os.path.join(root, "hand_landmarker.task")).read("hand_landmarks_detector.tflite"); lite = open(os.path.join(work, "package/hand_landmark_lite.tflite"), "rb").read()
F = S.ModelT.InitFromObj(S.Model.GetRootAsModel(full, 0)); L = S.ModelT.InitFromObj(S.Model.GetRootAsModel(lite, 0))
data = F.buffers[[m for m in F.metadata if m.name == b"TFLITE_METADATA"][0].buffer].data
b = S.BufferT(); b.data = data; L.buffers.append(b); m = S.MetadataT(); m.name = b"TFLITE_METADATA"; m.buffer = len(L.buffers) - 1; L.metadata = (L.metadata or []) + [m]
fb = flatbuffers.Builder(4 << 20); fb.Finish(L.Pack(fb), file_identifier=b"TFL3"); out = bytes(fb.Output()) + full[full.find(b"PK\x03\x04"):]       # behind the model lies a small zip with the words "Left" and "Right"
to = os.path.join(root, "assets/model/hand_points_lite.tflite"); print(len(out), "bytes", "the same as before" if os.path.exists(to) and open(to, "rb").read() == out else "NEW"); open(to, "wb").write(out)
