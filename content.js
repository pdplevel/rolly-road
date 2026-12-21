// Words, letters, pictures and every spoken line. Shared by the game and tools/build-voice.mjs.
export const NUM = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];

export const PIC = {
  apple:'🍎', bear:'🐻', cat:'🐱', dog:'🐶', egg:'🥚', fish:'🐟', goat:'🐐', hat:'🎩', 'ice cream':'🍦', jeans:'👖', key:'🔑', lion:'🦁',
  moon:'🌙', nose:'👃', octopus:'🐙', pig:'🐷', queen:'👸', rocket:'🚀', sun:'🌞', tiger:'🐯', umbrella:'☔', van:'🚐', watermelon:'🍉', fox:'🦊',
  yoyo:'🪀', zebra:'🦓', ball:'⚽', bus:'🚌', banana:'🍌', car:'🚗', cake:'🎂', duck:'🦆', dinosaur:'🦖', donut:'🍩', frog:'🐸', fire:'🔥',
  monkey:'🐵', mouse:'🐭', milk:'🥛', pizza:'🍕', penguin:'🐧', pumpkin:'🎃', sock:'🧦', snake:'🐍', taxi:'🚕', turtle:'🐢', tomato:'🍅',
  rabbit:'🐰', rainbow:'🌈', robot:'🤖', lemon:'🍋', leaf:'🍃', horse:'🐴', house:'🏠', heart:'❤️', bee:'🐝', tree:'🌳', star:'⭐',
  spoon:'🥄', box:'📦', boat:'⛵', chair:'🪑', cow:'🐮', truck:'🚚', strawberry:'🍓',
  racecar:'🏎️', wheel:'🛞'
};

export const LETTERS = { A:'apple',B:'bear',C:'car',D:'dog',E:'egg',F:'fish',G:'goat',H:'hat',I:'ice cream',J:'jeans',K:'key',L:'lion',M:'moon',N:'nose',O:'octopus',P:'pig',Q:'queen',R:'racecar',S:'sun',T:'truck',U:'umbrella',V:'van',W:'watermelon',X:'fox',Y:'yoyo',Z:'zebra' };

export const VEHICLES = ['car', 'truck', 'racecar', 'bus'];
export const COUNTABLES = { car:'cars', truck:'trucks', racecar:'race cars', bus:'buses', duck:'ducks', star:'stars', apple:'apples', dinosaur:'dinosaurs', rocket:'rockets', ball:'balls', strawberry:'strawberries', bee:'bees' };

// Words grouped by first sound (not first letter).
export const SOUNDS = [
  ['ball','bear','bus','banana'], ['cat','car','cake','key'], ['dog','duck','dinosaur','donut'], ['fish','fox','frog','fire'],
  ['moon','monkey','mouse','milk'], ['pig','pizza','penguin','pumpkin'], ['sun','sock','snake'], ['tiger','turtle','taxi','tomato'],
  ['rocket','rabbit','rainbow','robot'], ['lion','lemon','leaf'], ['hat','horse','house','heart']
];
export const RHYMES = [['cat','hat'],['bee','tree','key'],['star','car'],['dog','frog'],['moon','spoon'],['snake','cake'],['fox','box'],['mouse','house'],['goat','boat'],['bear','chair']];
export const SPELL = [['car','bus','van','cat','dog','sun','pig','hat','fox','cow','key','box'],['truck','wheel','duck','fish','frog','star','moon','lion','cake','boat']];
export const SHAPES = [['circle','square','triangle','star','heart'],['rectangle','oval','diamond'],['pentagon','hexagon','octagon']];

export const PRAISE = ['Yes!','You got it!','That\'s right!','Great job!','Woo hoo!','Super!'];
export const SKIN_NAMES = { flame:'Flame truck', dino:'Dino truck', shark:'Shark truck', fire:'Fire truck', police:'Police truck', goldtruck:'Golden truck', classic:'Racer', beach:'Beach ball', soccer:'Soccer ball', melon:'Watermelon', basket:'Basketball', bug:'Ladybug', tennis:'Tennis ball', cookie:'Cookie', smile:'Smiley', earth:'Earth', donut:'Donut', tiger:'Tiger', eight:'Eight ball', egg:'Dino egg', lava:'Lava ball', galaxy:'Galaxy', rainbow:'Rainbow', gold:'Gold ball' };

const spoken = w => ({ yoyo: 'yo-yo', racecar: 'race car' })[w] || w;
const an = w => /^[aeiou]/.test(w) ? 'an' : 'a';
const cap = s => s[0].toUpperCase() + s.slice(1);

