package handler

import (
	"errors"
	"net/http"

	"budget/internal/domain"

	"github.com/google/uuid"
)

func (h *Handler) getCurrentUser(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(userIDKey).(uuid.UUID)
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	user, err := h.serv.GetCurrentUser(r.Context(), userID)

	if err != nil {
		switch {
		case errors.Is(err, domain.ErrUserNotFound):
			h.logger.Warn("user not found", "error", err)
			http.Error(w, "user not found", http.StatusNotFound)

		default:
			h.logger.Error("get current user failed", "error", err)
			http.Error(w, "internal error", http.StatusInternalServerError)
		}

		return
	}

	h.writeJSON(w, http.StatusOK, user)
}

func (h *Handler) deleteCurrentUser(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(userIDKey).(uuid.UUID)
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	if err := h.serv.DeleteUser(r.Context(), userID); err != nil {
		h.logger.Error("delete user failed", "error", err)
		http.Error(w, "internal error", http.StatusInternalServerError)
		return
	}

	h.clearRefreshCookie(w)
	h.logger.Info("user deleted", "id", userID)
	w.WriteHeader(http.StatusNoContent)
}
