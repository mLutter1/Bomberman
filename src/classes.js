import { getCoordsFromTile, getTileByCoords } from "../app/script/map.js";
import { State } from "../framework/state.js";
import { createElement } from "../framework/createElement.js";
import EventHandlers from "./wsEvents.js";
import wsManager from "./main.js";
import { Router } from "../framework/router.js";
import { keydownEvents } from "./main.js";
import { keyupEvents } from "./main.js";

let players = []; // add players classes here when they join the game,

// sound settings
const sounds = {
  explosion: new Audio("../app/static/audio/explode.mp3"),
  placeBomb: new Audio("../app/static/audio/place_bomb.mp3"),
  damaged: new Audio("../app/static/audio/hit.mp3"),
  gameOver: new Audio("../app/static/audio/dead.mp3"),
};

function deletePlayers() {
  players = []
}

function getRandomInt(max) {
  return Math.floor(Math.random()* max);
}

class Player {
  constructor(userName, id, x, y, image) {
    this.id = id;
    this.userName = userName

    this.x = x;
    this.y = y;

    this.coolDown = 0;
    this.oldPos = {};
    this.element = "";
    this.image = image;
    this.isVisible = true;

    this.lives = 3;
    this.isGameOver = false;
    this.bombsAvailable = 1;
    this.bombsAvailable = 1;
    this.bombFlameRange = 1;
    this.playerTileSpeed = 1;
    this.bombsPlaced = [];
  }

  placeBomb() {
    if (this.bombsAvailable > 0) {
      const bomb = new Bomb(this.x, this.y, this.bombFlameRange, this);
      console.debug("Bomb planted: ", this.x, this.y);
      this.bombsPlaced.push(bomb);
      const bombs = [...State.getState().bombs, bomb];
      State.setState({ bombs });

      wsManager.sendMessage("bombs", {xPos: this.x, yPos: this.y, bombFlameRange: this.bombFlameRange})

      const bombElement = createElement("div", { class: "bomb" }, [
        createElement("img", { src: "../app/static/img/bomb.png" }, []),
      ]);
      bomb.element = bombElement;
      const bombPlacedTile = getTileByCoords(this.x, this.y);
      bombPlacedTile.appendChild(bomb.element);
      this.bombsAvailable--;
      console.debug("Bombs available: ", this.bombsAvailable);

      setTimeout(() => {
        this.bombsAvailable++;
        console.debug("Bombs available: ", this.bombsAvailable);
      }, 1000); // Cooldown of 1 second
    }
  }

  move(x = 0, y = 0) {
    // moves player if send through ws
    if (x !== 0 && y !== 0) {
      this.oldPos = { x: this.x, y: this.y };
      this.x = x
      this.y = y
      return
    }
    if (this.coolDown === 0) {
    const currentPosition = { x: this.x, y: this.y };
    const keys = State.getState().keys

    if (keys.ArrowUp) {
      currentPosition.y--;
    } else if (keys.ArrowLeft) {
      currentPosition.x--
    } else if (keys.ArrowDown) {
      currentPosition.y++
    } else if (keys.ArrowRight) {
      currentPosition.x++
    }

    if (currentPosition.x >= 1 &&
      currentPosition.x <= 13 &&
      currentPosition.y >= 1 &&
      currentPosition.y <= 11 &&
      (
      currentPosition.x !== this.x ||
      currentPosition.y !== this.y
      )
    ) {
    const nextTile = getTileByCoords(currentPosition.x, currentPosition.y);
    // console.log("NEXT TILE", nextTile, currentPosition.x, currentPosition.y)
    // change player pos if it isnt wall or destructable
    if (
      nextTile.className === "floor"
    ) {
      this.oldPos = { x: this.x, y: this.y };
      this.x = currentPosition.x;
      this.y = currentPosition.y;
    }
    
    if (this.playerTileSpeed >= 12) {
      this.coolDown = 0
    } else {
      this.coolDown = 12 - this.playerTileSpeed
    }

    if (nextTile.className === "floor") {
      // Check if there's a power-up at the player's position
      const powerups = State.getState().powerups || [];
      const powerupIndex = powerups.findIndex(
        (p) => p.x === this.x && p.y === this.y
      );
    
      if (powerupIndex !== -1) {
        wsManager.sendMessage("powerup-pickup", {x: this.x, y: this.y})
        const powerup = powerups[powerupIndex];
        console.debug(`Player ${this.id} picked up a ${powerup.type} power-up!`);
    
        // Apply power-up effect
        powerup.applyOnPickupEffect(this);
    
        // Remove power-up from State and DOM
        powerups.splice(powerupIndex, 1);
        State.setState({ powerups });
        const powerupElement = nextTile.querySelector(".speed");
        const bombPowerupElement = nextTile.querySelector(".moreBombs")
        const flamePowerUpElement = nextTile.querySelector(".moreFlameRange")
        if (powerupElement){
          powerupElement.remove();
        }
        if (bombPowerupElement) {
          bombPowerupElement.remove()
        }
        if (flamePowerUpElement) {
          flamePowerUpElement.remove()
        }
      }
    }
    // TODO: add ws to State in main.js so it can be reuesed here
    
    wsManager.sendMessage("player move", {id: this.id, x: this.x, y: this.y})
  }
    } else {
      this.coolDown--
    }
  }

