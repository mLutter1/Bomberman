package handlers

import (
	"encoding/json"
	"fmt"
	"log"

	"github.com/gorilla/websocket"
)

type LocInfo struct {
	Id int `json:"id"`
	X  int `json:"x"`
	Y  int `json:"y"`
}

type ChatMessage struct {
	UserName int    `json:"username"`
	Text     string `json:"text"`
}

func SendPlayerMovement(data json.RawMessage, conn *websocket.Conn) {
	event := Event{
		Type:    "player-location-info",
		Payload: data,
	}
	marshaledEvent, err := json.Marshal(event)
	if err != nil {
		log.Println("Error marshaling player location info", err)
		return
	}
	broadcastMessage(conn, marshaledEvent)
}

func SendMapIsNotGenerated(conn *websocket.Conn) {
	event := Event{
		Type: "map-is-not-generated",
	}
	marashaledEvent, err := json.Marshal(event)
	if err != nil {
		log.Println("Error marshaling map info", err)
		return
	}
	broadcastMessageToSender(conn, marashaledEvent)
}

func SendMap(conn *websocket.Conn, gameMap [][]int) {
	marshaledPayload, err := json.Marshal(gameMap)
	if err != nil {
		log.Println("Error marshaling map Array", err)
		return
	}
	event := Event{
		Type:    "map-is-generated",
		Payload: marshaledPayload,
	}

	marashaledEvent, err := json.Marshal(event)
	if err != nil {
		log.Println("Error marshaling map Array", err)
		return
	}
	broadcastMessageToSender(conn, marashaledEvent)
}

func SendPlayerChatMessage(data json.RawMessage, conn *websocket.Conn) {
	event := Event{
		Type:    "send-chat-message",
		Payload: data,
	}
	msg := struct {
		MsgFromUser string `json:"messageFromUser"`
		Msg         string `json:"message"`
	}{}
	if err := json.Unmarshal(data, &msg); err != nil {
		log.Println("Error unmarshaling user-joined struct", err)
		return
	}
	fmt.Println("CHAT MESSAGE DAYA", msg)
	marshaledEvent, err := json.Marshal(event)
	if err != nil {
		log.Println("Error marshalling player sent message")
	}
	broadcastMessageToAll(marshaledEvent)
}
