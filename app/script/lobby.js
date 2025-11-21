import { createElement } from "../../framework/createElement.js";
import { addEvent } from "../../framework/addEvent.js";
import wsManager from "../../src/main.js";
import { State } from "../../framework/state.js";
import { players } from "../../src/classes.js";



addEvent(document, "click", (event) => {
  if (event.target && event.target.classList.contains("sendMsgButton")) {
    sendChatMessage();
  }
})
export const Lobby = createElement("div", { class: "container" }, [
  createElement("h1", {}, ["Lobby"]),
  createElement("h1", {}, ["Waiting for other players"]),

  createElement("ul", {class: "players"}, [
    createElement("li", {}, ["player 1"]),
    createElement("li", {}, ["player 2"]) // needs to be done with websockets
  ]),
  createElement("div", {  class: "cnt-down"}, [
    "20" // COUNTDOWN needs to be done on the server side so everyone sees the same countdown
  ]),

  createElement("div", { class: "chatContainer" }, [
    createElement("div", {class: "messages", id: "messagesContainer" }, []),
    createElement("input", {
      type: "text",
      class: "msg-box",
      placeholder: "Type a message...",
      id: "msgBox",
    }), 
    createElement("button", {
      class: "sendMsgButton",
      type: "button",
      onclick: sendChatMessage
    }, 
    ["Send"]),
  ])
]);
// Append the container div to the document body

function sendChatMessage() {
  const messageBox = document.getElementById("msgBox");
  if (!messageBox) {
    console.warn("Chat input field not found.");
    return; 
  }
  const msgFromUser = State.getState().currentPlayerUserName;

  const messageContent = messageBox.value
  console.log("trying to send message", msgFromUser, messageContent)

  if (!messageContent) {
    console.log("No message~")
    return;
  }
  wsManager.sendMessage("send-chat-message", {
    messageFromUser: msgFromUser,
    message: messageContent
   });
  messageBox.value = ""
}