  spawn() {
    const player = createElement("div", { id: this.id, class: `player-${this.userName}` }, [
      createElement("img", { src: "./app/static/img/player.png" }),
    ]);
    players.push(this);
    this.element = player;
    console.debug("Player Lives: ", this.lives);
    console.debug("Player ID: ", this.id);
    console.debug("Bombs available: ", this.bombsAvailable);
    const initialTile = getTileByCoords(this.x, this.y);
    initialTile.appendChild(this.element);
  }

  damaged() {
    // damaged sound
    sounds.damaged.play().catch((error) => {
      console.error("failed to play damaged", error);
    });

    // flash player element
    const flashInterval = setInterval(() => {
      this.element.style.opacity = this.isVisible ? "0.5" : "1";
      this.isVisible = !this.isVisible;
    }, 100); // flash every 100ms
    setTimeout(() => {
      clearInterval(flashInterval);
      this.element.style.opacity = "1"; // reset opacity
    }, 1000); // flash 1 second
  }

  gameOver() {
    // remove player
    this.element.remove();
    const players = State.getState().players;
    const playerIndex = players.indexOf(this);
    if (playerIndex !== -1) {
      players.splice(playerIndex, 1);
      State.setState({ players });
    }
    if (players.length === 1) {
      const overlay = document.createElement("div");
      overlay.className = "game-won-overlay";
      const box = document.createElement("div");
      box.className = "game-won-box";
      const message = document.createElement("h1");
      message.textContent = `${players[0].userName} Won`;
      box.appendChild(message);
      overlay.appendChild(box);
      document.body.appendChild(overlay);
      ResetGame()
    } else if (this.userName === State.getState().currentPlayerUserName) {
    // game over sound
    sounds.gameOver.play().catch((error) => {
      console.error("failed to play game over", error);
    });

    // show game over screen
    const overlay = document.createElement("div");
    overlay.className = "game-over-overlay";
    const box = document.createElement("div");
    box.className = "game-over-box";
    const message = document.createElement("h1");
    message.textContent = "Game Over";
    box.appendChild(message);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
  }

    // TODO?: notify the player is game over to ws
  }
}

function ResetGame() {
  setTimeout(() => {
    State.state = {};
    const applicaton = document.querySelector("#aplication")
    applicaton.innerHTML = '' // remove all children
    const overlay = document.querySelector(".game-won-overlay")
    overlay.remove()
    deletePlayers()
    document.removeEventListener("keydown", keydownEvents)
    document.removeEventListener("keyup", keyupEvents)
    wsManager.sendMessage("game-over", {})
    Router.navigate("/")
  }, 5000)
}

class Bomb {
  constructor(x, y, range, owner = null) {
    this.posX = x;
    this.posY = y;

    this.range = range;
    this.cooldownTimer = 1; // Cooldown Timer
    this.hasExploded = false;
    this.element = "";
    this.owner = owner;
    this.startFuse();
  }

  startFuse() {
    setTimeout(() => {
      this.explode();
    }, 3000); // 3 seconds fuse timer
  }

