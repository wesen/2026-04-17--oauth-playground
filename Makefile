BINARY := oauth-playground
PKG := ./cmd/oauth-playground
FRONTEND_DIR := frontend
FRONTEND_DIST := $(FRONTEND_DIR)/dist

.PHONY: help dev build run test clean fmt vet tidy frontend-install frontend-dev frontend-build backend-build

help:
	@echo "Targets:"
	@echo "  dev             - Run backend on :8080 and frontend (Vite) on :5173 with proxy"
	@echo "  build           - Build frontend (pnpm), then single Go binary with embedded SPA"
	@echo "  run             - Build and run the single binary"
	@echo "  backend-build   - go build only (assumes frontend/dist exists)"
	@echo "  frontend-install - pnpm install in frontend/"
	@echo "  frontend-dev    - pnpm dev (Vite dev server)"
	@echo "  frontend-build  - pnpm build (emits frontend/dist)"
	@echo "  test            - go test ./..."
	@echo "  fmt             - gofmt -w ."
	@echo "  vet             - go vet ./..."
	@echo "  tidy            - go mod tidy"
	@echo "  clean           - remove build artifacts"

dev:
	@echo "Run backend in one terminal: go run $(PKG)"
	@echo "Run frontend in another:     cd $(FRONTEND_DIR) && pnpm dev"

frontend-install:
	cd $(FRONTEND_DIR) && pnpm install

frontend-dev:
	cd $(FRONTEND_DIR) && pnpm dev

frontend-build:
	cd $(FRONTEND_DIR) && pnpm build

backend-build:
	go build -o $(BINARY) $(PKG)

build: frontend-build backend-build

run: build
	./$(BINARY)

test:
	go test ./... -count=1

fmt:
	gofmt -w .

vet:
	go vet ./...

tidy:
	go mod tidy

clean:
	rm -f $(BINARY)
	rm -rf $(FRONTEND_DIST)
