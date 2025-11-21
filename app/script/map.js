"use strict";
import { createElement } from "../../framework/createElement.js";
import { State } from "../../framework/state.js";
import { WebsocketManager } from "../../src/classes.js";
// UTILITY FUNCTIONS -----------------------------------------------------

// NB: to use below functions, make sure it's used after the DOM is loaded!!
// document.addEventListener("DOMContentLoaded", () => {
//   console.log(getCoordsFromTile(getTileByCoords(3, 7)));
// });

/**
 * get tile element from row and col number
 * @param {col} column number
 * @param {row} row number
 * @returns {HTMLElement} tile element
 */
export function getTileByCoords(col, row) {
  const map = document.getElementById("map");
  return map.querySelector(`[data-col="${col}"][data-row="${row}"]`);
}

/**
 * get row and col number from tile element
 * @param {HTMLElement} tile element
 * @returns {col, row} column number and row number
 */
export function getCoordsFromTile(tileElement) {
  return {
    col: parseInt(tileElement.dataset.col),
    row: parseInt(tileElement.dataset.row),
  };
}

// INITIALIZE DEFAULT MAP -----------------------------------------------------

// make fixed map pattern: 0 = floor, 1 = wall, 2 = player spawn spot, 3 = player spawn safety zone
const baseMapArray = [
  [2, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 2],
  [3, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 3],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [3, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 3],
  [2, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 2],
];

// place destructible walls randomly
export function randomDestructible() {
  const flatMap = baseMapArray.flat(); // -> (first row) 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, (second row) 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...

  let placedWalls = 0;
  const numberOfDestructibleWalls = 80;
  while (placedWalls < numberOfDestructibleWalls) {
    const index = Math.floor(Math.random() * flatMap.length); // get random index from (0 <= x < 1 * flatMap.length)

    // place destructible wall if the place is floor = 0
    if (flatMap[index] === 0) {
      flatMap[index] = 5; // destructible wall = 5
      placedWalls++;
    }
  }

  // convert flatMap back to 2D array
  const rows = baseMapArray.length;
  const cols = baseMapArray[0].length;
  return Array.from({ length: rows }, (_, i) =>
    flatMap.slice(i * cols, (i + 1) * cols)
  );
}

export function CreateMap() {
  const destructibleMap = State.getState().mapArray
  const map = createElement("div", {id: "map", class: "map"}, [])

  // create DOM elements for the map: <div class="floor" data-row="5" data-col="10" ></div>
  destructibleMap.forEach((row, rowIndex) => {
    row.forEach((tile, colIndex) => {
      const className =
        tile === 1 ? "wall" : tile === 5 ? "destructible" : "floor";
      const div = createElement(
        "div",
        {
          class: className,
          "data-col": colIndex + 1, // col starts from 1
          "data-row": rowIndex + 1, // row starts from 1
        },
        []
      );
      map.appendChild(div);
    });
  });
  return map
};

// UPDATE MAP -----------------------------------------------------

// TODO: check the function and test it
export function updateMap(mapArray) {
  // update all player positions
  const players = State.getState().players;
  players.forEach((player) => {
    const currentTile = getTileByCoords(player.oldPos.x, player.oldPos.y);
    const newTile = getTileByCoords(player.x, player.y);
    // remove player from current tile
    if (currentTile && currentTile.contains(player.element)) {
      currentTile.removeChild(player.element);
    }
    // add player to new tile
    if (newTile) {
      newTile.appendChild(player.element);
    }
  });

  // update all bombs positions
  const bombs = State.getState().bombs;
  bombs.forEach((bomb) => {
    // show bomb on current tile
    const tile = getTileByCoords(bomb.x, bomb.y);
    if (tile) {
      newTile.appendChild(tile.element);
    }
  });
}
