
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

import { globalStyles } from "../styles/global";
import { theme } from "../styles/theme";

// We retrieve exercises from sqlite rather than generate them again because the weekly plan should determine what the user does, 
// not the daily training screen. nullable values let us support both rep-based and time-based exercises - see db.ts table 1 planned_exercises
type PlannedExercise = {
  id: number;
  day_index: number;
  exercise_name: string;
  category: string;
  target_sets: number;
  target_reps: number | null;
  target_minutes: number | null;
};

// we store rep inputs in an object keyed by exercise id so each exercise
// can maintain its own values without affecting the other exercises
// each array represents the different sets assigned to that exercise
type ExerciseInputs = Record<number, string[]>;

export default function DailyTraining() {
  const db = useSQLiteContext();

  // usestate because the interface needs to update when exercises load
  // or when the user changes the number of reps they performed
  const [exercises, setExercises] = useState<PlannedExercise[]>([]);
  const [inputs, setInputs] = useState<ExerciseInputs>({});
  const [loading, setLoading] = useState(true);

  // javascript/typescript starts the week on sunday with index 0 (0-6), while our generated
  // workout plan starts on monday, so we convert the indexes to match (ex: today = 0 or sunday then 6 mod 7 is 6 so today is Sunday and matches)
  const today = new Date().getDay();
  const dayIndex = (today + 6) % 7;

  useEffect(() => {
    async function loadExercises() {
      try {
        // we only retrieve exercises assigned to today because the original
        // design was to show users what they needed to complete that day. We want to avoid generating another workout
        // or changing their weekly plan.
        const savedExercises = await db.getAllAsync<PlannedExercise>(
          `SELECT *
           FROM planned_exercises
           WHERE day_index = ?
           ORDER BY id`,
          [dayIndex]
        );

        setExercises(savedExercises);

        // we initially prefill each set with its target reps to make manual
        // entry easier, although these are only temporary values in state
        // we will later separate planned targets from actual completed reps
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
        // we log database errors so we can distinguish loading failures
        // from days that simply do not have any scheduled exercises
        console.error("Could not load today's exercises:", error);
      } finally {
        // the loading indicator should disappear regardless of whether
        // the database request succeeds or fails
        setLoading(false);
      }
    }

    loadExercises();
  }, [db, dayIndex]);

  // update only the selected set because each exercise can have multiple
  // sets with different actual rep counts
  // keep the input as a string since textinput works with string values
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

  // we display a loading indicator instead of an empty workout screen
  // while waiting for sqlite to return the planned exercises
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
      <Text style={styles.title}>Daily Training</Text>

      <Text style={styles.subtitle}>
        Complete your exercises to progress through your adventure.
      </Text>

      {/* I wanted to handle rest days separately because not every day in the weekly plan
          should require training, and the user should know this is intentional, since they don't need to input reps/sets on rest days */}
      {exercises.length === 0 ? (
        <View style={styles.exerciseCard}>
          <Text style={styles.exerciseName}>
            Rest Day
          </Text>

          <Text style={styles.exerciseDetails}>
            No exercises are scheduled for today.
          </Text>
        </View>
      ) : (
        exercises.map((exercise) => (
          <View key={exercise.id} style={styles.exerciseCard}>
            {/* we show the category because these will eventually correspond
                to the character's upper body, lower body, and other skills */}
            <Text style={styles.category}>
              {exercise.category}
            </Text>

            <Text style={styles.exerciseName}>
              {exercise.exercise_name}
            </Text>

            {/* display the original targets separately so the users can
                compare what was assigned with what they actually perform */}
            <Text style={styles.exerciseDetails}>
              {exercise.target_sets} sets ×{" "}
              {exercise.target_reps !== null
                ? `${exercise.target_reps} reps`
                : `${exercise.target_minutes} minutes`}
            </Text>

            {/* each set needs its own input because actual repetitions
                may differ between sets of the same exercise */}
            {inputs[exercise.id]?.map((reps, index) => (
              <View key={index} style={styles.setRow}>
                <Text style={styles.setLabel}>
                  Set {index + 1}
                </Text>

                {/* the original version uses manual entry because I think we need to first
                    establish basic input tracking before adding
                    additional save states and the database tracking, although I'll do this later */}
                <TextInput
                  style={styles.input}
                  value={reps}
                  keyboardType="numeric"
                  onChangeText={(value) =>
                    updateReps(exercise.id, index, value)
                  }
                />

                <Text style={styles.inputLabel}>
                  reps
                </Text>
              </View>
            ))}
          </View>
        ))
      )}

      {/* temporary navigation while we build the character profile */}
      <Pressable
        style={({ pressed }) => [
          globalStyles.rpgButton,
          {
            opacity: pressed ? 0.7 : 1,
            transform: [{ scale: pressed ? 0.96 : 1 }],
            marginTop: 20,
          },
        ]}
        onPress={() => router.push("/characterprofile")}
      >
        <Text style={globalStyles.rpgButtonText}>
          CHARACTER PROFILE →
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.black,
  },

  // we use a scrollable layout because different workout plans can contain
  // different numbers of exercises and sets
  content: {
    padding: 24,
    paddingTop: 60,
    paddingBottom: 40,
    gap: 16,
  },

  title: {
    fontFamily: "MedievalSharp_400Regular",
    fontSize: 32,
    color: theme.parchment,
  },

  subtitle: {
    fontFamily: "CormorantGaramond_400Regular_Italic",
    fontSize: 21,
    color: theme.gold,
    marginBottom: 12,
  },

  //keep exercise information in separate cards so each exercise
  // and its associated sets remain visually grouped together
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

  // flexdirection row keeps the set number, input, and unit together
  // so users can quickly associate each number with its corresponding set
  setRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  setLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: theme.parchment,
    width: 55,
  },
  // the user should only need to
  // enter how many repetitions they performed
  input: {
    backgroundColor: theme.stone,
    borderWidth: 1,
    borderColor: theme.goldDark,
    color: theme.parchment,
    fontSize: 17,
    padding: 10,
    width: 80,
    textAlign: "center",
  },

  inputLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: theme.gold,
  },
});
