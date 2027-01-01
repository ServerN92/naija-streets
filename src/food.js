/* Everything you can eat and drink in the game: its name, what is on the plate, how full it makes you (0 to 1), the health it gives,
   and where it is sold for how much. The pictures are assets/food/<key>.webp (made in Blender: naija_rooms/food).
   bag: 1 = you can put it in your bag and eat it later (server/src/bag.js has the same MENU: a test compares them). */
export const FOOD = {
  water: ['Pure water', 'One cold sachet', .05, 3, 1, 1], bottle: ['Bottle water', 'Cold, 75 cl', .06, 4, 1, 1], zobo: ['Zobo', 'Hibiscus, ginger and ice', .12, 8, 1, 1], malt: ['Malt', 'Cold bottle, sweet and dark', .12, 6, 1, 1],
  chapman: ['Chapman', 'Red, sweet, cucumber and orange', .1, 6, 1, 1], coconut: ['Coconut water', 'Fresh coconut with a straw', .1, 8, 1, 1],
  beer: ['Chilled beer', 'One bottle, very cold', .05, 4, 1, 0], stout: ['Small stout', 'One bottle, very cold', .05, 4, 1, 0], palmwine: ['Palm wine', 'Fresh calabash, tapped this morning', .06, 4, 1, 0], cocktail: ['Cocktail', 'Fruit, ice and a cherry', .06, 4, 1, 0],
  redwine: ['Red wine', 'One glass, smooth', .04, 4, 1, 0], whitewine: ['White wine', 'One glass, chilled', .04, 4, 1, 0], vintage: ['Bottle of vintage red', 'For the whole table', .06, 6, 1, 0], champagne: ['Bottle of champagne', 'On ice, two glasses', .06, 6, 1, 0], champglass: ['Glass of champagne', 'Cold, full of bubbles', .04, 4, 1, 0],
  pie: ['Meat pie', 'Two pies with beef and potato', .3, 12, 0, 1], puffpuff: ['Puff-puff', 'Ten pieces, hot from the oil', .2, 8, 0, 1], corn: ['Roasted corn and coconut', 'Two cobs, coconut on the side', .3, 6, 0, 1], sandwich: ['Club sandwich', 'Ham, cheese, tomato and chips', .45, 14, 0, 1],
  stickmeat: ['Stick meat', 'Three sticks, onions on top', .3, 10, 0, 1], suya: ['Suya', 'Three sticks, onion, tomato and yaji', .4, 14, 0, 1], gizzard: ['Peppered gizzard', 'Gizzard, sweet pepper and onion', .35, 12, 0, 1], asun: ['Peppered asun', 'Smoked goat meat, plenty pepper', .5, 16, 0, 1],
  jollof: ['Jollof pack', 'Party jollof, chicken and dodo in a pack', .8, 25, 0, 1], jolplate: ['Jollof rice', 'Smoky jollof with dodo', .8, 25, 0, 1], jolchick: ['Jollof rice and chicken', 'Smoky jollof, big chicken, dodo', .95, 40, 0, 1], friedrice: ['Fried rice and chicken', 'Vegetables, big chicken, dodo', .85, 25, 0, 1],
  ricebeans: ['Rice, beans and dodo', 'Pepper stew, one meat and dodo', .75, 25, 0, 1], ricestew: ['Plate of rice and stew', 'White rice, stew, two meats, dodo', .7, 20, 0, 1], ricefish: ['Rice and fish stew', 'White rice, two fried fish, dodo', .8, 30, 0, 1], beansdodo: ['Beans and dodo', 'Honey beans, palm oil and dodo', .75, 20, 0, 1],
  spag: ['Jollof spaghetti', 'Red spaghetti with two meats', .7, 20, 0, 1], noodles: ['Indomie and egg', 'Noodles, fried egg, boiled egg', .5, 16, 0, 1], yamegg: ['Fried yam and egg', 'Hot yam, egg sauce, onion', .75, 25, 0, 1],
  akpu: ['Akpu and egusi', 'One big wrap, egusi and meat', .9, 30, 0, 1], eba: ['Eba and egusi', 'One big wrap, egusi and meat', .9, 35, 0, 1], ebafish: ['Eba and fish stew', 'One big wrap, two fish in stew', .9, 35, 0, 1], pounded: ['Pounded yam and egusi', 'Soft and white, egusi and meat', .95, 35, 0, 1], efo: ['Pounded yam and efo riro', 'Soft and white, vegetable soup and meat', .95, 40, 0, 1], amala: ['Amala, gbegiri and ewedu', 'Two wraps, stew and meat', .9, 35, 0, 1], peppersoup: ['Goat pepper soup', 'Hot hot, seven big meats', .55, 40, 0, 1],
};
// what each place sells, and for how much. Joints that players own have their own prices (server/src/biz.js)
export const MENU = {
  mama: { water: 500, zobo: 1000, puffpuff: 1500, pie: 2000, jollof: 4500 },
  canteen: { water: 500, zobo: 1000, pie: 2000, jollof: 4500 },
  market: { corn: 600, ricestew: 1500, amala: 2400 },
  street: { puffpuff: 2500, stickmeat: 6000, suya: 12000 }, cold: { bottle: 1500, zobo: 3000, malt: 4000 },
  bar: { zobo: 2500, palmwine: 4000, beer: 6000, chapman: 7500, champagne: 175000 },
  minibar: { bottle: 3000, malt: 7200, chapman: 10800, stout: 12000 },
  lounge: { bottle: 1500, malt: 3000, zobo: 7500, palmwine: 9000, beer: 10000, chapman: 12500, peppersoup: 25000, redwine: 30000 },
  gbedu: { beer: 21000, chapman: 24000, palmwine: 30000, zobo: 36000, champglass: 108000 }, chops: { suya: 350000, gizzard: 400000, asun: 600000 },
  velvet: { beer: 20000, chapman: 24000, cocktail: 48000, champagne: 960000 }, pool: { coconut: 16000, beer: 20000, chapman: 24000, cocktail: 48000, sandwich: 48000 },
  cbn: { pie: 3600, beansdodo: 4200, friedrice: 6600, jolchick: 7200, pounded: 8400 },
  cellar: { palmwine: 200000, chapman: 280000, whitewine: 440000, redwine: 480000, suya: 560000, vintage: 12000000 },
  room: { sandwich: 480000, peppersoup: 600000, pounded: 680000, jolchick: 720000, champagne: 6800000 },
};
// what you cook at home and in your restaurant
export const DISH_PIC = { jollof: 'jolplate', beans: 'beansdodo', eba: 'ebafish', ofada: 'ricefish', yam: 'yamegg', noodles: 'noodles' };
export const STUFF_PIC = k => 'r_' + k;
export const foodName = k => FOOD[k] ? FOOD[k][0] : k, isDrink = k => !!(FOOD[k] && FOOD[k][4]), canBag = k => !!(FOOD[k] && FOOD[k][5]);
export const foodPic = k => `assets/food/${k}.webp`;
