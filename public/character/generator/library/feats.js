// Feats that can be taken instead of raising ability scores.
//
// Grappler is adapted from the SRD 5.1 (CC BY 4.0, credited in index.html). The rest are
// original summaries, not the full rules text.
//
// `abilities` lists what the feat can raise by 1. `needs` is what the rules ask for.
// `suits` keeps a feat from being picked at random for someone who would hardly use it,
// though the player can still choose it. Both are given the character so far.
const carries = (test) => ({ weapons }) => weapons.some(test);
const isRanged = (weapon) => weapon.kind === 'ranged';
const isMelee = (weapon) => weapon.kind === 'melee';
const fights = ({ priority }) => ['Strength', 'Dexterity'].some((ability) => priority.indexOf(ability) < 2);

export default [
  { name: 'Actor', abilities: ['Charisma'], suits: ({ skills }) => skills.includes('Deception') || skills.includes('Performance'), description: 'You have advantage on Charisma (Deception) and Charisma (Performance) checks to pass as someone else, and can mimic a voice or sound you have heard for a minute.' },
  { name: 'Alert', description: 'You add 5 to initiative, already included on this sheet. You can\'t be surprised while conscious, and unseen attackers don\'t gain advantage against you.' },
  { name: 'Athlete', abilities: ['Strength', 'Dexterity'], suits: fights, description: 'Standing up costs only 5 feet of movement, climbing costs no extra, and you need only a 5-foot run-up to jump.' },
  { name: 'Charger', suits: fights, description: 'When you Dash, you can use a bonus action for one melee attack or shove. After 10 feet in a straight line, the attack deals 5 extra damage or the shove pushes 10 feet.' },
  { name: 'Defensive Duellist', needs: ({ scores }) => scores.Dexterity >= 13, suits: carries((weapon) => weapon.finesse), description: 'When you hold a finesse weapon and a melee attack hits you, you can use your reaction to add your proficiency bonus to your AC against it.' },
  { name: 'Dual Wielder', suits: fights, description: 'You can fight with two one-handed melee weapons that aren\'t light, and gain +1 to AC while you hold one in each hand.' },
  { name: 'Dungeon Delver', description: 'You have advantage on checks to find secret doors and on saves against traps, and resistance to the damage traps deal.' },
  { name: 'Durable', abilities: ['Constitution'], description: 'When you roll a Hit Die to regain hit points, you regain at least twice your Constitution modifier (minimum of 2).' },
  { name: 'Grappler', needs: ({ scores }) => scores.Strength >= 13, suits: fights, description: 'You have advantage on attack rolls against a creature you are grappling. You can use your action to try to pin it with another grapple check, which restrains you both.' },
  { name: 'Great Weapon Master', suits: carries((weapon) => weapon.heavy && isMelee(weapon)), description: 'After a melee critical hit, or dropping a creature to 0 hit points, you can make one melee attack as a bonus action. With a heavy weapon, you can take -5 to hit for +10 damage.' },
  { name: 'Healer', suits: ({ skills }) => skills.includes('Medicine'), description: 'Stabilising someone with a healer\'s kit also gives them 1 hit point. As an action, you can use the kit to restore 1d6 + 4 hit points, plus 1 for each of their Hit Dice, once per creature between rests.' },
  { name: 'Inspiring Leader', needs: ({ scores }) => scores.Charisma >= 13, description: 'After a 10-minute speech, up to six friendly creatures gain temporary hit points equal to your level + your Charisma modifier. Each can benefit once between rests.' },
  { name: 'Keen Mind', abilities: ['Intelligence'], suits: ({ priority }) => priority[0] === 'Intelligence', description: 'You always know which way is north and how long until sunrise or sunset, and can recall anything you saw or heard in the past month.' },
  { name: 'Lucky', description: 'You have 3 luck points, which return after a long rest. Spend one to roll another d20 for your attack, check or save, or for an attack against you, and choose which roll counts.' },
  { name: 'Mage Slayer', suits: fights, description: 'You can use your reaction to attack a creature within 5 feet that casts a spell. You have advantage on saves against spells cast that close, and damage from you makes concentration harder to keep.' },
  { name: 'Mobile', description: 'Your speed is 10 feet higher, already included on this sheet. Difficult terrain doesn\'t slow you when you Dash, and a creature you attack in melee can\'t make opportunity attacks against you that turn.' },
  { name: 'Mounted Combatant', suits: () => false, description: 'While mounted, you have advantage on melee attacks against unmounted creatures smaller than your mount, and can take attacks meant for it.' },
  { name: 'Observant', abilities: ['Intelligence', 'Wisdom'], description: 'You can read lips, and add 5 to your passive Perception and Investigation. The passive Perception on this sheet already includes it.' },
  { name: 'Resilient', abilities: ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'], newSave: true, description: 'You are proficient in saving throws with the ability you raised. The saves on this sheet already include it.' },
  { name: 'Savage Attacker', suits: fights, description: 'Once per turn when you roll damage for a melee weapon attack, you can roll the dice twice and use either total.' },
  { name: 'Sentinel', suits: fights, description: 'Your opportunity attacks stop a creature moving, and it provokes them even if it Disengages. You can use your reaction to attack a creature within 5 feet that attacks someone else.' },
  { name: 'Sharpshooter', suits: (character) => fights(character) && carries(isRanged)(character), description: 'Long range and all but total cover don\'t hinder your ranged weapon attacks. With a ranged weapon you are proficient with, you can take -5 to hit for +10 damage.' },
  { name: 'Skulker', needs: ({ scores }) => scores.Dexterity >= 13, suits: ({ skills }) => skills.includes('Stealth'), description: 'You can hide when only lightly obscured, missing with a ranged weapon doesn\'t give you away, and dim light doesn\'t hinder your Perception checks that rely on sight.' },
  { name: 'Tavern Brawler', abilities: ['Strength', 'Constitution'], suits: fights, description: 'You are proficient with improvised weapons, your unarmed strikes deal at least 1d4 damage, and you can try to grapple as a bonus action after hitting with either.' },
  { name: 'Tough', description: 'Your hit point maximum increases by twice your level. The hit points on this sheet already include it.' },
  { name: 'War Caster', needs: ({ casts }) => casts, suits: ({ className }) => className !== 'Chef', description: 'You have advantage on saves to keep concentration, can perform a spell\'s gestures with your hands full, and can cast a 1-action spell at a single creature as an opportunity attack.' },
];
