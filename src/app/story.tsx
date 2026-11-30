import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { theme } from "../styles/theme";

// Before, I made it so every item is revealed from an invisible button but I think tapping anywhere individually when the user taps is a better approach
type StoryItem =
  | { type: "text"; text: string }
  | { type: "image"; image: number };

// The opening starts with a completely blank screen
const pages: StoryItem[][] = [
  [
    { type: "text", text: "Hi." },
    { type: "text", text: "My name is Haru." },
    {
      type: "text",
      text: "I'm a university student living in a small coastal city called Visakhapatnam. There's nothing particularly interesting about me. I attend classes and spend too much time reading.",
    },
    {
      type: "text",
      text: "But a few nights ago, I came across something strange.",
    },
    {
      type: "text",
      text: "I was finishing a history assignment when I found a chapter about a civilization said to have existed centuries ago. Nobody knew exactly where it stood. Some historians even questioned whether it had existed at all.",
    },
  ],

  [
    { type: "image", image: require("../assets/story/Scene 1.png") },
    {
      type: "text",
      text: "According to the book, it was a place unlike anything in our world today.",
    },
    {
      type: "text",
      text: "Humans lived alongside Vanaras, Nagas, Yakshas, Rakshasas, Garuda-kin, and Kinnaras. They built enormous cities, temples, marketplaces, and gardens. Their streets were filled with music, merchants, and travelers.",
    },
    {
      type: "text",
      text: "But what interested me was how ordinary the people were. They worked. They argued. They fell in love. They celebrated birthdays and worried about their families.",
    },
    {
      type: "text",
      text: "They had dreams for tomorrow.",
    },
    {
      type: "text",
      text: "And then, one day, something happened.",
    },
  ],

  [
    { type: "image", image: require("../assets/story/Scene 2.png") },
    {
      type: "text",
      text: "People started forgetting things. At first, nothing seemed particularly unusual. A mother forgot her daughter's birthday. A musician couldn't remember a song he had written for his wife.",
    },
    {
      type: "text",
      text: "But the forgetting didn't stop there. People began forgetting the faces of those they loved.",
    },
    {
      type: "text",
      text: "Eventually, people began disappearing entirely. Their memories, their names, and every trace of their existence were erased.",
    },
  ],

  [
    { type: "image", image: require("../assets/story/Scene 3.png") },
    {
      type: "text",
      text: "The civilization's greatest scholars searched desperately for an answer. They discovered an ancient ritual that supposedly offered one final chance to save everyone.",
    },
    {
      type: "text",
      text: "One person would have to carry the memories of an entire civilization. Every moment of happiness. Every heartbreak. Every fear. Every goodbye.",
    },
    {
      type: "text",
      text: "Thousands upon thousands of lives, experienced in a single instant. No one could survive it.",
    },
    {
      type: "text",
      text: "But they believed one sacrifice could save everyone else.",
    },
    {
      type: "text",
      text: "So they performed the ritual.",
    },
    {
      type: "text",
      text: "But the civilization vanished.",
    },
    {
      type: "text",
      text: "Its cities disappeared. Its people were gone. Everything they had built was erased. The very thing meant to save them had destroyed them.",
    },
  ],

  [
    {
      type: "text",
      text: "I probably would have closed the textbook there. But on the next page, there was a photograph of an old letter.",
    },
    {
      type: "text",
      text: "It had been recovered from the ruins, somehow surviving whatever had erased the civilization. It was written by a mother to her son.",
    },
    {
      type: "text",
      text: "She asked him to return home as soon as he had retrieved something he had gone searching for. She reminded him to be careful, to keep his promise, and not to travel farther than he needed to.",
    },
    {
      type: "text",
      text: "According to the textbook, the letter was never delivered.",
    },
    {
      type: "text",
      text: "Her son never came home.",
    },
  ],

  [
    {
      type: "text",
      text: "I don't know why, but I couldn't stop thinking about that letter.",
    },
    {
      type: "text",
      text: "Somewhere, centuries ago, a mother had waited for her son. She probably wondered whether he was hungry, whether he was cold, whether he'd remembered to take care of himself.",
    },
    {
      type: "text",
      text: "And she never got to see him again.",
    },
    {
      type: "text",
      text: "I spent the rest of the evening searching for more information. Old historical accounts. Archaeological records. Theories about what might have gone wrong.",
    },
    {
      type: "text",
      text: "Surely someone must have survived.",
    },
    {
      type: "text",
      text: "But every account ended the same way.",
    },
    {
      type: "text",
      text: "No survivors were ever recorded.",
    },
  ],

  [
    { type: "image", image: require("../assets/story/Scene 4.png") },
    {
      type: "text",
      text: "By the time I finally looked away from my desk, it was well past midnight. I kept thinking about the people who had disappeared.",
    },
    {
      type: "text",
      text: "All those lives. All those promises. All those people who had been waiting for someone to come home.",
    },
    {
      type: "text",
      text: "I know it's stupid to be upset about something that happened centuries ago. But I couldn't help wishing things had ended differently.",
    },
    {
      type: "text",
      text: '"If even one person could have made it home... maybe things would have been different."',
    },
    {
      type: "text",
      text: "I don't remember falling asleep.",
    },
  ],

  [
    {
      type: "text",
      text: "[For a long while, the room remained silent.]",
    },
    {
      type: "text",
      text: "Then, beneath the sleeping boy's hand, the pages of the textbook began to move.",
    },
    {
      type: "text",
      text: '"One survivor was reported."',
    },
    {
      type: "text",
      text: "And somewhere, centuries before Haru had ever been born...",
    },
    {
      type: "text",
      text: "Someone opened their eyes.",
    },
  ],
];

