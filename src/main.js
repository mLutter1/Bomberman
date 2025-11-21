import { WebsocketManager } from '../src/classes.js';
import { Router } from '../framework/router.js';
import { State } from '../framework/state.js';
import { StartMenu } from '../app/script/startMenu.js';
import { Lobby } from '../app/script/lobby.js';
import { addEvent } from '../framework/addEvent.js';
import { Player } from '../src/classes.js';
import { getTileByCoords } from '../app/script/map.js';
import { updateMap } from '../app/script/map.js';
import { createElement } from '../framework/createElement.js';
import { CreateMap } from '../app/script/map.js';

const StrtMenu = StartMenu()
const Lby = Lobby

const wsManager = new WebsocketManager("ws://localhost:8080/ws");
export default wsManager
setInterval(() => {
    console.log("message ping to ws by client")
    wsManager.sendMessage("ping from client", {ping: "ping"})
}, 5000);


const applicaton = document.querySelector("#aplication")

const keys = {
  ArrowUp: false,
  ArrowDown: false,
  ArrowLeft: false,
  ArrowRight: false,
}


    // set routing
    Router.add("/", () => {applicaton.appendChild(StrtMenu)});
    Router.add("/lobby", () => {
      State.setState({ filter: "active" });
      State.setState({
        bombs: [],
        powerups: [],
        players: [],
        keys: {},
      });
      State.setState({keys: keys})
      applicaton.removeChild(StrtMenu);
      applicaton.appendChild(Lby);
    });
    Router.add("/game", () => {
      const map = CreateMap()
      applicaton.removeChild(Lby);
      applicaton.appendChild(map);
      const pArr = State.getState().players
      pArr.map((player) => {
          // hide caret
          document
          .querySelectorAll("input, textarea, [contenteditable]")
          .forEach((el) => {
            el.setAttribute("tabindex", "-1");
          });
          if (player.userName === State.getState().currentPlayerUserName) {
            State.setState({currentPlayer: player})
            AddListeners();
          }
          player.spawn()
      })
      
      gameLoop()
    });

    Router.navigate("/");

const strtbtn = document.querySelector(".start-btn")
addEvent(strtbtn, "click", (event)=> {
  wsManager.sendMessage("is-map-generated", {})
  const userName = document.querySelector(".usrn-input").value;
  State.setState({currentPlayerUserName: userName})
  wsManager.sendMessage("is-username-unique", {userName, userName})
})

function gameLoop() {
  if (State.getState().players !== undefined) { 
    // fpsCounter()
    updateMap();
    State.getState().currentPlayer.move()
    requestAnimationFrame(gameLoop);
  }
}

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

export function keydownEvents(event) {
  const player = State.getState().currentPlayer
  keys[event.key] = true
  State.setState({keys: keys})
  // add event to place bomb to player
  if (event.key === "b") {
    player.placeBomb();
  }
}

export function keyupEvents(event) {
  keys[event.key] = false
  State.setState({keys: keys})
}

function AddListeners() {
  // FUNCTION TO TEST: start game when user presses "s"
  addEvent(document, "keydown", keydownEvents);

  addEvent(document, "keyup", keyupEvents)
}