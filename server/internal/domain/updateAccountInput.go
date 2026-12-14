package domain

type UpdateAccountInput struct {
	Name           string `json:"name"`
	Currency       string `json:"currency"`
	OpeningBalance Money  `json:"opening_balance"`
	IsMain         bool   `json:"is_main"`
}