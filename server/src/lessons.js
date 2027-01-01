// What a teacher teaches: sums made fresh each time, and questions for each class. [question, right answer, wrong, wrong].
// Nursery first (0), then Primary 1 to 6 (1..6). A class higher up gets its own list here before it is opened (teacher.js OPEN).
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), pick = (r, l) => l[Math.floor(r() * l.length)];
// two wrong numbers close to the right one, never the same, never below zero
const near = (r, n, k = 3) => { const s = new Set([n]); let i = 0; while (s.size < 3) { const d = int(r, 1, k + (i++ >> 2)), x = r() < .5 ? n - d : n + d; if (x >= 0) s.add(x); } return [...s].map(String); };
const sum = (r, q, n, k) => [q, ...near(r, n, k)];
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', FRUIT = [['mangoes', '🥭'], ['bananas', '🍌'], ['oranges', '🍊'], ['balls', '⚽'], ['eggs', '🥚'], ['cars', '🚗'], ['fishes', '🐟'], ['flowers', '🌸']];
export const SUMS = [
  r => { const k = int(r, 0, 2); if (k === 0) { const n = int(r, 1, 9), [w, e] = pick(r, FRUIT); return sum(r, `How many ${w}? ${e.repeat(n)}`, n, 2); }
    if (k === 1) { const i = int(r, 0, 24), o = new Set([i + 1]); while (o.size < 3) { const x = int(r, 0, 25); if (x !== i) o.add(x); } return [`Which letter comes after ${ABC[i]}?`, ...[...o].map(x => ABC[x])]; }
    const n = int(r, 1, 19); return sum(r, `Which number comes after ${n}?`, n + 1, 2); },
  r => { const a = int(r, 1, 10), b = int(r, 1, 9); return r() < .6 ? sum(r, `${a} + ${b} = ?`, a + b, 2) : sum(r, `${a + b} − ${b} = ?`, a, 2); },
  r => { const a = int(r, 11, 60), b = int(r, 6, 35); return r() < .5 ? sum(r, `${a} + ${b} = ?`, a + b, 4) : sum(r, `${a + b} − ${b} = ?`, a, 4); },
  r => { const a = int(r, 2, 9), b = int(r, 3, 10); return sum(r, `${a} × ${b} = ?`, a * b, 6); },
  r => { const a = int(r, 3, 12), b = int(r, 3, 12); return r() < .5 ? sum(r, `${a * b} ÷ ${a} = ?`, b, 3) : sum(r, `${a} × ${b} = ?`, a * b, 8); },
  r => { const k = int(r, 0, 2); if (k === 0) { const p = pick(r, [10, 20, 25, 50]), n = int(r, 1, 12) * 20; return sum(r, `${p}% of ${n} = ?`, p * n / 100, 6); }
    if (k === 1) { const p = int(r, 2, 9) * 50, q = int(r, 3, 8), g = Math.ceil(p * q / 1000) * 1000, n = g - p * q; return n ? [`${q} pens at ₦${p} each. You pay ₦${g}. How much change?`, `₦${n}`, `₦${n + 50}`, `₦${Math.abs(n - 50) === n ? n + 100 : Math.abs(n - 50)}`] : sum(r, `${q} × ${p} = ?`, p * q, 60); }
    const d = pick(r, [2, 3, 4, 5]), n = d * int(r, 3, 12); return sum(r, `1/${d} of ${n} = ?`, n / d, 3); },
  r => { const k = int(r, 0, 2); if (k === 0) { const a = int(r, 2, 12), b = int(r, 2, 9), c = int(r, 2, 9); return [`${a} + ${b} × ${c} = ?`, ...new Set([a + b * c, (a + b) * c, a + b * c + c])].slice(0, 4).map(String); }
    if (k === 1) { const m = int(r, 6, 30), d = int(r, 1, 5), e = int(r, 0, 4); return sum(r, `The average of ${m - d}, ${m + d + e} and ${m - e} = ?`, m, 3); }
    const x = int(r, 2, 15), a = int(r, 2, 9), b = int(r, 1, 20); return sum(r, `${a}x + ${b} = ${a * x + b}. What is x?`, x, 3); },
];
export const BANK = [
  [ // Nursery
    ['A is for…', 'Apple', 'Ball', 'Cat'], ['B is for…', 'Ball', 'Goat', 'Egg'], ['C is for…', 'Cup', 'Dog', 'Fish'], ['D is for…', 'Drum', 'Apple', 'Nose'], ['G is for…', 'Goat', 'Hat', 'Yam'], ['M is for…', 'Mango', 'Shoe', 'Lion'],
    ['Y is for…', 'Yam', 'Bag', 'Kite'], ['Which animal says "meow"?', 'Cat', 'Cow', 'Goat'], ['Which animal says "woof"?', 'Dog', 'Hen', 'Fish'], ['What gives us milk?', 'Cow', 'Lizard', 'Bird'], ['What colour is a ripe banana?', 'Yellow', 'Blue', 'Black'],
    ['What colour is grass?', 'Green', 'Red', 'White'], ['What colours are in the flag of Nigeria?', 'Green and white', 'Red and blue', 'Black and yellow'], ['We see with our…', 'Eyes', 'Ears', 'Feet'], ['We hear with our…', 'Ears', 'Nose', 'Hands'], ['We smell with our…', 'Nose', 'Knees', 'Hair'],
    ['Which shape is round?', 'Circle', 'Square', 'Triangle'], ['How many sides has a triangle?', '3', '5', '2'], ['What do we say when somebody gives us a gift?', 'Thank you', 'Go away', 'Goodnight'], ['What do we do before we eat?', 'Wash our hands', 'Sleep', 'Jump'],
    ['How many fingers are on one hand?', '5', '8', '3'], ['Which one is big?', 'Elephant', 'Ant', 'Bean'], ['The sun comes out in the…', 'Morning', 'Midnight', 'Cup'], ['Which one can fly?', 'Bird', 'Goat', 'Table'], ['What do we wear on our feet?', 'Shoes', 'Cap', 'Gloves'],
  ],
  [ // Primary 1
    ['How many days are in a week?', '7', '5', '10'], ['Which day comes after Monday?', 'Tuesday', 'Sunday', 'Friday'], ['Which day comes after Friday?', 'Saturday', 'Thursday', 'Monday'], ['Spell it right', 'school', 'skool', 'scool'], ['Spell it right', 'friend', 'frend', 'freind'],
    ['One boy, two…', 'boys', 'boies', 'boy'], ['One box, two…', 'boxes', 'boxs', 'box'], ['The opposite of hot is…', 'cold', 'big', 'fast'], ['The opposite of up is…', 'down', 'left', 'over'], ['The opposite of day is…', 'night', 'noon', 'light'], ['A baby dog is a…', 'puppy', 'kitten', 'chick'],
    ['A baby goat is a…', 'kid', 'calf', 'cub'], ['We sleep in a…', 'bed', 'pot', 'shoe'], ['Which one is a vowel?', 'E', 'B', 'T'], ['How many letters are in the English alphabet?', '26', '24', '30'], ['What do plants need to grow?', 'Water and sunlight', 'Sweets', 'Shoes'], ['Which of these is a fruit?', 'Orange', 'Rice', 'Meat'],
    ['How many legs has a hen?', '2', '4', '6'], ['How many legs has a goat?', '4', '2', '8'], ['We brush our teeth…', 'morning and night', 'once a year', 'never'], ['Before you cross the road, you…', 'look left and right', 'close your eyes', 'run fast'], ['She ___ a girl.', 'is', 'are', 'am'], ['I ___ a teacher.', 'am', 'is', 'are'], ['They ___ playing.', 'are', 'is', 'am'],
  ],
  [ // Primary 2
    ['How many months are in a year?', '12', '10', '7'], ['Which month comes first?', 'January', 'June', 'December'], ['Which month comes after March?', 'April', 'May', 'February'], ['One child, two…', 'children', 'childs', 'childrens'], ['One tooth, two…', 'teeth', 'tooths', 'teeths'], ['One baby, two…', 'babies', 'babys', 'babyes'],
    ['Yesterday I ___ to school.', 'went', 'go', 'goed'], ['He ___ his food yesterday.', 'ate', 'eat', 'eated'], ['Spell it right', 'because', 'becos', 'becouse'], ['Spell it right', 'people', 'peeple', 'poeple'], ['How many minutes are in one hour?', '60', '100', '24'], ['How many hours are in a day?', '24', '12', '60'],
    ['Water that is frozen is called…', 'ice', 'steam', 'salt'], ['The capital of Nigeria is…', 'Abuja', 'Lagos', 'Kano'], ['Which one is not a living thing?', 'Stone', 'Tree', 'Goat'], ['The person who treats the sick is a…', 'doctor', 'driver', 'tailor'], ['The person who sews clothes is a…', 'tailor', 'farmer', 'pilot'], ['We get eggs from a…', 'hen', 'cow', 'fish'],
    ['Which shape has four equal sides?', 'Square', 'Triangle', 'Circle'], ['The opposite of clean is…', 'dirty', 'new', 'tall'], ['The opposite of early is…', 'late', 'soon', 'fast'], ['Half of 20 is…', '10', '5', '15'], ['Which one is heavier?', 'A bag of rice', 'A feather', 'A pencil'], ['Which word is a doing word?', 'run', 'table', 'blue'],
  ],
  [ // Primary 3
    ['How many states are in Nigeria?', '36', '30', '42'], ['Nigeria became independent in…', '1960', '1945', '1999'], ['Independence Day is on…', '1 October', '25 December', '27 May'], ['Children\'s Day in Nigeria is on…', '27 May', '1 October', '1 January'], ['A word that names a person, place or thing is a…', 'noun', 'verb', 'comma'], ['A word that describes a noun is an…', 'adjective', 'adverb', 'article'],
    ['Which word is an adjective?', 'beautiful', 'jump', 'Lagos'], ['The plural of "knife" is…', 'knives', 'knifes', 'knive'], ['The plural of "mouse" is…', 'mice', 'mouses', 'mices'], ['The past tense of "buy" is…', 'bought', 'buyed', 'brought'], ['Spell it right', 'beautiful', 'beutiful', 'beautifull'], ['Spell it right', 'tomorrow', 'tommorow', 'tomorow'],
    ['Plants make their food in the…', 'leaves', 'roots', 'flowers'], ['How many sense organs do we have?', '5', '3', '7'], ['Which food helps our body to grow?', 'Beans', 'Sugar', 'Salt'], ['How many centimetres are in one metre?', '100', '10', '1000'], ['How many grams are in one kilogram?', '1000', '100', '10'], ['How many days are in a year that is not a leap year?', '365', '360', '366'],
    ['The sun rises in the…', 'east', 'west', 'north'], ['Which animal is a reptile?', 'Lizard', 'Goat', 'Hen'], ['Malaria comes from the bite of a…', 'mosquito', 'housefly', 'cockroach'], ['¼ of 20 is…', '5', '4', '10'], ['Which is the biggest number?', '901', '190', '910 − 20'], ['A traffic light that is red means…', 'stop', 'go', 'turn'],
  ],
  [ // Primary 4
    ['The two big rivers that meet at Lokoja are…', 'Niger and Benue', 'Nile and Congo', 'Ogun and Osun'], ['The currency of Nigeria is the…', 'Naira', 'Cedi', 'Dollar'], ['The capital of Kano State is…', 'Kano', 'Kaduna', 'Katsina'], ['The capital of Oyo State is…', 'Ibadan', 'Oyo', 'Abeokuta'], ['The capital of Enugu State is…', 'Enugu', 'Awka', 'Owerri'], ['The capital of Lagos State is…', 'Ikeja', 'Lekki', 'Badagry'],
    ['"She sings sweetly." Which word is the adverb?', 'sweetly', 'sings', 'She'], ['The past tense of "teach" is…', 'taught', 'teached', 'thought'], ['The opposite of "ancient" is…', 'modern', 'old', 'big'], ['Spell it right', 'necessary', 'neccesary', 'necesary'], ['Spell it right', 'environment', 'enviroment', 'environmant'], ['A group of cows is a…', 'herd', 'flock', 'school'],
    ['Water changes to vapour when it is…', 'heated', 'frozen', 'shaken'], ['Which part of the plant takes water from the soil?', 'Root', 'Leaf', 'Flower'], ['Which planet do we live on?', 'Earth', 'Mars', 'Venus'], ['The organ that pumps blood is the…', 'heart', 'liver', 'lung'], ['How many sides has a hexagon?', '6', '5', '8'], ['A right angle is…', '90 degrees', '45 degrees', '180 degrees'],
    ['The perimeter of a square with side 6 cm is…', '24 cm', '36 cm', '12 cm'], ['Which fraction is the same as ½?', '4/8', '2/6', '3/5'], ['0.5 is the same as…', '½', '⅕', '¼'], ['Which food gives us energy?', 'Yam', 'Water', 'Salt'], ['A person who flies a plane is a…', 'pilot', 'sailor', 'plumber'], ['Which one is a source of light?', 'The sun', 'A mirror', 'A table'],
  ],
  [ // Primary 5
    ['The first President of Nigeria was…', 'Nnamdi Azikiwe', 'Obafemi Awolowo', 'Ahmadu Bello'], ['Lagos was the capital of Nigeria before…', 'Abuja', 'Kano', 'Ibadan'], ['Which three are the major languages of Nigeria?', 'Hausa, Igbo, Yoruba', 'Tiv, Ijaw, Efik', 'Twi, Zulu, Swahili'], ['Nigeria became a republic in…', '1963', '1960', '1976'], ['The largest continent is…', 'Asia', 'Africa', 'Europe'], ['Nigeria is in…', 'West Africa', 'East Africa', 'North Africa'],
    ['"The boy who came is my brother." Which word is a pronoun?', 'who', 'boy', 'brother'], ['The plural of "sheep" is…', 'sheep', 'sheeps', 'sheepes'], ['The feminine of "nephew" is…', 'niece', 'aunt', 'cousin'], ['The past participle of "write" is…', 'written', 'wrote', 'writed'], ['Spell it right', 'separate', 'seperate', 'seperete'], ['Spell it right', 'receive', 'recieve', 'receeve'],
    ['The process plants use to make food is…', 'photosynthesis', 'digestion', 'respiration'], ['Which gas do we need to breathe in?', 'Oxygen', 'Carbon dioxide', 'Smoke'], ['The force that pulls things down is…', 'gravity', 'friction', 'magnetism'], ['Which of these can a magnet pull?', 'Iron nail', 'Plastic spoon', 'Paper'], ['How many bones has an adult human body?', '206', '106', '306'], ['The area of a 5 cm by 4 cm rectangle is…', '20 cm²', '18 cm²', '9 cm²'],
    ['Which number is a prime number?', '13', '15', '21'], ['¾ as a percentage is…', '75%', '34%', '43%'], ['The sum of the angles in a triangle is…', '180 degrees', '360 degrees', '90 degrees'], ['LCM of 4 and 6 is…', '12', '24', '2'], ['Anaemia can come from too little…', 'iron', 'sugar', 'sand'], ['Which vitamin do we get from the morning sun?', 'Vitamin D', 'Vitamin C', 'Vitamin A'],
  ],
  [ // Primary 6
    ['The three arms of government are…', 'Executive, Legislature, Judiciary', 'Army, Navy, Air Force', 'Federal, State, Local'], ['Who makes the laws of Nigeria?', 'The National Assembly', 'The Police', 'The Army'], ['ECOWAS was started in…', '1975', '1960', '1999'], ['Northern and Southern Nigeria were joined in…', '1914', '1960', '1900'], ['The head of a state in Nigeria is the…', 'Governor', 'Senator', 'Mayor'], ['The headquarters of the African Union is in…', 'Addis Ababa', 'Abuja', 'Cairo'],
    ['"The food was eaten by Ada." This sentence is in the…', 'passive voice', 'active voice', 'future tense'], ['"He is as strong as a lion" is a…', 'simile', 'metaphor', 'proverb'], ['Neither Ada nor Tunde ___ here.', 'is', 'are', 'were'], ['The synonym of "begin" is…', 'commence', 'finish', 'delay'], ['Spell it right', 'accommodation', 'accomodation', 'acommodation'], ['Spell it right', 'government', 'goverment', 'govenment'],
    ['Water boils at…', '100 °C', '50 °C', '0 °C'], ['The largest planet in our solar system is…', 'Jupiter', 'Earth', 'Mars'], ['The chemical symbol for water is…', 'H₂O', 'CO₂', 'O₂'], ['The organ that cleans our blood is the…', 'kidney', 'stomach', 'skin'], ['Digestion of food starts in the…', 'mouth', 'stomach', 'liver'], ['An animal that eats both plants and meat is an…', 'omnivore', 'herbivore', 'carnivore'],
    ['The square root of 144 is…', '12', '14', '72'], ['HCF of 18 and 24 is…', '6', '3', '72'], ['0.35 as a fraction is…', '7/20', '3/5', '35/10'], ['A car goes 180 km in 3 hours. Its speed is…', '60 km/h', '90 km/h', '540 km/h'], ['The circumference of a circle is…', '2 × π × r', 'π × r × r', '4 × r'], ['7² = ?', '49', '14', '42'],
  ],
];
const mix = (r, l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// n questions for class c: about half sums, never the same one twice. Gives [{ q, o: three answers mixed, a: which one is right }]
export function questions(c, n, r = Math.random, had = []) {
  const out = [], seen = new Set(had), B = mix(r, BANK[c].filter(x => !seen.has(x[0] + x[1])));
  for (let i = 0, g = 0; i < n && g < 200; g++) {
    const x = (i % 2 === 0 || !B.length) ? SUMS[c](r) : B.pop(), k = x[0] + x[1]; if (!x || x.length < 4 || seen.has(k)) continue; seen.add(k); const o = mix(r, x.slice(1, 4)); out.push({ q: x[0], o, a: o.indexOf(x[1]), k }); i++;
  }
  return mix(r, out);
}
