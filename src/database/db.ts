
// Create a table

import { SQLiteDatabase } from 'expo-sqlite';

export async function initializeDatabase(db: SQLiteDatabase) {
  await db.execAsync(
    //The async keyword allows the function to perform asynchronous operations. 
    //await means the code waits for the database operation to complete before continuing.
    //https://docs.expo.dev/versions/latest/sdk/sqlite/ (future ref)
    //Store each of the five question answers as text.

    `
    -- Orginal user profile I created previously for the onboarding (5 question survey that generates the weekly plan)
    CREATE TABLE IF NOT EXISTS user_profile (
      id INTEGER PRIMARY KEY NOT NULL,
      experience TEXT,
      weight_comfort TEXT,
      exercise_frequency TEXT,
      commitment TEXT,
      fitness_goal TEXT
    );

    
    -- we need a table that stores the exercises generated from the user's weekly workout plan
    -- each exercise has a day, category, and so we target we know what the user should complete
    CREATE TABLE IF NOT EXISTS planned_exercises (
      id INTEGER PRIMARY KEY NOT NULL,
      day_index INTEGER NOT NULL,
      exercise_name TEXT NOT NULL,
      category TEXT NOT NULL,
      target_sets INTEGER NOT NULL,
      target_reps INTEGER,
      target_minutes REAL
    );

    -- stores each individual set instead of only the total workout so we can track progress more accurately
    -- exercise_id connects the completed set to its planned exercise ()
    -- the workout_date col lets us separate progress across different days
    -- no required info left empty, we use not null same thing we use unique just so we don't get the exercise, date, or the number of sets recorded twice
    CREATE TABLE IF NOT EXISTS workout_sets (
      id INTEGER PRIMARY KEY NOT NULL,
      exercise_id INTEGER NOT NULL,
      workout_date TEXT NOT NULL,
      set_number INTEGER NOT NULL,
      reps INTEGER NOT NULL DEFAULT 0,
      weight REAL NOT NULL DEFAULT 0,
      duration_minutes REAL NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      UNIQUE (exercise_id, workout_date, set_number)
    );

    -- completed_at stores when the workout was finished rather than just its date was what I was trying to create here
    CREATE TABLE IF NOT EXISTS workout_days (
      workout_date TEXT PRIMARY KEY NOT NULL,
      completed_at TEXT NOT NULL
    );

    -- I wanted to give the perk points four different columns: perk_id which tracks what perk was purchased using the perk point system, points_spent (how many they spent), and an additional
    -- purchased_at table so we get the time when the perk was purchased.
    -- this could lead into a feature in the future where we can validate perk point purchases for disputes or they can track on their screen their progression over time. Maybe
    -- we could add a refund feature, just left that there for future purposes.
    CREATE TABLE IF NOT EXISTS perk_spending (
      id INTEGER PRIMARY KEY NOT NULL,
      perk_id TEXT NOT NULL,
      points_spent INTEGER NOT NULL,
      purchased_at TEXT NOT NULL
    );
    `
  );
}
