export default [
  {"id":"dangerous-terrain","name":"Dangerous terrain","variants":[
    {"id":"collapsing-floor","name":"collapsing floor","effect":"a 10-foot patch gives way. DC {{dc}} Dexterity save or fall, taking {{damage}} bludgeoning damage and landing prone."},
    {"id":"rockslide","name":"rockslide","effect":"stone crashes down a 10-foot-wide line. DC {{dc}} Dexterity save, {{damage}} bludgeoning damage, half on a success."},
    {"id":"lava","name":"lava","effect":"lava spits across a 10-foot square. DC {{dc}} Dexterity save or take {{damage}} fire damage."},
    {"id":"quicksand","name":"quicksand","effect":"the ground swallows a 10-foot square. DC {{dc}} Strength save or be restrained, taking {{damage}} bludgeoning damage at the start of each turn until pulled free."}]},
  {"id":"traps","name":"Traps","variants":[
    {"id":"spikes","name":"spike trap","effect":"spikes punch up from the floor. DC {{dc}} Dexterity save or take {{damage}} piercing damage."},
    {"id":"arrows","name":"arrow volley","effect":"arrows sweep a 30-foot line. DC {{dc}} Dexterity save, {{damage}} piercing damage, half on a success."},
    {"id":"gas","name":"poison gas","effect":"gas fills a 15-foot cube. DC {{dc}} Constitution save or take {{damage}} poison damage and be poisoned until the end of the next turn."},
    {"id":"pit","name":"hidden pits","effect":"a covered pit opens. DC {{dc}} Dexterity save or fall in, taking {{damage}} bludgeoning damage."},
    {"id":"moving-walls","name":"moving walls","effect":"a wall slams across 10 feet. DC {{dc}} Strength save or be shoved 10 feet and take {{damage}} bludgeoning damage."}]},
  {"id":"weather","name":"Hazardous weather","variants":[
    {"id":"lightning","name":"lightning","effect":"lightning hits a random creature in the open. DC {{dc}} Dexterity save, {{damage}} lightning damage, half on a success."},
    {"id":"hail","name":"hail","effect":"hail hammers everyone without cover. DC {{dc}} Constitution save or take {{damage}} cold damage."},
    {"id":"acid-rain","name":"acid rain","effect":"burning rain falls on everyone without cover. DC {{dc}} Constitution save or take {{damage}} acid damage."}]},
  {"id":"obscured","name":"Obscured vision","variants":[
    {"id":"fog","name":"fog","effect":"the fog rolls in and everything beyond 10 feet is heavily obscured. DC {{dc}} Wisdom (Perception) check or blunder into something sharp for {{damage}} damage when moving at full speed."},
    {"id":"bushes","name":"thick bushes","effect":"thorny growth blocks line of sight beyond 10 feet. DC {{dc}} Dexterity save or take {{damage}} piercing damage when pushing through."},
    {"id":"smoke","name":"smoke","effect":"smoke fills a 20-foot area, heavily obscuring it. DC {{dc}} Constitution save or take {{damage}} poison damage from choking."},
    {"id":"furniture","name":"toppling furniture","effect":"heavy furniture crashes over, blocking line of sight. DC {{dc}} Dexterity save or take {{damage}} bludgeoning damage and be knocked prone."}]},
  {"id":"difficult","name":"Difficult terrain","variants":[
    {"id":"rubble","name":"shifting rubble","effect":"the area is difficult terrain and it shifts. DC {{dc}} Dexterity save or fall prone and take {{damage}} bludgeoning damage."},
    {"id":"ice","name":"ice","effect":"the area is difficult terrain. DC {{dc}} Dexterity save or fall prone, taking {{damage}} cold damage as the ice cracks."},
    {"id":"vines","name":"grasping vines","effect":"the area is difficult terrain. DC {{dc}} Strength save or be restrained until the end of the next turn, taking {{damage}} bludgeoning damage."},
    {"id":"mud","name":"sucking mud","effect":"the area is difficult terrain. DC {{dc}} Strength save or lose all movement this turn and take {{damage}} damage from the strain."},
    {"id":"water","name":"rising water","effect":"the water rises and the area is difficult terrain. DC {{dc}} Strength save or be swept 15 feet, taking {{damage}} bludgeoning damage."}]},
  {"id":"dead-magic","name":"Dead magic","variants":[
    {"id":"dead-magic","name":"dead magic surge","effect":"magic fails for one round. Anyone casting a spell makes a DC {{dc}} save with their spellcasting ability or loses the slot and takes {{damage}} psychic damage."}]}
];
