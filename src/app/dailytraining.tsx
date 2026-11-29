
import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import { theme } from "../styles/theme";

// exercises come from the weekly plan already saved in sqlite.
// daily training handles logging, not generating another workout.
type PlannedExercise = {
  id: number;
  day_index: number;
  exercise_name: string;
  category: string;
  target_sets: number;
  target_reps: number | null;
  target_minutes: number | null;
};

// a rep count alone doesn't mean the user actually performed the set.
// keeping completion separate prevents unfinished sets from counting as progress.
type SetEntry = {
  value: string;
  completed: boolean;
};

// moved away from Record<number, string[]> because each set now needs
// its own rep value and completion status, not just an array of numbers.
type ExerciseInputs = Record<string, SetEntry>;

// sqlite stores completion as 0 or 1 instead of a javascript boolean.
type SavedSet = {
  exercise_id: number;
  set_number: number;
  reps: number;
  duration_minutes: number;
  completed: number;
};

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// using both the exercise id and set number avoids mixing up sets
// belonging to the same exercise.
function getSetKey(exerciseId: number, setNumber: number) {
  return `${exerciseId}-${setNumber}`;
}

// storing local dates as YYYY-MM-DD makes workouts easier to identify in sqlite.
// toISOString() uses utc, which could put late-night workouts on the wrong date.
function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// the weekly plan only stores a day index, but workout history needs an actual date.
// for now we're using the selected day of the current week.
function getSelectedDate(dayIndex: number) {
  const today = new Date();

  // javascript starts on sunday (0), whereas our plan starts on monday (0).
  // ex: sunday = 0, (0 + 6) % 7 = 6, so sunday becomes index 6.
  const mondayIndex = (today.getDay() + 6) % 7;

  const selectedDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - mondayIndex + dayIndex
  );

  return formatDate(selectedDate);
}

