package main

import (
	"bomberman-dom/handlers"
	"log"
	"net/http"
)

func main() {
	http.HandleFunc("/ws", handlers.HandleWebsocket)

	port := ":8080"
	log.Printf("Server is successfully running on http://localhost%s", port)
	if error := http.ListenAndServe(port, nil); error != nil {
		log.Fatalf("Server failed to start: %v", error)
	}
}
