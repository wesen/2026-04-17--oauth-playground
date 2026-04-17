package main

import (
	"context"
	"errors"
	"flag"
	"io/fs"
	"net/http"
	"os"
	"os/signal"
	"path"
	"strings"
	"syscall"
	"time"

	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"

	"github.com/wesen/oauth-playground/frontend"
	"github.com/wesen/oauth-playground/internal/lab"
	"github.com/wesen/oauth-playground/internal/oidc"
)

func main() {
	addr := flag.String("addr", ":8080", "listen address")
	issuer := flag.String("issuer", "http://localhost:8080", "OIDC issuer URL (also base for redirect URIs)")
	level := flag.String("log-level", "info", "log level (trace|debug|info|warn|error)")
	flag.Parse()

	lvl, err := zerolog.ParseLevel(*level)
	if err != nil {
		lvl = zerolog.InfoLevel
	}
	zerolog.SetGlobalLevel(lvl)
	log.Logger = log.Output(zerolog.ConsoleWriter{Out: os.Stderr, TimeFormat: time.RFC3339})

	mux := http.NewServeMux()

	mux.HandleFunc("/healthz", func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok\n"))
	})

	oidcServer, err := oidc.New(oidc.Config{
		Issuer: *issuer,
	})
	if err != nil {
		log.Fatal().Err(err).Msg("failed to init embedded OIDC server")
	}
	oidcServer.Routes(mux)
	log.Info().
		Str("issuer", *issuer).
		Str("dev_client_id", "dev-client").
		Str("dev_redirect_uri", *issuer+"/dev/callback").
		Str("default_user", oidcServer.User).
		Msg("embedded OIDC server ready")

	labHandler := lab.New(*issuer, oidcServer)
	labHandler.Register(mux)
	log.Info().Msg("lab API registered under /api/lab/")

	spaFS, err := frontend.FS()
	if err != nil {
		log.Fatal().Err(err).Msg("failed to open embedded frontend FS")
	}
	mux.Handle("/", spaFallbackHandler(spaFS))
	log.Info().Msg("frontend SPA mounted at /")

	log.Info().Str("addr", *addr).Str("issuer", *issuer).Msg("starting oauth-playground")

	srv := &http.Server{
		Addr:              *addr,
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
	}

	go func() {
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatal().Err(err).Msg("server failed")
		}
	}()

	sig := make(chan os.Signal, 1)
	signal.Notify(sig, os.Interrupt, syscall.SIGTERM)
	<-sig
	log.Info().Msg("shutting down")
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	_ = srv.Shutdown(ctx)
}

// spaFallbackHandler serves static assets from fsys and falls back to
// index.html for any unknown path, so the React router can handle
// client-side routes like /ch/pkce on a full page reload.
func spaFallbackHandler(fsys fs.FS) http.Handler {
	fileServer := http.FileServer(http.FS(fsys))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		p := path.Clean(r.URL.Path)
		if p == "/" {
			fileServer.ServeHTTP(w, r)
			return
		}
		// Attempt to open the requested file; if it does not exist, rewrite
		// to index.html so the SPA router can take over.
		f, err := fsys.Open(strings.TrimPrefix(p, "/"))
		if err != nil {
			r.URL.Path = "/"
			fileServer.ServeHTTP(w, r)
			return
		}
		_ = f.Close()
		fileServer.ServeHTTP(w, r)
	})
}
