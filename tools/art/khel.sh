#!/bin/bash
# The pictures of the games, one sheet per game. Run in this folder with the blender python: BL=.../blend/bin/python ./khel.sh
set -e; OUT=../../assets/khel; mkdir -p k2 "$OUT"
# aam: the mango game
$BL shoot.py 430 40 k2 aam1 aam2 aam3 patte1 patte2 patte3 patte4 ekpatta; $BL shoot.py 1100 40 k2 daal; $BL shoot.py 700 24 k2 tokri; $BL soft.py
$BL sheet.py k2 $OUT/aam 1024 84 daal:1016 tokri_back+tokri_front:500 patte1:290 patte2:270 patte3:290 patte4:250 aam1:176 aam2:176 aam3:176 ekpatta:120 dhundh1 dhundh2 soft
