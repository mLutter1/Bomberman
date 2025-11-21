import { createElement } from "../../framework/createElement.js";
import { addEvent } from "../../framework/addEvent.js";
import { Router } from "../../framework/router.js";

export const StartMenu = () => {
  const StartMenu = createElement("div", { class: "container" }, [
    createElement("h1", { class: "h1" }, ["Bomberman"]),
    createElement(
      "input",
      {
        type: "text",
        placeholder: "Input Your Username",
        class: "usrn-input",
        autofocus: true,
      },
      [
        // needs websockets
      ]
    ),
    createElement("h1", { class: "error"}, []),
    createElement("button", { class: "start-btn", type: "button" }, [
      "Start Game",
    ]),
  ]);

  return StartMenu;
};

// function StartButton() {
//   const placeholder = document.querySelector(".start-btn")
//   addEvent(placeholder, "click", (event)=> {
//     Router.navigate("/lobby")
//   } )
// }

// Append the container div to the document body
// document.body.appendChild(container);