// The short written question shown on screen: [small words, key word]. For letters it shows the word and never
// the letter by itself, in the opposite case to the gates, so he still has to know the letter.
export function written(q) {
  const [, kind, x] = /^(findn|after|dots|many_|add|findL|shape_|snd_|rhy_)(.+)$/.exec(q.say[0]) || [, q.say[0]], name = spoken;
  if (kind === 'findL') { const w = name(LETTERS[x]), low = /[a-z]/.test(q.options[0].face.t); return [x === 'X' ? 'Find the last letter of' : 'Find the first letter of', low ? w.toUpperCase() : w]; }
  return { findn: () => ['Find the number', NUM[x]], after: () => ['What comes after', NUM[x]], dots: () => ['Which one has', NUM[x]], many_: () => ['How many', COUNTABLES[x]], add: () => ['How many', 'altogether'],
    shape_: () => ['Find the', x], snd_: () => ['What starts like', name(x)], rhy_: () => ['What rhymes with', name(x)], more: () => ['Which one has', 'more'], fewer: () => ['Which one has', 'fewer'], pattern: () => ['What comes', 'next'] }[kind]();
}

export function voiceLines() {
  const v = {};
  for (let i = 0; i <= 20; i++) { v['n' + i] = cap(NUM[i]) + '!'; if (i) { v['findn' + i] = `Find the number ${NUM[i]}.`; v['isn' + i] = `That's ${NUM[i]}.`; } }
  for (let i = 1; i <= 15; i++) v['after' + i] = `What number comes after ${NUM[i]}?`;
  for (let i = 1; i <= 10; i++) { v['dots' + i] = `Which one has ${NUM[i]}?`; }
  for (let i = 0; i <= 10; i++) v['pins' + i] = i ? `You knocked down ${NUM[i]} pin${i > 1 ? 's' : ''}!` : 'Oh! No pins this time!';
  for (const [w, p] of Object.entries(COUNTABLES)) v['many_' + w] = `How many ${p}?`;
  for (let a = 1; a <= 7; a++) for (let b = 1; b <= 3; b++) v[`add${a}_${b}`] = `${cap(NUM[a])}, and ${NUM[b]} more. How many altogether?`;
  for (const [L, w] of Object.entries(LETTERS)) {
    const say = spoken(w);
    v['L' + L] = `${L}.`;
    v['findL' + L] = L === 'X' ? 'Find the letter X. X is at the end of fox.' : `Find the letter ${L}. ${L} is for ${say}.`;
    v['isL' + L] = `That's the letter ${L}.`;
  }
  for (const g of SOUNDS) for (const w of g) v['snd_' + w] = `${cap(w)}. What starts with the same sound as ${w}?`;
  for (const g of RHYMES) for (const w of g) v['rhy_' + w] = `What rhymes with ${w}?`;
  for (const w of new Set([...SOUNDS.flat(), ...RHYMES.flat()])) v['w_' + w] = w === 'sun' || w === 'moon' ? `The ${w}.` : ['milk', 'fire'].includes(w) ? `${cap(w)}.` : `${cap(an(w))} ${w}.`;
  for (const w of SPELL.flat()) { v['spell_' + w] = `Let's spell ${w}!`; v['spelt_' + w] = `${cap(w)}! You spelled ${w}!`; }
  for (const s of SHAPES.flat()) { v['shape_' + s] = `Find the ${s}.`; v['is_' + s] = `That's ${an(s)} ${s}.`; }
  PRAISE.forEach((p, i) => v['praise' + i] = p);
  for (const [k, n] of Object.entries(SKIN_NAMES)) v['skin_' + k] = n + '!';
  return Object.assign(v, {
    more: 'Which one has more?', fewer: 'Which one has fewer?', pattern: 'Look at the pattern. What comes next?',
    again: 'Try another one.', keep: 'Keep looking!', welcome: 'Hi! Ready to roll?', go: 'Ready, set, roll!', swipe: 'Swipe up to roll!',
    spellname: 'Let\'s spell your name!', speltname: 'That\'s your name!',
    strike: 'Strike! All ten!', done0: 'You did it!', done1: 'You made it to the end!', done2: 'What a roll!',
    letters: 'Roll into the right letters!', need: 'Look for the letter', almost: 'So close! We\'ll try that word again.', crush0: 'Crush those cars!', crush1: 'Crunch time!', crush2: 'Monster truck smash!',
    oops0: 'Whoops! Up you go!', oops1: 'Oopsie! Try again!', oops2: 'Splash! Back you come!', rails: 'Here are some helper rails.', lift: 'Up, up, and over!',
    newride: 'You got a new ride!', buy: 'Do you want this one? Tap the green button!', save: 'Not enough coins yet. Keep rolling!', shop: 'Pick your ride!', world: 'A new world!'
  });
}
