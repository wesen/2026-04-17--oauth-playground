package httpx

import (
	"encoding/json"
	"net/http"
)

// WriteJSON marshals v as JSON to w with the given status. Best-effort: if
// encoding fails, no second status is written (headers are already sent).
func WriteJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

// WriteError writes a canonical JSON error payload: {"error": message}.
func WriteError(w http.ResponseWriter, status int, message string) {
	WriteJSON(w, status, map[string]string{"error": message})
}
