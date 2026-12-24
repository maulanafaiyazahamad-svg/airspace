#!/bin/bash
# The pictures of the games, one sheet per game. Run in this folder with the blender python: BL=.../blend/bin/python ./khel.sh
set -e; OUT=../../assets/khel; mkdir -p k2 "$OUT"
# aam: the mango game
$BL shoot.py 430 40 k2 aam1 aam2 aam3 patte1 patte2 patte3 patte4 ekpatta; $BL shoot.py 1100 40 k2 daal; $BL shoot.py 700 24 k2 tokri; $BL soft.py
$BL sheet.py k2 $OUT/aam 1024 84 daal:1016 tokri_back+tokri_front:500 patte1:290 patte2:270 patte3:290 patte4:250 aam1:176 aam2:176 aam3:176 ekpatta:120 dhundh1 dhundh2 soft
# phal: the fruit game. The fruit is 3D (js/games/fruit.js), so it needs its skins and insides, painted by formulas ; the glass and straw are rendered
mkdir -p skins caps g1; $BL skins.py; $BL caps.py; $BL phalsheet.py $OUT/phal3d 82
$BL gilas.py g1 gilas ras nali; $BL gpost.py; $BL chheenta.py g1
$BL sheet.py g1 $OUT/phal 1024 90 gilas2+ras2:240 nali:130 chheenta1:250 chheenta2:250 chheenta3:250 chheenta4:250 soft:64
# ball: the balls of Ball Uchhalo. 3D too (js/games/balls.js), only their skins are painted
$BL balls.py; $BL ballsheet.py $OUT/ball3d 84 2 gubbara beach football basket tennis leather safed=ffffff
# cricket: the ground is painted by formulas, bat, stumps and machine are rendered, the ball is 3D like the others
mkdir -p c1; $BL maidan.py $OUT/maidan2.webp 78 1280
$BL shoot.py 900 48 c1 balla; $BL shoot.py 520 40 c1 stump machine; $BL shoot.py 760 48 c1 khamba; $BL shoot.py 220 40 c1 gilli
$BL sheet.py c1 $OUT/cric 1024 90 balla:150 machine:150 khamba:190 stump:42 gilli:150
$BL balls.py safed; $BL ballsheet.py $OUT/cric3d 84 1 safed
