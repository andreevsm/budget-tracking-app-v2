package handler

import (
	"errors"
	"net/http"

	"budget/internal/domain"

	"github.com/google/uuid"
)

func (h *Handler) createCategory(w http.ResponseWriter, r *http.Request) {
	var in domain.CreateCategoryInput

	if err := h.decodeJSON(w, r, &in); err != nil {
		h.writeDecodeError(w, err, "failed to decode category")
		return
	}

	userID, ok := r.Context().Value(userIDKey).(uuid.UUID)
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	category, err := h.serv.CreateCategory(r.Context(), userID, in)

	if err != nil {
		switch {
		case errors.Is(err, domain.ErrDuplicateName):
			h.logger.Warn("duplicate name rejected", "error", err)
			http.Error(w, "name already exists", http.StatusConflict)

		case errors.Is(err, domain.ErrInvalidInput):
			h.logger.Warn("wrong input", "error", err)
			http.Error(w, "wrong input", http.StatusBadRequest)

		case errors.Is(err, domain.ErrInvalidReference):
			h.logger.Warn("invalid reference", "error", err)
			http.Error(w, "invalid reference", http.StatusBadRequest)

		case errors.Is(err, domain.ErrUserNotFound):
			h.logger.Warn("user not found", "error", err)
			http.Error(w, "user not found", http.StatusBadRequest)

		default:
			h.logger.Error("create category failed", "error", err)
			http.Error(w, "internal error", http.StatusInternalServerError)
		}

		return
	}

	h.logger.Info("category created", "id", category.ID)
	h.writeJSON(w, http.StatusCreated, category)
}

func (h *Handler) listCategories(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(userIDKey).(uuid.UUID)

	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	categories, err := h.serv.ListCategories(r.Context(), userID)

	if err != nil {
		switch {
		case errors.Is(err, domain.ErrInvalidInput):
			h.logger.Warn("wrong input", "error", err)
			http.Error(w, "wrong input", http.StatusBadRequest)

		case errors.Is(err, domain.ErrUserNotFound):
			h.logger.Warn("user not found", "error", err)
			http.Error(w, "user not found", http.StatusNotFound)

		default:
			h.logger.Error("get categories failed", "error", err)
			http.Error(w, "internal error", http.StatusInternalServerError)
		}

		return
	}

	h.writeJSON(w, http.StatusOK, categories)
}

func (h *Handler) updateCategory(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(userIDKey).(uuid.UUID)
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	var in domain.UpdateCategoryInput

	if err := h.decodeJSON(w, r, &in); err != nil {
		h.writeDecodeError(w, err, "failed to decode category")
		return
	}

	category, err := h.serv.UpdateCategory(r.Context(), userID, r.PathValue("categoryID"), in)

	if err != nil {
		switch {
		case errors.Is(err, domain.ErrInvalidInput):
			h.logger.Warn("wrong input", "error", err)
			http.Error(w, "wrong input", http.StatusBadRequest)

		case errors.Is(err, domain.ErrDuplicateName):
			h.logger.Warn("duplicate name rejected", "error", err)
			http.Error(w, "name already exists", http.StatusConflict)

		case errors.Is(err, domain.ErrCategoryNotFound):
			h.logger.Warn("category not found", "error", err)
			http.Error(w, "category not found", http.StatusNotFound)

		default:
			h.logger.Error("update category failed", "error", err)
			http.Error(w, "internal error", http.StatusInternalServerError)
		}

		return
	}

	h.logger.Info("category updated", "id", category.ID)
	h.writeJSON(w, http.StatusOK, category)
}

func (h *Handler) deleteCategory(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(userIDKey).(uuid.UUID)
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	if err := h.serv.DeleteCategory(r.Context(), userID, r.PathValue("categoryID")); err != nil {
		switch {
		case errors.Is(err, domain.ErrInvalidInput):
			h.logger.Warn("wrong input", "error", err)
			http.Error(w, "wrong input", http.StatusBadRequest)

		case errors.Is(err, domain.ErrCategoryNotFound):
			h.logger.Warn("category not found", "error", err)
			http.Error(w, "category not found", http.StatusNotFound)

		default:
			h.logger.Error("delete category failed", "error", err)
			http.Error(w, "internal error", http.StatusInternalServerError)
		}

		return
	}

	h.logger.Info("category deleted", "id", r.PathValue("categoryID"))
	w.WriteHeader(http.StatusNoContent)
}
