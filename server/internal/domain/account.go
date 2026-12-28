package domain

import (
	"errors"
	"time"

	"github.com/google/uuid"
)

type Account struct {
	ID             string    `json:"id"`
	CreatedAt      time.Time `json:"created_at"`
	UserID         uuid.UUID `json:"user_id"`
	Name           string    `json:"name"`
	AccountType    string    `json:"account_type"`
	Currency       string    `json:"currency"`
	OpeningBalance Money     `json:"opening_balance"`
	Balance        Money     `json:"balance"`
	IsMain         bool      `json:"is_main"`
}

var ErrDuplicateName = errors.New("account name already exists")
var ErrInvalidReference = errors.New("invalid reference")
var ErrInvalidCredentials = errors.New("invalid credentials")
var ErrInvalidInput = errors.New("invalid input")
var ErrUserNotFound = errors.New("user not found")
var ErrAccountNotFound = errors.New("account not found")
var ErrEmailTaken = errors.New("email already exists")
var ErrUnauthorized = errors.New("user is unauthorized")
var ErrSessionNotFound = errors.New("session not found")
var ErrOperationNotFound = errors.New("operation not found")
