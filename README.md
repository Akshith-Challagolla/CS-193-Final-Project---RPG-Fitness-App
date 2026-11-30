# CS-193-Final-Project---RPG-Fitness-App
# App Title: YUVA

## Project Goal

My goal was to create a gamified fitness app made to help myself and others who are interested in Role Playing Video games like Skyrim or Hades, get excited about fitness through RPG like characteristics such as a main quest, a compelling story, and character customization. I wanted to intertwine these with fitness logging to show that real life progress can equate to in game progress. 

## The Problem

Originally I wanted to make an app to help myself in my fitness journey, but when looking at competitors in the space, I noticed none of them put much effort into a compelling story line with a twist or a good character creation option like Skyrim. I wanted to stray away from temptation bundling and instead follow a more reward central strategy. If the player recorded their reps and took accountability, they would level up in the game. This would allow them to play the game OUTSIDE of the gym later on as a kind of reward.

## How It Works

I incorporated all MVP aspects and two of the scheduled tasks. The app begins with a short fitness assessment asking the user about their experience, goals, and how many days they can commit to working out each week. Based on this information, YUVA generates a weekly workout schedule. The user is then introduced to the storyline, chooses a character race, and enters the Daily Training dashboard. From there, workouts can be recorded and saved to a local SQLite database. Completed exercises contribute XP to six character attributes, while finishing an entire workout day contributes to a Consistency metric, which in turn earns more XP. The Character Profile displays the user's progress, skill levels, perk points, and overall quest progress as well as a profile icon.

### The Current App Flow 

[System Diagram](Final System Diagram.pdf)
(If not loading, its attached in github under the same name)


## Tech Stack

Programming language:
- Typescript
- Javascript(only used for experimental metro.config.js three.js configuration)

Frameworks:
- React Native
- Expo
- Expo Router
- Expo SQLite

Libraries:
- Three.js (importing glb failed)
- Expo GL 
- React Three Fiber (importing glb failed)
- React Hooks


Storage:
- Expo SQLite

API's:
- Expo Speech (Planned)
- Expo Notifications (Planned)
- ExerciseDB API (Planned)

Design/Asset Creation:
- AssetFurnace(QWEN model to generate AI images to turn into 3D assets, Pixal3D, Trellis 2.0)
- Blender
- Figma

Developmental Tools:
- IDE: VS Code
- Version Conrol: Git through Github desktop

## Setup and Installation

1. First, install any prerequisites
    - install Node.js and npm
    - intall Expo Go, which can be used on compatible devices. I used XCode for simulating an ios app on my computer, it takes up 1-2 GB when downloading so     instead, you can download the Expo Go app to run the program. You can see 
    link: https://expo.dev/go
    You can check whether Node.js and npm are installed by running:
    `node -v` and `npm -v`

2. Clone repository
    - git clone [the repository]
    - cd [the repository]
    - you can use github desktop as well with the web link

3. Open the project in Visual Studio Code
    - inside the folder run `npm install`, the package.json is updated so it installs all dependencies already in it
    - then run `npm start` in vs code terminal

4. Open Expo Go
    - If exp go is already installed, make sure your phone and laptop are connected to the same network
    - Scan the QR code in the terminal after running
    - The app should be able to open on your device

5. Flow
    - You can work through the flow now (Onboarding > Workout Plan > Story > Character Selection > Workouts > Profile)
    - Press begin journey and the app will walk you through, the story starts when you press the blank black screen.

An example walkthrough is provided in the video demonstration as well.

**Example fitness assessment input:**

|Question|Example Answer|
|---|---|
|Fitness Experience|Beginner|
|Comfort with Weights|Not comfortable|
|Exercise Frequency|Rarely|
|Weekly Commitment|3 days|
|Fitness Goal|Build muscle|

**Example generated weekly schedule:**

|Day|Schedule|
|---|---|
|Monday|Workout|
|Tuesday|Rest|
|Wednesday|Workout|
|Thursday|Rest|
|Friday|Workout|
|Saturday|Rest|
|Sunday|Rest|


## Development Roadmap

Looking at the original Eisenhower Matrix, some of these features changed throughout development, especially as I started connecting the workout tracking system to the RPG progression mechanics. This is shown in the roadmap below on the stuff I did and did not incorporate.

### 1. DO: Important and Urgent (MVP)

**When the user first opens the app, their experience is evaluated, and the app generates a tailored weekly and eventually yearly workout roadmap based on their fitness goals.**
- [x] Create a multiple-choice onboarding assessment
- [x] Ask about workout experience, fitness goals, commitment, and comfort with weights
- [x] Save assessment results locally using Expo SQLite
- [x] Create workoutTemplates.ts, workoutPlan.ts, and the exercise library
- [x] Generate weekly workout schedules with assigned exercises, sets, and reps
- [x] Adjust workout difficulty based on the user's experience
- [x] Incorporate rest days into the weekly plan
- [ ] Generate a yearly fitness roadmap

**"Quest" Progress Meter Connected with RPG**
- [x] Create the Quest Progress section within the Character Profile
- [x] Calculate overall quest XP using the six attributes
- [x] Update the progress meter based on saved workouts
- [x] Increase the character's overall level after reaching the XP requirement
- [ ] Connect quest milestones to storyline progression

**Manual Workout Tracking**
- [x] Create the Daily Training dashboard
- [x] Display exercises based on the generated weekly plan
- [x] Add weekday navigation
- [x] Allow manual repetition entry and plus/minus adjustments
- [x] Add individual set completion buttons
- [x] Save completed sets using Expo SQLite
- [x] Restore previously saved workout results
- [x] Record fully completed workout days separately
- [ ] Add actual weight tracking and workout duration controls

