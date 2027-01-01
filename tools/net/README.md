# The network that knows what a hand looks like

`js/engine/learned.js` cuts the player's hand out of the camera's picture. It uses a tiny network whose numbers are in `assets/hand/learned.bin`. This folder makes them.

Why: colours alone can't tell the bright side of a finger from a beige wall. On films of drawn hands the old way looked perfect (0.75 px off), on photographs of real hands it was 5 to 6 px off, and nails, rings and henna
sat beside the finger with it. **Drawn hands are not enough: measure on photographs of real ones.**

How it is taught: photographs of hands (Open Images, CC BY) are looked at by the app's own tracker, a big network (SAM 2, Apache 2.0) cuts these hands out cleanly, and the small one learns to do the same from the picture and the 21
points, with other rooms behind the hand, walls in the colour of its bright side, light from one side, shadows, sleeves, a fast hand, noise, and with the very errors that the small tracker of cheap phones makes.

**The photographs show people. They stay on the machine (`NET_HOME`, by default `~/.cache/shahzad-net`) and never go into a repo. Only the numbers do.**

    python -m venv env && env/bin/pip install numpy pillow scipy onnxruntime        for the teacher
    PyTorch (CPU) and OpenCV for the rest; from here pypi has no small PyTorch, conda-forge has: micromamba create -p torch python=3.12 pytorch-cpu opencv scipy
    export NET_HOME=folder

    env/bin/python -I fetch.py; env/bin/python -I fetch.py train                    the pictures (about 8000, 2 GB, 10 minutes)
    node look.js 0 1 full; LIST=oi/list_train.json TAG=_train node look.js 0 1 full  the app's big tracker looks at every hand (5 a second); the same with lite: the small one
    env/bin/python -I label.py $NET_HOME/oi/seen_full_0.json $NET_HOME/lab 0 3      the teacher, part 0 of 3 (run 0, 1 and 2 at once; 3.6 s a hand and core). labsheet.py shows what it did
    torch/bin/python -I drawn.py <films>                                            some drawn hands too, whose edges are known exactly
    THREADS=3 torch/bin/python -I teach.py net.pt 25 16,32,48 1,2,3                 25 minutes on 4 cores. FROM=net.pt goes on with one
    torch/bin/python -I export.py net.pt ../../assets/hand/learned.bin              the numbers as half floats, about 40 KB
    torch/bin/python -I same.py net.pt && node same.js                              does the graphics chip say the same as PyTorch?

`data.py`: which labels are good, and `frame()`: the picture as the network sees it (the hand upright, always of the same size). `net.py`: the network and what it is given. `lesson.py`: everything that happens to a photograph before
the network sees it. `peek.py` shows a sheet of that: look at it after every change.

Whoever changes `frame()`, `prior()`, `inputs()` or the layers changes `js/engine/learned.js` in the same way, and `same.js` has to say 0.00 again.

How good it is on photographs is measured with the whole app around it: `tools/photofilm.js` makes a film of them (`MASKS`: with the true edges), `NET=file node tools/cutlab.js film.mjpeg` compares.
