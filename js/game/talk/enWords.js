// @ слова англійської: імена, зброя, машини, числа й події, з яких складаються репліки
// Відмінки через риску: рід/називний/родовий/знахідний/орудний, в іменах ще й кличний; в англійській — множина і з артиклем. KEEP — слова, що й посеред речення пишуться з великої

export const KEEP = /^I\b/;
export const SELF = { n: "I", g: "me", a: "me", i: "me", v: "I", s: "my", he: "I", him: "me", his: "my", was: "was" }, YOU = { n: "you", g: "you", a: "you", i: "you", s: "your", he: "you", him: "you", his: "your", was: "were" };
export const THEY = { he: ["he", "she"], him: ["him", "her"], his: ["his", "her"], was: ["was", "was"] };
export const NAMES = {
  m: ["Twig", "Pencil", "Nail", "Bolt", "Toothpick", "Straw", "Zigzag", "Marker", "Vector", "Noodle", "Chopstick", "Hook", "Splinter", "Doodle", "Pretzel", "Stump"],
  f: ["Pin", "Dot", "Dash", "Clip", "Ruler", "Button", "Comma", "Matchstick"],
};
export const HERO = ["-/the unpainted one/the unpainted one/the unpainted one/the unpainted one/unpainted one", "-/the main character/the main character/the main character/the main character/hero", "-/the player/the player/the player/the player/player"];
export const NTH = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth"];
export const NUM = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen"];
export const GUNS = { 1: "n/pistol/pistols/a pistol", 2: "n/rifle/rifles/a rifle", 3: "n/shotgun/shotguns/a shotgun", 4: "n/grenade/grenades/a grenade", 5: "n/bat/bats/a bat", 6: "n/taser/tasers/a taser", 7: "n/rocket launcher/rocket launchers/a rocket launcher", 8: "n/flamethrower/flamethrowers/a flamethrower", 12: "n/bow/bows/a bow", 13: "n/minigun/miniguns/a minigun" };
export const CARS = { car: "n/car/cars/a car", suv: "n/big car/big cars/a big car", pickup: "n/pickup/pickups/a pickup", sport: "n/sports car/sports cars/a sports car", drift: "n/race car/race cars/a race car", volt: "n/electric car/electric cars/an electric car", scooter: "n/scooter/scooters/a scooter", bike: "n/bicycle/bicycles/a bicycle", kick: "n/kick scooter/kick scooters/a kick scooter", jet: "n/jet ski/jet skis/a jet ski", heli: "n/helicopter/helicopters/a helicopter" };
export const PAST = { boom: "n/explosion/explosions/an explosion", fire: "n/fire/fires/a fire", zap: "n/electric shock/electric shocks/an electric shock", hit: "n/fist fight/fist fights/a fist fight", shot: "n/shootout/shootouts/a shootout", fell: "n/fall/falls/a fall", fly: "n/free flight/free flights/a free flight", runover: "n/car crash/car crashes/a car crash", crash: "n/car crash/car crashes/a car crash", web: "n/spider web/spider webs/a spider web", swim: "n/cold bath/cold baths/a cold bath", held: "n/magic lift/magic lifts/a magic lift", ko: "n/knockout/knockouts/a knockout", jacked: "n/car theft/car thefts/a car theft", fight: "n/fist fight/fist fights/a fist fight", jet: "n/jetpack ride/jetpack rides/a jetpack ride" };
// Котрий раз за гру те саме; що було перед цим
export const AGAIN = ["That's the $nth time today!", "Again?! The $nth time already!", "The $nth time! I'm starting to see a pattern.", "That makes $num! Yes, I'm counting!"];
export const AFTER = ["First $past.a, and now this!", "I'm not even over $past.a yet, and now this!", "After $past.a I thought it couldn't get worse!"];
// Подія частиною речення, що стає після «I was there when…»: by — відомо, хто винен; to — відомо лише, з ким сталося; no — невідомо нічого
export const EVENTS = {
  boom: { no: ["something blew up in the street", "an explosion shook the whole street"] },
  hit: { by: ["$by.n punched $to.a", "$by.n attacked $to.a"], to: ["somebody punched $to.a"] },
  ko: { by: ["$by.n knocked $to.a out with one punch", "$by.n laid $to.a out on the pavement"], to: ["$to.n $to.was lying in the middle of the street"] },
  fire: { by: ["$by.n set $to.a on fire"], to: ["$to.n $to.was on fire in the street", "$to.n ran around in flames"] },
  zap: { by: ["$by.n zapped $to.a"], to: ["$to.n got zapped"] },
  web: { by: ["$by.n wrapped $to.a in a web"], to: ["$to.n got stuck in a web"] },
  held: { by: ["$by.n lifted $to.a into the air"], to: ["$to.n $to.was hanging in the air"] },
  fly: { by: ["$by.n sent $to.a flying"], to: ["$to.n flew over the street"] },
  crash: { to: ["$to.n drove into a wall", "$to.n crashed a car"], no: ["somebody's car hit a wall"] },
  shot: { by: ["$by.n shot at $to.a"], to: ["somebody shot at $to.a"] },
  swim: { to: ["$to.n fell in the water"] },
  jet: { to: ["$to.n flew around with a jetpack"] },
  fell: { to: ["$to.n fell over on flat ground", "$to.n tripped and fell"] },
  runover: { by: ["$by.n hit $to.a with a car"], to: ["a car hit $to.a"] },
  fight: { by: ["$by.n got into a fight with $to.a"], to: ["$to.n got into a fight"] },
  jacked: { by: ["$by.n stole $to.s car"], to: ["somebody stole $to.s car"] },
};
