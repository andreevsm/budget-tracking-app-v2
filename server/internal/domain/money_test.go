package domain

import "testing"

func TestMoneyValid(t *testing.T) {
	cases := []struct {
		name  string
		value string
		want  bool
	}{
		{"zero", "0", true},
		{"negative zero", "-0", true},
		{"integer", "1234", true},
		{"decimal 2 places", "1234.56", true},
		{"decimal 4 places", "10500.0000", true},
		{"negative decimal", "-1200.0000", true},
		{"max numeric(20,4)", "9999999999999999.9999", true},
		{"empty", "", false},
		{"scientific notation", "1e3", false},
		{"overflow scientific", "1e400", false},
		{"leading dot", ".5", false},
		{"plus sign", "+5", false},
		{"non numeric", "abc", false},
		{"too many decimals", "1.23456", false},
		{"exceeds numeric max", "10000000000000000", false},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := Money(tc.value).Valid(); got != tc.want {
				t.Errorf("Money(%q).Valid() = %v, want %v", tc.value, got, tc.want)
			}
		})
	}
}

func TestMoneySign(t *testing.T) {
	cases := []struct {
		name  string
		value string
		want  int
	}{
		{"positive", "5", 1},
		{"negative", "-5", -1},
		{"zero", "0", 0},
		{"negative zero", "-0", 0},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := Money(tc.value).Sign(); got != tc.want {
				t.Errorf("Money(%q).Sign() = %d, want %d", tc.value, got, tc.want)
			}
		})
	}
}