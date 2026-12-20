// Optional routines for Wed, Sat and Sun. Pick one if you feel up for it.
export type Routine = { id: string; kind: "Strength" | "HIIT" | "Stretch"; name: string; min: number; why: string; steps: string[] };
export const ROUTINES: Routine[] = [
  { id: "str-legs", kind: "Strength", name: "Runner's legs", min: 25, why: "Single-leg strength protects knees and hips as the run builds.",
    steps: ["3 rounds, easy rest between", "Split squat, 8 each leg", "Single-leg deadlift, 8 each leg", "Step-up, 10 each leg", "Calf raise, 15 slow", "Glute bridge march, 20"] },
  { id: "str-swim", kind: "Strength", name: "Swim shoulders and core", min: 20, why: "Keeps shoulders healthy and holds your body line in the water.",
    steps: ["3 rounds", "Band pull-apart, 15", "Band row, 12", "Push-up, 8 to 12", "Dead bug, 10 each side", "Side plank, 30 sec each side", "Bird dog, 8 each side"] },
  { id: "str-full", kind: "Strength", name: "Full-body basics", min: 30, why: "One all-round session when you only lift once this week.",
    steps: ["3 rounds", "Goblet squat, 10", "Push-up, 10", "One-arm row, 10 each", "Kettlebell or dumbbell deadlift, 10", "Plank, 45 sec"] },
  { id: "hiit-bike", kind: "HIIT", name: "Bike sprints", min: 20, why: "Top-end fitness with no pounding on your legs.",
    steps: ["8 min easy spin", "8 x 30 sec hard, 90 sec easy", "Cool down to finish"] },
  { id: "hiit-circuit", kind: "HIIT", name: "Bodyweight circuit", min: 16, why: "Quick whole-body hit when you can't get to a bike.",
    steps: ["4 rounds, 40 sec on and 20 sec off", "Squat", "Mountain climber", "Step-back burpee", "Fast feet or jump rope"] },
  { id: "hiit-row", kind: "HIIT", name: "Rower or jump rope", min: 15, why: "Short, sharp, and easy on the joints.",
    steps: ["5 min easy", "8 x 20 sec hard, 10 sec off", "2 min easy", "8 x 20 sec hard, 10 sec off", "3 min easy"] },
  { id: "st-hips", kind: "Stretch", name: "Hips and hamstrings", min: 15, why: "Undoes the bike position and loosens your run stride.",
    steps: ["Hold each 60 to 90 sec per side", "Couch stretch", "Pigeon", "90/90 hip switch", "Hamstring floss", "Calf on a step"] },
  { id: "st-shoulders", kind: "Stretch", name: "Shoulders and upper back", min: 15, why: "More reach and rotation for the swim.",
    steps: ["Thread the needle, 8 each side", "Doorway chest stretch, 60 sec each", "Lat stretch on a counter, 60 sec", "Open book, 8 each side", "Child's pose, 90 sec"] },
  { id: "st-reset", kind: "Stretch", name: "Full reset", min: 20, why: "Best pick the day before a long run or ride.",
    steps: ["Foam roll quads, calves, glutes and upper back, 1 min each", "Cat-cow, 10", "World's greatest stretch, 5 each side", "Deep squat hold, 60 sec"] },
];
export const KINDS = [
  { kind: "Strength", note: "20 to 30 min" },
  { kind: "HIIT", note: "Once a week at most" },
  { kind: "Stretch", note: "Always a good idea" },
] as const;
