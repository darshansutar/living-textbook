/* generated from projects/iti-fitter-m1-safety/script_e1.json by build_lab_hazard.py - edit those, not this file */
window.WORKBENCH = {
 "en": {
  "id": "iti-m1-ep1-hazard-ppe-signs",
  "title": "Match the hazard and the sign",
  "kicker": "ITI · Fitter · Safety lab",
  "sub": "Choose the right protection for each hazard, sort the four safety signs, then make the drilling machine area safe.",
  "guide": "Patil sir",
  "guideRole": "Fitter trade instructor",
  "ui": {
   "back": "Back",
   "mute": "Mute",
   "next": "Next",
   "step": "Step {n} of {total}",
   "begin": "Start the lab",
   "sound": "Sound",
   "choose": "",
   "finish": "Finish",
   "listen": "Listen",
   "replay": "Hear again",
   "showMe": "Show me",
   "chapter": "The lab",
   "doneTag": "Done",
   "notThat": "Not that one. {hint}.",
   "chapters": "Steps",
   "readout": {
    "s1": "Hazard: flying dust · Loud noise",
    "s2": "Hazard: sparks · Arc rays",
    "s3": "Hazard: wet floor",
    "s4": "Signs sorted: 0 of 4",
    "s4a": "Signs sorted: 1 of 4",
    "s4b": "Signs sorted: 2 of 4",
    "s4c": "Signs sorted: 3 of 4",
    "s4d": "Signs sorted: 4 of 4",
    "s5": "Unsafe conditions found: 0 of 4",
    "s5a": "Unsafe conditions found: 1 of 4",
    "s5b": "Unsafe conditions found: 2 of 4",
    "s5c": "Unsafe conditions found: 3 of 4",
    "s5d": "Unsafe conditions found: 4 of 4",
    "s6": "Drilling area: power ON",
    "off": "Drilling area: power OFF"
   }
  },
  "end": {
   "hub": "Steps",
   "more": "",
   "next": "Next",
   "again": "Practise again",
   "clean": "You did every step right.",
   "allDone": "",
   "heading": "Well done!",
   "mistakes": "Practise these again"
  },
  "chapters": [
   {
    "id": "job",
    "title": "Match the hazard and the sign",
    "kind": "Hazard, PPE and signs",
    "intro": "",
    "done": "You matched the protection to the hazard, sorted the four signs and made the machine area safe.",
    "steps": [
     {
      "id": "s1",
      "title": "Grinding",
      "view": "grind",
      "setup": [
       "readout:s1",
       "zone:grind"
      ],
      "tasks": [
       {
        "say": "Grinding throws dust and makes noise. What do you choose?",
        "choices": [
         {
          "text": "Welder's screen and apron",
          "pic": "pics/card_grind_screen.jpg",
          "say": "The welder's screen is for welding. Use goggles for flying dust and ear protection for high noise.",
          "do": [
           "hurt:grind"
          ],
          "undo": [
           "hurt:off"
          ]
         },
         {
          "text": "Goggles and ear protection",
          "pic": "pics/card_grind_right.jpg",
          "right": true,
          "say": ""
         },
         {
          "text": "Gum boots only",
          "pic": "pics/card_grind_boots.jpg",
          "say": "Gum boots are for wet areas. Use goggles for flying dust and ear protection for high noise.",
          "do": [
           "hurt:grind"
          ],
          "undo": [
           "hurt:off"
          ]
         }
        ],
        "after": [
         "safe:grind"
        ]
       },
       {
        "say": "Yes. Goggles for flying dust, and earplugs or ear muffs for high noise."
       }
      ]
     },
     {
      "id": "s2",
      "title": "Welding",
      "view": "weld",
      "setup": [
       "readout:s2",
       "zone:weld"
      ],
      "tasks": [
       {
        "say": "Welding gives sparks and rays. What do you choose?",
        "choices": [
         {
          "text": "Goggles and ear muffs",
          "pic": "pics/card_weld_ppe_ear.jpg",
          "say": "Not enough for welding. Use the face or head shield with a welder's screen, gloves, leather apron and leg guards.",
          "do": [
           "hurt:weld"
          ],
          "undo": [
           "hurt:off"
          ]
         },
         {
          "text": "Welder's screen, gloves, apron, leg guards",
          "pic": "pics/card_weld_right.jpg",
          "right": true,
          "say": ""
         },
         {
          "text": "Nose mask only",
          "pic": "pics/card_weld_mask.jpg",
          "say": "A nose mask is for dust, fumes, gases or vapours. For welding, use the shield with a welder's screen, gloves, leather apron and leg guards.",
          "do": [
           "hurt:weld"
          ],
          "undo": [
           "hurt:off"
          ]
         }
        ],
        "after": [
         "safe:weld"
        ]
       },
       {
        "say": "Yes. The welder's screen, hand gloves, leather apron and leg guards protect against rays and hot spatter."
       }
      ]
     },
     {
      "id": "s3",
      "title": "Wet floor",
      "view": "wet",
      "setup": [
       "readout:s3",
       "zone:wet"
      ],
      "tasks": [
       {
        "say": "The floor is wet. What do you choose for your feet?",
        "choices": [
         {
          "text": "Gum boots",
          "pic": "pics/card_wet_boots.jpg",
          "right": true,
          "say": ""
         },
         {
          "text": "Safety shoes",
          "pic": "pics/card_wet_shoes.jpg",
          "say": "Safety shoes are for falling-object hazards. For wet areas, use gum boots.",
          "do": [
           "hurt:wet"
          ],
          "undo": [
           "hurt:off"
          ]
         },
         {
          "text": "Open sandals",
          "pic": "pics/card_wet_sandals.jpg",
          "say": "No. Choose protection for the hazard. For wet areas, use gum boots.",
          "do": [
           "hurt:wet"
          ],
          "undo": [
           "hurt:off"
          ]
         }
        ],
        "after": [
         "safe:wet"
        ]
       },
       {
        "say": "Yes. Use gum boots in wet areas."
       }
      ]
     },
     {
      "id": "s4",
      "title": "Four signs",
      "view": "signs",
      "setup": [
       "readout:s4",
       "zone:signs",
       "pick:warning"
      ],
      "tasks": [
       {
        "say": "A panel carries a warning of electric shock. Sort the four signs by shape and colour: prohibition, mandatory, warning and information.",
        "choices": [
         {
          "text": "Warning",
          "right": true,
          "say": ""
         },
         {
          "text": "Prohibition",
          "say": "Not quite. Look at the shape and the colour of the highlighted sign.",
          "do": [
           "flash:sg-warning"
          ]
         },
         {
          "text": "Information",
          "say": "Not quite. Look at the shape and the colour of the highlighted sign.",
          "do": [
           "flash:sg-warning"
          ]
         },
         {
          "text": "Mandatory",
          "say": "Not quite. Look at the shape and the colour of the highlighted sign.",
          "do": [
           "flash:sg-warning"
          ]
         }
        ],
        "after": [
         "label:warning",
         "readout:s4a",
         "pick:mandatory"
        ],
        "chips": []
       },
       {
        "say": "What kind of sign is this one?",
        "choices": [
         {
          "text": "Mandatory",
          "right": true,
          "say": ""
         },
         {
          "text": "Information",
          "say": "Not quite. Look at the shape and the colour of the highlighted sign.",
          "do": [
           "flash:sg-mandatory"
          ]
         },
         {
          "text": "Prohibition",
          "say": "Not quite. Look at the shape and the colour of the highlighted sign.",
          "do": [
           "flash:sg-mandatory"
          ]
         },
         {
          "text": "Warning",
          "say": "Not quite. Look at the shape and the colour of the highlighted sign.",
          "do": [
           "flash:sg-mandatory"
          ]
         }
        ],
        "after": [
         "label:mandatory",
         "readout:s4b",
         "pick:information"
        ],
        "chips": [
         {
          "at": "sg-warning",
          "text": "Warning"
         }
        ]
       },
       {
        "say": "What kind of sign is this one?",
        "choices": [
         {
          "text": "Information",
          "right": true,
          "say": ""
         },
         {
          "text": "Mandatory",
          "say": "Not quite. Look at the shape and the colour of the highlighted sign.",
          "do": [
           "flash:sg-information"
          ]
         },
         {
          "text": "Warning",
          "say": "Not quite. Look at the shape and the colour of the highlighted sign.",
          "do": [
           "flash:sg-information"
          ]
         },
         {
          "text": "Prohibition",
          "say": "Not quite. Look at the shape and the colour of the highlighted sign.",
          "do": [
           "flash:sg-information"
          ]
         }
        ],
        "after": [
         "label:information",
         "readout:s4c",
         "pick:prohibition"
        ],
        "chips": [
         {
          "at": "sg-warning",
          "text": "Warning"
         },
         {
          "at": "sg-mandatory",
          "text": "Mandatory"
         }
        ]
       },
       {
        "say": "What kind of sign is this one?",
        "choices": [
         {
          "text": "Prohibition",
          "right": true,
          "say": ""
         },
         {
          "text": "Warning",
          "say": "Not quite. Look at the shape and the colour of the highlighted sign.",
          "do": [
           "flash:sg-prohibition"
          ]
         },
         {
          "text": "Mandatory",
          "say": "Not quite. Look at the shape and the colour of the highlighted sign.",
          "do": [
           "flash:sg-prohibition"
          ]
         },
         {
          "text": "Information",
          "say": "Not quite. Look at the shape and the colour of the highlighted sign.",
          "do": [
           "flash:sg-prohibition"
          ]
         }
        ],
        "after": [
         "label:prohibition",
         "readout:s4d",
         "pick:off"
        ],
        "chips": [
         {
          "at": "sg-warning",
          "text": "Warning"
         },
         {
          "at": "sg-mandatory",
          "text": "Mandatory"
         },
         {
          "at": "sg-information",
          "text": "Information"
         }
        ]
       },
       {
        "say": "Good. Prohibition is a red circle. Mandatory is a blue circle. Warning is a yellow triangle. Information is a green square or oblong.",
        "chips": [
         {
          "at": "sg-prohibition",
          "text": "Prohibition"
         },
         {
          "at": "sg-mandatory",
          "text": "Mandatory"
         },
         {
          "at": "sg-warning",
          "text": "Warning"
         },
         {
          "at": "sg-information",
          "text": "Information"
         }
        ]
       }
      ]
     },
     {
      "id": "s5",
      "title": "Unsafe machine area",
      "view": "drill",
      "setup": [
       "readout:s5",
       "zone:drill"
      ],
      "tasks": [
       {
        "say": "Look at the drilling machine area. Tap each unsafe condition.",
        "tap": "guard",
        "hint": "Tap the machine part that has lost its guard",
        "chips": [],
        "wrong": {
         "work": {
          "do": [
           "flash:work"
          ],
          "say": "Not that one. Tap the machine part that has lost its guard."
         },
         "loose": {
          "do": [
           "flash:loose"
          ],
          "say": "Not that one. Tap the machine part that has lost its guard."
         },
         "clutter": {
          "do": [
           "flash:clutter"
          ],
          "say": "Not that one. Tap the machine part that has lost its guard."
         }
        },
        "ok": {
         "do": [
          "found:guard",
          "readout:s5a"
         ]
        }
       },
       {
        "say": "Tap the workpiece that is not held down",
        "tap": "work",
        "hint": "Tap the workpiece that is not held down",
        "chips": [
         {
          "at": "guard",
          "text": "No guard",
          "side": "right"
         }
        ],
        "wrong": {
         "loose": {
          "do": [
           "flash:loose"
          ],
          "say": "Not that one. Tap the workpiece that is not held down."
         },
         "clutter": {
          "do": [
           "flash:clutter"
          ],
          "say": "Not that one. Tap the workpiece that is not held down."
         }
        },
        "ok": {
         "do": [
          "found:work",
          "readout:s5b"
         ]
        }
       },
       {
        "say": "Tap the loose chain on the floor",
        "tap": "loose",
        "hint": "Tap the loose chain on the floor",
        "chips": [
         {
          "at": "guard",
          "text": "No guard",
          "side": "right"
         },
         {
          "at": "work",
          "text": "Not clamped",
          "side": "left"
         }
        ],
        "wrong": {
         "clutter": {
          "do": [
           "flash:clutter"
          ],
          "say": "Not that one. Tap the loose chain on the floor."
         }
        },
        "ok": {
         "do": [
          "found:loose",
          "readout:s5c"
         ]
        }
       },
       {
        "say": "Tap the tools and scrap on the floor",
        "tap": "clutter",
        "hint": "Tap the tools and scrap on the floor",
        "chips": [
         {
          "at": "guard",
          "text": "No guard",
          "side": "right"
         },
         {
          "at": "work",
          "text": "Not clamped",
          "side": "left"
         },
         {
          "at": "loose",
          "text": "Loose chain"
         }
        ],
        "wrong": {},
        "ok": {
         "do": [
          "found:clutter",
          "readout:s5d"
         ],
         "say": "Good. Guards stay in position, the workpiece is secure, loose sleeves and chains stay clear, and the machine area stays clear."
        }
       }
      ]
     },
     {
      "id": "s6",
      "title": "Switch-off control",
      "view": "panel",
      "setup": [
       "readout:s6",
       "zone:panel"
      ],
      "chips": [
       {
        "at": "sw-lathe",
        "text": "Lathe area"
       },
       {
        "at": "sw-drill",
        "text": "Drilling area"
       },
       {
        "at": "sw-lights",
        "text": "Lights"
       },
       {
        "at": "sw-main",
        "text": "Main"
       }
      ],
      "tasks": [
       {
        "say": "Now find the switch that cuts the power to this machine area.",
        "tap": "sw-drill",
        "hint": "Tap the switch for the drilling area",
        "wrong": {
         "sw-main": {
          "do": [
           "flash:sw-main"
          ],
          "say": "Not that one. Tap the switch labelled for the drilling area."
         },
         "sw-lathe": {
          "do": [
           "flash:sw-lathe"
          ],
          "say": "Not that one. Tap the switch labelled for the drilling area."
         },
         "sw-lights": {
          "do": [
           "flash:sw-lights"
          ],
          "say": "Not that one. Tap the switch labelled for the drilling area."
         }
        },
        "ok": {
         "do": [
          "power:off",
          "readout:off"
         ],
         "say": "Yes. Know the area each switch controls. If you are unsure which sub-main it is, switch off the main switch."
        }
       }
      ]
     }
    ]
   }
  ]
 }
};
window.WORKBENCH_LANGS = [{"code": "en", "name": "English"}];
window.LAB_LINES = {
 "en": {
  "intro": "Choose the right protection for each hazard, sort the four safety signs, then make the drilling machine area safe.",
  "s1_say": "Grinding throws dust and makes noise. What do you choose?",
  "s1_ok": "Yes. Goggles for flying dust, and earplugs or ear muffs for high noise.",
  "s1_optB": "The welder's screen is for welding. Use goggles for flying dust and ear protection for high noise.",
  "s1_optC": "Gum boots are for wet areas. Use goggles for flying dust and ear protection for high noise.",
  "s2_say": "Welding gives sparks and rays. What do you choose?",
  "s2_ok": "Yes. The welder's screen, hand gloves, leather apron and leg guards protect against rays and hot spatter.",
  "s2_optA": "Not enough for welding. Use the face or head shield with a welder's screen, gloves, leather apron and leg guards.",
  "s2_optC": "A nose mask is for dust, fumes, gases or vapours. For welding, use the shield with a welder's screen, gloves, leather apron and leg guards.",
  "s3_say": "The floor is wet. What do you choose for your feet?",
  "s3_ok": "Yes. Use gum boots in wet areas.",
  "s3_optA": "Safety shoes are for falling-object hazards. For wet areas, use gum boots.",
  "s3_optC": "No. Choose protection for the hazard. For wet areas, use gum boots.",
  "s4_say": "A panel carries a warning of electric shock. Sort the four signs by shape and colour: prohibition, mandatory, warning and information.",
  "s4_ok": "Good. Prohibition is a red circle. Mandatory is a blue circle. Warning is a yellow triangle. Information is a green square or oblong.",
  "s5_say": "Look at the drilling machine area. Tap each unsafe condition.",
  "s5_ok": "Good. Guards stay in position, the workpiece is secure, loose sleeves and chains stay clear, and the machine area stays clear.",
  "s6_say": "Now find the switch that cuts the power to this machine area.",
  "s6_ok": "Yes. Know the area each switch controls. If you are unsure which sub-main it is, switch off the main switch."
 }
};
window.LAB_UI_HI = {"continue": "आगे बढ़ें", "do_again": "फिर से करें"};
