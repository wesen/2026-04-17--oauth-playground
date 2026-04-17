// Package frontend exposes the built Vite SPA (frontend/dist) as an
// embed.FS so the backend can serve it as a single binary. Run `pnpm build`
// in this directory before running `go build` — the dist/ tree is
// regenerated each build and is gitignored.
package frontend

import (
	"embed"
	"io/fs"
)

//go:embed all:dist
var distFS embed.FS

// FS returns a filesystem rooted at dist/, suitable for http.FileServer.
func FS() (fs.FS, error) {
	return fs.Sub(distFS, "dist")
}
