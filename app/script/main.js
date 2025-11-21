// import { updateMap, getTileByCoords } from "./map.js";
// import { Player } from "../../src/classes.js";
// import { State } from "../../framework/state.js";
// import { addEvent } from "../../framework/addEvent.js";

// State.setState({ players: [], bombs: [] });

// const keys = {
//   ArrowUp: false,
//   ArrowDown: false,
//   ArrowLeft: false,
//   ArrowRight: false,
// }

// State.setState({keys: keys})

// // bgm settings
// const bgMusic = new Audio("../static/audio/bgm.mp3");
// bgMusic.loop = true; // loop play
// bgMusic.volume = 0.5; // volume

// function gameLoop() {
//   fpsCounter()
//   updateMap();
//   const players = State.getState().players;
//   const player = players[0];
//   player.move()
//   requestAnimationFrame(gameLoop);
// }

// let frames = 0;
// let prevTime = Date.now();

// const fpsCounter = () => {
//   const currentTime = Date.now();
//   frames++;
//   if (currentTime - prevTime >= 1000) {
//     // Reset the frame counter every second
//     console.log("FPS", frames)
//     frames = 0;
//     prevTime = currentTime;
//   }
// };