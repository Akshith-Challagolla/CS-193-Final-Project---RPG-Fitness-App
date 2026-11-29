//Leads into character selector
import Slider from "@react-native-community/slider";
import { Canvas } from "@react-three/fiber/native";
import { Suspense, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { router } from "expo-router";
import { characters } from "../data/characterData";
import { theme } from "../styles/theme";
export default function CharacterSelector() {
  // Current selected race
  const [characterIndex, setCharacterIndex] = useState(0);

  // Vanara shape key values
  const [faceWidth, setFaceWidth] = useState(0);
  const [muscleSize, setMuscleSize] = useState(0);

  // console.log("Characters loaded:", characters);
  // console.log("Is array:", Array.isArray(characters));

  // if (!Array.isArray(characters) || characters.length === 0) {
  //   return (
  //     <View style={styles.container}>
  //       <Text style={{ color: theme.parchment }}>
  //         Character data is missing.
  //       </Text>
  //     </View>
  //   );
  // }
  const character = characters[characterIndex];

  // Move between the six races
  const changeCharacter = (direction: number) => {
    setCharacterIndex((previous) =>
      (previous + direction + characters.length) %
      characters.length
    );


  };

  return (
    <View style={styles.container}>

      {/* Screen title */}
      <Text style={styles.heading}>
        WHO ARE YOU?
      </Text>

      {/* 3D model display */}
      <View style={styles.modelContainer}>
        <Canvas
          camera={{
            position: [0, 1.5, 4],
            fov: 40,
          }}
        >
          <ambientLight intensity={1.5} />

          <directionalLight
            position={[3, 5, 5]}
            intensity={2}
          />

          {/* Test box (orange) just to see if model appears or not */}
          {/* <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.8, 0.8, 0.8]} />
            <meshBasicMaterial color="orange" />
          </mesh> */}

          <Suspense fallback={null}>
          </Suspense>
        </Canvas>
      </View>

      {/* Race selection */}
      <View style={styles.raceSelection}>
        <Pressable
          onPress={() => changeCharacter(-1)}
          style={styles.arrowButton}
        >
          <Text style={styles.arrow}>{"‹"}</Text>
        </Pressable>

        <View style={styles.raceInfo}>
          <Text style={styles.raceName}>
            {character.name}
          </Text>

          <Text style={styles.raceCounter}>
            {characterIndex + 1} / {characters.length}
          </Text>
        </View>

        <Pressable
          onPress={() => changeCharacter(1)}
          style={styles.arrowButton}
        >
          <Text style={styles.arrow}>{"›"}</Text>
        </Pressable>
      </View>

      {/* Customization: Vanara only for now. I made this design decision because selecting individual vertex groups and changing them took too much time, I decided to just do one character
       and then come back when I got more time. Like Skyrim, each character's face and body can be customized. I did some experimentation with face markings but the TexturePaint
       in blender was really finnicky so I decided to scrap it and narrow the scope.*/}

      <View style={styles.customization}>
        <Text style={styles.sectionTitle}>
          APPEARANCE
        </Text>

        {character.customizable ? (
          <>
            <Text style={styles.sliderLabel}>
              Face Width
            </Text>

            <Slider
              minimumValue={0}
              maximumValue={1}
              step={0.01}
              value={faceWidth}
              onValueChange={setFaceWidth}
              minimumTrackTintColor={theme.gold}
              maximumTrackTintColor={theme.goldDark}
              thumbTintColor={theme.gold}
            />

            <Text style={styles.sliderLabel}>
              Muscle Size
            </Text>

            <Slider
              minimumValue={0}
              maximumValue={1}
              step={0.01}
              value={muscleSize}
              onValueChange={setMuscleSize}
              minimumTrackTintColor={theme.gold}
              maximumTrackTintColor={theme.goldDark}
              thumbTintColor={theme.gold}
            />
          </>
        ) : (
          <Text style={styles.description}>
            No Customization for these yet
          </Text>
        )}
      </View>

      {/* Continue to the next stage */}
      <Pressable
        style={styles.continueButton}
        onPress={() => router.replace('/dailytraining')}
          // Future ref: save the selected race and slider values.
          // Then navigate to the next character creation step here. For now, we go to next app screen

        
      >
        <Text style={styles.continueText}>
          CONTINUE
        </Text>
      </Pressable>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.black,
    paddingTop: 55,
  },

  heading: {
    fontFamily: "MedievalSharp",
    fontSize: 25,
    color: theme.gold,
    textAlign: "center",
  },

  modelContainer: {
    flex: 1,
    width: "100%",
  },

  raceSelection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 25,
    marginBottom: 15,
  },

  arrowButton: {
    padding: 15,
  },

  arrow: {
    fontSize: 45,
    color: theme.gold,
  },

  raceInfo: {
    alignItems: "center",
  },

  raceName: {
    fontFamily: "MedievalSharp",
    fontSize: 27,
    color: theme.parchment,
  },

  raceCounter: {
    fontSize: 13,
    color: theme.gold,
    marginTop: 5,
  },

  customization: {
    paddingHorizontal: 28,
    minHeight: 170,
  },

  sectionTitle: {
    fontFamily: "MedievalSharp",
    fontSize: 18,
    color: theme.gold,
    marginBottom: 18,
  },

  sliderLabel: {
    fontSize: 15,
    color: theme.parchment,
    marginBottom: 4,
  },

  description: {
    color: theme.parchment,
    opacity: 0.6,
  },

  continueButton: {
    marginHorizontal: 25,
    marginBottom: 35,
    marginTop: 12,
    padding: 16,
    alignItems: "center",
    backgroundColor: theme.goldDark,
    borderWidth: 1,
    borderColor: theme.gold,
  },

  continueText: {
    fontFamily: "MedievalSharp",
    fontSize: 17,
    color: theme.parchment,
  },
});
