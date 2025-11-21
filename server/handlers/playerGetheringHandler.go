package handlers

import (
	"encoding/json"
	"fmt"
	"log"
	"time"

	"github.com/gorilla/websocket"
)

type Player struct {
	UserName string `json:"userName"`
	Id       int    `json:"id"`
	Xpos     int    `json:"xPos"`
	Ypos     int    `json:"yPos"`
	Lives    int    `json:"lives"`
}

var players = []Player{}

type plr struct {
	Players []Player `json:"players"`
}

func AddPlayerToQueue(p Player, conn *websocket.Conn) {
	p.Id = len(players)
	p.Lives = 3

	players = append(players, p)

	currentPlayers := plr{
		Players: players,
	}

	marshaledPlayers, err := json.Marshal(currentPlayers)
	if err != nil {
		log.Println("Error marshaling players", err)
		return
	}
	event := Event{
		Type:    "player Joined",
		Payload: marshaledPlayers,
	}
	marshaledEvent, err := json.Marshal(event)
	if err != nil {
		log.Println("Error marshaling event in addPlayerToQueue", err)
		return
	}
	fmt.Println("SENDING PLAYER JOINED", players)
	broadcastMessageToAll(marshaledEvent)

	if len(players) == 2 {
		// change back to 20 later
		count := 20
		startCountdown(count)
	}

}

func GetQueuedPlayers(conn *websocket.Conn) {
	currentPlayers := plr{
		Players: players,
	}

	marshaledPlayers, err := json.Marshal(currentPlayers)
	if err != nil {
		log.Println("Error marshaling players", err)
		return
	}
	event := Event{
		Type:    "Get Players",
		Payload: marshaledPlayers,
	}
	marshaledEvent, err := json.Marshal(event)
	if err != nil {
		log.Println("Error marshaling event in addPlayerToQueue", err)
		return
	}
	fmt.Println("SENDING PLAYER JOINED", players)
	broadcastMessageToAll(marshaledEvent)
}

var countdownActive bool

// Broadcast countdown to all clients
func startCountdown(count int) {
	countdownActive = true

	for count > 0 {
		if len(players) == 4 {
			break
		}
		time.Sleep(1 * time.Second)

		count--

		// Broadcast the countdown value to all clients
		event := Event{
			Type:    "countdown",
			Payload: json.RawMessage(fmt.Sprintf(`{"timeRemaining": %d}`, count)),
		}
		marshaledEvent, err := json.Marshal(event)
		if err != nil {
			log.Println("Error marshaling countdown event:", err)
			return
		}

		broadcastMessageToAll(marshaledEvent)
	}
	// change back later to 10
	count = 10

	for count > 0 {
		time.Sleep(1 * time.Second)

		count--

		// Broadcast the countdown value to all clients
		event := Event{
			Type:    "countdown",
			Payload: json.RawMessage(fmt.Sprintf(`{"timeRemaining": %d}`, count)),
		}
		marshaledEvent, err := json.Marshal(event)
		if err != nil {
			log.Println("Error marshaling countdown event:", err)
			return
		}

		broadcastMessageToAll(marshaledEvent)
	}
	// Countdown finished

	countdownActive = false

	// Broadcast "game start" message
	event := Event{
		Type:    "gameStart",
		Payload: json.RawMessage(`{}`),
	}
	marshaledEvent, err := json.Marshal(event)
	if err != nil {
		log.Println("Error marshaling gameStart event:", err)
		return
	}
	broadcastMessageToAll(marshaledEvent)

}

func checkNameUniqueness(username string, conn *websocket.Conn) {
	for _, p := range players {
		if p.UserName == username {
			event := Event{
				Type:    "username-not-unique",
				Payload: json.RawMessage(`{}`),
			}
			marshaledEvent, err := json.Marshal(event)
			if err != nil {
				log.Println("Error marshaling unique username check:", err)
				return
			}
			broadcastMessageToSender(conn, marshaledEvent)
			return
		}
	}
	event := Event{
		Type:    "username-is-unique",
		Payload: json.RawMessage(`{}`),
	}
	marshaledEvent, err := json.Marshal(event)
	if err != nil {
		log.Println("Error marshaling unique username check:", err)
		return
	}
	broadcastMessageToSender(conn, marshaledEvent)

	p := Player{
		UserName: username,
	}

	AddPlayerToQueue(p, conn)
}

func clearPlayers() {
	players = make([]Player, 0)
	fmt.Println("Players", players)
}