**Character Screen with Character Profile and Stats**
- [x] Create a separate Character Profile screen with all the stats and levels the user has gained so far
- [x] Add a placeholder for the character portrait (P1 for now, since the actual selected character isn't connected)
- [x] Display overall character level, Quest Progress, and Perk Points
- [x] Create individual XP bars for all six attributes
- [x] Connect character stats to the workouts saved in SQLite
- [x] Add navigation between Daily Training and Character Profile
- [x] Add background images and change the styling to match the rest of the RPG
- [ ] Replace the placeholder with the actual 3D character selected during onboarding

**Setting with Story and Background Art**
- [x] Develop the initial fantasy setting and storyline with the different mythological races
- [x] Create the introductory story screen that introduces the user to the world
- [x] Add background images and artwork throughout the story
- [x] Create the character selector with six mythological races
- [x] Modify fonts, text types, colors, and backgrounds to match the fantasy/RPG style
- [x] Use stone, parchment, gold borders, etc. for the overall theme, took some inspiration from Hades
- [ ] Expand the storyline beyond the introduction, add more scenes, dialogue, NPCs, etc.

**Perk Points and Fictional Skills**
- [x] Create six different character attributes (Upper Body, Lower Body, Endurance, Consistency, Core, Mobility)
- [x] Create `progression.ts` to handle the XP calculations rather than putting all the logic inside the Character Profile
- [x] Calculate XP from the completed reps and duration of each exercise
- [x] Add Consistency XP when the user finishes every assigned set for a workout day
- [x] Increase individual skill levels once they reach 100 XP
- [x] Award one perk point for each individual skill level gained
- [x] Calculate the total available perk points, including points that have already been spent
- [x] Display the actual XP, skill levels, and perk points from SQLite in the Character Profile
- [ ] Implement actually spending perk points to unlock fictional skills, abilities, potions, etc.

### 2. SCHEDULE: Important but Not Urgent

**Skill Spike Graph**
- [x] Create the six attributes inside `progression.ts`
- [x] Calculate XP and individual levels for each attribute
- [x] Connect the six skill "progress bars" to the Character Profile
- [ ] Create the actual six-axis skill spike/radar graph (original plan)
- [ ] Connect the graph to the saved XP data so it updates whenever the user completes another workout

**Pre-Gym, In-Gym, and Post-Gym Interfaces**
- [x] Create the more RPG-themed onboarding, story, and character selection screens
- [x] Create a simpler Daily Training dashboard for recording exercises
- [x] Add manual rep inputs and buttons for marking sets as Done
- [x] Save workout results and use them to calculate RPG progression
- [ ] Create a more minimal in-gym interface that can be opened with a button
- [ ] Add a rest timer and some basic notes for each exercise
- [ ] Create a post-workout summary with completed exercises, XP gained, etc.

**Additional RPG Features**
- [x] Create six different mythological character races for the player to choose from
- [x] Add initial 3D character previews to the character selection screen
- [ ] More character customization, accessories, different face/body types, etc.
- [ ] Add race-specific stories and upgrades
- [ ] Introduce NPCs that the player can recruit to follow them
- [ ] Add weapons and other equipment that can be unlocked by progressing through the game
- [ ] Connect character progression to unlocking new parts of the storyline


### 3. DELEGATE: Urgent but Not Important

**Browsable Exercise Directory**
- [x] Create an initial local exercise library for generating workouts
- [ ] Integrate the ExerciseDB API to expand the available exercises
- [ ] Add instructional videos and articles that explain the exercises
- [ ] Allow users to browse exercises based on muscle groups, equipment, and difficulty
- [ ] Include exercise substitutions within the Daily Training screen


**Creating 3D Character Assets**
- [x] Create reference images for the six mythological races
- [x] Experiment with AssetFurnace to convert character images into 3D models
- [x] Use TRELLIS 2.0 and Pixal3D for generating 3D assets
- [x] Import the initial character models into the React Native app
- [x] Create the character selection screen with 3D previews
- [ ] Improve the quality and consistency of the generated models
- [ ] Add animations and improve how the characters are displayed
- [ ] Finish FacWidth and BodyWidth sliders using Blender
- [ ] Save the user's selected character and customization settings to SQLite

## Future Plans: 

- Add everything else in the Eisenhower Matrix and add more error handling.


## Video Link:

https://youtu.be/qTTMcnRl2HA?si=GFaOIMTAs8SFqCxX

## Note to Grader

Hey! I hope you like the project, it was inspired by a lot of the games I love to play and I want to continue working on it in the future. Some notes: An AGENTS.md file is included as an initial commit almost 3 weeks ago, rest assured no explicit agentic coding/AI was used to code the project other than learning the different tools within the tech stack I needed to implement the features I wanted. Expo tends to create an AGENT.md file when creating a new expo project with boilerplate(which I did):  Command used:`create-expo-app`. Additionally, I didn't mention this in the video but I got several issues getting the 3D character models to render in Expo. Initially, Metro was loading the wrong Three.js build, which caused errors involving process.emitWarning(). After working around that, the GLB files were being loaded and their meshes were detected, but the actual characters were still invisible, even though a basic 3D cube rendered correctly. I also encountered errors with Expo's asset registry and GLTFLoader when loading the models. I wasn't able to fully resolve the character rendering issues, so this is something I want to continue working on after the MVP.