// each newly revealed item fades in independently
function StoryElement({ item }: { item: StoryItem }) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 550,
      useNativeDriver: true,
    }).start();
  }, [opacity]);

  return (
    <Animated.View style={[styles.element, { opacity }]}>
      {item.type === "image" ? (
        <View style={styles.imageFrame}>
          <Image
            source={item.image}
            style={styles.sceneImage}
            resizeMode="contain"
          />
        </View>
      ) : (
        <Text style={styles.storyText}>
          {item.text}
        </Text>
      )}
    </Animated.View>
  );
}

export default function Story() {
  // Track the current story page
  const [pageIndex, setPageIndex] = useState(0);

  // Track how many items have been revealed
  const [visibleCount, setVisibleCount] = useState(0);

  const currentPage = pages[pageIndex];

  const handleTap = () => {
    // then reveal the next image or paragraph
    if (visibleCount < currentPage.length) {
      setVisibleCount((previous) => previous + 1);
      return;
    }

    // next page movement setVisibleCount(1) instead of 0 because we want the rest of the stuff to fade in each time the user clicks instead of being left with
    // a blank page
    if (pageIndex < pages.length - 1) {
      setPageIndex((previous) => previous + 1);
      setVisibleCount(1);
      return;
    }

    // finally story is complete and you move on to the character selector after the final tap
    router.replace("/characterselector");
  };

  return (
    <ScrollView
      key={pageIndex}
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Pressable
        style={styles.page}
        onPress={handleTap}
      >
        <View style={styles.storyContent}>
          {currentPage
            .slice(0, visibleCount)
            .map((item, index) => (
              <StoryElement
                key={`${pageIndex}-${index}`}
                item={item}
              />
            ))}
        </View>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.black,
  },

  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 55,
    paddingBottom: 65,
  },

  page: {
    flexGrow: 1,
    width: "100%",
  },

  storyContent: {
    width: "100%",
    alignItems: "stretch",
    gap: 22,
  },

  element: {
    width: "100%",
  },

  imageFrame: {
    width: "90%",
    alignSelf: "center",
    borderWidth: 2,
    borderColor: theme.gold,
    padding: 6,
    backgroundColor: theme.stoneDark,
    overflow: "hidden",
  },

  sceneImage: {
    width: "100%",
    height: 350,
  },

  storyText: {
    fontFamily: "CormorantGaramond_400Regular",
    fontSize: 23,
    lineHeight: 32,
    color: theme.parchment,
    textAlign: "left",
  },
});


//Ref: https://reactnative.dev/docs/animated
