'use strict';
// DOM handles used by the game.
const canvas=document.querySelector('#court'), c=canvas.getContext('2d'), app=document.querySelector('main');
const scoreEl=document.querySelector('#score'), note=document.querySelector('#note'), sb=document.querySelector('#shoot'), rb=document.querySelector('#restart'), tip=document.querySelector('#tip'), md=document.querySelector('#mode'), rules=document.querySelector('#rules');
const stickEl=document.querySelector('#stick'), ringEl=document.querySelector('#ring'), dzEl=document.querySelector('#dz'), knobEl=document.querySelector('#knob');
const menu=document.querySelector('#menu'),resumeB=document.querySelector('#resume'),howEl=document.querySelector('#how'),menuSub=document.querySelector('#menuSub');
