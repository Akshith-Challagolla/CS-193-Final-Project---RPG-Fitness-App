
import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import { theme } from "../styles/theme";

// exercises are pulled from the existing weekly plan rather than generated
// again. Daily Training should only deal with displaying and tracking workouts,
// not deciding which exercises the user has to perform.
type PlannedExercise = {
  id: number;
  day_index: number;
  exercise_name: string;
  category: string;
  target_sets: number;
  target_reps: number | null;
  target_minutes: number | null;
};

// each exercise can have multiple sets with different rep counts.
// storing an array under the exercise id keeps those sets grouped together
type ExerciseInputs = Record<number, string[]>;

export default function DailyTraining() {
  const db = useSQLiteContext();

  const [exercises, setExercises] = useState<PlannedExercise[]>([]);
  const [inputs, setInputs] = useState<ExerciseInputs>({});
  const [loading, setLoading] = useState(true);

  // javascript/typescript starts the week on sunday (0), but our workout plan starts on monday (0)
  // we add 6 and use modulo 7 to shift the indexes while keeping them between 0 and 6
  // ex: sunday = 0, so (0 + 6) % 7 = 6, which correctly represents sunday in our workout plan
  const today = new Date().getDay();

  // changed dayIndex from a constant into state so users can switch between
  // different workout days. It still defaults to the actual current day.
  const [dayIndex, setDayIndex] = useState((today + 6) % 7);

  // kept the weekday labels separate from the workout data since their
  // positions already match the day_index values stored in sqlite
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  useEffect(() => {
    async function loadExercises() {
      setLoading(true);

      try {
        // the selected day controls the query now, rather than always using
        // today's index. Switching days should show that day's saved plan.
        const savedExercises = await db.getAllAsync<PlannedExercise>(
          `SELECT *
           FROM planned_exercises
           WHERE day_index = ?
           ORDER BY id`,
          [dayIndex]
        );

        setExercises(savedExercises);

        // for now the target reps are used as the starting input value.
        // this is convenient for adjusting sets, but it doesn't mean the
        // workout was completed. We'll address that when saving is added.
        const initialInputs: ExerciseInputs = {};

        for (const exercise of savedExercises) {
          initialInputs[exercise.id] = Array(
            exercise.target_sets
          ).fill(
            exercise.target_reps !== null
              ? String(exercise.target_reps)
              : "0"
          );
        }

        setInputs(initialInputs);
      } catch (error) {
        console.error("Could not load today's exercises:", error);
      } finally {
        setLoading(false);
      }
    }

    loadExercises();
  }, [db, dayIndex]);

  // inputs remain strings because TextInput expects a string value,
  // even when the user is entering a number
  const updateReps = (
    exerciseId: number,
    setIndex: number,
    value: string
  ) => {
    setInputs((previous) => ({
      ...previous,
      [exerciseId]: previous[exerciseId].map((reps, index) =>
        index === setIndex ? value : reps
      ),
    }));
  };

  // pressing + or - should be faster than opening the keyboard at the gym.
  // Number() converts the stored string before doing arithmetic, and Math.max
  // prevents the result from dropping below zero.
  // only the chosen set changes, not every set in that exercise
  const changeReps = (
    exerciseId: number,
    setIndex: number,
    amount: number
  ) => {
    setInputs((previous) => ({
      ...previous,
      [exerciseId]: previous[exerciseId].map((reps, index) =>
        index === setIndex
          ? String(Math.max(0, (Number(reps) || 0) + amount))
          : reps
      ),
    }));
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={theme.gold} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      {/* the profile shortcut belongs in the header so it stays easy to find
          without taking up a full button at the bottom of the workout */}
      <View style={styles.headerRow}>
        <Text style={styles.title}>
          Daily Training
        </Text>

        <Pressable
          style={({ pressed }) => [
            styles.profileButton,
            { opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={() => router.push("/characterprofile")}
        >
          <Text style={styles.profileIcon}>
            P1
          </Text>
        </Pressable>
      </View>

      <Text style={styles.subtitle}>
        Complete your exercises to progress through your adventure.
      </Text>

      {/* allowing weekday selection makes it easier to inspect the full
          workout schedule and train on a different day when needed */}
      <View style={styles.daySelector}>
        {days.map((day, index) => (
          <Pressable
            key={day}
            onPress={() => setDayIndex(index)}
            style={[
              styles.dayButton,
              dayIndex === index && styles.selectedDay,
            ]}
          >
            <Text style={styles.dayText}>
              {day}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* no exercises is treated as a rest day since rest days were already
          part of the weekly plan generated during onboarding */}
      {exercises.length === 0 ? (
        <View style={styles.exerciseCard}>
          <Text style={styles.exerciseName}>
            Rest Day
          </Text>

          <Text style={styles.exerciseDetails}>
            No exercises are scheduled for this day.
          </Text>
        </View>
      ) : (
        exercises.map((exercise) => (
          <View
            key={exercise.id}
            style={styles.exerciseCard}
          >
            {/* categories will eventually determine which character skill
                receives xp when the workout is actally completed */}
            <Text style={styles.category}>
              {exercise.category}
            </Text>

            <Text style={styles.exerciseName}>
              {exercise.exercise_name}
            </Text>

            {/* the plan has both rep-based and timed exercises, so the
                displayed target depends on which value is available. Also Note: for x and - the compiler was giving some errors so I searched for their
                true ASCII representations and used {} for concatenation of them with \line*/}
            <Text style={styles.exerciseDetails}>
              {exercise.target_sets} sets {"\u00D7"}{" "}
              {exercise.target_reps !== null
                ? `${exercise.target_reps} reps`
                : `${exercise.target_minutes} minutes`}
            </Text>

            {inputs[exercise.id]?.map((reps, index) => (
              <View
                key={index}
                style={styles.setRow}
              >
                <Text style={styles.setLabel}>
                  Set {index + 1}
                </Text>

                {/* decrease the selected set without requiring keyboard input */}
                <Pressable
                  style={styles.adjustButton}
                  onPress={() =>
                    changeReps(exercise.id, index, -1)
                  }
                >
                  <Text style={styles.adjustText}>
                    {"\u2212"}
                  </Text>
                </Pressable>

                {/* manual entry stays available since someone might do
                     significantly more or fewer reps than planned */}
                <TextInput
                  style={styles.input}
                  value={reps}
                  keyboardType="number-pad"
                  onChangeText={(value) =>
                    updateReps(exercise.id, index, value)
                  }
                />

                {/* passing +1 and -1 into the same function avoids
                    maintaining two nearly identical pieces of logic */}
                <Pressable
                  style={styles.adjustButton}
                  onPress={() =>
                    changeReps(exercise.id, index, 1)
                  }
                >
                  <Text style={styles.adjustText}>
                    +
                  </Text>
                </Pressable>

                <Text style={styles.inputLabel}>
                  reps
                </Text>
              </View>
            ))}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.black,
  },

  // scrolling is still necessary because the number of workout cards
  // and sets depends on the user's generated plan
  content: {
    padding: 24,
    paddingTop: 60,
    paddingBottom: 40,
    gap: 16,
  },

  // the header now holds both the title and the character shortcut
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

  // a circular shortcut fits the RPG profile design better than the old
  // button similar in style to the other buttons in the app. P1 is a placeholder for the character icon which could be a future link to the glb character files
  // in the character selector (attached in assets)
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

  // seven equal-sized buttons keep weekday selection compact.
  //  selectedDay highlights the currently active index.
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

  // exercises stay grouped in separate panels rather than mixing all
  // set inputs together, especially on days with multiple exercises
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

  // reduced spacing to fit the extra + and - controls alongside the input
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
    width: 38,
    height: 42,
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
    fontSize: 17,
    padding: 8,
    width: 65,
    textAlign: "center",
  },

  inputLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: theme.gold,
  },
});