export default function DailyTraining() {
  const db = useSQLiteContext();

  const [exercises, setExercises] = useState<PlannedExercise[]>([]);
  const [inputs, setInputs] = useState<ExerciseInputs>({});
  const [loading, setLoading] = useState(true);

  // saving prevents multiple submissions while sqlite is writing.
  // saved is only for the visual confirmation, not the actual workout data.
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const today = new Date().getDay();

  // dayIndex is state instead of a constant because players can select
  // other weekdays. The current day is still the default.
  const [dayIndex, setDayIndex] = useState((today + 6) % 7);

  const workoutDate = getSelectedDate(dayIndex);

  useEffect(() => {
    // avoids updating the screen with results from an old database request
    // after the player has already selected another day.
    let active = true;

    async function loadExercises() {
      setLoading(true);

      try {
        // the selected weekday determines which exercises belong on screen.
        const savedExercises = await db.getAllAsync<PlannedExercise>(
          `SELECT *
           FROM planned_exercises
           WHERE day_index = ?
           ORDER BY id`,
          [dayIndex]
        );

        // planned_exercises holds the targets, workout_sets holds actual results.
        // both are needed so previously completed workouts can be edited.
        const savedSets = await db.getAllAsync<SavedSet>(
          `SELECT
             w.exercise_id,
             w.set_number,
             w.reps,
             w.duration_minutes,
             w.completed
           FROM workout_sets w
           JOIN planned_exercises p ON p.id = w.exercise_id
           WHERE p.day_index = ?
             AND w.workout_date = ?`,
          [dayIndex, workoutDate]
        );

        const initialInputs: ExerciseInputs = {};

        // unlike the old version, inputs start empty.
        // target reps will be placeholders, not falsely recorded repetitions.
        for (const exercise of savedExercises) {
          for (
            let setNumber = 1;
            setNumber <= exercise.target_sets;
            setNumber++
          ) {
            initialInputs[getSetKey(exercise.id, setNumber)] = {
              value: "",
              completed: false,
            };
          }
        }

        // saved results take priority over empty inputs.
        // this also means switching weekdays won't erase recorded workouts.
        for (const set of savedSets) {
          const exercise = savedExercises.find(
            (item) => item.id === set.exercise_id
          );

          if (!exercise) {
            continue;
          }

          const key = getSetKey(set.exercise_id, set.set_number);

          initialInputs[key] = {
            value: String(
              exercise.target_minutes !== null
                ? set.duration_minutes
                : set.reps
            ),
            completed: set.completed === 1,
          };
        }

        if (active) {
          setExercises(savedExercises);
          setInputs(initialInputs);
          setSaved(savedSets.length > 0);
        }
      } catch (error) {
        console.error("Could not load workout:", error);

        if (active) {
          Alert.alert("Error", "Could not load your workout.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadExercises();

    return () => {
      active = false;
    };
  }, [db, dayIndex, workoutDate]);

  // textinput requires strings even though the entered values are numbers.
  // only whole, nonnegative values are accepted for the current logging system.
  const updateValue = (
    exerciseId: number,
    setNumber: number,
    value: string
  ) => {
    const key = getSetKey(exerciseId, setNumber);

    if (value !== "" && !/^\d+$/.test(value)) {
      return;
    }

    setInputs((previous) => ({
      ...previous,
      [key]: {
        ...previous[key],
        value,
      },
    }));

    // an edited workout must be saved again before it counts as recorded
    setSaved(false);
  };

  // + and - are quicker than opening the keyboard during training.
  // Math.max keeps the value from dropping below zero.
  const changeValue = (
    exerciseId: number,
    setNumber: number,
    amount: number
  ) => {
    const key = getSetKey(exerciseId, setNumber);

    setInputs((previous) => {
      const current = previous[key];

      return {
        ...previous,
        [key]: {
          ...current,
          value: String(
            Math.max(0, (Number(current?.value) || 0) + amount)
          ),
        },
      };
    });

    setSaved(false);
  };

  // marking a set done is an explicit confirmation that it was performed.
  // entering reps by itself won't award xp later.
  const toggleCompleted = (
    exerciseId: number,
    setNumber: number
  ) => {
    const key = getSetKey(exerciseId, setNumber);

    setInputs((previous) => ({
      ...previous,
      [key]: {
        ...previous[key],
        completed: !previous[key]?.completed,
      },
    }));

    setSaved(false);
  };

  const saveWorkout = async () => {
    if (saving) {
      return;
    }

    const completedSets: {
      exercise: PlannedExercise;
      setNumber: number;
      value: number;
    }[] = [];

    // only confirmed sets are collected for sqlite.
    // unfinished sets should never count toward workout completion or xp.
    for (const exercise of exercises) {
      for (
        let setNumber = 1;
        setNumber <= exercise.target_sets;
        setNumber++
      ) {
        const entry = inputs[getSetKey(exercise.id, setNumber)];

        if (!entry?.completed) {
          continue;
        }

        const value = Number(entry.value);

        // prevent blank, invalid, or zero-value completed sets.
        // this also keeps bad numbers out of the workout database.
        if (
          entry.value.trim() === "" ||
          !Number.isSafeInteger(value) ||
          value <= 0
        ) {
          Alert.alert(
            "Invalid Entry",
            `Enter a valid number for ${exercise.exercise_name}, set ${setNumber}.`
          );
          return;
        }

        completedSets.push({
          exercise,
          setNumber,
          value,
        });
      }
    }

    // don't allow an empty workout to be submitted as completed.
    if (completedSets.length === 0) {
      Alert.alert(
        "No Completed Sets",
        "Mark at least one set as done before saving."
      );
      return;
    }

    setSaving(true);

    try {
      // the transaction groups the changes together so a failed save
      // doesn't leave a workout with only part of its records updated.
      await db.withTransactionAsync(async () => {

        // old results for this date are replaced instead of added again.
        // important later: editing 10 reps to 12 should not award xp twice.
        for (const exercise of exercises) {
          await db.runAsync(
            `DELETE FROM workout_sets
             WHERE exercise_id = ?
               AND workout_date = ?`,
            [exercise.id, workoutDate]
          );
        }

        for (const set of completedSets) {
          const isTimed = set.exercise.target_minutes !== null;

          // the same table supports reps and duration.
          // unused measurements stay at zero rather than mixing their units.
          await db.runAsync(
            `INSERT INTO workout_sets
             (exercise_id, workout_date, set_number,
              reps, weight, duration_minutes, completed)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              set.exercise.id,
              workoutDate,
              set.setNumber,
              isTimed ? 0 : set.value,
              0,
              isTimed ? set.value : 0,
              1,
            ]
          );
        }

        // partial workouts are still saved, but consistency should only
        // increase when every planned set for the day is complete.
        const totalPlannedSets = exercises.reduce(
          (total, exercise) => total + exercise.target_sets,
          0
        );

        if (completedSets.length === totalPlannedSets) {
          // using the date as the primary key prevents multiple
          // completion records from being created for the same day.
          await db.runAsync(
            `INSERT INTO workout_days (workout_date, completed_at)
             VALUES (?, ?)
             ON CONFLICT(workout_date)
             DO UPDATE SET completed_at = excluded.completed_at`,
            [workoutDate, new Date().toISOString()]
          );
        } else {
          // if a previously completed workout is edited into a partial one,
          // the day should no longer count as fully completed.
          await db.runAsync(
            `DELETE FROM workout_days WHERE workout_date = ?`,
            [workoutDate]
          );
        }
      });

      setSaved(true);

      // show success only after sqlite has finished writing.
      Alert.alert(
        "Workout Saved!",
        `${completedSets.length} completed sets were recorded successfully.`
      );
    } catch (error) {
      console.error("Failed to save workout:", error);

      Alert.alert(
        "Save Failed",
        "Your workout could not be saved. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator color={theme.gold} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      {/* profile stays in the header instead of taking up space below the workout */}
      <View style={styles.headerRow}>
        <Text style={styles.title}>Daily Training</Text>

        {/* P1 is a placeholder until the selected character can be shown here */}
        <Pressable
          style={({ pressed }) => [
            styles.profileButton,
            { opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={() => router.push("/characterprofile")}
        >
          <Text style={styles.profileIcon}>P1</Text>
        </Pressable>
      </View>

      <Text style={styles.subtitle}>
        Record your training to progress.
      </Text>

      {/* weekday indexes already match the order used in planned_exercises */}
      <View style={styles.daySelector}>
        {days.map((day, index) => (
          <Pressable
            key={day}
            onPress={() => {
              setSaved(false);
              setDayIndex(index);
            }}
            style={[
              styles.dayButton,
              dayIndex === index && styles.selectedDay,
            ]}
          >
            <Text style={styles.dayText}>{day}</Text>
          </Pressable>
        ))}
      </View>

      {/* showing the actual date makes it clear which workout is being logged */}
      <Text style={styles.dateText}>
        {workoutDate}
      </Text>

      {/* rest days are part of the generated schedule, not missing workouts */}
      {exercises.length === 0 ? (
        <View style={styles.exerciseCard}>
          <Text style={styles.exerciseName}>Rest Day</Text>

          <Text style={styles.exerciseDetails}>
            No exercises are scheduled for this day.
          </Text>
        </View>
      ) : (
        <>
          {exercises.map((exercise) => (
            <View key={exercise.id} style={styles.exerciseCard}>
              {/* the category will determine which character attribute earns xp */}
              <Text style={styles.category}>
                {exercise.category}
              </Text>

              <Text style={styles.exerciseName}>
                {exercise.exercise_name}
              </Text>

              {/* rep-based and timed exercises share the same plan structure.
                  unicode escapes avoid vscode's non-ascii character warning. */}
              <Text style={styles.exerciseDetails}>
                Target: {exercise.target_sets} sets {"\u00D7"}{" "}
                {exercise.target_minutes !== null
                  ? `${exercise.target_minutes} minutes`
                  : `${exercise.target_reps} reps`}
              </Text>

              {/* sets are generated from target_sets rather than the input array.
                  this also handles days that have no recorded results yet. */}
              {Array.from(
                { length: exercise.target_sets },
                (_, index) => {
                  const setNumber = index + 1;
                  const key = getSetKey(exercise.id, setNumber);

                  const entry = inputs[key] ?? {
                    value: "",
                    completed: false,
                  };

                  const isTimed = exercise.target_minutes !== null;

                  return (
                    <View key={setNumber} style={styles.setRow}>
                      <Text style={styles.setLabel}>
                        Set {setNumber}
                      </Text>

                      <Pressable
                        style={styles.adjustButton}
                        onPress={() =>
                          changeValue(exercise.id, setNumber, -1)
                        }
                      >
                        <Text style={styles.adjustText}>
                          {"\u2212"}
                        </Text>
                      </Pressable>

                      {/* target numbers are placeholders, not completed results.
                          actual values only appear after entry or loading from sqlite. */}
                      <TextInput
                        style={styles.input}
                        value={entry.value}
                        placeholder={
                          isTimed
                            ? String(exercise.target_minutes ?? "")
                            : String(exercise.target_reps ?? "")
                        }
                        placeholderTextColor={theme.goldDark}
                        keyboardType="number-pad"
                        onChangeText={(value) =>
                          updateValue(exercise.id, setNumber, value)
                        }
                      />

                      <Pressable
                        style={styles.adjustButton}
                        onPress={() =>
                          changeValue(exercise.id, setNumber, 1)
                        }
                      >
                        <Text style={styles.adjustText}>+</Text>
                      </Pressable>

                      <Text style={styles.inputLabel}>
                        {isTimed ? "min" : "reps"}
                      </Text>

                      {/* done confirms the set was performed.
                          it's separate from saving because inputs can still be edited. */}
                      <Pressable
                        style={[
                          styles.doneButton,
                          entry.completed && styles.doneButtonSelected,
                        ]}
                        onPress={() =>
                          toggleCompleted(exercise.id, setNumber)
                        }
                      >
                        <Text style={styles.doneText}>
                          {entry.completed ? "\u2713" : "Done"}
                        </Text>
                      </Pressable>
                    </View>
                  );
                }
              )}
            </View>
          ))}

          {/* saving is deliberate instead of writing on every button press.
              this keeps temporary changes separate from recorded progress. */}
          <Pressable
            disabled={saving}
            style={({ pressed }) => [
              styles.saveButton,
              {
                opacity: saving ? 0.5 : pressed ? 0.7 : 1,
              },
            ]}
            onPress={saveWorkout}
          >
            <Text style={styles.saveButtonText}>
              {saving ? "SAVING..." : "SAVE WORKOUT"}
            </Text>
          </Pressable>

          {saved && (
            <Text style={styles.savedText}>
              {"\u2713"} Workout saved to Database
            </Text>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.black,
  },

  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
  },

  // scrollview handles different numbers of exercises and sets.
  content: {
    padding: 24,
    paddingTop: 60,
    paddingBottom: 40,
    gap: 16,
  },

  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  title: {
    fontFamily: "MedievalSharp_400Regular",
    fontSize: 32,
    color: theme.parchment,
    flexShrink: 1,
  },

  // a small circular shortcut fits better than the original full-width button.
  // eventually P1 could be replaced with a portrait of the selected character.
  profileButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: theme.gold,
    backgroundColor: theme.stone,
    justifyContent: "center",
    alignItems: "center",
  },

  profileIcon: {
    fontFamily: "MedievalSharp_400Regular",
    fontSize: 18,
    color: theme.parchment,
  },

  subtitle: {
    fontFamily: "CormorantGaramond_400Regular_Italic",
    fontSize: 21,
    color: theme.gold,
    marginBottom: 12,
  },

  // all seven days share the same width, with the selected day highlighted.
  daySelector: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 4,
  },

  dayButton: {
    flex: 1,
    backgroundColor: theme.stone,
    borderWidth: 1,
    borderColor: theme.goldDark,
    paddingVertical: 12,
    alignItems: "center",
  },

  selectedDay: {
    backgroundColor: theme.button,
    borderColor: theme.gold,
  },

  dayText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: theme.parchment,
  },

  dateText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: theme.gold,
  },

  // exercise cards keep each movement and its sets visually grouped.
  exerciseCard: {
    backgroundColor: theme.panel,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.goldDark,
    gap: 12,
  },

  category: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: theme.gold,
  },

  exerciseName: {
    fontFamily: "MedievalSharp_400Regular",
    fontSize: 23,
    color: theme.parchment,
  },

  exerciseDetails: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: theme.parchment,
  },

  // controls are more compact now that each row also has a done button.
  setRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  setLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: theme.parchment,
    width: 40,
  },

  adjustButton: {
    backgroundColor: theme.stone,
    borderWidth: 1,
    borderColor: theme.goldDark,
    width: 30,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },

  adjustText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 21,
    color: theme.parchment,
  },

  input: {
    backgroundColor: theme.stone,
    borderWidth: 1,
    borderColor: theme.goldDark,
    color: theme.parchment,
    fontSize: 16,
    padding: 8,
    width: 52,
    textAlign: "center",
  },

  inputLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: theme.gold,
    width: 30,
  },

  doneButton: {
    flex: 1,
    backgroundColor: theme.stone,
    borderWidth: 1,
    borderColor: theme.goldDark,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },

  doneButtonSelected: {
    backgroundColor: theme.button,
    borderColor: theme.gold,
  },

  doneText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: theme.parchment,
  },

  // matches the existing rpg buttons without needing another screen.
  saveButton: {
    backgroundColor: theme.button,
    borderWidth: 2,
    borderColor: theme.gold,
    paddingVertical: 18,
    alignItems: "center",
    marginTop: 10,
  },

  saveButtonText: {
    fontFamily: "MedievalSharp_400Regular",
    fontSize: 20,
    color: theme.parchment,
  },

  savedText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: theme.gold,
    textAlign: "center",
  },
});
