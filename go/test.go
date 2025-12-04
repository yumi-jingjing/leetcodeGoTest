package main

import "slices"

func minAbsDifference(nums []int, goal int) int {

}

func subarraysDivByK(nums []int, k int) int {

}

func countMajoritySubarrays(nums []int, target int) int64 {

}

func sumAndMultiply(s string, queries [][]int) []int {

}
func canMakePaliQueries(s string, queries [][]int) (ans []bool) {

}
func findLongestSubarray(array []string) (ans []string) {}
func countElements(nums []int, k int) int {
	slices.Sort(nums)
	nums = slices.Compact(nums)
	if len(nums) < k {
		return 0
	}
	return len(nums[k:])
}

func maximalSquare(matrix [][]byte) int {

}

func maxIncreasingSubarrays(nums []int) int {

}
