package service

import (
	"budget/internal/domain"
	"context"
	"fmt"
	"strings"
	"unicode/utf8"

	"github.com/google/uuid"
)

var CategoryKinds = []domain.OperationType{
	domain.Income,
	domain.Expense,
}

func (s *Service) CreateCategory(ctx context.Context, userID uuid.UUID, in domain.CreateCategoryInput) (domain.Category, error) {
	if in.ParentID != nil {
		return domain.Category{}, fmt.Errorf("create category: %w: %v", domain.ErrInvalidInput, "parent_id must be null")
	}

	name := strings.TrimSpace(in.Name)

	if name == "" {
		return domain.Category{}, fmt.Errorf("create category: %w: %v", domain.ErrInvalidInput, "name should not be empty")
	}

	if utf8.RuneCountInString(name) > 100 {
		return domain.Category{}, fmt.Errorf("create category: %w: %v", domain.ErrInvalidInput, "name length should be at most 100 characters")
	}

	isValidCategoryKind := false

	for _, categoryKind := range CategoryKinds {
		if categoryKind == in.Kind {
			isValidCategoryKind = true
			break
		}
	}

	if !isValidCategoryKind {
		return domain.Category{}, fmt.Errorf("create category: %w: %v", domain.ErrInvalidInput, "kind should have correct type")
	}

	category, err := s.repo.CreateCategory(ctx, userID, domain.CreateCategoryInput{
		Name:     name,
		Kind:     in.Kind,
		Color:    in.Color,
		Icon:     in.Icon,
		ParentID: in.ParentID,
	})

	if err != nil {
		return domain.Category{}, err
	}

	return category, nil
}

func (s *Service) ListCategories(ctx context.Context, userID uuid.UUID) ([]domain.Category, error) {
	userExists, err := s.repo.UserExists(ctx, userID)

	if err != nil {
		return []domain.Category{}, fmt.Errorf("list categories: %w", err)
	}

	if !userExists {
		return []domain.Category{}, fmt.Errorf("list categories: %w: %v", domain.ErrUserNotFound, "user doesn't exist")
	}

	categories, err := s.repo.ListCategories(ctx, userID)

	if err != nil {
		return []domain.Category{}, err
	}

	return categories, nil
}

func (s *Service) DeleteCategory(ctx context.Context, userID uuid.UUID, categoryID string) error {
	categoryUUID, err := uuid.Parse(categoryID)
	if err != nil || categoryUUID == uuid.Nil {
		return fmt.Errorf("delete category: %w: %v", domain.ErrInvalidInput, "category_id is not correct")
	}

	return s.repo.DeleteCategory(ctx, categoryUUID, userID)
}

func (s *Service) UpdateCategory(ctx context.Context, userID uuid.UUID, categoryID string, in domain.UpdateCategoryInput) (domain.Category, error) {
	categoryUUID, err := uuid.Parse(categoryID)
	if err != nil || categoryUUID == uuid.Nil {
		return domain.Category{}, fmt.Errorf("update category: %w: %v", domain.ErrInvalidInput, "category_id is not correct")
	}

	name := strings.TrimSpace(in.Name)
	if name == "" {
		return domain.Category{}, fmt.Errorf("update category: %w: %v", domain.ErrInvalidInput, "name should not be empty")
	}

	if utf8.RuneCountInString(name) > 100 {
		return domain.Category{}, fmt.Errorf("update category: %w: %v", domain.ErrInvalidInput, "name length should be at most 100 characters")
	}

	category, err := s.repo.UpdateCategory(ctx, categoryUUID, userID, domain.UpdateCategoryInput{
		Name:  name,
		Color: in.Color,
		Icon:  in.Icon,
	})

	if err != nil {
		return domain.Category{}, err
	}

	return category, nil
}
