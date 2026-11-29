import { useAnimations, useGLTF } from "@react-three/drei/native";
import { Asset } from "expo-asset";
import { useEffect, useRef, useState } from "react";
import { Box3, DoubleSide, Group, Mesh, MeshBasicMaterial, SkinnedMesh, Vector3 } from "three";
import type { GLTF } from "three-stdlib";

type CharacterModelProps = {
  model: number;
  faceWidth: number;
  muscleSize: number;
  customizable: boolean;
};

// Resolve the React Native asset ID to a local file URI
export default function CharacterModel(props: CharacterModelProps) {
  const [modelUri, setModelUri] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    // Load the selected character's GLB
    setModelUri(null);

    Asset.fromModule(props.model)
      .downloadAsync()
      .then((asset) => {
        if (active) {
          setModelUri(asset.localUri ?? asset.uri);
        }
      })
      .catch((error) => {
        console.error("Failed to load character GLB:", error);
      });

    return () => {
      active = false;
    };
  }, [props.model]);

  if (!modelUri) return null;

  return <LoadedCharacter key={modelUri} {...props} uri={modelUri} />;
}

function LoadedCharacter({
  uri,
  faceWidth,
  muscleSize,
  customizable,
}: CharacterModelProps & { uri: string }) {
  const group = useRef<Group>(null);

  // Load the selected character's GLB
  const gltf = useGLTF(uri) as GLTF;


  // TEMPORARY: Display character meshes with a basic material
  useEffect(() => {
    gltf.scene.traverse((object) => {
      if (object instanceof Mesh || object instanceof SkinnedMesh) {
        object.material = new MeshBasicMaterial({
          color: "hotpink",
          side: DoubleSide,
        });
      }
    });
  }, [gltf]);
  console.log("Selected model URI:", uri);
  console.log("Mesh names:", gltf.scene.children.map((obj) => obj.name));
  // Check which objects were loaded from the GLB
  console.log(
    "GLB objects:",
    gltf.scene.children.map((child) => ({
      name: child.name,
      type: child.type,
    }))
  );

  let meshCount = 0;

  gltf.scene.traverse((object) => {
    if (object instanceof Mesh || object instanceof SkinnedMesh) {
      meshCount++;
      console.log("Found mesh:", object.name);
    }
  });

  console.log("Total meshes:", meshCount);
  // Calculate the model's actual dimensions
  const boundingBox = new Box3().setFromObject(gltf.scene);

  const size = boundingBox.getSize(new Vector3());
  const center = boundingBox.getCenter(new Vector3());

  // Scale all characters to roughly the same height
  const scale = size.y > 0 ? 2.8 / size.y : 1;

  // Center the character within the preview
  const position: [number, number, number] = [
    -center.x * scale,
    -center.y * scale,
    -center.z * scale,
  ];

  console.log("Loaded GLB:", uri);
  console.log("Model dimensions:", size.toArray());
  // Load the animations that came with the GLB
  const { actions, names } = useAnimations(gltf.animations, group);

  useEffect(() => {
    // Play the first available animation (ideally Idle)
    const idleName =
      names.find((name) => name.toLowerCase().includes("idle")) ??
      names[0];

    if (!idleName) return;

    const action = actions[idleName];

    action?.reset().play();

    return () => {
      action?.stop();
    };
  }, [actions, names]);

  useEffect(() => {
    if (!customizable) return;

    // Find meshes containing Blender shape keys
    gltf.scene.traverse((object) => {
      if (!(object instanceof Mesh || object instanceof SkinnedMesh)) {
        return;
      }

      const dictionary = object.morphTargetDictionary;
      const influences = object.morphTargetInfluences;

      if (!dictionary || !influences) return;

      // Match the names exported from Blender
      const faceIndex =
        dictionary["Face Width"] ?? dictionary["FaceWidth"];

      const muscleIndex =
        dictionary["Muscle Size"] ?? dictionary["MuscleSize"];

      if (faceIndex !== undefined) {
        influences[faceIndex] = faceWidth;
      }

      if (muscleIndex !== undefined) {
        influences[muscleIndex] = muscleSize;
      }
    });
  }, [gltf, faceWidth, muscleSize, customizable]);

  return (
    <group ref={group}>
      <primitive
        object={gltf.scene}
        position={[0, -1, 0]}
        scale={2}
      />
    </group>
  );
}