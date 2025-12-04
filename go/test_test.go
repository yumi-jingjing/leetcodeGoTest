package main

import (
	"reflect"
	"testing"
)

func Test_minAbsDifference(t *testing.T) {
	type args struct {
		nums []int
		goal int
	}
	tests := []struct {
		name string
		args args
		want int
	}{}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := minAbsDifference(tt.args.nums, tt.args.goal); got != tt.want {
				t.Errorf("minAbsDifference() = %v, want %v", got, tt.want)
			}
		})
	}
}

func Test_subarraysDivByK(t *testing.T) {
	type args struct {
		nums []int
		k    int
	}
	tests := []struct {
		name string
		args args
		want int
	}{
		{
			name: "1",
			args: args{
				nums: []int{4, 5, 0, -2, -3, 1},
				k:    5,
			},
			want: 7,
		},
		{
			name: "2",
			args: args{
				nums: []int{4, 5, 0, -2, -3, 1},
				k:    5,
			},
			want: 7,
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := subarraysDivByK(tt.args.nums, tt.args.k); got != tt.want {
				t.Errorf("subarraysDivByK() = %v, want %v", got, tt.want)
			}
		})
	}
}

func Test_countMajoritySubarrays(t *testing.T) {
	type args struct {
		nums   []int
		target int
	}
	tests := []struct {
		name string
		args args
		want int64
	}{
		// TODO: Add test cases.
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := countMajoritySubarrays(tt.args.nums, tt.args.target); got != tt.want {
				t.Errorf("countMajoritySubarrays() = %v, want %v", got, tt.want)
			}
		})
	}
}

func Test_sumAndMultiply(t *testing.T) {
	type args struct {
		s       string
		queries [][]int
	}
	tests := []struct {
		name string
		args args
		want []int
	}{
		{
			name: "1",
			args: args{
				s:       "10203004",
				queries: [][]int{{0, 7}, {1, 3}, {4, 6}},
			},
			want: []int{12340, 4, 9},
		},
		{
			name: "2",
			args: args{
				s:       "10203004",
				queries: [][]int{{0, 7}, {1, 3}, {4, 6}},
			},
			want: []int{12340, 4, 9},
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := sumAndMultiply(tt.args.s, tt.args.queries); !reflect.DeepEqual(got, tt.want) {
				t.Errorf("sumAndMultiply() = %v, want %v", got, tt.want)
			}
		})
	}
}

func Test_countElements(t *testing.T) {
	type args struct {
		nums []int
		k    int
	}
	tests := []struct {
		name string
		args args
		want int
	}{
		{
			name: "1",
			args: args{
				nums: []int{3, 1, 2},
				k:    1,
			},
			want: 2,
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := countElements(tt.args.nums, tt.args.k); got != tt.want {
				t.Errorf("countElements() = %v, want %v", got, tt.want)
			}
		})
	}
}

func Test_findLongestSubarray(t *testing.T) {
	type args struct {
		array []string
	}
	tests := []struct {
		name    string
		args    args
		wantAns []string
	}{
		{
			name: "1",
			args: args{
				array: []string{"A", "1", "B", "C", "D", "2", "3", "4", "E", "5", "F", "G", "6", "7", "H", "I", "J", "K", "L", "M"},
			},
			wantAns: []string{"A", "1", "B", "C", "D", "2", "3", "4", "E", "5", "F", "G", "6", "7"},
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if gotAns := findLongestSubarray(tt.args.array); !reflect.DeepEqual(gotAns, tt.wantAns) {
				t.Errorf("findLongestSubarray() = %v, want %v", gotAns, tt.wantAns)
			}
		})
	}
}

func Test_canMakePaliQueries(t *testing.T) {
	type args struct {
		s       string
		queries [][]int
	}
	tests := []struct {
		name    string
		args    args
		wantAns []bool
	}{
		{
			name: "1",
			args: args{
				s:       "abcda",
				queries: [][]int{{3, 3, 0}, {1, 2, 0}, {0, 3, 1}, {0, 3, 2}, {0, 4, 1}},
			},
			wantAns: []bool{true, false, false, true, true},
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if gotAns := canMakePaliQueries(tt.args.s, tt.args.queries); !reflect.DeepEqual(gotAns, tt.wantAns) {
				t.Errorf("canMakePaliQueries() = %v, want %v", gotAns, tt.wantAns)
			}
		})
	}
}

func Test_maximalSquare(t *testing.T) {
	type args struct {
		matrix [][]byte
	}
	tests := []struct {
		name string
		args args
		want int
	}{
		{
			name: "1",
			args: args{
				matrix: [][]byte{{'1', '0', '1', '0', '0'}, {'1', '0', '1', '1', '1'}, {'1', '1', '1', '1', '1'}, {'1', '0', '0', '1', '0'}},
			},
			want: 4,
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := maximalSquare(tt.args.matrix); got != tt.want {
				t.Errorf("maximalSquare() = %v, want %v", got, tt.want)
			}
		})
	}
}

func Test_maxIncreasingSubarrays(t *testing.T) {
	type args struct {
		nums []int
	}
	tests := []struct {
		name string
		args args
		want int
	}{
		{
			name: "1",
			args: args{
				nums: []int{2, 5, 7, 8, 9, 2, 3, 4, 3, 1},
			},
			want: 3,
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := maxIncreasingSubarrays(tt.args.nums); got != tt.want {
				t.Errorf("maxIncreasingSubarrays() = %v, want %v", got, tt.want)
			}
		})
	}
}
