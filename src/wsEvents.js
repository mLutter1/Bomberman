import { createElement } from "../framework/createElement.js";
import { Router } from "../framework/router.js";
import { Player } from "./classes.js";
import { State } from "../framework/state.js";
import { randomDestructible } from "../app/script/map.js";
import wsManager from "./main.js";
import { Bomb } from "./classes.js";
import { getTileByCoords } from "../app/script/map.js";
import { getCoordsFromTile } from "../app/script/map.js";
import { Powerup } from "./classes.js";

export default function EventHandlers(data) {
    const content = data.content;
    switch (data.type) {
        case "player Joined":
            const playerArr = content.players
            const playerList = document.querySelector(".players")
            playerList.innerHTML = "" // remove all previous children
            let players = [];
            playerArr.map((player) => {
                const playerElement = createElement("li", {}, [player.userName])
                playerList.appendChild(playerElement)
                let Xpos;
                let Ypos;
                switch(player.id) {
                    case 0:
                        Xpos = 1
                        Ypos = 1
                        break
                    case 1:
                        Xpos = 13
                        Ypos = 1
                        break
                    case 2:
                        Xpos = 1
                        Ypos = 11
                        break
                    case 3:
                        Xpos = 13
                        Ypos = 11
                        break
                }
                const p = new Player(player.userName, player.id, Xpos, Ypos, "../app/static/img/players1.png")
                players.push(p)
            })
            State.setState({ players });
        break;

        case "countdown":
            console.log("Countdown", data)
            const countdownDisplay = document.querySelector(".cnt-down")
            countdownDisplay.textContent = data.content.timeRemaining
        break;

        case "gameStart":
            console.log("Game Start")
            Router.navigate("/game")

        break;

        case "player-location-info":
            const plrs = State.getState().players
            let updatedPlayers = plrs.map(p => {
                if (p.id === content.id) {
                    p.move(content.x, content.y)
                }
                return p;  
            });
            State.setState({ players: updatedPlayers })

        break;

        case "map-is-not-generated":
            const mapArr = randomDestructible()
            State.setState({mapArray: mapArr})
            wsManager.sendMessage("map-was-generated", {mapArr: mapArr})
        break;

        case "map-is-generated":
            const MapArray = content
            State.setState({mapArray: MapArray})
        break;

        case "bombs":
            let bs = content
            const bomb = new Bomb(bs.xPos, bs.yPos, bs.bombFlameRange);
            console.debug("Bomb planted: ", bs.xPos, bs.yPos);
            const bombs = [...State.getState().bombs, bomb];
            State.setState({ bombs });

            const bombElement = createElement("div", { class: "bomb" }, [
                createElement("img", { src: "../app/static/img/bomb.png" }, []),
              ]);
            bomb.element = bombElement;
            const bombPlacedTile = getTileByCoords(bs.xPos, bs.yPos);
            bombPlacedTile.appendChild(bomb.element);
        break;

        case "powerup-spawn":
            const powerType = content.power

            const tileElement = document.querySelector(`[data-col="${content.x}"][data-row="${content.y}"]`);
            const coords = getCoordsFromTile(tileElement);

            if (powerType === "speed") {
                const speed = new Powerup(coords.col, coords.row, "speed")
                const powerups = [...State.getState().powerups, speed]
                State.setState({ powerups })
                const speedElement = createElement("div", { class: "speed"}, [
                  createElement("img", { src: "../app/static/img/speed.png", class: "speedboots"}, [])
                ])
                // console.debug("thisx thisy",cords.col, cords.row)
                const speedPlacedTile = getTileByCoords(coords.col, coords.row)
                // console.debug(speedPlacedTile)
                speedPlacedTile.appendChild(speedElement)
                // console.debug("tried to place SPEED", speedElement)
            }

            if (powerType === "bomb") {
                const moreBombs = new Powerup(coords.col, coords.row, "bomb")
                const powerups = [...State.getState().powerups, moreBombs]
                State.setState({ powerups })
                const moreBombsElement = createElement("div", {class: "moreBombs"}, [
                  createElement("img", {src: "../app/static/img/morebombs.jpeg", class: "bombPowerUp"}) // Should replace this with an more clearer representation for additional bombs.
                ])
                const moreBombsTile = getTileByCoords(coords.col, coords.row)
                moreBombsTile.appendChild(moreBombsElement)
            }

            if (powerType === "flame") {
                const flame = new Powerup(coords.col, coords.row, "flame")
                const powerups = [...State.getState().powerups, flame]
                State.setState({ powerups })
                const flameRangeElement = createElement("div", {class: "moreFlameRange"}, [
                  createElement("img", {src: "../app/static/img/flamerange.png", class: "flamePowerup"}) // Should replace this, currently a placeholder.
                ])
                const flameRangeTile = getTileByCoords(coords.col, coords.row)
                flameRangeTile.appendChild(flameRangeElement)
            }
        break;

        case "powerup-pickup":
            const powerups = State.getState().powerups || [];
            const powerupIndex = powerups.findIndex(
                (p) => p.x === content.x && p.y === content.y
              );
            powerups.splice(powerupIndex, 1);
            State.setState({ powerups });

            const tile = getTileByCoords(content.x, content.y)
            const powerupElement = tile.querySelector(".speed");
            const bombPowerupElement = tile.querySelector(".moreBombs")
            const flamePowerUpElement = tile.querySelector(".moreFlameRange")
            if (powerupElement){
              powerupElement.remove();
            }
            if (bombPowerupElement) {
              bombPowerupElement.remove()
            }
            if (flamePowerUpElement) {
              flamePowerUpElement.remove()
            }
        break;

        case "send-chat-message":
            console.debug("Received messaged from user:", content.messageFromUser)
            console.log("Received message:", content.message);
            const chatContainer = document.getElementById("messagesContainer");
            const chatElement = createElement("div", {
                class: "message",
            }, [
                content.messageFromUser,
                " says: ",
                content.message
            ])
            chatContainer.appendChild(chatElement);
        break;

        case "username-is-unique":
            Router.navigate("/lobby");
            const err = document.querySelector(".error")
            err.innerHTML = ""

        break;

        case "username-not-unique":
            const err2 = document.querySelector(".error")
            err2.innerHTML = "user with that name is already playing"
        break;
    }
}