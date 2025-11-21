package handlers

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"sync"

	"github.com/gorilla/websocket"
)

var (
	clients    = make(map[*websocket.Conn]chan []byte)
	clientsMux sync.Mutex
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(request *http.Request) bool {
		return true
	},
}

type Event struct {
	Type    string          `json:"type"`
	Payload json.RawMessage `json:"content"`
}

var Map [][]int

func HandleWebsocket(writer http.ResponseWriter, request *http.Request) {
	connection, error := upgrader.Upgrade(writer, request, nil)
	if error != nil {
		log.Printf("Upgrading connection failed.")
		return
	}
	// defer connection.Close()

	messageChannel := make(chan []byte, 256)
	addClient(connection, messageChannel)

	go readMessage(connection)
	go writeMessage(connection, messageChannel)
	// log.Printf("Received message: '%s'", message)
	// broadcastMessage(connection, message)
}

func addClient(connection *websocket.Conn, messageChannel chan []byte) {
	fmt.Println("Client added")
	clientsMux.Lock()
	clients[connection] = messageChannel
	clientsMux.Unlock()
}

func removeClient(connection *websocket.Conn) {
	fmt.Println("Removed client")
	clientsMux.Lock()
	if messageChannel, ok := clients[connection]; ok {
		close(messageChannel)
		delete(clients, connection)
	}
	clientsMux.Unlock()
}

func broadcastMessage(sender *websocket.Conn, message []byte) {
	clientsMux.Lock()
	defer clientsMux.Unlock()

	for client, messageChannel := range clients {
		if client != sender {
			select {
			case messageChannel <- message: // Non-blocking send
			default:
				log.Println("Skipping message send (channel full)")
			}
		}
	}
}

func broadcastMessageToSender(sender *websocket.Conn, message []byte) {
	clientsMux.Lock()
	defer clientsMux.Unlock()

	if messageChannel, ok := clients[sender]; ok {
		select {
		case messageChannel <- message:
		default:
			log.Println("Skipping sender message (channel full)")
		}
	}
}

func broadcastMessageToAll(message []byte) {
	clientsMux.Lock()
	defer clientsMux.Unlock()

	for _, messageChannel := range clients {
		select {
		case messageChannel <- message:
		default:
			log.Println("Skipping message send (channel full)")
		}
	}
}

/*
		message structure should be something like this
		type Event struct {
	    	Type    string          `json:"type"`
	   		Payload json.RawMessage `json:"payload"`
		}
*/
func readMessage(connection *websocket.Conn) {
	defer func() {
		connection.Close()
		removeClient(connection)
	}()

	for {
		_, message, err := connection.ReadMessage()
		if err != nil {
			log.Printf("Error reading message: %v", err)
			break
		}
		fmt.Println("Message Type: ", string(message))
		if message != nil {
			var event Event

			if err := json.Unmarshal(message, &event); err != nil {
				log.Println("Error unmarshalling ws message", err)
				return
			}

			go EventHandlers(event, connection)
		}
	}
}

func writeMessage(connection *websocket.Conn, messageChannel chan []byte) {
	for message := range messageChannel {
		if err := connection.WriteMessage(websocket.TextMessage, message); err != nil {
			log.Printf("Error writing message: %v", err)
			removeClient(connection)
			break
		}
	}
}

func EventHandlers(event Event, conn *websocket.Conn) {
	switch event.Type {
	// TDOD: add event handlers here when they are made
	case "user-Joined":
		fmt.Println("User Joined:")
		data := Player{}
		if err := json.Unmarshal(event.Payload, &data); err != nil {
			log.Println("Error unmarshaling user-joined struct", err)
			return
		}
		AddPlayerToQueue(data, conn)

	case "send-chat-message":
		fmt.Println("Player Message Sent")
		SendPlayerChatMessage(event.Payload, conn)

	case "player move":
		fmt.Println("Player Moved")
		SendPlayerMovement(event.Payload, conn)

	case "is-map-generated":
		fmt.Println("Current Map: ", len(Map))
		if len(Map) == 0 {
			SendMapIsNotGenerated(conn)
		} else {
			SendMap(conn, Map)
		}

	case "map-was-generated":
		data := struct {
			MapArr [][]int `json:"mapArr"`
		}{}
		if err := json.Unmarshal(event.Payload, &data); err != nil {
			log.Println("Error unmarshaling map struct", err)
			return
		}
		Map = data.MapArr

	case "bombs":
		marashaledEvent, err := json.Marshal(event)
		if err != nil {
			log.Println("Error marshaling bombs state", err)
			return
		}
		broadcastMessage(conn, marashaledEvent)

	case "powerup-spawn":
		marashaledEvent, err := json.Marshal(event)
		if err != nil {
			log.Println("Error marshaling bombs state", err)
			return
		}
		broadcastMessageToAll(marashaledEvent)

	case "powerup-pickup":
		marashaledEvent, err := json.Marshal(event)
		if err != nil {
			log.Println("Error marshaling bombs state", err)
			return
		}
		broadcastMessage(conn, marashaledEvent)

	case "is-username-unique":
		data := struct {
			UserName string `json:"userName"`
		}{}
		if err := json.Unmarshal(event.Payload, &data); err != nil {
			log.Println("Error unmarshaling map struct", err)
			return
		}

		checkNameUniqueness(data.UserName, conn)

	case "game-over":
		Map = make([][]int, 0)
		fmt.Println("MAP", Map)
		clearPlayers()
	}
}
