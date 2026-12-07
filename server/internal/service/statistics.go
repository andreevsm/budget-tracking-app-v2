package service

import (
	"budget/internal/domain"
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"
)

// maxStatsSpan — максимальная ширина интервала from..to в статистике.
const maxStatsSpan = 5 * 365 * 24 * time.Hour

func (s *Service) AccountStatistics(ctx context.Context, userID, accountID uuid.UUID, from, to domain.Date, bucket domain.StatBucket) (domain.PeriodStatistics, error) {
	if !from.Valid() || !to.Valid() {
		return domain.PeriodStatistics{}, fmt.Errorf("account statistics: %w: %v", domain.ErrInvalidInput, "from/to must be dates in YYYY-MM-DD")
	}

	if from > to {
		return domain.PeriodStatistics{}, fmt.Errorf("account statistics: %w: %v", domain.ErrInvalidInput, "from must not be after to")
	}

	fromTime, _ := time.Parse("2006-01-02", string(from))
	toTime, _ := time.Parse("2006-01-02", string(to))

	if toTime.Sub(fromTime) > maxStatsSpan {
		return domain.PeriodStatistics{}, fmt.Errorf("account statistics: %w: %v", domain.ErrInvalidInput, "date range too large (max 5 years)")
	}

	if !bucket.Valid() {
		return domain.PeriodStatistics{}, fmt.Errorf("account statistics: %w: %v", domain.ErrInvalidInput, "bucket must be day|week|month|year")
	}

	accountExists, err := s.repo.AccountBelongsToUser(ctx, accountID, userID)
	if err != nil {
		return domain.PeriodStatistics{}, err
	}

	if !accountExists {
		return domain.PeriodStatistics{}, fmt.Errorf("account statistics: %w: %v", domain.ErrAccountNotFound, "account doesn't exist")
	}

	return s.repo.AccountStatistics(ctx, accountID, userID, from, to, bucket)
}
