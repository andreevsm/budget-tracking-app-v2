package service

import (
	"budget/internal/domain"
	"context"
	"fmt"
	"strings"
	"unicode/utf8"

	"github.com/google/uuid"
)

type AccountType string

const (
	AccountTypeChecking   AccountType = "checking"
	AccountTypeSavings    AccountType = "savings"
	AccountTypeCreditCard AccountType = "credit_card"
	AccountTypeCash       AccountType = "cash"
	AccountTypeInvestment AccountType = "investment"
	AccountTypeLoan       AccountType = "loan"
	AccountTypeOther      AccountType = "other"
)

var AccountTypes = []AccountType{
	AccountTypeChecking,
	AccountTypeSavings,
	AccountTypeCreditCard,
	AccountTypeCash,
	AccountTypeInvestment,
	AccountTypeLoan,
	AccountTypeOther,
}

func (s *Service) CreateAccount(ctx context.Context, userID uuid.UUID, in domain.CreateAccountInput) (domain.Account, error) {
	name := strings.TrimSpace(in.Name)

	if name == "" {
		return domain.Account{}, fmt.Errorf("create account: %w: %v", domain.ErrInvalidInput, "name should not be empty")
	}

	if utf8.RuneCountInString(name) > 100 {
		return domain.Account{}, fmt.Errorf("create account: %w: %v", domain.ErrInvalidInput, "name length should be at most 100 characters")
	}

	if utf8.RuneCountInString(in.Currency) != 3 {
		return domain.Account{}, fmt.Errorf("create account: %w: %v", domain.ErrInvalidInput, "currency should have 3 chars")
	}

	for _, char := range in.Currency {
		if char < 'A' || char > 'Z' {
			return domain.Account{}, fmt.Errorf("create account: %w: %v", domain.ErrInvalidInput, "currency must contain only uppercase letters")
		}
	}

	isValidAccountType := false

	for _, accountType := range AccountTypes {
		if accountType == AccountType(in.AccountType) {
			isValidAccountType = true
			break
		}
	}

	if !isValidAccountType {
		return domain.Account{}, fmt.Errorf("create account: %w: %v", domain.ErrInvalidInput, "account_type should have correct type")
	}

	openingBalance := in.OpeningBalance
	if openingBalance == "" {
		openingBalance = "0"
	}

	if !openingBalance.Valid() {
		return domain.Account{}, fmt.Errorf("create account: %w: %v", domain.ErrInvalidInput, "opening_balance must be correct")
	}

	account, err := s.repo.CreateAccount(ctx, userID, domain.CreateAccountInput{
		Name:           name,
		AccountType:    in.AccountType,
		Currency:       in.Currency,
		OpeningBalance: openingBalance,
	})

	if err != nil {
		return domain.Account{}, err
	}

	return account, nil
}

func (s *Service) ListAccounts(ctx context.Context, userID uuid.UUID) ([]domain.Account, error) {
	userExists, err := s.repo.UserExists(ctx, userID)

	if err != nil {
		return []domain.Account{}, fmt.Errorf("list accounts: %w", err)
	}

	if !userExists {
		return []domain.Account{}, fmt.Errorf("list accounts: %w: %v", domain.ErrUserNotFound, "user doesn't exist")
	}

	accounts, err := s.repo.ListAccounts(ctx, userID)

	if err != nil {
		return []domain.Account{}, err
	}

	return accounts, nil
}

func (s *Service) UpdateAccount(ctx context.Context, userID uuid.UUID, accountID string, in domain.UpdateAccountInput) (domain.Account, error) {
	accountUUID, err := uuid.Parse(accountID)
	if err != nil || accountUUID == uuid.Nil {
		return domain.Account{}, fmt.Errorf("update account: %w: %v", domain.ErrInvalidInput, "account_id is not correct")
	}

	name := strings.TrimSpace(in.Name)
	if name == "" {
		return domain.Account{}, fmt.Errorf("update account: %w: %v", domain.ErrInvalidInput, "name should not be empty")
	}

	if utf8.RuneCountInString(name) > 100 {
		return domain.Account{}, fmt.Errorf("update account: %w: %v", domain.ErrInvalidInput, "name length should be at most 100 characters")
	}

	if utf8.RuneCountInString(in.Currency) != 3 {
		return domain.Account{}, fmt.Errorf("update account: %w: %v", domain.ErrInvalidInput, "currency should have 3 chars")
	}

	for _, char := range in.Currency {
		if char < 'A' || char > 'Z' {
			return domain.Account{}, fmt.Errorf("update account: %w: %v", domain.ErrInvalidInput, "currency must contain only uppercase letters")
		}
	}

	if !in.OpeningBalance.Valid() {
		return domain.Account{}, fmt.Errorf("update account: %w: %v", domain.ErrInvalidInput, "opening_balance must be correct")
	}

	account, err := s.repo.UpdateAccount(ctx, accountUUID, userID, domain.UpdateAccountInput{
		Name:           name,
		Currency:       in.Currency,
		OpeningBalance: in.OpeningBalance,
		IsMain:         in.IsMain,
	})

	if err != nil {
		return domain.Account{}, err
	}

	return account, nil
}

func (s *Service) DeleteAccount(ctx context.Context, userID uuid.UUID, accountID string) error {
	accountUUID, err := uuid.Parse(accountID)
	if err != nil || accountUUID == uuid.Nil {
		return fmt.Errorf("delete account: %w: %v", domain.ErrInvalidInput, "account_id is not correct")
	}

	return s.repo.DeleteAccount(ctx, accountUUID, userID)
}
