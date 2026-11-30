const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

// Allow Metro to recognize GLB files
if (!config.resolver.assetExts.includes("glb")) {
  config.resolver.assetExts.push("glb");
}

// Locate three.js's ES module build
const threeESM = path.join(
  path.dirname(require.resolve("three")),
  "three.module.js"
);

// Use the ES module build instead of three.cjs
//Encountered Error:

//   InitialStateNavigationContainer (node_modules/expo-router/build/fork/NavigationContainer.js:119:47)
//   NavigationContainerInner (node_modules/expo-router/build/fork/NavigationContainer.js:83:62)
//   ContextNavigator (node_modules/expo-router/build/ExpoRoot.js:162:58)
//   ExpoRoot (node_modules/expo-router/build/ExpoRoot.js:115:58)
//   App (node_modules/expo-router/build/qualified-entry.js:39:54)
//   WithDevTools (node_modules/expo/build/launch/withDevTools.ios.js:27:39)


config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "three") {
    console.log("Redirecting Three.js to:", threeESM);

    return {
      type: "sourceFile",
      
      filePath: threeESM,
    };
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;