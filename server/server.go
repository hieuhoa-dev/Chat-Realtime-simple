package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"

	"github.com/gorilla/mux"
	"github.com/joho/godotenv"
	"github.com/pusher/pusher-http-go"
)

type MessagePayload struct {
	User string `json:"user"`
	Text string `json:"text"`
}

var pusherClient *pusher.Client

// =========================
// CONFIG & INIT
// =========================

func initPusherClient() error {
	if err := godotenv.Load(); err != nil {
		log.Println("Warning: .env file not found, using system environment variables")
	}

	client := pusher.Client{
		AppID:   os.Getenv("PUSHER_APP_ID"),
		Key:     os.Getenv("PUSHER_KEY"),
		Secret:  os.Getenv("PUSHER_SECRET"),
		Cluster: os.Getenv("PUSHER_CLUSTER"),
		Secure:  true,
	}

	pusherClient = &client
	log.Println("Pusher client initialized successfully")
	return nil
}

// =========================
// MIDDLEWARE
// =========================

func enableCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Set CORS headers
		w.Header().Set("Access-Control-Allow-Origin", "*") // Allow any origin
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

		// Check if the request is for CORS preflight
		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}

		// Pass down the request to the next middleware (or final handler)
		next.ServeHTTP(w, r)
	})

}

func jsonContentTypeMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Set JSON Content-Type
		w.Header().Set("Content-Type", "application/json")
		next.ServeHTTP(w, r)
	})
}

// =========================
// HANDLERS
// =========================

func handleRoot(w http.ResponseWriter, _ *http.Request) {
	w.Write([]byte("Server: Server running"))
}

func handleSendMessage(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Only POST allowed", http.StatusMethodNotAllowed)
		return
	}

	var payload MessagePayload
	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
		http.Error(w, "Invalid JSON", http.StatusBadRequest)
		return
	}

	data := map[string]string{
		"user": payload.User,
		"text": payload.Text,
	}

	// Trigger Pusher event "new-message" on "chat" channel
	if err := pusherClient.Trigger("chat", "new-message", data); err != nil {
		http.Error(w, "Failed to trigger pusher", http.StatusInternalServerError)
		return
	}

	json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
}

func handlePusherAuth(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Only POST allowed", http.StatusMethodNotAllowed)
		return
	}

	if err := r.ParseForm(); err != nil {
		http.Error(w, "Parse error", http.StatusBadRequest)
		return
	}

	// =========================
	// PUSHER AUTHENTICATION
	// =========================

	// Get socket_id and channel_name from form
	socketID := r.Form.Get("socket_id")
	channel := r.Form.Get("channel_name")
	secret := os.Getenv("PUSHER_SECRET")
	key := os.Getenv("PUSHER_KEY")

	// Build signature
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(socketID + ":" + channel))
	signature := hex.EncodeToString(mac.Sum(nil))

	resp := map[string]string{"auth": key + ":" + signature}
	json.NewEncoder(w).Encode(resp)
}

// =========================
// MAIN
// =========================

func main() {
	if err := initPusherClient(); err != nil {
		log.Fatal("Failed to initialize Pusher:", err)
	}

	router := mux.NewRouter()

	router.HandleFunc("/", handleRoot)
	router.HandleFunc("/api/message", handleSendMessage)
	router.HandleFunc("/api/pusher/auth", handlePusherAuth)

	enhancedRouter := enableCORS(jsonContentTypeMiddleware(router))

	addr := ":8080"
	fmt.Printf("Server listening on http://localhost%s\n", addr)
	log.Fatal(http.ListenAndServe(addr, enhancedRouter))
}
