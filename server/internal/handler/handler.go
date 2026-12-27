package handler

import (
	"encoding/json"
	"log/slog"
	"net/http"
	"time"

	"budget/internal/service"
)

type Handler struct {
	serv         *service.Service
	logger       *slog.Logger
	secret       string
	cookieSecure bool
	refreshTTL   time.Duration
}

func New(serv *service.Service, logger *slog.Logger, secret string, cookieSecure bool, refreshTTL time.Duration) *Handler {
	return &Handler{serv: serv, logger: logger, secret: secret, cookieSecure: cookieSecure, refreshTTL: refreshTTL}
}

func (h *Handler) Register(mux *http.ServeMux) {
	mux.Handle("GET /api/v1/currencies", requireAuth(h.secret)(http.HandlerFunc(h.listCurrencies)))
	mux.Handle("GET /api/v1/users/me", requireAuth(h.secret)(http.HandlerFunc(h.getCurrentUser)))
	mux.Handle("DELETE /api/v1/users/me", requireAuth(h.secret)(http.HandlerFunc(h.deleteCurrentUser)))
	mux.Handle("POST /api/v1/accounts", requireAuth(h.secret)(http.HandlerFunc(h.createAccount)))
	mux.Handle("GET /api/v1/accounts", requireAuth(h.secret)(http.HandlerFunc(h.listAccounts)))
	mux.Handle("PUT /api/v1/accounts/{accountID}", requireAuth(h.secret)(http.HandlerFunc(h.updateAccount)))
	mux.Handle("DELETE /api/v1/accounts/{accountID}", requireAuth(h.secret)(http.HandlerFunc(h.deleteAccount)))
	mux.Handle("POST /api/v1/categories", requireAuth(h.secret)(http.HandlerFunc(h.createCategory)))
	mux.Handle("GET /api/v1/categories", requireAuth(h.secret)(http.HandlerFunc(h.listCategories)))
	mux.Handle("PUT /api/v1/categories/{categoryID}", requireAuth(h.secret)(http.HandlerFunc(h.updateCategory)))
	mux.Handle("DELETE /api/v1/categories/{categoryID}", requireAuth(h.secret)(http.HandlerFunc(h.deleteCategory)))
	mux.Handle("POST /api/v1/transactions", requireAuth(h.secret)(http.HandlerFunc(h.createOperation)))
	mux.Handle("GET /api/v1/transactions/{transactionID}", requireAuth(h.secret)(http.HandlerFunc(h.getOperation)))
	mux.Handle("PUT /api/v1/transactions/{transactionID}", requireAuth(h.secret)(http.HandlerFunc(h.updateOperation)))
	mux.Handle("DELETE /api/v1/transactions/{transactionID}", requireAuth(h.secret)(http.HandlerFunc(h.deleteOperation)))
	mux.Handle("GET /api/v1/accounts/{accountID}/transactions", requireAuth(h.secret)(http.HandlerFunc(h.listOperationsByAccount)))
	mux.Handle("POST /api/v1/transfers", requireAuth(h.secret)(http.HandlerFunc(h.createTransfer)))
	mux.Handle("GET /api/v1/accounts/{accountID}/statistics", requireAuth(h.secret)(http.HandlerFunc(h.getAccountStatistics)))

	// Rate limit: login/register — против перебора паролей и CPU-DoS через bcrypt;
	// refresh — отдельный, более щадящий лимит (клиент рефрешит при каждом протухании access).
	authLimiter := newRateLimiter(10, time.Minute)
	refreshLimiter := newRateLimiter(120, time.Minute)

	mux.HandleFunc("POST /api/v1/auth/register", authLimiter.middleware("register", h.register))
	mux.HandleFunc("POST /api/v1/auth/login", authLimiter.middleware("login", h.login))
	mux.HandleFunc("POST /api/v1/auth/refresh", refreshLimiter.middleware("refresh", h.refresh))
	mux.HandleFunc("POST /api/v1/auth/logout", authLimiter.middleware("logout", h.logout))
}

func (h *Handler) writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)

	if err := json.NewEncoder(w).Encode(v); err != nil {
		h.logger.Error("write json failed", "error", err)
	}
}
