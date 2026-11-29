
import type { SQLiteDatabase } from "expo-sqlite";
//Need the actual connection with the character profile dashboard, we need to equate the number of reps to progress
// these match the categories stored in planned_exercises.
// consistency is separate since it's earned from completed training days.
export const SKILLS = [
  "Upper Body",
  "Lower Body",
  "Endurance",
  "Consistency",
  "Core",
  "Mobility",
] as const;

export type SkillName = (typeof SKILLS)[number];

// keeping these values together makes it easier to balance progression later.
// this is our starting xp system where 5 reps equate to an xp point, more consistency should really equate to more xp (multiplkiers added in the future)
const REPS_PER_XP = 5;
const XP_PER_MINUTE = 1;
const CONSISTENCY_XP = 10;
export const XP_PER_LEVEL = 100;

//A completed set should really only have three values: how many reps, what type of exercise category was it(upper, lower, core, etc) and how long did it take if it was an endurance
//based for example
type CompletedSet = {
  category: string;
  reps: number;
  duration_minutes: number;
};

//Perk spending will be implemented anyway so we need to identify spent perk points
type SpentPerks = {
  total: number;
};

export type SkillProgress = {
  name: SkillName;
  totalXP: number;
  level: number;
  currentXP: number;
  progress: number;
};

export type CharacterProgress = {
  skills: SkillProgress[];
  totalXP: number;
  characterLevel: number;
  questXP: number;
  questProgress: number;
  earnedPerkPoints: number;
  spentPerkPoints: number;
  availablePerkPoints: number;
};

// used the same 100 XP requirement for both individual skills and the overall character level.
// Math.floor determines the number of full levels earned and modulo- % gives us the leftover XP
// ex: 235 total XP means level 2 with 35/100 XP toward the next one.
function getLevelProgress(totalXP: number) {
  const level = Math.floor(totalXP / XP_PER_LEVEL);
  const currentXP = totalXP % XP_PER_LEVEL;
  return {
    level,
    currentXP,
    progress: (currentXP / XP_PER_LEVEL) * 100,
  };
}

export async function calculateCharacterProgress(
  db: SQLiteDatabase
): Promise<CharacterProgress> {

  // only saved/completed sets should contribute xp.
  //any planned targets aren't proof that an exercise was performed (if the user enters 12 reps but doesn't submit for example)
  // The JOIN gives us the exercise category since workout_sets only stores the exercise ID.
  const completedSets = await db.getAllAsync<CompletedSet>(
    `SELECT
       p.category,
       w.reps,
       w.duration_minutes
     FROM workout_sets w
     JOIN planned_exercises p ON p.id = w.exercise_id
     WHERE w.completed = 1`
  );

  // consistency has a different source since it's based on completing
  // the entire workout day and staying consistent with how many reps the user is doing each day, rather than individual sets.
  //Ex: they can do 20 reps and record it for two days and stop but they won't get consistency xp
  const completedDays = await db.getFirstAsync<{ total: number }>(
    `SELECT COUNT(*) AS total FROM workout_days`
  );

  // points already spent are subtracted, otherwise purchases
  // wouldn't reduce the available perk balance so I use COALESCE
  const spentPerks = await db.getFirstAsync<SpentPerks>(
    `SELECT COALESCE(SUM(points_spent), 0) AS total
     FROM perk_spending`
  );

  // every skill starts at zero. the actual totals come from sqlite.
  const skillXP: Record<SkillName, number> = {
    "Upper Body": 0,
    "Lower Body": 0,
    "Endurance": 0,
    "Consistency": 0,
    "Core": 0,
    "Mobility": 0,
  };

  for (const set of completedSets) {
    // categories already assigned during weekly plan generation
    // determine which skill earns credit for this exercise.
    const matchingSkill = SKILLS.find(
      (skill) =>
        skill === set.category &&
        skill !== "Consistency"
    );

    if (!matchingSkill) {
      continue;
    }

    // reps and time need different xp formulas since they measure
    // different things. flooring avoids fractional xp for now and Math.max prevents negative values from counting.
    // ex: 12 reps = floor(12 / 5) = 2 XP, 8 minutes = 8 XP.
    const repXP = Math.floor(
      Math.max(0, set.reps) / REPS_PER_XP
    );

    const timeXP = Math.floor(
      Math.max(0, set.duration_minutes) * XP_PER_MINUTE
    );

    skillXP[matchingSkill] += repXP + timeXP;
  }

  skillXP["Consistency"] =
    (completedDays?.total ?? 0) * CONSISTENCY_XP;

  // each skill levels independently. reaching 100 xp in lower body
  // should not automatically level up upper body or endurance.
  const skills: SkillProgress[] = SKILLS.map((name) => {
    const totalXP = skillXP[name];
    const levelInfo = getLevelProgress(totalXP);
    return {name, totalXP, ...levelInfo,};
  });

  // the quest meter represents overall progress, so all six skills will count.
  const totalXP = skills.reduce(
    (total, skill) => total + skill.totalXP, 0
  );

  const questLevel = getLevelProgress(totalXP);

  // one perk point is earned per skill level, and not per character level.
  // calculating it from saved xp prevents duplicate rewards on resubmission.
  const earnedPerkPoints = skills.reduce(
    (total, skill) => total + skill.level,
    0
  );
  const spentPerkPoints = spentPerks?.total ?? 0;
  return {
    skills,
    totalXP,
    characterLevel: questLevel.level + 1,
    questXP: questLevel.currentXP,
    questProgress: questLevel.progress,
    earnedPerkPoints,
    spentPerkPoints,
    availablePerkPoints: Math.max(
      0,
      earnedPerkPoints - spentPerkPoints
    ),
  };
}


