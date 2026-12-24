import traps from './traps.js';

// One hazard runs through the whole one-shot. `seen` has a line for each of rooms 1 to 4, getting worse as they go.
// Weather has `indoors` as well, for when the party can only hear it, and `after` for once it is all over.
export default [
  { id: 'none', name: 'None', variants: [] }, // only when it is asked for
  {"id":"dangerous-terrain","name":"Dangerous terrain","variants":[
    {"id":"collapsing-floor","name":"collapsing floor","seen":[
      "The ground shifts as you step on to it, and [[cracks run out from under your feet]].",
      "The cracks are here too, and [[there are holes where the ground used to be]].",
      "[[Something gives way under your feet]], and you only just step back in time.",
      "[[Half of the ground has already fallen in]], and the rest is creaking."],
     "effect":"a 10-foot patch gives way. DC {{dc}} Dexterity save or fall, taking {{damage}} bludgeoning damage and landing prone."},
    {"id":"rockslide","name":"rockslide","seen":[
      "[[Small stones patter down]] from above, and then stop.",
      "There are [[fresh rocks]] all over the ground, and dust still in the air.",
      "[[Stones start to fall]], and you have to keep close to the wall.",
      "Overhead, [[a great slab of rock]] is starting to slip."],
     "effect":"stone crashes down a 10-foot-wide line. DC {{dc}} Dexterity save, {{damage}} bludgeoning damage, half on a success."},
    {"id":"lava","name":"lava","seen":[
      "[[Red light shows through cracks]] in the ground, and your boots are getting hot.",
      "[[A thin stream of lava]] crosses the ground. You can step over it, for now.",
      "[[Lava spits up]] through the cracks as you pass.",
      "[[The lava is rising]], and the edges of the rock are starting to glow."],
     "effect":"lava spits across a 10-foot square. DC {{dc}} Dexterity save or take {{damage}} fire damage."},
    {"id":"quicksand","name":"quicksand","seen":[
      "[[The ground is soft]], and your footprints fill in behind you.",
      "[[A single boot]] sticks up out of the ground, and the ground has closed tight around it.",
      "[[The ground pulls at your feet]], and it is harder to get free each time.",
      "[[The ground is moving]], very slowly, like something breathing."],
     "effect":"the ground swallows a 10-foot square. DC {{dc}} Strength save or be restrained, taking {{damage}} bludgeoning damage at the start of each turn until pulled free."}]},
  { id: 'traps', name: 'Traps', variants: traps },
  {"id":"weather","name":"Hazardous weather","variants":[
    {"id":"lightning","name":"lightning","indoors":"Even in here, you can hear [[the thunder]].","after":"The storm has moved on.","seen":[
      "The sky has gone black. [[Lightning]] hits the ground close by, and the thunder comes at the same time.",
      "[[Lightning strikes]] again, and leaves a smoking black mark on the ground ahead.",
      "The hair stands up on your arms, a moment before [[the lightning]] hits.",
      "[[Lightning strikes every few seconds]] now, and it is striking here."],
     "effect":"lightning hits a random creature in the open. DC {{dc}} Dexterity save, {{damage}} lightning damage, half on a success."},
    {"id":"hail","name":"hail","indoors":"Even in here, you can hear [[the hail]] outside.","after":"The hail has stopped at last.","seen":[
      "[[Hail]] is coming down, in lumps as big as fists.",
      "[[The hail is getting heavier]], and it is hard to hear each other over it.",
      "[[The hail is coming in sideways]] now, and there is not much to hide behind.",
      "[[The hail]] has broken everything that it can break, and it has not stopped."],
     "effect":"hail hammers everyone without cover. DC {{dc}} Constitution save or take {{damage}} cold damage."},
    {"id":"acid-rain","name":"acid rain","indoors":"Even in here, you can hear [[the rain]] hissing outside.","after":"The rain has stopped, and nothing is smoking any more.","seen":[
      "It is raining, and [[the rain burns]]. Thin smoke rises from your cloaks.",
      "[[The rain is eating holes]] in everything that it touches.",
      "[[Burning rain]] collects in pools at your feet.",
      "[[The rain is heavier here]], and the ground hisses under it."],
     "effect":"burning rain falls on everyone without cover. DC {{dc}} Constitution save or take {{damage}} acid damage."}]},
  {"id":"obscured","name":"Obscured vision","variants":[
    {"id":"fog","name":"fog","indoors":"[[The fog]] has followed you in, and it lies ankle deep across the ground.","after":"The fog is starting to lift.","seen":[
      "[[Thick fog]] has rolled in, and you can barely see each other.",
      "[[The fog is thicker here]], and you find your way with one hand out in front of you.",
      "[[Shapes move in the fog]], and most of them turn out to be nothing.",
      "[[The fog opens for a moment]], and then it closes again behind you."],
     "effect":"the fog rolls in and everything beyond 10 feet is heavily obscured. DC {{dc}} Wisdom (Perception) check or blunder into something sharp for {{damage}} damage when moving at full speed."},
    {"id":"bushes","name":"thick bushes","seen":[
      "[[Bushes]] crowd in on both sides, with thorns as long as your fingers.",
      "[[The bushes are thicker here]], and you have to cut your way through.",
      "[[The thorns close up behind you]] as soon as you have passed.",
      "[[A wall of thorns]] runs all the way round, with no way out but through."],
     "effect":"thorny growth blocks line of sight beyond 10 feet. DC {{dc}} Dexterity save or take {{damage}} piercing damage when pushing through."},
    {"id":"smoke","name":"smoke","seen":[
      "[[Smoke]] hangs in the air, and it catches in your throat.",
      "[[The smoke is thicker here]], and you cannot see where it comes from.",
      "[[Thick smoke]] rolls along above your heads, lower all the time.",
      "[[Smoke is pouring in]] from somewhere, and everybody is coughing."],
     "effect":"smoke fills a 20-foot area, heavily obscuring it. DC {{dc}} Constitution save or take {{damage}} poison damage from choking."},
    {"id":"furniture","name":"toppling furniture","seen":[
      "[[Heavy furniture]] is piled up by the way in, and the whole pile is leaning.",
      "[[A cupboard falls over]] as you pass, and nobody was near it.",
      "[[Tall furniture]] is stacked on both sides, and it sways as you go by.",
      "[[Every large thing here is leaning]], and one good push would bring it down."],
     "effect":"heavy furniture crashes over, blocking line of sight. DC {{dc}} Dexterity save or take {{damage}} bludgeoning damage and be knocked prone."}]},
  {"id":"difficult","name":"Difficult terrain","variants":[
    {"id":"rubble","name":"shifting rubble","seen":[
      "[[Loose rubble]] covers the ground, and it slides under your feet.",
      "[[There is more rubble here]], and it is still settling.",
      "[[The rubble moves]] with every step, and you have to hold on to each other.",
      "[[Heaps of rubble]] cover half of the ground, and none of them look steady."],
     "effect":"the area is difficult terrain and it shifts. DC {{dc}} Dexterity save or fall prone and take {{damage}} bludgeoning damage."},
    {"id":"ice","name":"ice","seen":[
      "[[Everything is covered in ice]], and it cracks as you step on it.",
      "[[The ice is worse here]], black and very smooth.",
      "[[The ice cracks]] under your feet, and the crack keeps going.",
      "[[Sheets of ice]] cover the ground, and there is nowhere safe to stand."],
     "effect":"the area is difficult terrain. DC {{dc}} Dexterity save or fall prone, taking {{damage}} cold damage as the ice cracks."},
    {"id":"vines","name":"grasping vines","seen":[
      "[[Vines]] hang over the way in, and one of them moves to touch you.",
      "[[The vines are here too]], and they are all pointing at you.",
      "[[Vines reach out]], and grab at your legs.",
      "[[Thick vines]] cover the ground, and they are holding on to old bones."],
     "effect":"the area is difficult terrain. DC {{dc}} Strength save or be restrained until the end of the next turn, taking {{damage}} bludgeoning damage."},
    {"id":"mud","name":"sucking mud","seen":[
      "[[The mud is deep]], and it does not want to let go of your boots.",
      "[[The mud is up to your ankles]] here, and it is getting deeper.",
      "[[The mud is up to your knees]], and you have to pull each other along.",
      "[[Deep mud]] covers everything, and a few things are sinking in it."],
     "effect":"the area is difficult terrain. DC {{dc}} Strength save or lose all movement this turn and take {{damage}} damage from the strain."},
    {"id":"water","name":"rising water","seen":[
      "[[Water is washing over the ground]], a little higher each time.",
      "But [[water is coming in here too]], and it is rising.",
      "[[The water is up to your knees]], and it is still rising.",
      "[[The water is pouring in]] now, and it pulls hard to one side."],
     "effect":"the water rises and the area is difficult terrain. DC {{dc}} Strength save or be swept 15 feet, taking {{damage}} bludgeoning damage."}]},
  {"id":"dead-magic","name":"Dead magic","variants":[
    {"id":"dead-magic","name":"dead magic surge","seen":[
      "[[Every magic light flickers]], all at once, and then comes back.",
      "[[Magic feels weak here]], and even the smallest spell takes two tries.",
      "[[Every spell goes out]]. A moment later, they come back.",
      "The air is completely still. [[Magic does not want to work here]] at all."],
     "effect":"magic fails for one round. Anyone casting a spell makes a DC {{dc}} save with their spellcasting ability or loses the slot and takes {{damage}} psychic damage."}]}
];
