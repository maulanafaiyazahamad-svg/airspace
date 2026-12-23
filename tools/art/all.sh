#!/bin/bash
cd "$(dirname "$0")"; T=../tools/blend/bin/python; D=obj/hi
A="apple ball_ cake2 duck elephant football grapes horse icecream jug kite lemon mango nest orange pencil crown ship tomato umbrella vase watermelon xylophone yoyo zip_ thermos doorbeen dibba"
B="anar imli eekh gift oon ek ainak okhli auzar kamal kharbuja gamla ghadi chammach jhoola thappa dhakkan dhanush nariyal phool bhutta matar rocket lattu sher shatkon tribhuj gyan vriksh"
$T shoot.py 360 40 $D $A > obj/hi_a.log 2>&1 & $T shoot.py 360 40 $D $B > obj/hi_b.log 2>&1 & wait; echo finished >> obj/hi_a.log