  explode() {
    this.hasExploded = true;
    // remove bomb element
    this.element.remove();

    // create explosion element
    const createExplosionAt = (x, y) => {
      const tile = getTileByCoords(x, y);
      if (tile) {
        const explosion = createElement("div", { class: "explosion" }, [
          createElement("img", { src: "../app/static/img/explosion.gif" }),
        ]);
        tile.appendChild(explosion);

        players.forEach((player) => {
          if (player.x === x && player.y === y) {
            console.debug(`Player hit at: (${x}, ${y})`);
            player.lives -= 1;
            player.damaged();
            if (player.lives <= 0) {
              player.gameOver();
            }
          }
        });
      }
    };

    // add center explosion
    createExplosionAt(this.posX, this.posY);
    // add explosion in range
    const directions = [
      { dx: 0, dy: -1 }, // Up
      { dx: 0, dy: 1 },  // Down
      { dx: -1, dy: 0 }, // Left
      { dx: 1, dy: 0 }   // Right
    ];

    const wallMap = new Set();
    document.querySelectorAll(".wall").forEach(tile => {
      const x = parseInt(tile.getAttribute("data-col"));
      const y = parseInt(tile.getAttribute("data-row"));
      wallMap.add(`${x},${y}`);
    });
    let activeDirections = [true, true, true, true];

    for (let i = 1; i <= this.range; i++) {
      directions.forEach(({ dx, dy }, index) => {
        if (!activeDirections[index]) {
          return;
        } 
        const x = this.posX + dx * i;
        const y = this.posY + dy * i;
    
        if (wallMap.has(`${x},${y}`)) {
          console.debug(`Wall Hit (${x}, ${y})`)
          activeDirections[index] = false; // Stop this direction
          return;
        }
    
        const tileElement = document.querySelector(`[data-col="${x}"][data-row="${y}"]`);
        if (!tileElement) {
          console.debug(`No tile found at col=${x}, row=${y}.`);
          activeDirections[index] = false;
          return;
        }
    
        createExplosionAt(x, y);
    
        if (tileElement.classList.contains("destructible")) {
          console.debug(`Destructible wall destroyed at (${x}, ${y})`);
          tileElement.classList.remove("destructible");
          tileElement.classList.add("floor");
          activeDirections[index] = false;
          if (getRandomInt(4) > 2) {
            const RandomPowerup = getRandomInt(3)
            // Speed Boost
            if (RandomPowerup === 0) {
              wsManager.sendMessage("powerup-spawn", {power: "speed", x: x, y: y})
            }
            // Additional Bombs
            if (RandomPowerup === 1) {
              wsManager.sendMessage("powerup-spawn", {power: "bomb", x: x, y: y})
            }
            // Additional Range
            if (RandomPowerup === 2) {
              wsManager.sendMessage("powerup-spawn", {power: "flame", x: x, y: y})
            }
            
          }
        } else if (tileElement.className === "floor") {
          // Check if there's a power-up at the player's position
          const powerups = State.getState().powerups || [];
          const powerupIndex = powerups.findIndex(
            (p) => p.x === x && p.y === y
          );
        
          if (powerupIndex !== -1) {
            wsManager.sendMessage("powerup-pickup", {x: x, y: y})
        
            // Remove power-up from State and DOM
            powerups.splice(powerupIndex, 1);
            State.setState({ powerups });
            const powerupElement = tileElement.querySelector(".speed");
            const bombPowerupElement = tileElement.querySelector(".moreBombs")
            const flamePowerUpElement = tileElement.querySelector(".moreFlameRange")
            if (powerupElement){
              powerupElement.remove();
            }
            if (bombPowerupElement) {
              bombPowerupElement.remove()
            }
            if (flamePowerUpElement) {
              flamePowerUpElement.remove()
            }
          }
        }
        // doesnt work for now
        // const nearbyBomb = this.owner.bombsPlaced.find(
        //   (bomb) => !bomb.hasExploded && bomb.posX === x && bomb.posY === y
        // );
        // if (nearbyBomb) {
        //   console.debug(`Chain reaction: (${x}), (${y})`)
        //   nearbyBomb.explode();
        // }
      });
    }

    // bomb sound
    sounds.explosion.play().catch((error) => {
      console.error("failed to play explosion", error);
    });

    // remove explosion after 1 second
    setTimeout(() => {
      const explosions = document.querySelectorAll(".explosion");
      explosions.forEach((explosion) => {
        explosion.remove();
      });

      // remove this bomb from state
      const bombs = State.getState().bombs;
      const bombIndex = bombs.indexOf(this);
      if (bombIndex !== -1) {
        bombs.splice(bombIndex, 1);
        State.setState({ bombs });
      }
    }, 1000);
  }
}

class Block {
  constructor(x, y, destructible) {
    this.x = x;
    this.y = y;
    this.destructible = destructible;
    this.image = image;
  }

  update() {}
}

class Powerup {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type; // 'bomb', 'flame' or 'speed'
    this.image = "";
  }

  applyOnPickupEffect(player) {
    switch (this.type) {
      case "bomb":
        player.bombsAvailable++;
        console.debug(`Player ${player.id} gained additional bombs!`);
        console.debug(player.bombsAvailable);
        break;
      case "flame":
        player.bombFlameRange++;
        console.debug(`Player ${player.id} gained additional explosive range!`);
        console.debug(player.bombFlameRange);
        break;
      case "speed":
        player.playerTileSpeed++;
        console.debug(`Player ${player.id} gained a speed boost!`);
        console.debug(player.playerTileSpeed);
        break;
    }
  }

  update() {}
}


export class WebsocketManager {
  constructor(url) {
    this.socket = new WebSocket(url);
    this.onOpen();
    this.handleMessage();
  }
  /* we use onOpen() to make sure that the server is running and up */
  onOpen() {
    this.socket.onopen = () => {
      console.log("Connected to server successfully");
      this.sendMessage("Player has connected", {});
    };
  }
  /* we use handleMessage() to get messages from the server, data it tries to send and whatnot.
   */
  handleMessage() {
    this.socket.onmessage = (message) => {
      console.log(`Message from server: ${message.data}`);
      const parsedData = JSON.parse(message.data);
      EventHandlers(parsedData);
    };
  }
  /* we use sendMessage to send a message to the server, provided we have a 'message' to send.
   */
  sendMessage(messageType, messageContent = {}) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(
        JSON.stringify({ type: messageType, content: messageContent })
      );
    } else {
      console.warn(
        `Cannot send message to server because the client is not in a readyState of 'WebSocket.OPEN'`
      );
    }
  }
}

export { players, Player, Bomb, Block, Powerup };
