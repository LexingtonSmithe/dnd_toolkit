// What else money buys, from the System Reference Document 5.1 (CC BY 4.0). Prices are in gold pieces, for one `per`.
const list = (kind, items) => items.map(([name, price, per]) => ({ name, kind, price, per }));

export default [
  ...list('Food and drink', [
    ['Ale', 0.04, 'mug'], ['Ale (gallon)', 0.2, 'gallon'], ['Banquet', 10, 'person'], ['Bread', 0.02, 'loaf'], ['Cheese', 0.1, 'hunk'], ['Meat', 0.3, 'chunk'], ['Common wine', 0.2, 'pitcher'], ['Fine wine', 10, 'bottle'],
    ['Squalid meals', 0.03, 'day'], ['Poor meals', 0.06, 'day'], ['Modest meals', 0.3, 'day'], ['Comfortable meals', 0.5, 'day'], ['Wealthy meals', 0.8, 'day'], ['Aristocratic meals', 2, 'day'],
  ]),
  ...list('Lodging', [
    ['Squalid inn', 0.07, 'day'], ['Poor inn', 0.1, 'day'], ['Modest inn', 0.5, 'day'], ['Comfortable inn', 0.8, 'day'], ['Wealthy inn', 2, 'day'], ['Aristocratic inn', 4, 'day'],
  ]),
  ...list('Service', [
    ['Coach between towns', 0.03, 'mile'], ['Coach within a city', 0.01, 'trip'], ['Skilled hireling', 2, 'day'], ['Untrained hireling', 0.2, 'day'], ['Messenger', 0.02, 'mile'], ['Road or gate toll', 0.01, 'person'], ['Ship\'s passage', 0.1, 'mile'],
  ]),
  ...list('Trade goods', [
    ['Wheat', 0.01, 'pound'], ['Flour', 0.02, 'pound'], ['Salt', 0.05, 'pound'], ['Iron', 0.1, 'pound'], ['Copper', 0.5, 'pound'], ['Silver', 5, 'pound'], ['Gold', 50, 'pound'], ['Platinum', 500, 'pound'],
    ['Ginger', 1, 'pound'], ['Cinnamon', 2, 'pound'], ['Pepper', 2, 'pound'], ['Cloves', 3, 'pound'], ['Saffron', 15, 'pound'],
    ['Canvas', 0.1, 'square yard'], ['Cotton cloth', 0.5, 'square yard'], ['Linen', 5, 'square yard'], ['Silk', 10, 'square yard'],
    ['Chicken', 0.02, 'animal'], ['Goat', 1, 'animal'], ['Sheep', 2, 'animal'], ['Pig', 3, 'animal'], ['Cow', 10, 'animal'], ['Ox', 15, 'animal'],
  ]),
];
