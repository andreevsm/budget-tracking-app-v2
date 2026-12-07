package domain

import (
	"math/big"
	"regexp"
	"strconv"
)

type Money string

var (
	moneyRe     = regexp.MustCompile(`^-?\d+(\.\d{1,4})?$`)
	maxAbsMoney = mustRat("9999999999999999.9999")
)

func mustRat(s string) *big.Rat {
	r, _ := new(big.Rat).SetString(s)
	return r
}

func (m Money) Valid() bool {
	if m == "" || !moneyRe.MatchString(string(m)) {
		return false
	}

	rat, ok := new(big.Rat).SetString(string(m))
	if !ok {
		return false
	}

	return new(big.Rat).Abs(rat).Cmp(maxAbsMoney) <= 0
}

func (m Money) Negated() Money {
	return Money("-" + m)
}

func (n Money) Sign() int {
	f, _ := strconv.ParseFloat(string(n), 64)
	switch {
	case f > 0:
		return 1
	case f < 0:
		return -1
	default:
		return 0
	}
}
