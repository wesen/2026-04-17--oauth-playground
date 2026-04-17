package httpx

import (
	"bytes"
	"io"
	"net/http"
	"sync"
	"time"
)

// TraceEntry is a single captured HTTP round-trip, suitable for embedding in
// /api/lab/* responses so the textbook can render the exact wire behavior.
type TraceEntry struct {
	Label           string              `json:"label"`
	Method          string              `json:"method"`
	URL             string              `json:"url"`
	RequestHeaders  map[string][]string `json:"request_headers"`
	RequestBody     string              `json:"request_body,omitempty"`
	ResponseStatus  int                 `json:"response_status"`
	ResponseHeaders map[string][]string `json:"response_headers"`
	ResponseBody    string              `json:"response_body,omitempty"`
	ElapsedMs       int64               `json:"elapsed_ms"`
	Error           string              `json:"error,omitempty"`
}

// Recorder collects TraceEntry values. Safe for concurrent appends.
type Recorder struct {
	mu      sync.Mutex
	entries []TraceEntry
}

func (r *Recorder) Append(e TraceEntry) {
	r.mu.Lock()
	r.entries = append(r.entries, e)
	r.mu.Unlock()
}

func (r *Recorder) Entries() []TraceEntry {
	r.mu.Lock()
	defer r.mu.Unlock()
	out := make([]TraceEntry, len(r.entries))
	copy(out, r.entries)
	return out
}

// TracingClient wraps a http.Client so every round-trip appends a TraceEntry
// to the provided Recorder. Request and response bodies are buffered into
// memory, so this is intended for pedagogical lab traffic (small payloads),
// not production pipelines.
type TracingClient struct {
	Recorder *Recorder
	Label    string
	Client   *http.Client
}

func NewTracingClient(rec *Recorder, label string) *TracingClient {
	return &TracingClient{
		Recorder: rec,
		Label:    label,
		Client:   &http.Client{Timeout: 10 * time.Second},
	}
}

func (t *TracingClient) Do(req *http.Request) (*http.Response, error) {
	var reqBody []byte
	if req.Body != nil {
		reqBody, _ = io.ReadAll(req.Body)
		req.Body = io.NopCloser(bytes.NewReader(reqBody))
	}
	start := time.Now()
	resp, err := t.Client.Do(req)
	elapsed := time.Since(start).Milliseconds()
	entry := TraceEntry{
		Label:          t.Label,
		Method:         req.Method,
		URL:            req.URL.String(),
		RequestHeaders: cloneHeader(req.Header),
		RequestBody:    string(reqBody),
		ElapsedMs:      elapsed,
	}
	if err != nil {
		entry.Error = err.Error()
		t.Recorder.Append(entry)
		return nil, err
	}
	entry.ResponseStatus = resp.StatusCode
	entry.ResponseHeaders = cloneHeader(resp.Header)
	respBody, _ := io.ReadAll(resp.Body)
	_ = resp.Body.Close()
	entry.ResponseBody = string(respBody)
	resp.Body = io.NopCloser(bytes.NewReader(respBody))
	t.Recorder.Append(entry)
	return resp, nil
}

func cloneHeader(h http.Header) map[string][]string {
	out := make(map[string][]string, len(h))
	for k, vs := range h {
		vv := make([]string, len(vs))
		copy(vv, vs)
		out[k] = vv
	}
	return out
}
