export default [
  { "id": "balanced", "name": "Balanced", "enemyShare": 0.85, "hazardStep": 0, "summary": "A bit of everything.", "climaxRule": "On initiative count 20 every other round, the {{hazard}} comes into play: {{hazardEffect}}" },
  { "id": "enemies", "name": "Stronger enemies", "enemyShare": 1, "hazardStep": 0, "summary": "The whole danger budget goes on enemy CR and numbers.", "climaxRule": "No extra rule. The enemies are the threat." },
  { "id": "damage", "name": "Harder hits", "enemyShare": 0.7, "hazardStep": 0, "summary": "Fewer enemies, but every hit hurts more.", "climaxRule": "Once per turn, each enemy deals an extra {{extraDamage}} damage when it hits. Describe why: poisoned blades, burning claws, a dark blessing." },
  { "id": "environment", "name": "Deadly environment", "enemyShare": 0.7, "hazardStep": 1, "summary": "Fewer enemies in a place that is trying to kill you.", "climaxRule": "On initiative count 20 every round, the {{hazard}} strikes: {{hazardEffect}}" },
  { "id": "risk", "name": "Ticking clock", "enemyShare": 0.7, "hazardStep": 0, "summary": "Fewer enemies, but time is running out.", "climaxRule": "The {{factionLower}} need 5 more rounds to {{goal}}. As an action, a character can disrupt the work with a DC {{dc}} check to add 1 round. At zero, they succeed." }
];
