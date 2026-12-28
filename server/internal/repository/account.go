package repository

import (
	"context"
	"errors"
	"fmt"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"

	"budget/internal/domain"
)

func (r *Repository) CreateAccount(ctx context.Context, userID uuid.UUID, in domain.CreateAccountInput) (domain.Account, error) {
	const query = `INSERT INTO accounts (user_id, name, account_type, currency, opening_balance) VALUES ($1, $2, $3, $4, $5) RETURNING id, created_at`

	account := domain.Account{
		UserID:         userID,
		Name:           in.Name,
		AccountType:    in.AccountType,
		Currency:       in.Currency,
		OpeningBalance: in.OpeningBalance,
		Balance:        in.OpeningBalance,
	}

	err := r.pool.QueryRow(ctx, query, account.UserID, account.Name, account.AccountType, account.Currency, account.OpeningBalance).Scan(&account.ID, &account.CreatedAt)

	if err == nil {
		return account, nil
	}

	if pgErr, ok := errors.AsType[*pgconn.PgError](err); ok {
		switch pgErr.Code {
		case "23505":
			return domain.Account{}, fmt.Errorf("insert account: %w: %v", domain.ErrDuplicateName, err)
		case "23503":
			if pgErr.ConstraintName == "accounts_user_id_fkey" {
				return domain.Account{}, fmt.Errorf("insert account: %w: %v", domain.ErrUserNotFound, err)
			}

			if pgErr.ConstraintName == "accounts_currency_fkey" {
				return domain.Account{}, fmt.Errorf("insert account: %w: %v", domain.ErrInvalidReference, err)
			}
		case "22P02":
			return domain.Account{}, fmt.Errorf("insert account: %w: %v", domain.ErrInvalidInput, err)
		}
	}

	return domain.Account{}, fmt.Errorf("insert account: %w", err)
}

func (r *Repository) ListAccounts(ctx context.Context, userID uuid.UUID) ([]domain.Account, error) {
	const query = `SELECT a.id, a.name, a.account_type, a.currency, a.user_id, a.opening_balance, a.is_main, a.created_at, b.balance
FROM accounts a
LEFT JOIN account_balances b ON b.account_id = a.id
WHERE a.user_id = $1 AND NOT a.is_archived
ORDER BY a.is_main DESC, a.name`

	rows, err := r.pool.Query(ctx, query, userID)

	if err != nil {
		return nil, fmt.Errorf("query accounts: %w", err)
	}

	defer rows.Close()

	accounts := make([]domain.Account, 0)

	for rows.Next() {
		var account domain.Account
		var openingBalance, balance pgtype.Numeric

		if err := rows.Scan(&account.ID, &account.Name, &account.AccountType, &account.Currency, &account.UserID, &openingBalance, &account.IsMain, &account.CreatedAt, &balance); err != nil {
			return nil, fmt.Errorf("scan account: %w", err)
		}

		money, err := openingBalance.Value()

		if err != nil {
			return nil, fmt.Errorf("numeric to string: %w", err)
		}

		account.OpeningBalance = domain.Money(money.(string))
		account.Balance, err = moneyFromNumeric(balance)
		if err != nil {
			return nil, err
		}

		accounts = append(accounts, account)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate accounts: %w", err)
	}

	return accounts, nil
}

func (r *Repository) UpdateAccount(ctx context.Context, accountID, userID uuid.UUID, in domain.UpdateAccountInput) (domain.Account, error) {
	// `opening_balance` в запросе — это желаемый ТЕКУЩИЙ баланс. Хранимую
	// «точку отсчёта» пересчитываем так, чтобы computed-баланс (view
	// account_balances = opening_balance + SUM(amount)) равнялся введённому
	// значению, а последующие операции снова добавлялись к нему.
	const query = `UPDATE accounts a
SET name = $2,
    currency = $3,
    opening_balance = $4::numeric - COALESCE(
        (SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = a.id AND t.deleted_at IS NULL), 0),
    is_main = $5
WHERE a.id = $1 AND a.user_id = $6 AND NOT a.is_archived
RETURNING a.id, a.name, a.account_type, a.currency, a.user_id, a.opening_balance, a.is_main, a.created_at,
          a.opening_balance + COALESCE(
              (SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = a.id AND t.deleted_at IS NULL), 0) AS balance`

	var account domain.Account
	var openingBalance, balance pgtype.Numeric

	err := r.pool.QueryRow(ctx, query, accountID, in.Name, in.Currency, in.OpeningBalance, in.IsMain, userID).Scan(&account.ID, &account.Name, &account.AccountType, &account.Currency, &account.UserID, &openingBalance, &account.IsMain, &account.CreatedAt, &balance)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return domain.Account{}, fmt.Errorf("update account: %w", domain.ErrAccountNotFound)
		}

		if pgErr, ok := errors.AsType[*pgconn.PgError](err); ok {
			switch pgErr.Code {
			case "23505":
				return domain.Account{}, fmt.Errorf("update account: %w: %v", domain.ErrDuplicateName, err)
			case "23503":
				if pgErr.ConstraintName == "accounts_currency_fkey" {
					return domain.Account{}, fmt.Errorf("update account: %w: %v", domain.ErrInvalidReference, err)
				}
			}
		}

		return domain.Account{}, fmt.Errorf("update account: %w", err)
	}

	account.OpeningBalance, err = moneyFromNumeric(openingBalance)
	if err != nil {
		return domain.Account{}, err
	}

	account.Balance, err = moneyFromNumeric(balance)
	if err != nil {
		return domain.Account{}, err
	}

	if in.IsMain {
		const clearQuery = `UPDATE accounts SET is_main = false WHERE user_id = $1 AND id <> $2 AND NOT is_archived`

		if _, err := r.pool.Exec(ctx, clearQuery, userID, accountID); err != nil {
			return domain.Account{}, fmt.Errorf("update account main: %w", err)
		}
	}

	return account, nil
}

func (r *Repository) DeleteAccount(ctx context.Context, accountID, userID uuid.UUID) error {
	const query = `UPDATE accounts SET is_archived = true WHERE id = $1 AND user_id = $2 AND NOT is_archived`

	tag, err := r.pool.Exec(ctx, query, accountID, userID)
	if err != nil {
		return fmt.Errorf("archive account: %w", err)
	}

	if tag.RowsAffected() == 0 {
		return fmt.Errorf("archive account: %w", domain.ErrAccountNotFound)
	}

	return nil
}

func (r *Repository) UserExists(ctx context.Context, userID uuid.UUID) (bool, error) {
	const query = `SELECT EXISTS(SELECT 1 FROM users WHERE id = $1)`

	var exists bool

	err := r.pool.QueryRow(ctx, query, userID).Scan(&exists)

	if err != nil {
		return false, fmt.Errorf("user exists: %w", err)
	}

	return exists, nil
}

func (r *Repository) AccountBelongsToUser(ctx context.Context, accountID, userID uuid.UUID) (bool, error) {
	const query = `SELECT EXISTS(SELECT 1 FROM accounts WHERE id = $1 AND user_id = $2 AND NOT is_archived)`

	var exists bool

	err := r.pool.QueryRow(ctx, query, accountID, userID).Scan(&exists)

	if err != nil {
		return false, fmt.Errorf("account exists: %w", err)
	}

	return exists, nil
}
