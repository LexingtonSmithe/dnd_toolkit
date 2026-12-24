const ABILITIES = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'];

// Every skill and the ability it uses.
const SKILLS = {
  'Acrobatics': 'Dexterity',
  'Animal Handling': 'Wisdom',
  'Arcana': 'Intelligence',
  'Athletics': 'Strength',
  'Deception': 'Charisma',
  'History': 'Intelligence',
  'Insight': 'Wisdom',
  'Intimidation': 'Charisma',
  'Investigation': 'Intelligence',
  'Medicine': 'Wisdom',
  'Nature': 'Intelligence',
  'Perception': 'Wisdom',
  'Performance': 'Charisma',
  'Persuasion': 'Charisma',
  'Religion': 'Intelligence',
  'Sleight Of Hand': 'Dexterity',
  'Stealth': 'Dexterity',
  'Survival': 'Wisdom',
};

const MAX_LEVEL = 20;
const proficiencyBonus = (level) => 1 + Math.ceil(level / 4);

function modifier(score) {
  return Math.floor((score - 10) / 2);
}

// Expertise doubles the bonus for skills the character is already proficient in. `untrained`
// gives what a feature adds to checks with an ability when the bonus doesn't apply.
function skillModifiers(scores, proficient = [], expert = [], bonus = proficiencyBonus(1), untrained = () => 0) {
  return Object.fromEntries(Object.entries(SKILLS).map(([skill, ability]) => [
    skill,
    modifier(scores[ability])
      + (proficient.includes(skill) ? bonus : untrained(ability))
      + (expert.includes(skill) ? bonus : 0),
  ]));
}

// `extra` is added to every save.
function savingThrows(scores, proficient, bonus, extra = 0) {
  return Object.fromEntries(ABILITIES.map((ability) => [
    ability,
    modifier(scores[ability]) + (proficient.includes(ability) ? bonus : 0) + extra,
  ]));
}

export { ABILITIES, SKILLS, MAX_LEVEL, proficiencyBonus, modifier, skillModifiers, savingThrows };
