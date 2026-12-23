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

const LEVEL = 1;
const PROFICIENCY_BONUS = 2; // at level 1

function modifier(score) {
  return Math.floor((score - 10) / 2);
}

// Expertise doubles the bonus for skills the character is already proficient in.
function skillModifiers(scores, proficient = [], expert = []) {
  return Object.fromEntries(Object.entries(SKILLS).map(([skill, ability]) => [
    skill,
    modifier(scores[ability])
      + (proficient.includes(skill) ? PROFICIENCY_BONUS : 0)
      + (expert.includes(skill) ? PROFICIENCY_BONUS : 0),
  ]));
}

function savingThrows(scores, proficient = []) {
  return Object.fromEntries(ABILITIES.map((ability) => [
    ability,
    modifier(scores[ability]) + (proficient.includes(ability) ? PROFICIENCY_BONUS : 0),
  ]));
}

export { ABILITIES, SKILLS, LEVEL, PROFICIENCY_BONUS, modifier, skillModifiers, savingThrows };
