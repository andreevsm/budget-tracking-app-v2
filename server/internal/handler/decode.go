package handler

import (
	"encoding/json"
	"errors"
	"net/http"
)

const maxBodyBytes = 1 << 20

var errBodyTooLarge = errors.New("request body too large")

func (h *Handler) decodeJSON(w http.ResponseWriter, r *http.Request, v any) error {
	r.Body = http.MaxBytesReader(w, r.Body, maxBodyBytes)

	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()

	if err := decoder.Decode(v); err != nil {
		var maxErr *http.MaxBytesError
		if errors.As(err, &maxErr) {
			return errBodyTooLarge
		}

		return err
	}

	return nil
}

func (h *Handler) writeDecodeError(w http.ResponseWriter, err error, msg string) {
	if errors.Is(err, errBodyTooLarge) {
		h.logger.Warn("request body too large", "error", err)
		http.Error(w, "request body too large", http.StatusRequestEntityTooLarge)
		return
	}

	h.logger.Warn("failed to decode request", "error", err)
	http.Error(w, msg, http.StatusBadRequest)
}
