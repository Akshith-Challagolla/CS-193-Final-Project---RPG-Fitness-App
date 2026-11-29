//Some rules: overall theme should match, added a background image so need to implement that using a stylized View instead of ImageBackground since
//ImageBackground is deprecated and didn't work previously (WARNING MSG)
//circular button with return page navigation. skill chart of all 6 skills in column format, quest line, and progress perk points that can be earned by leveling up
//each of the 6 skills. (Remove c later)

import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { theme } from "../styles/theme";
import {
  calculateCharacterProgress,
  type CharacterProgress
} from "../utils/progression";

// these are the six skills that will receive xp from completed workouts, can replace with what we have in progression.ts
// const skills = [
//   "Upper Body",
//   "Lower Body",
//   "Endurance",
//   "Consistency",
//   "Core",
//   "Mobility",
// ];



export default function CharacterProfile() {
  const db = useSQLiteContext();

  //Null - we don't load any workouts yet, progress contains all 6 so include
  const [progress, setProgress] = useState<CharacterProgress | null>(null);
  //need to track whether data is being recieved (loading)
  const [loading, setLoading] = useState(true);
  //error if we have a false usestate. on the user end we want to keep a lot of the errors under the hood 
  //and this is generally good app practice for handling false cases
  const [error, setError] = useState(false);
  
  // useFocusEffect instead of useEffect since character stats need to update
  // each time someone returns from daily training after saving their workout and useCallback keeps the function from being recreated unless db changes.
  useFocusEffect(
    useCallback(() => {

      // if the player leaves the profile before sqlite finishes loading,
      // active prevents the old results from updating a screen that's no longer focused
      let active = true;

      async function loadProgress() {
        // start with loading as enabled and then clear any previous errors - load, then we iterate
        setLoading(true);
        setError(false);
        try {
          // progression.ts calculates all six skills, quest xp, and perk points
          // and so there's no reason to repeat any of those calculations in this function.
          // error handling with try catch (as before I like to do a Console log statement in case any resources don't load)
          const result = await calculateCharacterProgress(db);
          
          if (active) {
            setProgress(result);
          }
        } catch (err) {
          console.error("Could not load character progress:", err);

          // failing to retrieve stats is different from having zero xp.
          //
          if (active) {
            setProgress(null);
            setError(true);
          }
        } finally {
          // the loading should stop whether sqlite succeeds or fails..
          if (active) {
            setLoading(false);
          }
        }
      }

      // defining an async function doesn't execute it, so call it here.
      // the focus effect itself can be cleaned up without being async
      loadProgress();

      // any cleanup runs when the player navigates away or the effect changes.
      //unfinished database requests can finish, but their result gets ignored.
      return () => {
        active = false;
      };
      
    }, [db])

  );
  return (

    <View style={styles.container}>

      {/* using a regular image instead of ImageBackground since it was deprecated in react native.
          keeping it behind the UI also lets us control the overlay and content separately */}
      <Image
        source={require("../assets/Background.png")}
        style={styles.backgroundImage}
        resizeMode="cover"
      />

      {/* the original background was a bit too bright behind the text.
          pointerEvents="none" stops this layer from interfering with the buttons or scrolling */}
      <View pointerEvents="none" style={styles.backgroundOverlay} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
      >
        <View style={styles.headerRow}>
          <Text style={styles.title}>Character Profile</Text>

          {/* kept the same P1 button from daily training for consistent navigation.
              canGoBack() checks for a previous screen since router.back() alone caused a navigation warning */}
          <Pressable
            style={({ pressed }) => [
              styles.profileButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace("/dailytraining");
              }
            }}
          >
            <Text style={styles.profileIcon}>P1</Text>
          </Pressable>
        </View>

        {/* player information is kept separate from the attributes so the
            character's identity and progression don't get mixed into one panel */}
        <View style={styles.playerCard}>
          <View style={styles.characterPortrait}>
            <Text style={styles.portraitText}>P1</Text>
          </View>

          {/* placeholders for now since player names and selected characters
              haven't been connected to the profile screen yet */}
          <Text style={styles.playerName}>Player 1</Text>

          <Text style={styles.playerLevel}>
            Level 1
          </Text>
        </View>

        {/* quest xp will eventually reflect progress from saved workouts,
            rather than increasing just because someone changed their rep inputs.
            currently hardcoded until the xp calculations are connected to sqlite */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quest Progress</Text>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: "0%" }]} />
          </View>

          <Text style={styles.progressText}>
            0 / 100 XP
          </Text>
        </View>

        {/* perk points are tied to skill level-ups instead of being awarded
            directly for workouts. One skill level gained = one perk point */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Perk Points</Text>

          <Text style={styles.perkCount}>0</Text>
        </View>

        {/* attributes are separated by exercise category so training different
            movements develops different skills instead of a single general strength stat */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Attributes</Text>

          {/* the same layout is reused for all six skills rather than creating
              individual components for each. Eventually each will have its own xp */}
          {skills.map((skill) => (
            <View key={skill} style={styles.skillContainer}>
              <View style={styles.skillHeader}>
                <Text style={styles.skillName}>
                  {skill}
                </Text>

                <Text style={styles.skillLevel}>
                  Lv. 0
                </Text>
              </View>

              {/* xp bars will fill based on the saved sets assigned to each skill.
                  using percentages should let us update progress without changing the layout */}
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill,{ width: "0%" }]} />
              </View>

              <Text style={styles.skillXP}>
                0 / 100 XP
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.black,
  },

  // we need absolute positioning here... (position: absolute)
  // cover prevents empty areas on different screens.
  backgroundImage: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
  },

  // the dark overlay is separate from the image so its opacity can be
  // adjusted without editing the png itself
  backgroundOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
  },

  scrollView: {
    flex: 1,
  },

  // scrolling is better than forcing everything to fit on one screen
  content: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 50,
    gap: 22,
  },

  // keeps the profile shortcut beside the title rather than adding another
  // navigation button that takes up space further down the page
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  title: {
    fontFamily: "MedievalSharp_400Regular",
    fontSize: 28,
    color: theme.parchment,
    flexShrink: 1,
  },

  // reused the circular design from daily training. P1 is temporary as stated before, until the selected character portrait is available.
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

  playerCard: {
    backgroundColor: theme.panel,
    borderWidth: 1,
    borderColor: theme.goldDark,
    padding: 24,
    alignItems: "center",
    gap: 10,
  },
  characterPortrait: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: theme.gold,
    backgroundColor: theme.stone,
    justifyContent: "center",
    alignItems: "center",
  },

  portraitText: {
    fontFamily: "MedievalSharp_400Regular",
    fontSize: 32,
    color: theme.parchment,
  },

  playerName: {
    fontFamily: "MedievalSharp_400Regular",
    fontSize: 28,
    color: theme.parchment,
  },

  playerLevel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: theme.gold,
  },

  section: {
    backgroundColor: theme.panel,
    borderWidth: 1,
    borderColor: theme.goldDark,
    padding: 20,
    gap: 14,
  },

  sectionTitle: {
    fontFamily: "MedievalSharp_400Regular",
    fontSize: 23,
    color: theme.parchment,
  },

  progressTrack: {
    height: 10,
    backgroundColor: theme.stoneDark,
    borderRadius: 4,
    overflow: "hidden",
  },

  // using a percentage width means the same progress bar works for every
  // skill regardless of how much xp the player has earned (Depicted in 2 other screens as well)
  progressFill: {
    height: "100%",
    backgroundColor: theme.gold,
    borderRadius: 4,
  },

  progressText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: theme.gold,
  },

  perkCount: {
    fontFamily: "MedievalSharp_400Regular",
    fontSize: 36,
    color: theme.gold,
  },

  skillContainer: {
    gap: 8,
    marginBottom: 8,
  },

  skillHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  skillName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: theme.parchment,
  },

  skillLevel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: theme.gold,
  },

  skillXP: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: theme.gold,
    textAlign: "right",
  },
});
