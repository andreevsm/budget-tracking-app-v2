package handler

import (
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
)

type rateWindow struct {
	start time.Time
	count int
}

// rateLimiter — простой in-memory ограничитель частоты (fixed window) по ключу.
type rateLimiter struct {
	mu    sync.Mutex
	hits  map[string]*rateWindow
	limit int
	every time.Duration
}

func newRateLimiter(limit int, every time.Duration) *rateLimiter {
	return &rateLimiter{
		hits:  make(map[string]*rateWindow),
		limit: limit,
		every: every,
	}
}

// allow учитывает запрос по ключу и возвращает true, если он в пределах лимита.
func (l *rateLimiter) allow(key string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()

	now := time.Now()
	w, ok := l.hits[key]

	if !ok || now.Sub(w.start) >= l.every {
		l.hits[key] = &rateWindow{start: now, count: 1}
		return true
	}

	w.count++
	return w.count <= l.limit
}

func clientIP(r *http.Request) string {
	if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
		if first := strings.Split(xff, ",")[0]; first != "" {
			return strings.TrimSpace(first)
		}
	}

	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}

	return host
}

func (l *rateLimiter) middleware(scope string, next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !l.allow(clientIP(r) + ":" + scope) {
			http.Error(w, "too many requests", http.StatusTooManyRequests)
			return
		}

		next(w, r)
	}
}
